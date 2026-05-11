import React from 'react';
import { format, parseISO } from 'date-fns';
import { Task } from '../types';
import { ChevronDown, ChevronRight, Plus, Search, Calendar, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarTableProps {
  tasks: Task[];
  onToggleExpand: (id: string) => void;
  onSelectTask: (task: Task) => void;
  onAddSubtask: (parentId: string) => void;
  onUpdateColor: (taskId: string, color: string) => void;
  selectedTaskId?: string;
  isDetailed: boolean;
  scrollRef?: React.RefObject<HTMLDivElement>;
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  onHoverTask?: (id: string | null) => void;
  hoveredTaskId?: string | null;
}

export function SidebarTable({ 
  tasks, 
  onToggleExpand, 
  onSelectTask, 
  onAddSubtask,
  onUpdateColor,
  selectedTaskId,
  isDetailed,
  scrollRef,
  onScroll,
  onHoverTask,
  hoveredTaskId
}: SidebarTableProps) {
  const [activePicker, setActivePicker] = React.useState<string | null>(null);

  // Filter for visible tasks based on expansion state
  const visibleTasks = React.useMemo(() => {
    if (!isDetailed) return tasks.filter(t => !t.parentId);
    
    return tasks.filter(task => {
      if (!task.parentId) return true;
      const parent = tasks.find(t => t.id === task.parentId);
      return parent?.isExpanded !== false;
    });
  }, [tasks, isDetailed]);

  const CUSTOM_COLORS = [
    '#1e293b', '#334155', '#475569', // Slates
    '#1e3a8a', '#1e40af', '#1d4ed8', // Blues
    '#064e3b', '#065f46', '#047857', // Greens
    '#78350f', '#92400e', '#b45309', // Ambers
    '#831843', '#9d174d', '#be185d', // Pinks
    '#4c1d95', '#5b21b6', '#6d28d9', // Violets
  ];

  return (
    <div className="w-[400px] border-r border-stone-300 bg-white flex flex-col h-full overflow-hidden shrink-0">
      <div className="h-13 border-b border-stone-300 flex items-end bg-stone-50/80 backdrop-blur-sm px-4 text-[11px] font-extrabold uppercase tracking-widest text-stone-600 sticky top-0 z-20 pb-2 shrink-0">
        <div className="flex-1">Task Name</div>
        <div className="w-16 text-center">Done</div>
        <div className="w-16 text-center">Start</div>
        <div className="w-16 text-center">End</div>
      </div>
      
      <div 
        ref={scrollRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto overflow-x-hidden relative scrollbar-hide"
      >
        {visibleTasks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-12 text-center relative overflow-hidden group">
            {/* Architectural Grid Decoration */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none select-none">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#000_1px,transparent_1px),linear-gradient(to_bottom,#000_1px,transparent_1px)] bg-[size:20px_20px]" />
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#000_2px,transparent_2px),linear-gradient(to_bottom,#000_2px,transparent_2px)] bg-[size:100px_100px]" />
            </div>

            <div className="relative z-10 flex flex-col items-center">
              <div className="w-16 h-16 bg-stone-50 rounded-2xl flex items-center justify-center mb-6 ring-1 ring-stone-200 shadow-sm group-hover:scale-110 transition-transform duration-500">
                <Plus className="w-8 h-8 text-stone-300" />
              </div>
              <h3 className="text-stone-900 font-black uppercase tracking-[0.3em] text-[13px] mb-3">Foundation Required</h3>
              <p className="text-stone-400 text-[10px] font-bold uppercase tracking-widest max-w-[240px] leading-relaxed mb-8">
                Your architectural workspace is empty. Establish your first strategic phase to begin drafting the timeline.
              </p>
              <button
                onClick={() => onAddSubtask('root')} // I'll need to handle 'root' or similar in App.tsx
                className="px-6 py-2.5 bg-stone-950 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-lg shadow-xl shadow-stone-200 hover:bg-stone-800 active:scale-95 transition-all"
              >
                Create First Phase
              </button>
            </div>
            
            {/* Construction Lines */}
            <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-stone-50/50 to-transparent pointer-events-none" />
            <div className="absolute top-10 right-10 w-24 h-px bg-stone-200 rotate-45 opacity-50" />
            <div className="absolute bottom-20 left-10 w-32 h-px bg-stone-200 -rotate-12 opacity-50" />
          </div>
        ) : (
          visibleTasks.map((task, index) => {
            const isParent = !task.parentId;
            const hasChildren = tasks.some(t => t.parentId === task.id);
            const isZebra = index % 2 === 0;
            
            const rowHeight = !isDetailed ? "h-10" : "h-[28px]";
            
            return (
              <div
                key={task.id}
                onClick={() => onSelectTask(task)}
                onMouseEnter={() => onHoverTask?.(task.id)}
                onMouseLeave={() => onHoverTask?.(null)}
                className={cn(
                  rowHeight,
                  "flex items-center border-b border-stone-100 cursor-pointer transition-all group relative",
                  selectedTaskId === task.id || hoveredTaskId === task.id 
                    ? "bg-stone-50 shadow-[inset_4px_0_0_0_#1c1917]" 
                    : !isDetailed && isParent ? "bg-stone-50/80" : isZebra ? "bg-stone-50/40" : "bg-white",
                  !isDetailed && "border-none",
                  "hover:bg-stone-100/50"
                )}
              >
                <div className={cn(
                  "flex-1 flex items-center gap-2 pl-4 overflow-hidden",
                  !isParent && "pl-12"
                )}>
                  {isParent && hasChildren && isDetailed && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleExpand(task.id);
                      }}
                      className="p-1 hover:bg-stone-200 rounded transition-colors z-10"
                    >
                      {task.isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-stone-600" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-stone-600" />
                      )}
                    </button>
                  )}
                  {isParent && (!hasChildren || !isDetailed) && <div className="w-5.5" />}
                  
                  {!isParent && (
                    <div className="absolute left-[38px] top-0 bottom-0 w-px bg-stone-200/50" />
                  )}
                  {!isParent && (
                    <div className="w-4 h-px bg-stone-200/50 absolute left-[38px] top-1/2 -translate-y-1/2" />
                  )}

                  <span 
                    onClick={(e) => {
                      if (isParent && hasChildren && isDetailed) {
                        e.stopPropagation();
                        onToggleExpand(task.id);
                      }
                    }}
                    className={cn(
                      "truncate tracking-tight transition-all",
                      isDetailed ? "text-[12px]" : "text-[13px]",
                      isParent 
                        ? "font-black text-stone-900 cursor-pointer hover:text-stone-600 uppercase" 
                        : "text-stone-500 font-bold"
                    )}
                  >
                    {task.name}
                  </span>
                  
                  <div className="relative ml-auto mr-1.5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePicker(activePicker === task.id ? null : task.id);
                      }}
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm transition-all ring-1 ring-black/5 hover:scale-110" 
                      style={{ backgroundColor: task.color || '#3b82f6' }} 
                    />
                    
                    {isParent && isDetailed && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddSubtask(task.id);
                        }}
                        className="p-1 hover:bg-stone-900 hover:text-white bg-transparent border border-stone-200 rounded transition-all shadow-sm active:scale-95"
                        title="Add subtask"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {activePicker === task.id && (
                    <>
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePicker(null);
                        }} 
                      />
                      <div className="absolute right-0 top-full mt-1 bg-white border border-stone-200 rounded-xl shadow-2xl z-50 p-2 w-32 border-t-4 border-stone-900">
                        <div className="grid grid-cols-4 gap-1.5">
                          {CUSTOM_COLORS.map(color => (
                            <button
                              key={color}
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateColor(task.id, color);
                                setActivePicker(null);
                              }}
                              className="w-5 h-5 rounded-md border border-stone-100 hover:scale-110 active:scale-95 transition-all shadow-sm"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                
                <div className="w-16 flex flex-col items-center justify-center gap-0.5">
                  {!isDetailed ? (
                    <div className="flex flex-col items-center">
                      <div className="text-[7px] font-black text-stone-400 uppercase tracking-tighter leading-none mb-1">
                        Completion
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-black text-stone-900 leading-none">
                          {task.progress || 0}%
                        </span>
                        <div className="text-[8px] font-mono font-bold text-stone-300 leading-none tracking-[-0.1em]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span key={i} className={cn(
                              (task.progress || 0) > (i * 20) ? "text-stone-900" : "text-stone-200"
                            )}>
                              █
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className={cn(
                        "text-[10px] font-black tracking-tighter",
                        (task.progress || 0) === 100 ? "text-emerald-600" : "text-stone-950"
                      )}>
                        {task.progress || 0}%
                      </span>
                      <div className="w-8 h-1 bg-stone-100 rounded-full overflow-hidden">
                        <div 
                          className={cn(
                            "h-full transition-all duration-500",
                            (task.progress || 0) === 100 ? "bg-emerald-500" : "bg-stone-800"
                          )}
                          style={{ width: `${task.progress || 0}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>
                <div className="w-16 text-center text-[10px] font-black text-stone-400 uppercase tracking-tighter">
                  {format(parseISO(task.startDate), 'MMM dd')}
                </div>
                <div className="w-16 text-center text-[10px] font-black text-stone-400 uppercase tracking-tighter">
                  {format(parseISO(task.endDate), 'MMM dd')}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
