"use client";
import React from 'react';
import { Cpu, Zap, Shield, Globe, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function LandingPage() {
  return (
    // Added 'relative' to ensure the z-index and overflow work correctly together
    <div className="relative min-h-screen bg-[#050505] text-white selection:bg-indigo-500/30 overflow-x-hidden">
      
      {/* --- FIX START: Background Gradients --- */}
      {/* We use a fixed inset-0 container with pointer-events-none to ensure it never interferes with layout */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[70%] md:w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[10%] right-[-5%] w-[60%] md:w-[30%] h-[30%] bg-purple-600/10 rounded-full blur-[100px]"></div>
      </div>
      {/* --- FIX END --- */}

      {/* Navbar */}
      <nav className="relative z-10 flex justify-between items-center px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Cpu size={22} className="text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tighter">VisionSync</span>
        </div>
        <div className="hidden md:flex gap-8 text-sm font-medium text-zinc-400">
          <a href="#" className="hover:text-white transition-colors">Features</a>
          <a href="#" className="hover:text-white transition-colors">Architecture</a>
          <a href="#" className="hover:text-white transition-colors">Pricing</a>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-8 pt-20 pb-32">
        <div className="flex flex-col items-center text-center space-y-8">
          {/* Badge */}
          <div className="px-4 py-1.5 rounded-full border border-zinc-800 bg-zinc-900/50 text-zinc-400 text-xs font-medium backdrop-blur-sm">
            <span className="text-indigo-400">New:</span> Gemini 2.0 Flash Integration is live
          </div>

          <h1 className="text-5xl md:text-8xl font-extrabold tracking-tight leading-[1.1]">
            Your Videos, <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Fully Searchable.
            </span>
          </h1>

          <p className="max-w-2xl text-zinc-400 text-lg md:text-xl leading-relaxed">
            The ultimate AI video intelligence engine. We use Gemini 2.0 to transcribe, 
            CLIP to embed, and Qdrant to index your footage for instant semantic search.
          </p>

          <div className="pt-4">
            <Link href="/dashboard">
              <button className="group relative px-8 py-4 bg-white text-black rounded-full font-bold text-lg flex items-center gap-2 hover:bg-zinc-200 transition-all active:scale-95 shadow-xl shadow-white/10">
                Go to Dashboard
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-32">
          <FeatureCard 
            icon={<Zap className="text-yellow-400" />} 
            title="Instant Analysis" 
            desc="Gemini 2.0 Flash processes hours of footage in seconds with deep visual understanding."
          />
          <FeatureCard 
            icon={<Shield className="text-indigo-400" />} 
            title="Vector Storage" 
            desc="Powered by Qdrant for highly-accurate, high-dimensional similarity search."
          />
          <FeatureCard 
            icon={<Globe className="text-emerald-400" />} 
            title="Global Access" 
            desc="Access your indexed video library from anywhere with a distributed cloud backend."
          />
        </div>
      </main>

      {/* Footer Decoration */}
      <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-800 to-transparent"></div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="p-8 rounded-3xl border border-zinc-800/50 bg-zinc-900/30 backdrop-blur-sm hover:border-zinc-700 transition-colors">
      <div className="w-12 h-12 rounded-2xl bg-zinc-800/50 flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3">{title}</h3>
      <p className="text-zinc-500 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}