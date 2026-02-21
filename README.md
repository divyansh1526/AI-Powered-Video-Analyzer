# AI-Powered Video Analytics System

A full-stack AI application that performs:

- 🎙 Speaker diarized transcription from videos (≤ 5 minutes)
- 🔎 Natural language scene search using multimodal embeddings
- ▶️ Timestamp-based auto-seek and auto-stop video playback

Built entirely using open-source technologies and runs locally at zero infrastructure cost.

---

## 🚀 Features

### 1️⃣ Speaker Diarization + Transcription
- Upload a video (≤ 5 minutes)
- Extract audio
- Generate transcript using WhisperX
- Perform speaker diarization
- Output formatted as:

```
Speaker 1 → Hello everyone
Speaker 2 → Today we discuss motorcycles
```

Each segment includes:
- Speaker label
- Start timestamp
- End timestamp
- Transcribed text

---

### 2️⃣ Scene Search (Multimodal Semantic Search)

Users can search using natural language queries like:

```
"Ranveer Singh riding a motorcycle"
```

The system:
- Extracts frames from video
- Generates image embeddings using OpenCLIP
- Stores embeddings in FAISS vector database
- Converts search query to text embedding
- Performs vector similarity search
- Returns:
  - Scene start time
  - Scene end time
  - Video playback auto-seeks and stops at detected scene

---

## 🛠 Tech Stack

### Backend
- Python 3.11
- FastAPI
- SQLAlchemy 2.x
- SQLite
- JWT Authentication

### AI / ML
- WhisperX (transcription + diarization)
- PyTorch 2.x
- OpenCLIP (ViT-B/32)
- FAISS (vector search)
- FFmpeg (media processing)

### Frontend
- React 18
- Vite
- HTML5 Video API

---
