import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO, min as minDate, max as maxDate, addDays } from 'date-fns';
import { INITIAL_TASKS, Task, ViewMode, COLOR_THEMES, VIBRANT_COLORS } from './types';
import { TopBar } from './components/TopBar';
import { SidebarTable } from './components/SidebarTable';
import { GanttTimeline } from './components/GanttTimeline';
import { EditPanel } from './components/EditPanel';
import { ExportModal } from './components/ExportModal';
import { LandingPage } from './components/LandingPage';
import { Plus } from 'lucide-react';
import { FilterBar } from './components/FilterBar';
import { cn } from './lib/utils';

type Page = 'landing' | 'chart';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('chart');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projectName, setProjectName] = useState('New Project Architecture');
  const [viewMode, setViewMode] = useState<ViewMode>('detailed');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [themeIndex, setThemeIndex] = useState(0);

  // Filter state
  const [filterText, setFilterText] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  const handlePaletteCycle = () => {
    const nextIndex = (themeIndex + 1) % COLOR_THEMES.length;
    const nextTheme = COLOR_THEMES[nextIndex];
    setThemeIndex(nextIndex);
    
    setTasks(prev => prev.map((t, i) => ({
      ...t,
      color: nextTheme.colors[i % nextTheme.colors.length]
    })));
  };

  // Recalculate parent dates whenever tasks change
  useEffect(() => {
    setTasks(prev => {
      const newTasks = [...prev];
      let changed = false;

      newTasks.forEach(task => {
        if (!task.parentId) {
          const children = newTasks.filter(t => t.parentId === task.id);
          if (children.length > 0) {
            const childStarts = children.map(c => parseISO(c.startDate));
            const childEnds = children.map(c => parseISO(c.endDate));
            
            const newStart = format(minDate(childStarts), 'yyyy-MM-dd');
            const newEnd = format(maxDate(childEnds), 'yyyy-MM-dd');

            if (task.startDate !== newStart || task.endDate !== newEnd) {
              task.startDate = newStart;
              task.endDate = newEnd;
              changed = true;
            }
          }
        }
      });

      return changed ? [...newTasks] : prev;
    });
  }, [tasks]);

  const sortedTasks = useMemo(() => {
    let filtered = [...tasks];
    
    // Apply filters
    if (filterText) {
      const search = filterText.toLowerCase();
      filtered = filtered.filter(t => t.name.toLowerCase().includes(search));
    }
    
    if (filterStartDate) {
      const start = parseISO(filterStartDate);
      filtered = filtered.filter(t => parseISO(t.startDate) >= start);
    }

    if (filterEndDate) {
      const end = parseISO(filterEndDate);
      filtered = filtered.filter(t => parseISO(t.endDate) <= end);
    }

    const result: Task[] = [];
    const parents = filtered.filter(t => !t.parentId);
    
    parents.forEach(parent => {
      result.push(parent);
      const children = filtered.filter(t => t.parentId === parent.id);
      result.push(...children);
    });
    
    // If we only have children (orphans due to filtering), we should add them too
    const remaining = filtered.filter(t => !result.some(r => r.id === t.id));
    result.push(...remaining);
    
    return result;
  }, [tasks, filterText, filterStartDate, filterEndDate]);

  const selectedTask = useMemo(() => 
    tasks.find(t => t.id === selectedTaskId) || null
  , [tasks, selectedTaskId]);

  const handleUpdateTask = (updatedTask: Task) => {
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
  };

  const handleApplyTheme = (palette: string[], targetTaskId?: string) => {
    setTasks(prev => {
      const newTasks = [...prev];
      
      // If a target task is provided, apply theme colors to it and its siblings/children
      if (targetTaskId) {
        const target = newTasks.find(t => t.id === targetTaskId);
        if (!target) return prev;

        if (!target.parentId) {
          // It's a parent, apply palette[0] to it and cycle palette[1+] to children
          const children = newTasks.filter(t => t.parentId === target.id);
          return newTasks.map(t => {
            if (t.id === target.id) return { ...t, color: palette[0] };
            if (t.parentId === target.id) {
              const cIndex = children.indexOf(t);
              return { ...t, color: palette[(cIndex % (palette.length - 1)) + 1] };
            }
            return t;
          });
        } else {
          // It's a child, just update its color to the first color in palette or something
          return newTasks.map(t => t.id === targetTaskId ? { ...t, color: palette[0] } : t);
        }
      }

      // Fallback: Global theme application
      const parents = newTasks.filter(t => !t.parentId);
      return newTasks.map(t => {
        if (!t.parentId) {
          const pIndex = parents.findIndex(p => p.id === t.id);
          return { ...t, color: palette[pIndex % palette.length] };
        } else {
          const siblings = newTasks.filter(s => s.parentId === t.parentId);
          const sIndex = siblings.findIndex(s => s.id === t.id);
          return { ...t, color: palette[(sIndex + 1) % palette.length] };
        }
      });
    });
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id && t.parentId !== id));
    setSelectedTaskId(null);
  };

  const handleToggleExpand = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, isExpanded: !t.isExpanded } : t));
  };

  const handleUpdateTaskColor = (taskId: string, color: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, color } : t));
  };

  const handleAddSubtask = (parentId: string) => {
    if (parentId === 'root') {
      handleAddPhase();
      return;
    }
    const parent = tasks.find(t => t.id === parentId);
    if (!parent) return;

    // Auto-expand parent
    if (!parent.isExpanded) {
      handleToggleExpand(parentId);
    }

    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      name: 'New Sub-phase',
      startDate: parent.startDate,
      endDate: format(addDays(parseISO(parent.startDate), 2), 'yyyy-MM-dd'),
      parentId: parentId,
      color: parent.color || '#3b82f6'
    };

    setTasks(prev => [...prev, newTask]);
    setSelectedTaskId(newTask.id);
  };

  const handleAddPhase = () => {
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      name: 'New Strategic Phase',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addDays(new Date(), 14), 'yyyy-MM-dd'),
      parentId: null,
      isExpanded: true,
      color: VIBRANT_COLORS[tasks.filter(t => !t.parentId).length % VIBRANT_COLORS.length]
    };
    setTasks(prev => [...prev, newTask]);
    setSelectedTaskId(newTask.id);
  };

  const handleAddTask = () => {
    const parent = tasks.find(t => !t.parentId); // Default to first parent
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      name: 'New Mission Item',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: format(addDays(new Date(), 4), 'yyyy-MM-dd'),
      parentId: parent?.id || null,
      color: parent?.color || '#3b82f6'
    };
    setTasks(prev => [...prev, newTask]);
    setSelectedTaskId(newTask.id);
  };

  const [showAddMenu, setShowAddMenu] = useState(false);
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);

  // Refs for scroll synchronization
  const sidebarRef = React.useRef<HTMLDivElement>(null);
  const timelineRef = React.useRef<HTMLDivElement>(null);

  const handleSidebarScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (timelineRef.current) {
      timelineRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleTimelineScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (sidebarRef.current) {
      sidebarRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  if (currentPage === 'landing') {
    return <LandingPage onStart={() => setCurrentPage('chart')} />;
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-surface">
      <TopBar 
        projectName={projectName}
        setProjectName={setProjectName}
        viewMode={viewMode}
        setViewMode={setViewMode}
        onExport={() => setIsExportOpen(true)}
        onLogoClick={() => setCurrentPage('landing')}
        onPaletteClick={handlePaletteCycle}
        onClearAll={() => {
          if (confirm('Clear all tasks? This action cannot be undone.')) {
            setTasks([]);
            setSelectedTaskId(null);
          }
        }}
        availablePalettes={COLOR_THEMES.map(t => t.colors)}
        onApplyPalette={handleApplyTheme}
      />

      <FilterBar 
        filterText={filterText}
        setFilterText={setFilterText}
        filterStartDate={filterStartDate}
        setFilterStartDate={setFilterStartDate}
        filterEndDate={filterEndDate}
        setFilterEndDate={setFilterEndDate}
      />

      <main className="flex-1 overflow-auto relative bg-[#fafaf9] pt-6 pb-12 px-6 lg:px-10 flex flex-col items-center">
        <div className="w-full h-fit max-h-[calc(100vh-160px)] flex flex-col bg-white shadow-2xl rounded-[32px] border border-stone-300 overflow-hidden shrink-0">
          <div className="flex flex-1 overflow-hidden h-full">
            <SidebarTable 
              tasks={sortedTasks}
              isDetailed={viewMode === 'detailed'}
              onToggleExpand={handleToggleExpand}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
              onAddSubtask={handleAddSubtask}
              onUpdateColor={handleUpdateTaskColor}
              selectedTaskId={selectedTaskId || undefined}
              scrollRef={sidebarRef}
              onScroll={handleSidebarScroll}
              onHoverTask={setHoveredTaskId}
              hoveredTaskId={hoveredTaskId}
            />
            
            <GanttTimeline 
              tasks={sortedTasks}
              isDetailed={viewMode === 'detailed'}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
              scrollRef={timelineRef}
              onScroll={handleTimelineScroll}
              onHoverTask={setHoveredTaskId}
              hoveredTaskId={hoveredTaskId}
            />
          </div>
        </div>

        <div className="fixed bottom-12 right-12 flex flex-col items-end gap-4 z-[110]">
          {showAddMenu && (
            <div className="flex flex-col gap-3 mb-2 items-end animate-in fade-in slide-in-from-bottom-4 duration-300">
              <button 
                onClick={() => {
                  handleAddPhase();
                  setShowAddMenu(false);
                }}
                className="flex items-center gap-3 bg-white border border-stone-200 px-6 py-3 rounded-2xl shadow-xl hover:bg-stone-50 transition-all group"
              >
                <div className="flex flex-col items-end">
                  <span className="text-xs font-black uppercase tracking-widest text-stone-900">Add Phase</span>
                  <span className="text-[10px] font-bold text-stone-400">Top-level project stage</span>
                </div>
                <div className="w-10 h-10 bg-stone-100 rounded-xl flex items-center justify-center text-stone-900 group-hover:bg-stone-900 group-hover:text-white transition-colors">
                  <Plus className="w-5 h-5" />
                </div>
              </button>

              <button 
                onClick={() => {
                  handleAddTask();
                  setShowAddMenu(false);
                }}
                className="flex items-center gap-3 bg-white border border-stone-200 px-6 py-3 rounded-2xl shadow-xl hover:bg-stone-50 transition-all group"
              >
                <div className="flex flex-col items-end">
                  <span className="text-xs font-black uppercase tracking-widest text-stone-900">Add Task</span>
                  <span className="text-[10px] font-bold text-stone-400">Specific project action</span>
                </div>
                <div className="w-10 h-10 bg-stone-100 rounded-xl flex items-center justify-center text-stone-900 group-hover:bg-stone-900 group-hover:text-white transition-colors">
                  <Plus className="w-5 h-5" />
                </div>
              </button>
            </div>
          )}

          <button 
            onClick={() => setShowAddMenu(!showAddMenu)}
            className={cn(
              "w-16 h-16 bg-stone-900 text-white rounded-2xl shadow-2xl hover:scale-110 active:scale-95 transition-all flex items-center justify-center group",
              showAddMenu && "rotate-45 bg-stone-600"
            )}
          >
            <Plus className="w-8 h-8" />
          </button>
        </div>

        <EditPanel 
          task={selectedTask}
          tasks={tasks}
          onClose={() => setSelectedTaskId(null)}
          onUpdate={handleUpdateTask}
          onDelete={handleDeleteTask}
          onAddTask={handleAddTask}
          onApplyTheme={(palette) => handleApplyTheme(palette, selectedTask?.id)}
        />
      </main>

      <ExportModal 
        isOpen={isExportOpen} 
        onClose={() => setIsExportOpen(false)} 
      />

      {/* Footer Meta */}
      <footer className="h-8 bg-stone-50 border-t border-stone-200 flex items-center px-6 justify-between text-[10px] font-bold uppercase tracking-widest text-stone-400 z-50">
        <div className="flex gap-4">
          <span className="text-stone-500">Project Nodes: {tasks.length}</span>
          <span className="text-stone-500">Timeline: Bounded</span>
        </div>
        <span className="text-stone-300">© 2026 Architectural Systems</span>
      </footer>
    </div>
  );
}
