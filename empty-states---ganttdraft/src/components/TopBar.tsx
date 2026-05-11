import React from 'react';
import { LayoutGrid, List, Download, Edit2, Palette, Settings, X } from 'lucide-react';
import { ViewMode } from '../types';
import { cn } from '../lib/utils';

interface TopBarProps {
  projectName: string;
  setProjectName: (name: string) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  onExport: () => void;
  onLogoClick: () => void;
  onPaletteClick: () => void;
  onClearAll: () => void;
  availablePalettes: string[][];
  onApplyPalette: (palette: string[]) => void;
}

export function TopBar({ 
  projectName, 
  setProjectName, 
  viewMode, 
  setViewMode, 
  onExport,
  onLogoClick,
  onPaletteClick,
  onClearAll,
  availablePalettes,
  onApplyPalette
}: TopBarProps) {
  const [showPalettes, setShowPalettes] = React.useState(false);

  return (
    <header className="h-14 bg-white border-b border-stone-200 flex items-center justify-between px-6 sticky top-0 z-50">
      <div className="flex items-center gap-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={onLogoClick}
            className="flex items-center gap-2.5 group cursor-pointer"
          >
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-[11px] shadow-lg shadow-indigo-200">GD</div>
            <span className="text-base font-bold tracking-tighter text-stone-900 group-hover:text-stone-600 transition-colors">GanttDraft</span>
          </button>
          
          <div className="h-4 w-px bg-stone-200" />
          
          <div className="flex items-center gap-2 group">
            <Edit2 className="w-3 h-3 text-stone-400 group-focus-within:text-stone-900 transition-colors" />
            <input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="bg-transparent border-none focus:ring-0 text-xs font-bold text-stone-900 placeholder:text-stone-300 w-48 hover:bg-stone-50 px-1.5 py-1 rounded transition-colors"
              placeholder="Untitled Project"
            />
          </div>
        </div>

        <nav className="flex items-center gap-1 bg-stone-100/80 p-1 rounded-xl">
          <button
            onClick={() => setViewMode('detailed')}
            className={cn(
              "flex items-center gap-2 px-4 py-1.5 rounded-[10px] transition-all text-[10px] font-black uppercase tracking-widest",
              viewMode === 'detailed' 
                ? "bg-white shadow-sm text-stone-950 ring-1 ring-stone-200" 
                : "text-stone-400 hover:text-stone-600"
            )}
          >
            <List className="w-3 h-3" />
            Detailed
          </button>
          <button
            onClick={() => setViewMode('combined')}
            className={cn(
              "flex items-center gap-2 px-4 py-1.5 rounded-[10px] transition-all text-[10px] font-black uppercase tracking-widest",
              viewMode === 'combined' 
                ? "bg-white shadow-sm text-stone-950 ring-1 ring-stone-200" 
                : "text-stone-400 hover:text-stone-600"
            )}
          >
            <LayoutGrid className="w-3 h-3" />
            Combined
          </button>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            onClick={() => setShowPalettes(!showPalettes)}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg border border-transparent transition-all group",
              showPalettes ? "bg-stone-100 border-stone-200" : "hover:bg-stone-50"
            )}
          >
            <Palette className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-900" />
            <span className="text-[10px] font-black uppercase tracking-widest text-stone-500 group-hover:text-stone-900">Theme</span>
          </button>
          
          {showPalettes && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowPalettes(false)} 
              />
              <div className="absolute right-0 mt-2 w-48 bg-white border border-stone-200 rounded-2xl shadow-xl z-50 p-3 flex flex-col gap-1 border-t-4 border-t-stone-950">
                <div className="text-[9px] font-black uppercase tracking-[0.2em] text-stone-400 mb-2 px-1">Curated Themes</div>
                {availablePalettes.map((palette, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      onApplyPalette(palette);
                      setShowPalettes(false);
                    }}
                    className="flex items-center justify-between p-2 hover:bg-stone-50 rounded-xl transition-all group/p"
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest text-stone-600 group-hover/p:text-stone-950">
                      {idx === 0 ? 'Slate' : idx === 1 ? 'Ocean' : idx === 2 ? 'Forest' : 'Desert'}
                    </span>
                    <div className="flex -space-x-1">
                      {palette.slice(0, 4).map((color, cIdx) => (
                        <div 
                          key={cIdx} 
                          className="w-3 h-3 rounded-full ring-2 ring-white shadow-sm" 
                          style={{ backgroundColor: color }} 
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        
        <div className="w-px h-4 bg-stone-200 mx-1" />

        <button
          onClick={onClearAll}
          className="flex items-center gap-2 text-stone-400 hover:text-red-600 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all hover:bg-red-50"
          title="Clear all tasks"
        >
          <X className="w-3.5 h-3.5" />
          Clear
        </button>

        <div className="w-px h-4 bg-stone-200 mx-1" />

        <button
          onClick={onExport}
          className="flex items-center gap-2 bg-stone-950 text-white px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-stone-800 active:scale-95 transition-all shadow-lg shadow-stone-200"
        >
          <Download className="w-3.5 h-3.5" />
          Export
        </button>
      </div>
    </header>
  );
}
