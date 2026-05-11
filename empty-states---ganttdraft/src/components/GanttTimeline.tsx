import React from 'react';
import { motion } from 'motion/react';
import { 
  format, 
  addDays, 
  differenceInDays, 
  startOfMonth, 
  eachDayOfInterval, 
  parseISO,
  isSameDay,
  isWeekend
} from 'date-fns';
import { Task } from '../types';
import { cn } from '../lib/utils';

interface GanttTimelineProps {
  tasks: Task[];
  isDetailed: boolean;
  onSelectTask: (task: Task) => void;
  scrollRef?: React.RefObject<HTMLDivElement>;
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  onHoverTask?: (id: string | null) => void;
  hoveredTaskId?: string | null;
}

const CELL_WIDTH = 80;

export function GanttTimeline({ 
  tasks, 
  isDetailed, 
  onSelectTask,
  scrollRef,
  onScroll,
  onHoverTask,
  hoveredTaskId
}: GanttTimelineProps) {
  // Filter for visible tasks based on expansion state to match SidebarTable
  const visibleTasks = React.useMemo(() => {
    if (!isDetailed) return tasks.filter(t => !t.parentId);
    
    return tasks.filter(task => {
      if (!task.parentId) return true;
      const parent = tasks.find(t => t.id === task.parentId);
      return parent?.isExpanded !== false;
    });
  }, [tasks, isDetailed]);
  
  // Find date range
  const allDates = tasks.map(t => parseISO(t.startDate)).concat(tasks.map(t => parseISO(t.endDate)));
  const minDateStored = allDates.length > 0 ? new Date(Math.min(...allDates.map(d => d.getTime()))) : new Date();
  const maxDateStored = allDates.length > 0 ? new Date(Math.max(...allDates.map(d => d.getTime()))) : addDays(new Date(), 30);
  
  const minDate = startOfMonth(minDateStored);
  const maxDate = addDays(maxDateStored, 7); // Add a buffer week
  
  const days = eachDayOfInterval({
    start: minDate,
    end: maxDate
  });

  // Groups days by month for the secondary header
  const months = React.useMemo(() => {
    const result: { date: Date; daysCount: number }[] = [];
    let currentMonth: Date | null = null;
    let count = 0;

    days.forEach((day) => {
      const monthStart = startOfMonth(day);
      if (!currentMonth || monthStart.getTime() !== currentMonth.getTime()) {
        if (currentMonth) {
          result.push({ date: currentMonth, daysCount: count });
        }
        currentMonth = monthStart;
        count = 1;
      } else {
        count++;
      }
    });
    if (currentMonth) {
      result.push({ date: currentMonth, daysCount: count });
    }
    return result;
  }, [days]);

  const TODAY = React.useMemo(() => new Date(), []);

  return (
    <div 
      ref={scrollRef}
      onScroll={onScroll}
      className="flex-1 overflow-auto bg-white relative scroll-smooth border-l border-stone-200"
    >
      <div className="sticky top-0 z-30 flex flex-col bg-white border-b border-stone-300 shadow-sm overflow-visible shrink-0">
        {/* Month Header */}
        <div className="flex h-6 border-b border-stone-100 bg-stone-50/50">
          {months.map((m, idx) => (
            <div
              key={idx}
              className="flex-shrink-0 border-r border-stone-200 flex items-center pl-4 text-[9px] font-black uppercase tracking-[0.2em] text-stone-400"
              style={{ width: m.daysCount * CELL_WIDTH }}
            >
              {format(m.date, 'MMMM yyyy')}
            </div>
          ))}
        </div>
        {/* Day Header */}
        <div className="flex h-7 bg-white">
          {days.map((day) => (
            <div
              key={day.toISOString()}
              className={cn(
                "flex-shrink-0 border-r border-stone-100 flex items-center justify-center text-[10px] font-extrabold uppercase tracking-widest relative",
                isWeekend(day) ? "bg-stone-50 text-stone-300" : "text-stone-800",
                isSameDay(day, TODAY) && "text-red-600 bg-red-50/30"
              )}
              style={{ width: CELL_WIDTH }}
            >
              {format(day, 'dd')}
              {isSameDay(day, TODAY) && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className={cn("relative h-fit min-h-full", isDetailed ? "gantt-grid" : "gantt-grid-combined")} style={{ width: Math.max(days.length * CELL_WIDTH, 1200) }}>
        {/* Render Grid Lines */}
        <div className="absolute inset-0 pointer-events-none flex">
          {days.map((day) => (
            <div 
              key={day.toISOString()}
              className={cn(
                "h-full border-r",
                isDetailed ? "border-stone-200/40" : "border-stone-200/20",
                isWeekend(day) && (isDetailed ? "bg-stone-50/20" : "bg-stone-50/10")
              )}
              style={{ width: CELL_WIDTH }}
            />
          ))}
        </div>

        {visibleTasks.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-white/90 backdrop-blur-sm border border-stone-200 p-8 rounded-2xl shadow-xl border-t-4 border-stone-900 flex flex-col items-center gap-4 text-center max-w-sm mx-auto">
              <div className="w-12 h-12 bg-stone-50 rounded-full flex items-center justify-center text-stone-200 font-black text-xl italic ring-1 ring-stone-100">
                ∅
              </div>
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-stone-900 mb-1">Canvas Ready</h4>
                <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest leading-relaxed">
                  Timeline will materialize here as you define strategic architectural phases.
                </p>
              </div>
              <div className="flex gap-2">
                <div className="w-8 h-1 bg-stone-100 rounded-full" />
                <div className="w-4 h-1 bg-stone-100 rounded-full" />
                <div className="w-12 h-1 bg-stone-100 rounded-full" />
              </div>
            </div>
          </div>
        )}

        {visibleTasks.map((task, index) => {
          const start = parseISO(task.startDate);
          const end = parseISO(task.endDate);
          const left = differenceInDays(start, minDate) * CELL_WIDTH;
          const width = (differenceInDays(end, start) + 1) * CELL_WIDTH;
          const isParent = !task.parentId;
          const isZebra = index % 2 === 0;
          const rowHeight = !isDetailed ? "h-10" : "h-[28px]";

          return (
            <div 
              key={task.id} 
              onMouseEnter={() => onHoverTask?.(task.id)}
              onMouseLeave={() => onHoverTask?.(null)}
              className={cn(
                rowHeight,
                "relative group transition-all",
                isDetailed && "border-b border-stone-100",
                hoveredTaskId === task.id 
                  ? "bg-stone-50" 
                  : !isDetailed && isParent ? "bg-stone-50/60" : isZebra ? "bg-stone-50/40" : "bg-white",
                "hover:bg-stone-100/50"
              )}
            >
              <motion.div
                layoutId={task.id}
                onClick={() => onSelectTask(task)}
                className={cn(
                  "absolute shadow-sm transition-all cursor-pointer flex items-center hover:z-30 group/bar",
                  isParent 
                    ? (!isDetailed ? "top-[8px]" : "top-[5px]") + " opacity-100 z-10" 
                    : "top-[6px] opacity-100 hover:brightness-110 shadow-sm border border-black/5"
                )}
                style={{ 
                  left, 
                  width, 
                  backgroundColor: isParent ? 'transparent' : (task.color || '#334155'),
                  height: isParent ? (!isDetailed ? '24px' : '18px') : '16px',
                  borderRadius: isParent ? '6px' : '999px'
                }}
              >
                {/* Visual Semantic: Parent Summary Bracket */}
                {isParent ? (
                  <div className="absolute inset-0 flex items-start">
                    <div 
                      className="h-full w-full opacity-100 relative"
                      style={{ borderTop: `${!isDetailed ? '8px' : '5px'} solid ${task.color || '#334155'}` }}
                    >
                      {/* Subtle fill for parent */}
                      <div className="absolute inset-0 opacity-10" style={{ backgroundColor: task.color || '#334155' }} />
                      
                      {/* Parent Progress fill */}
                      <div 
                        className="absolute top-0 bottom-0 left-0 opacity-40 transition-all duration-500"
                        style={{ 
                          backgroundColor: task.color || '#334155',
                          width: `${task.progress || 0}%`
                        }}
                      />
                      
                      {/* Standard Gantt Summary Bracket End-caps */}
                      <div className="absolute left-0 top-0 w-2 h-3" style={{ backgroundColor: task.color || '#334155', clipPath: 'polygon(0 0, 100% 0, 0 100%)' }} />
                      <div className="absolute right-0 top-0 w-2 h-3" style={{ backgroundColor: task.color || '#334155', clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }} />
                    </div>
                  </div>
                ) : (
                  /* Progress layer for children */
                  <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
                    <div 
                      className="h-full bg-black/20 transition-all duration-500"
                      style={{ width: `${task.progress || 0}%` }}
                    />
                  </div>
                )}
                
                {/* Inline Label (Visible on Export) */}
                <div className="absolute left-full ml-3 flex items-center gap-2 whitespace-nowrap pointer-events-none h-full">
                  <span className={cn(
                    "text-[9px] uppercase font-black tracking-widest leading-none",
                    isParent ? "text-stone-950" : "text-stone-500"
                  )}>
                    {task.name}
                  </span>
                  <span className={cn(
                    "text-[9px] font-black leading-none",
                    (task.progress || 0) === 100 ? "text-emerald-600" : "text-stone-400"
                  )}>
                    {task.progress || 0}%
                  </span>
                </div>
              </motion.div>
            </div>
          );
        })}
        
        {/* Today line */}
        <div 
          className="absolute top-0 bottom-0 w-px border-l border-red-500 z-40 pointer-events-none"
          style={{ 
            left: ((TODAY.getTime() - minDate.getTime()) / (24 * 60 * 60 * 1000)) * CELL_WIDTH,
            borderLeftStyle: 'dashed',
            borderLeftWidth: '2px'
          }}
        >
          <div className="absolute -top-1 -left-[5px] w-2.5 h-2.5 rounded-full bg-red-600 shadow-lg border-2 border-white" />
          <div className="absolute top-[-26px] left-1/2 -translate-x-1/2 bg-red-600 text-white text-[7px] font-black px-1.5 py-0.5 rounded shadow-sm tracking-tighter whitespace-nowrap">
            TIME: {format(TODAY, 'HH:mm')}
          </div>
        </div>
      </div>
    </div>
  );
}
