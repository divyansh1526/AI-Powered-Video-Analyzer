"use client"

import React, { useRef, useEffect } from "react"
// import { Play, Pause, Volume2, Maximize } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface VideoPlayerProps {
  src: string
  isPlaying: boolean
  currentTime: number
  onTimeUpdate: (time: number) => void
  onDurationChange: (duration: number) => void
  onEnded: () => void
  onPlayPause: () => void
}

export function VideoPlayer({ 
  src, 
  isPlaying, 
  currentTime, 
  onTimeUpdate, 
  onDurationChange,
  onEnded,
  onPlayPause 
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  // Sync play/pause state
  useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.play().catch(e => console.error("Play failed", e))
      } else {
        videoRef.current.pause()
      }
    }
  }, [isPlaying])

  // Sync current time (only if difference is significant to avoid stutter)
  useEffect(() => {
    if (videoRef.current && Math.abs(videoRef.current.currentTime - currentTime) > 0.5) {
      videoRef.current.currentTime = currentTime
    }
  }, [currentTime])

  return (
    <div className="relative group rounded-xl overflow-hidden bg-black aspect-video border border-white/10 shadow-2xl">
      <video
        ref={videoRef}
        src={src}
        className="w-full h-full object-contain"
        onTimeUpdate={(e) => onTimeUpdate(e.currentTarget.currentTime)}
        onDurationChange={(e) => onDurationChange(e.currentTarget.duration)}
        onEnded={onEnded}
        onClick={onPlayPause}
      />
      
      {/* Custom Controls Overlay (Simplified) */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-white hover:bg-white/20"
            onClick={onPlayPause}
          >
            {isPlaying ? "Pause" : "Play"}
          </Button>
          
          <div className="text-xs text-white/80 font-mono">
            {new Date(currentTime * 1000).toISOString().substr(14, 5)}
          </div>

          <div className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
            <div 
              className="h-full bg-indigo-500" 
              style={{ width: `${(currentTime / (videoRef.current?.duration || 1)) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
