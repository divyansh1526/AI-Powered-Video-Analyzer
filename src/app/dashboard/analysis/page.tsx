'use client';

import { useState, useMemo, useEffect } from 'react';
import { VideoPlayer } from '@/components/video-player';
// import { Search, PlayCircle } from "lucide-react"
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MOCK_TRANSCRIPT, MOCK_SCENES } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import { useRouter } from 'next/navigation'; // Use navigation, not router

function formatTime(seconds?: number | null) {
  if (typeof seconds !== 'number' || !isFinite(seconds) || seconds < 0) {
    return '--:--';
  }

  return new Date(seconds * 1000).toISOString().substring(14, 19);
}

export default function AnalysisPage() {
  // Video State

  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const router = useRouter();

  // Analysis State
  const [transcript, setTranscript] = useState<any[]>(MOCK_TRANSCRIPT); // Default to mock until loaded
  const [status, setStatus] = useState('idle'); // idle | processing | completed | failed

  // Search Context
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [activeScene, setActiveScene] = useState<{
    startTime: number;
    endTime: number;
  } | null>(null);

  useEffect(() => {
    // Load video from localStorage (set by upload page)
    const stored = localStorage.getItem('currentVideo');
    if (stored) {
      try {
        const data = JSON.parse(stored);
        if (data.video_url) setVideoSrc(data.video_url);
        if (data.id) setVideoId(data.id);
      } catch (e) {
        console.error('Failed to parse video data', e);
      }
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
    }
  }, []);

  // Poll for results
  useEffect(() => {
    if (!videoId) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:8000/results/${videoId}`);
        const data = await res.json();

        if (data.status === 'completed') {
          if (data.transcript && data.transcript.length > 0) {
            setTranscript(data.transcript);
          }
          setStatus('completed');
          clearInterval(pollInterval);
        } else if (data.status === 'failed') {
          setStatus('failed');
          clearInterval(pollInterval);
        } else {
          setStatus('processing');
        }
      } catch (e) {
        console.error(e);
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [videoId]);

  useEffect(() => {
    const doSearch = async () => {
      if (!searchQuery) {
        setSearchResults([]);
        return;
      }
      try {
        const results = await api.searchScenes(
          searchQuery,
          videoId || undefined,
        );
        setSearchResults(results);
      } catch (err) {
        console.error(err);
      }
    };

    const timeoutId = setTimeout(doSearch, 500);
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Handlers
  const handleTimeUpdate = (time: number) => {
    setCurrentTime(time);

    // Core Feature: Stop at end of scene
    if (activeScene && time >= activeScene.endTime) {
      setIsPlaying(false);
      setActiveScene(null);
    }
  };

  const handlePlayScene = (start: number, end: number) => {
    setActiveScene({ startTime: start, endTime: end });
    setCurrentTime(start);
    setIsPlaying(true);
  };

  const handleSeek = (time: number) => {
    setCurrentTime(time);
    setActiveScene(null); // Manual seek cancels scene limit
  };

  return (
    <div className='max-w-7xl mx-auto h-[calc(100vh-8rem)] flex flex-col gap-6'>
      <div className='flex flex-col lg:flex-row gap-8 h-full'>
        {/* Left Column: Player & Search */}
        <div className='flex-1 flex flex-col gap-6 min-h-0'>
          {videoSrc ? (
            <VideoPlayer
              src={videoSrc}
              isPlaying={isPlaying}
              currentTime={currentTime}
              onTimeUpdate={handleTimeUpdate}
              onDurationChange={setDuration}
              onEnded={() => setIsPlaying(false)}
              onPlayPause={() => setIsPlaying(!isPlaying)}
            />
          ) : (
            <div className='flex items-center justify-center h-64 text-slate-400'>
              Upload a video to start analysis
            </div>
          )}

          {/* Core Feature 2: Scene Search */}
          <div className='bg-white/5 border border-white/10 rounded-xl p-6 backdrop-blur-sm'>
            <h3 className='text-lg font-semibold text-white mb-4 flex items-center gap-2'>
              {/* <Search size={20} /> */}
              <span>Scene Search</span>
            </h3>
            <div className='flex gap-4'>
              <Input
                placeholder="Search for 'motorcycle', 'running', 'city'..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='flex-1'
              />
            </div>

            {/* Search Results */}
            {searchQuery && (
              <div className='mt-4 space-y-2 max-h-48 overflow-y-auto custom-scrollbar'>
                {searchResults.length > 0 ? (
                  searchResults.map((scene) => (
                    <div
                      key={scene.id}
                      onClick={() =>
                        handlePlayScene(scene.startTime, scene.endTime)
                      }
                      className='flex items-center gap-4 p-3 rounded-lg hover:bg-white/10 cursor-pointer group transition-all'
                    >
                      <img
                        src={
                          scene.thumbnail.startsWith('http')
                            ? scene.thumbnail
                            : `http://localhost:8000${scene.thumbnail}`
                        }
                        alt='Scene thumbnail'
                        className='w-24 h-16 object-cover rounded'
                      />

                      <div className='flex-1'>
                        <p className='text-white font-medium group-hover:text-indigo-400 transition-colors'>
                          {scene.description}
                        </p>
                        <p className='text-xs text-slate-400 font-mono mt-1'>
                          {formatTime(scene.startTime)} -{' '}
                          {formatTime(scene.endTime)}
                        </p>
                      </div>
                      <Button
                        variant='ghost'
                        className='opacity-0 group-hover:opacity-100'
                      >
                        ▶ Play
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className='text-slate-400 text-sm text-center py-4'>
                    No scenes found matching "{searchQuery}"
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Transcript (Diarization) */}
        <div className='w-full lg:w-96 bg-white/5 border border-white/10 rounded-xl flex flex-col overflow-hidden backdrop-blur-sm'>
          <div className='p-4 border-b border-white/10 bg-white/5'>
            <h3 className='font-semibold text-white'>Transcript</h3>
            <p className='text-xs text-slate-400'>
              Speaker identification enabled
            </p>
          </div>

          <div className='flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar'>
            {status === 'processing' && (
              <div className='text-center p-4 text-slate-400 animate-pulse'>
                Processing AI Transcript...
              </div>
            )}

            {transcript.map((entry, index) => {
              const isActive =
                currentTime >= entry.time &&
                currentTime < (transcript[index + 1]?.time || duration);

              return (
                <div
                  key={entry.id}
                  className={cn(
                    'group relative pl-4 border-l-2 transition-all cursor-pointer hover:bg-white/5 p-2 rounded-r-lg',
                    isActive
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-slate-700',
                  )}
                  onClick={() => handleSeek(entry.time)}
                >
                  <div className='flex justify-between items-baseline mb-1'>
                    <span
                      className={cn(
                        'text-xs font-bold uppercase tracking-wider',
                        entry.speaker === 'Speaker 1'
                          ? 'text-indigo-400'
                          : 'text-emerald-400',
                      )}
                    >
                      {entry.speaker}
                    </span>
                    <span className='text-[10px] text-slate-500 font-mono'>
                      {new Date(entry.time * 1000).toISOString().substr(14, 5)}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'text-sm leading-relaxed',
                      isActive
                        ? 'text-white'
                        : 'text-slate-300 group-hover:text-slate-200',
                    )}
                  >
                    {entry.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
