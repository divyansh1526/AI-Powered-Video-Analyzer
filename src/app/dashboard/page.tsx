'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Home } from 'lucide-react';
import { VideoUpload } from '@/components/video-upload';
import { isAuthenticated } from '@/lib/auth';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const handleUpload = (file: File) => {
    // In a real app, we would upload to server here.
    // For this demo, we'll "simulate" an upload and move to the analysis view.
    // We can use URL.createObjectURL temporarily to play the video locally.
    const objectUrl = URL.createObjectURL(file);
    // We might want to pass this URL to the analysis page, or store in Context.
    // For simplicity, let's just log it and imagine we navigate.
    console.log('Uploaded:', file.name, objectUrl);

    // Check duration 5 min limit (300 seconds)
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = function () {
      window.URL.revokeObjectURL(video.src);
      if (video.duration > 300) {
        alert('Video must be less than 5 minutes');
        return;
      }
      // Proceed
      alert('Upload Successful! Starting Analysis...');
      // router.push('/dashboard/analysis')
    };
    video.src = objectUrl;
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
    }
  }, []);

  return (
    <div className='max-w-5xl mx-auto space-y-12'>
      <div className='flex justify-between items-center mb-8'>
        <h1 className='text-3xl font-bold text-white'>Dashboard</h1>
        <Link
          href='/'
          className='flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-400 hover:text-white hover:border-zinc-700 transition-all shadow-sm'
        >
          <Home size={18} />
          <span className='text-sm font-medium'>Back to Home</span>
        </Link>
        <Button onClick={handleLogout}>Logout</Button>
      </div>

      <div className='text-center space-y-4'>
        <h2 className='text-4xl font-bold text-white'>Upload Video</h2>
        <p className='text-slate-400 text-lg max-w-2xl mx-auto'>
          Upload your meeting recording, interview, or clip. Our AI will
          generate transcripts, identify speakers, and enable semantic scene
          search.
        </p>
      </div>
    
      <VideoUpload onUpload={handleUpload} />
    </div>
  );
}
