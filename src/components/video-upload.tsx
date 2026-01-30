"use client"

import { useState, useCallback } from "react"
// import { UploadCloud, FileVideo, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"
import { useRouter } from "next/navigation"

interface VideoUploadProps {
  onUpload: (file: File) => void
}

export function VideoUpload({ onUpload }: VideoUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    setError(null)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0])
    }
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0])
    }
  }

  const validateAndSetFile = (selectedFile: File) => {
    // Check if video
    if (!selectedFile.type.startsWith("video/")) {
      setError("Please upload a valid video file")
      return
    }
    
    // Check duration (needs to be checked via loading metadata, doing simple size check approx for now or just set file)
    // Note: Accurate duration check requires creating a temporary video element
    setFile(selectedFile)
  }

  const router = useRouter()
  const [isUploading, setIsUploading] = useState(false)

  const handleUpload = async () => {
    if (file) {
      try {
        setIsUploading(true)
        const data = await api.uploadVideo(file)
        console.log("Upload success:", data)
        // Store video data for Analysis page
        localStorage.setItem("currentVideo", JSON.stringify(data))
        router.push("/dashboard/analysis")
      } catch (err) {
        console.error(err)
        setError("Upload failed. Please try again.")
      } finally {
        setIsUploading(false)
      }
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {!file ? (
        <label
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-xl cursor-pointer bg-white/5 transition-all",
            isDragging
              ? "border-indigo-500 bg-indigo-500/10 scale-[1.01]"
              : "border-white/20 hover:border-white/40 hover:bg-white/10"
          )}
        >
          <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
            <div className="p-4 mb-4 rounded-full bg-white/5">
              {/* <UploadCloud className="w-8 h-8 text-slate-300" /> */}
              <span className="text-2xl">☁️</span>
            </div>
            <p className="mb-2 text-sm text-slate-200">
              <span className="font-semibold">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-slate-500">
              MP4, WebM or Ogg (Max 5 mins)
            </p>
          </div>
          <input 
            type="file" 
            className="hidden" 
            accept="video/*"
            onChange={handleChange}
          />
        </label>
      ) : (
        <div className="w-full p-6 rounded-xl border border-white/20 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-indigo-500/20 text-indigo-400">
                 {/* <FileVideo className="w-6 h-6" /> */}
                 <span>📹</span>
              </div>
              <div>
                <h3 className="font-medium text-white">{file.name}</h3>
                <p className="text-sm text-slate-400">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              onClick={() => setFile(null)}
              className="p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            >
               {/* <X className="w-5 h-5" /> */}
               <span>❌</span>
            </button>
          </div>
          
          {error && (
             <div className="mb-4 text-sm text-red-400 bg-red-400/10 p-3 rounded-lg border border-red-400/20">
               {error}
             </div>
          )}

          <Button 
            className="w-full h-12 text-base"
            onClick={handleUpload}
            disabled={isUploading}
          >
            {isUploading ? "Uploading & Analyzing..." : "Start Analysis"}
          </Button>
        </div>
      )}
    </div>
  )
}
