import os
import uuid
import json
import time
import shutil
import subprocess
import glob
import traceback
from typing import List
from uuid import uuid4
import torch
from PIL import Image
from fastapi import (
    FastAPI,
    UploadFile,
    File,
    BackgroundTasks,
    HTTPException,
    Depends,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import re
from backend.auth.routes import router as auth_router
from backend.auth.dependencies import get_current_user
from transformers import CLIPProcessor, CLIPModel
from qdrant_client import QdrantClient
from qdrant_client.models import (
    VectorParams,
    Distance,
    PointStruct,
    Filter,
    FieldCondition,
    MatchValue,
)

# ===================== GEMINI (NEW SDK – TESTING ONLY) =====================

import google.genai as genai

GEMINI_API_KEY = "[ENCRYPTION_KEY]"
client = genai.Client(api_key=GEMINI_API_KEY)

# ===================== CONFIG =====================



UPLOAD_DIR = "uploads"
FRAMES_DIR = "frames"
DB_DIR = "data"

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(FRAMES_DIR, exist_ok=True)
os.makedirs(DB_DIR, exist_ok=True)

VIDEOS_DB_FILE = f"{DB_DIR}/videos.json"
RESULTS_DB_FILE = f"{DB_DIR}/results.json"
COLLECTION_NAME = "video_frames"

# ===================== APP =====================

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.mount("/static", StaticFiles(directory=UPLOAD_DIR), name="static")
app.mount("/frames", StaticFiles(directory=FRAMES_DIR), name="frames")

# ===================== DATABASE =====================


def safe_parse_json(text: str) -> dict:
    text = re.sub(r"```json|```", "", text).strip()
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        raise ValueError("No JSON object found in Gemini response")
    return json.loads(match.group(0))


def save_json(path, obj):
    with open(path, "w") as f:
        json.dump(obj, f)

def load_json(path):
    return json.load(open(path)) if os.path.exists(path) else {}

VIDEOS_DB = load_json(VIDEOS_DB_FILE)
RESULTS_DB = load_json(RESULTS_DB_FILE)

# ===================== MODELS =====================

print("Loading CLIP...")
clip_model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
clip_processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
clip_model.eval()

print("Initializing Qdrant...")
qdrant = QdrantClient(path=f"{DB_DIR}/qdrant")

if not qdrant.collection_exists(COLLECTION_NAME):
    qdrant.create_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=VectorParams(size=512, distance=Distance.COSINE),
    )

# ===================== UTILITIES =====================

def extract_frames(video_path: str, video_id: str) -> List[str]:
    pattern = f"{FRAMES_DIR}/{video_id}_%06d.jpg"
    subprocess.run(
        [
            "ffmpeg", "-i", video_path,
            "-vf", "fps=0.2",
            "-frame_pts", "1",
            pattern, "-y"
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return sorted(glob.glob(f"{FRAMES_DIR}/{video_id}_*.jpg"))

def embed_image(image_path: str) -> List[float]:
    image = Image.open(image_path).convert("RGB")
    inputs = clip_processor(images=image, return_tensors="pt")

    with torch.no_grad():
        outputs = clip_model.get_image_features(**inputs)

        # ✅ Handle both Tensor and ModelOutput cases
        if isinstance(outputs, torch.Tensor):
            feat = outputs
        elif hasattr(outputs, "pooler_output"):
            feat = outputs.pooler_output
        else:
            raise RuntimeError("Unexpected CLIP output type")

        # ✅ Normalize safely
        feat = feat / feat.norm(dim=-1, keepdim=True)

    return feat[0].tolist()


# ===================== CORE PIPELINE =====================

def process_video(video_id: str, path: str):
    RESULTS_DB[video_id] = {"status": "processing"}
    save_json(RESULTS_DB_FILE, RESULTS_DB)

    try:
        # 1️⃣ Upload video to Gemini
        uploaded = client.files.upload(file=path)

        while uploaded.state.name == "PROCESSING":
            time.sleep(2)
            uploaded = client.files.get(name=uploaded.name)

        if uploaded.state.name != "ACTIVE":
            raise RuntimeError("Gemini video processing failed")

        # 2️⃣ Analyze with Gemini

        prompt = """
            Return STRICT JSON ONLY:
            {
            "transcript":[{"speaker":"A","time":0.0,"text":"..."}],
            "scenes":[{"start":0.0,"end":5.0,"description":"visual description"}]
            }
            No markdown. No commentary.
        """

        response = client.models.generate_content(
            model="gemini-2.5-pro",
            contents=[uploaded, prompt],
            config={"response_mime_type": "application/json"},
        )

        if not response.text:
            raise RuntimeError("Empty response from Gemini")

        analysis = safe_parse_json(response.text)

        # 3️⃣ Frame indexing
        frames = extract_frames(path, video_id)

        points = []
        for i, scene in enumerate(analysis["scenes"]):
            if i >= len(frames):
                break

            vec = embed_image(frames[i])
            points.append(
                PointStruct(
                    id=str(uuid.uuid4()),
                    vector=vec,
                    payload={
                        "video_id": video_id,
                        "time": scene["start"],
                        "description": scene["description"],
                        "thumbnail": f"http://localhost:8000/frames/{os.path.basename(frames[i])}"
                    },
                )
            )

        if points:
            qdrant.upsert(COLLECTION_NAME, points)

        RESULTS_DB[video_id] = {
            "status": "completed",
            "transcript": analysis["transcript"],
        }

    except Exception as e:
        traceback.print_exc()
        RESULTS_DB[video_id] = {"status": "failed", "error": str(e)}

    finally:
        save_json(RESULTS_DB_FILE, RESULTS_DB)

# ===================== API =====================

@app.post("/upload")
async def upload(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    if not file.filename.lower().endswith((".mp4", ".mov", ".mkv")):
        raise HTTPException(status_code=400, detail="Invalid video format")

    vid = str(uuid.uuid4())
    stored_filename = f"{vid}_{file.filename}"
    path = f"{UPLOAD_DIR}/{stored_filename}"

    # 1️⃣ Save file
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    video_url = f"http://localhost:8000/static/{stored_filename}"

    # 2️⃣ CREATE the video record FIRST
    VIDEOS_DB[vid] = {
        "id": vid,
        "filename": file.filename,
        "video_url": video_url,
        "user_id": str(current_user["_id"]),
    }

    save_json(VIDEOS_DB_FILE, VIDEOS_DB)

    # 3️⃣ Start background processing
    background_tasks.add_task(process_video, vid, path)

    return VIDEOS_DB[vid]



@app.get("/results/{video_id}")
def results(video_id: str):
    return RESULTS_DB.get(video_id, {"status": "pending"})

@app.get("/search")
def search(query: str, video_id: str):
    inputs = clip_processor(text=[query], return_tensors="pt", padding=True)

    with torch.no_grad():
        outputs = clip_model.get_text_features(**inputs)

        # ✅ Handle both Tensor and ModelOutput
        if isinstance(outputs, torch.Tensor):
            feat = outputs
        elif hasattr(outputs, "pooler_output"):
            feat = outputs.pooler_output
        else:
            raise RuntimeError("Unexpected CLIP text output type")

        feat = feat / feat.norm(dim=-1, keepdim=True)


    hits = qdrant.query_points(
        collection_name=COLLECTION_NAME,
        query=feat[0].tolist(),
        query_filter=Filter(
            must=[FieldCondition(key="video_id", match=MatchValue(value=video_id))]
        ),
        limit=5,
    ).points

    results = []

    for hit in hits:
        start_time = float(hit.payload["time"])
        end_time = start_time + 5.0  # 5s scene window

        results.append({
            "id": str(uuid4()),
            "startTime": start_time,
            "endTime": end_time,
            "thumbnail": hit.payload["thumbnail"],
            "description": hit.payload["description"],
            "score": hit.score,
        })

    return results

# ===================== RUN =====================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
