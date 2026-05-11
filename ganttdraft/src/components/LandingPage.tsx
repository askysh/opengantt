import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Upload, Bolt } from 'lucide-react';

interface LandingPageProps {
  onStart: () => void;
}

export function LandingPage({ onStart }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#fafaf9] flex flex-col items-center justify-center relative overflow-hidden">
      {/* Subtle Background Pattern */}
      <div className="absolute inset-0 gantt-grid opacity-20 pointer-events-none" />
      
      {/* Hero Content Section */}
      <div className="relative z-10 text-center px-6 max-w-4xl mx-auto flex flex-col items-center">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 bg-stone-100 text-stone-600 rounded-full text-[11px] font-bold mb-8 border border-stone-200 uppercase tracking-widest shadow-sm"
        >
          <Bolt className="w-3.5 h-3.5 text-amber-500" />
          Precision Project Scheduling
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-7xl md:text-8xl font-black tracking-tighter text-stone-900 mb-8 leading-[0.9]"
        >
          GanttDraft
        </motion.h1>
        
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-stone-500 text-lg md:text-xl max-w-xl mb-12 font-medium leading-relaxed"
        >
          High-performance planning for leads and engineers. 
          Powerful complexity, simplified into a beautiful visual timeline.
        </motion.p>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 items-center justify-center w-full"
        >
          <button 
            onClick={onStart}
            className="px-8 py-4 bg-stone-900 text-white font-bold rounded-2xl shadow-xl hover:bg-stone-800 active:scale-95 transition-all flex items-center gap-3 w-full sm:w-auto text-base"
          >
            Create New Chart
            <ArrowRight className="w-5 h-5" />
          </button>
          
          <button className="px-8 py-4 bg-white text-stone-900 border border-stone-200 font-bold rounded-2xl hover:bg-stone-50 transition-all flex items-center gap-3 shadow-sm w-full sm:w-auto text-base">
            <Upload className="w-4 h-4" />
            Import Project
          </button>
        </motion.div>
      </div>

      {/* Visual Mockup */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-20 w-full max-w-5xl px-6"
      >
        <div className="bg-white border border-stone-200 rounded-3xl p-1 shadow-2xl relative overflow-hidden group">
           <div className="h-10 w-full bg-stone-50 border-b border-stone-100 flex items-center px-6 gap-4">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-400/20 border border-red-400/40" />
              <div className="w-3 h-3 rounded-full bg-amber-400/20 border border-amber-400/40" />
              <div className="w-3 h-3 rounded-full bg-emerald-400/20 border border-emerald-400/40" />
            </div>
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">
              GanttDraft_Workspace.gd
            </div>
          </div>
          <div className="h-[320px] flex overflow-hidden">
            <div className="w-56 border-r border-stone-100 bg-stone-50/50 p-6 space-y-4">
              <div className="h-3 bg-stone-200 rounded-full w-3/4" />
              <div className="space-y-3">
                {[1,2,3,4].map(i => (
                  <div key={i} className="h-4 bg-white rounded-lg border border-stone-100 shadow-sm" />
                ))}
              </div>
            </div>
            <div className="flex-1 p-8 space-y-4 flex flex-col justify-center relative">
              <div className="h-10 bg-indigo-500 shadow-lg shadow-indigo-500/20 rounded-full w-2/3 ml-4" />
              <div className="h-10 bg-rose-500 shadow-lg shadow-rose-500/20 rounded-full w-1/2 ml-24" />
              <div className="h-10 bg-emerald-500 shadow-lg shadow-emerald-500/20 rounded-full w-3/4 ml-12" />
              
              {/* Timeline markers */}
              <div className="absolute inset-0 flex pointer-events-none opacity-5">
                {[1,2,3,4,5,6,7,8].map(i => (
                  <div key={i} className="flex-1 border-r border-stone-900" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <footer className="mt-20 pb-12 text-stone-400 text-[10px] uppercase font-bold tracking-widest">
        © GANTTDRAFT SYSTEMS 2026
      </footer>
    </div>
  );
}
