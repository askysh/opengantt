import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calendar, Type, Palette, Trash2, LayoutGrid, ChevronDown, Activity } from 'lucide-react';
import { Task, VIBRANT_COLORS, COLOR_THEMES } from '../types';
import { cn } from '../lib/utils';

interface EditPanelProps {
  task: Task | null;
  tasks: Task[];
  onClose: () => void;
  onUpdate: (task: Task) => void;
  onDelete: (id: string) => void;
  onAddTask: () => void;
  onApplyTheme: (palette: string[]) => void;
}

export function EditPanel({ task, tasks, onClose, onUpdate, onDelete, onAddTask, onApplyTheme }: EditPanelProps) {
  if (!task) return null;

  const isParent = !task.parentId;
  const phases = tasks.filter(t => !t.parentId && t.id !== task.id);

  const applyTheme = (colors: string[]) => {
    onApplyTheme(colors);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: '100%', opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className="fixed top-0 right-0 bottom-0 w-[420px] bg-white border-l-2 border-stone-200 shadow-[-20px_0_60px_-15px_rgba(0,0,0,0.15)] z-[100] flex flex-col"
      >
        <div className="h-14 border-b border-stone-200 flex items-center justify-between px-8 bg-white shrink-0">
          <div className="flex flex-col">
            <h2 className="font-black text-stone-950 tracking-tighter uppercase text-[12px]">Project Detail</h2>
            <p className="text-[9px] font-black text-stone-400 uppercase tracking-[0.2em] leading-none">Resource Config</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-stone-50 rounded-lg transition-colors group">
            <X className="w-4 h-4 text-stone-300 group-hover:text-stone-950" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-10">
          <section className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2">
              <Type className="w-3 h-3" />
              Resource Name
            </label>
            <input
              value={task.name}
              onChange={(e) => onUpdate({ ...task, name: e.target.value })}
              className="w-full bg-stone-50/50 border border-stone-200 text-xs font-black rounded-lg px-4 py-3 focus:ring-4 focus:ring-stone-950/5 focus:border-stone-950 outline-none transition-all text-stone-950 placeholder:text-stone-300 uppercase tracking-tight"
              placeholder="RESOURCE NAME"
            />
          </section>

          <section className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2">
              <LayoutGrid className="w-3 h-3" />
              Hierarchy Context
            </label>
            <div className="relative">
              <select
                value={task.parentId || ''}
                onChange={(e) => {
                  const newParentId = e.target.value || null;
                  const parent = tasks.find(t => t.id === newParentId);
                  onUpdate({ 
                    ...task, 
                    parentId: newParentId,
                    color: parent ? parent.color : task.color
                  });
                }}
                className="w-full bg-stone-50/50 border border-stone-200 text-[10px] font-black rounded-lg px-4 py-3 focus:ring-4 focus:ring-stone-950/5 focus:border-stone-950 outline-none transition-all text-stone-950 appearance-none cursor-pointer uppercase tracking-widest"
              >
                <option value="">Top-level Phase</option>
                {phases.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-stone-400 pointer-events-none" />
            </div>
          </section>

          <section className="grid grid-cols-2 gap-6 pt-6 border-t border-stone-100">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2">
                <Calendar className="w-3 h-3" />
                Start
              </label>
              <input
                type="date"
                value={task.startDate}
                disabled={isParent}
                onChange={(e) => onUpdate({ ...task, startDate: e.target.value })}
                className={cn(
                  "w-full bg-stone-50/50 border border-stone-200 text-[10px] font-black rounded-lg px-3 py-2.5 focus:ring-4 focus:ring-stone-950/5 focus:border-stone-950 outline-none transition-all text-stone-950",
                  isParent && "opacity-40 cursor-not-allowed"
                )}
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2">
                <Calendar className="w-3 h-3" />
                End
              </label>
              <input
                type="date"
                value={task.endDate}
                disabled={isParent}
                onChange={(e) => onUpdate({ ...task, endDate: e.target.value })}
                className={cn(
                  "w-full bg-stone-50/50 border border-stone-200 text-[10px] font-black rounded-lg px-3 py-2.5 focus:ring-4 focus:ring-stone-950/5 focus:border-stone-950 outline-none transition-all text-stone-950",
                  isParent && "opacity-40 cursor-not-allowed"
                )}
              />
            </div>
          </section>

          <section className="pt-6 border-t border-stone-100">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2 mb-4">
              <Palette className="w-3 h-3" />
              Strategic Identifier & Themes
            </label>
            
            <div className="space-y-6">
              {/* Presets Themes */}
              <div className="grid grid-cols-2 gap-3">
                {COLOR_THEMES.map(theme => (
                  <button
                    key={theme.name}
                    onClick={() => applyTheme(theme.colors)}
                    className="flex flex-col gap-2 p-2 rounded-xl border border-stone-100 hover:border-stone-300 hover:bg-stone-50 transition-all group"
                  >
                    <div className="flex w-full h-3 rounded-md overflow-hidden">
                      {theme.colors.map((c, i) => (
                        <div key={i} className="flex-1" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                    <span className="text-[8px] font-black uppercase tracking-widest text-stone-400 group-hover:text-stone-900 transition-colors">
                      {theme.name}
                    </span>
                  </button>
                ))}
              </div>

              {/* Individual Colors */}
              <div className="flex flex-wrap gap-2.5">
                {VIBRANT_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => onUpdate({ ...task, color: c })}
                    className={cn(
                      "w-8 h-8 rounded-lg border transition-all ring-offset-2",
                      task.color === c ? "border-stone-950 ring-2 ring-stone-950" : "border-stone-100 shadow-sm"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="space-y-4 pt-6 border-t border-stone-100">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400 flex items-center gap-2">
                <Activity className="w-3 h-3" />
                Execution Progress
              </label>
              <span className={cn(
                "text-[10px] font-black",
                (task.progress || 0) === 100 ? "text-emerald-600" : "text-stone-950"
              )}>
                {task.progress || 0}%
              </span>
            </div>
            <div className="relative pt-2">
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={task.progress || 0}
                onChange={(e) => onUpdate({ ...task, progress: parseInt(e.target.value) })}
                className="w-full h-1.5 bg-stone-100 rounded-lg appearance-none cursor-pointer accent-stone-950"
              />
              <div className="flex justify-between mt-2">
                <span className="text-[7px] font-bold text-stone-300 uppercase">Start</span>
                <span className="text-[7px] font-bold text-stone-300 uppercase">Complete</span>
              </div>
            </div>
          </section>

          {isParent && (
            <div className="p-5 bg-stone-50 rounded-xl border border-stone-200 border-l-4 border-l-stone-950">
              <h4 className="text-[10px] font-black text-stone-950 uppercase tracking-[0.1em] mb-1">Bounded Node</h4>
              <p className="text-[9px] text-stone-500 font-bold uppercase tracking-widest leading-relaxed">
                Temporal bounds are auto-calculated from descendants.
              </p>
            </div>
          )}
        </div>

        <div className="p-8 border-t border-stone-100 bg-white space-y-3 shrink-0">
          <button
            onClick={onClose}
            className="w-full bg-stone-950 text-white py-3.5 rounded-lg text-[10px] font-black uppercase tracking-[0.2em] hover:bg-stone-800 active:scale-[0.98] transition-all shadow-lg shadow-stone-200"
          >
            Apply Changes
          </button>
          
          <button
            onClick={() => onDelete(task.id)}
            className="w-full flex items-center justify-center gap-2 text-stone-400 py-2.5 rounded-lg border border-transparent hover:bg-red-50 hover:text-red-600 transition-all text-[9px] font-black uppercase tracking-[0.2em]"
          >
            <Trash2 className="w-3 h-3" />
            Decommission
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
