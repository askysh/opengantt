"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { rollupTaskTree, type TaskNode } from "@opengantt/core";
import {
  addDays,
  differenceInDays,
  eachMonthOfInterval,
  eachQuarterOfInterval,
  eachYearOfInterval,
  eachWeekOfInterval,
  format,
  isSameDay,
  max as maxDate,
  min as minDate,
  parseISO,
  startOfMonth,
  startOfWeek
} from "date-fns";
import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { Gantt, Resource, TaskTypeConfig, ZoomLevel } from "@/lib/types";
import { useStore, useActions, useNewIds } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { fmtDate, statusLabel, visibleTasks } from "@/lib/utils";

interface GanttViewProps {
  project: Gantt;
  resources: Resource[];
}

const ROW_HEIGHT = 36;
interface TimelineTick {
  date: Date;
  widthDays: number;
  topLabel: string;
  bottomLabel: string;
}

function buildTimelineTicks(start: Date, end: Date, zoom: ZoomLevel): TimelineTick[] {
  if (zoom === "year") {
    return eachYearOfInterval({ start, end }).map((date) => ({ date, widthDays: 365, topLabel: format(date, "yyyy"), bottomLabel: "Year" }));
  }
  if (zoom === "quarter") {
    return eachQuarterOfInterval({ start, end }).map((date) => ({
      date,
      widthDays: 91,
      topLabel: format(date, "yyyy"),
      bottomLabel: `Q${Math.floor(date.getMonth() / 3) + 1}`
    }));
  }
  if (zoom === "month") {
    return eachMonthOfInterval({ start, end }).map((date) => ({
      date: startOfMonth(date),
      widthDays: 30,
      topLabel: format(date, "yyyy"),
      bottomLabel: format(date, "MMM")
    }));
  }
  return eachWeekOfInterval({ start, end }, { weekStartsOn: 1 }).map((date) => ({
    date,
    widthDays: zoom === "day" ? 7 : 7,
    topLabel: date.getDate() <= 7 ? format(date, "MMM yyyy") : "",
    bottomLabel: zoom === "day" ? format(date, "MMM d") : format(date, "d")
  }));
}

function taskTypeFor(taskTypes: TaskTypeConfig[], typeId: string) {
  return taskTypes.find((type) => type.id === typeId) ?? taskTypes.find((type) => type.id === "task") ?? taskTypes[0];
}

export function GanttView({ project, resources }: GanttViewProps) {
  const { state, workspace } = useStore();
  const {
    selectTask,
    toggleCollapsed,
    addTask,
    updateTask,
    deleteTask,
    indentTask,
    outdentTask,
    setZoomLevel,
    setGanttScope,
    setTaskTypeFilter,
    setDateRange
  } = useActions();
  const newId = useNewIds();
  const toast = useToast();

  const activeGantts = state.ganttScope === "global" ? workspace.gantts : [project];
  const taskGantt = useMemo(() => {
    const map = new Map<string, string>();
    for (const gantt of activeGantts) {
      for (const task of gantt.tasks) map.set(task.id, gantt.id);
    }
    return map;
  }, [activeGantts]);

  const displayGantt = useMemo<Gantt>(() => ({
    ...project,
    id: state.ganttScope === "global" ? "global" : project.id,
    name: state.ganttScope === "global" ? "All Gantts" : project.name,
    tasks: activeGantts.flatMap((gantt) =>
      gantt.tasks.map((task) => ({
        ...task,
        name: state.ganttScope === "global" ? `${gantt.name} / ${task.name}` : task.name
      }))
    ),
    dependencies: activeGantts.flatMap((gantt) => gantt.dependencies)
  }), [activeGantts, project, state.ganttScope]);

  const collapsedSet = useMemo(() => new Set(state.collapsed), [state.collapsed]);
  const rolled = useMemo(() => rollupTaskTree(displayGantt.tasks), [displayGantt.tasks]);
  const rolledByOriginal = useMemo(() => {
    const map = new Map(rolled.map((t) => [t.id, t]));
    return displayGantt.tasks.map((task) => map.get(task.id) ?? task);
  }, [displayGantt.tasks, rolled]);

  const flatTasks = useMemo(() => {
    const visible = visibleTasks(
      { ...displayGantt, tasks: rolledByOriginal },
      collapsedSet,
      state.searchText,
      state.filterOn
    );
    return visible.filter((task) => {
      if (state.taskTypeFilter !== "all" && task.taskType !== state.taskTypeFilter) return false;
      const start = task.rollupStartDate ?? task.startDate;
      const end = task.rollupEndDate ?? task.endDate;
      if (state.dateRangeStart && end < state.dateRangeStart) return false;
      if (state.dateRangeEnd && start > state.dateRangeEnd) return false;
      return true;
    });
  }, [displayGantt, rolledByOriginal, collapsedSet, state.searchText, state.filterOn, state.taskTypeFilter, state.dateRangeStart, state.dateRangeEnd]);

  const timelineBounds = useMemo(() => {
    if (rolledByOriginal.length === 0) {
      const today = new Date();
      const start = startOfWeek(addDays(today, -7), { weekStartsOn: 1 });
      const end = addDays(start, 60);
      return { start, end };
    }
    const filtered = flatTasks.length ? flatTasks : rolledByOriginal;
    const starts = filtered.map((task) => parseISO(task.rollupStartDate ?? task.startDate));
    const ends = filtered.map((task) => parseISO(task.rollupEndDate ?? task.endDate));
    const start = startOfWeek(addDays(minDate(starts), -7), { weekStartsOn: 1 });
    const end = addDays(maxDate(ends), 14);
    return {
      start: state.dateRangeStart ? parseISO(state.dateRangeStart) : start,
      end: state.dateRangeEnd ? parseISO(state.dateRangeEnd) : end
    };
  }, [rolledByOriginal, flatTasks, state.dateRangeStart, state.dateRangeEnd]);

  const ticks = useMemo(
    () => buildTimelineTicks(timelineBounds.start, timelineBounds.end, state.zoomLevel),
    [timelineBounds, state.zoomLevel]
  );
  const totalDays = differenceInDays(timelineBounds.end, timelineBounds.start) + 1;
  const timelineWidth = Math.max(640, totalDays * state.pxPerDay);

  const onAddRoot = () => {
    const rootType = workspace.taskTypes.find((type) => type.allowedParentTypeIds.length === 0) ?? workspace.taskTypes[0];
    const id = newId();
    const baseStart = format(new Date(), "yyyy-MM-dd");
    const baseEnd = format(addDays(new Date(), 14), "yyyy-MM-dd");
    const wbs = `${rolledByOriginal.filter((t) => t.parentId === null).length + 1}`;
    const newTask: TaskNode = {
      id,
      parentId: null,
      path: [id],
      depth: 0,
      wbsCode: wbs,
      name: "New phase",
      owner: resources[0]?.initials ?? "AK",
      status: "planned",
      priority: "medium",
      taskType: rootType.id,
      startDate: baseStart,
      endDate: baseEnd,
      progress: 0,
      color: rootType.color,
      resourceLoad: 30
    };
    addTask(newTask, undefined, project.id);
    selectTask(id);
    toast.notify("New task added", "success");
  };

  const onAddSubtask = (parent: TaskNode) => {
    const childType = workspace.taskTypes.find((type) => type.allowedParentTypeIds.includes(parent.taskType)) ?? taskTypeFor(workspace.taskTypes, "task");
    const id = newId();
    const siblings = project.tasks.filter((t) => t.parentId === parent.id);
    const wbs = `${parent.wbsCode}.${siblings.length + 1}`;
    const newTask: TaskNode = {
      id,
      parentId: parent.id,
      path: [...parent.path, id],
      depth: parent.depth + 1,
      wbsCode: wbs,
      name: "New subtask",
      owner: parent.owner,
      status: "planned",
      priority: "medium",
      taskType: childType.id,
      startDate: parent.startDate,
      endDate: parent.endDate,
      progress: 0,
      color: childType.color,
      resourceLoad: 30
    };
    addTask(newTask, parent.id, project.id);
    selectTask(id);
    toast.notify("Subtask added", "success");
  };

  return (
    <div className="planner-canvas">
      <div className="planner-toolbar">
        <button className="primary-button" onClick={onAddRoot}>
          <Plus size={14} /> Add task
        </button>
        <div className="zoom-control segmented" aria-label="Timeline zoom">
          {(["day", "week", "month", "quarter", "year"] as ZoomLevel[]).map((zoom) => (
            <button key={zoom} className={state.zoomLevel === zoom ? "active" : ""} onClick={() => setZoomLevel(zoom)}>
              {zoom.charAt(0).toUpperCase() + zoom.slice(1)}
            </button>
          ))}
        </div>
        <div className="zoom-control segmented" aria-label="Gantt scope">
          <button className={state.ganttScope === "active" ? "active" : ""} onClick={() => setGanttScope("active")}>This Gantt</button>
          <button className={state.ganttScope === "global" ? "active" : ""} onClick={() => setGanttScope("global")}>Global</button>
        </div>
        <label className="toolbar-field">
          <span>Type</span>
          <select value={state.taskTypeFilter} onChange={(event) => setTaskTypeFilter(event.target.value)}>
            <option value="all">All types</option>
            {workspace.taskTypes.map((type) => (
              <option key={type.id} value={type.id}>{type.pluralLabel}</option>
            ))}
          </select>
        </label>
        <div className="date-range-filter">
          <label>
            <span>From</span>
            <input type="date" value={state.dateRangeStart} onChange={(event) => setDateRange(event.target.value, state.dateRangeEnd)} />
          </label>
          <label>
            <span>To</span>
            <input type="date" value={state.dateRangeEnd} onChange={(event) => setDateRange(state.dateRangeStart, event.target.value)} />
          </label>
          {(state.dateRangeStart || state.dateRangeEnd) && (
            <button className="ghost-button compact" onClick={() => setDateRange("", "")}>Clear</button>
          )}
        </div>
      </div>

      <div className="planner-grid">
        <TaskGrid
          tasks={flatTasks}
          allTasks={displayGantt.tasks}
          taskTypes={workspace.taskTypes}
          collapsed={collapsedSet}
          selectedId={state.selectedTaskId}
          onSelect={(id) => selectTask(id)}
          onToggle={toggleCollapsed}
          onAddSubtask={onAddSubtask}
          onDelete={(id) => {
            if (window.confirm("Delete this task and all its subtasks?")) {
              deleteTask(id, taskGantt.get(id) ?? project.id);
              toast.notify("Task deleted", "info");
            }
          }}
          onIndent={(id) => indentTask(id, taskGantt.get(id) ?? project.id)}
          onOutdent={(id) => outdentTask(id, taskGantt.get(id) ?? project.id)}
        />

        <Timeline
          tasks={flatTasks}
          ticks={ticks}
          taskTypes={workspace.taskTypes}
          dependencies={displayGantt.dependencies}
          timelineStart={timelineBounds.start}
          pxPerDay={state.pxPerDay}
          width={timelineWidth}
          selectedId={state.selectedTaskId}
          onSelect={(id) => selectTask(id)}
          onUpdateDates={(id, startDate, endDate) =>
            updateTask(id, { startDate, endDate }, taskGantt.get(id) ?? project.id)
          }
        />
      </div>
    </div>
  );
}

interface TaskGridProps {
  tasks: TaskNode[];
  allTasks: TaskNode[];
  taskTypes: TaskTypeConfig[];
  collapsed: Set<string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onAddSubtask: (task: TaskNode) => void;
  onDelete: (id: string) => void;
  onIndent: (id: string) => void;
  onOutdent: (id: string) => void;
}

function TaskGrid({
  tasks,
  allTasks,
  taskTypes,
  collapsed,
  selectedId,
  onSelect,
  onToggle,
  onAddSubtask,
  onDelete,
  onIndent,
  onOutdent
}: TaskGridProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12
  });

  return (
    <div className="task-grid">
      <div className="task-grid-head">
        <span>#</span>
        <span>Task / Summary</span>
        <span>Owner</span>
        <span>Status</span>
        <span>%</span>
        <span>Delay</span>
        <span></span>
      </div>
      <div ref={parentRef} className="task-grid-scroll">
        {tasks.length === 0 ? (
          <div className="empty-pane">
            <strong>No tasks match</strong>
            <span>Adjust search/filter or add a new task.</span>
          </div>
        ) : (
          <div style={{ height: rowVirtualizer.getTotalSize(), position: "relative" }}>
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const task = tasks[virtualRow.index];
              const hasChildren = allTasks.some((candidate) => candidate.parentId === task.id);
              const isSelected = task.id === selectedId;
              const typeConfig = taskTypeFor(taskTypes, task.taskType);
              return (
                <div
                  key={task.id}
                  className={`task-row ${isSelected ? "selected" : ""} depth-${Math.min(task.depth, 4)}`}
                  style={{ transform: `translateY(${virtualRow.start}px)`, height: ROW_HEIGHT }}
                  onClick={() => onSelect(task.id)}
                >
                  <span className="row-num">{task.wbsCode}</span>
                  <span className="task-name" style={{ paddingLeft: task.depth * 18 }}>
                    {hasChildren ? (
                      <button
                        className="expander"
                        onClick={(event) => {
                          event.stopPropagation();
                          onToggle(task.id);
                        }}
                        aria-label={collapsed.has(task.id) ? "Expand" : "Collapse"}
                      >
                        {collapsed.has(task.id) ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                      </button>
                    ) : (
                      <span className="expander ghost" />
                    )}
                    <span
                      className={`task-symbol ${typeConfig.symbol}`}
                      style={{ color: typeConfig.color, borderColor: typeConfig.color, backgroundColor: `${typeConfig.color}1f` }}
                      title={typeConfig.label}
                    />
                    <strong>{task.name}</strong>
                  </span>
                  <span>
                    <span className="owner">{task.owner}</span>
                  </span>
                  <span>
                    <span className={`status ${task.rollupStatus ?? task.status}`}>
                      {statusLabel(task.rollupStatus ?? task.status)}
                    </span>
                  </span>
                  <span className="progress-text">{task.rollupProgress ?? task.progress}%</span>
                  <span className={`delay ${task.delayDays ? "late" : ""}`}>
                    {task.delayDays ? `+${task.delayDays}d` : "0d"}
                  </span>
                  <span className="row-actions">
                    <button
                      title="Outdent"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOutdent(task.id);
                      }}
                    >
                      ←
                    </button>
                    <button
                      title="Indent"
                      onClick={(event) => {
                        event.stopPropagation();
                        onIndent(task.id);
                      }}
                    >
                      →
                    </button>
                    <button
                      title="Add subtask"
                      onClick={(event) => {
                        event.stopPropagation();
                        onAddSubtask(task);
                      }}
                    >
                      <Plus size={11} />
                    </button>
                    <button
                      title="Delete"
                      className="danger"
                      onClick={(event) => {
                        event.stopPropagation();
                        onDelete(task.id);
                      }}
                    >
                      <Trash2 size={11} />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface TimelineProps {
  tasks: TaskNode[];
  ticks: TimelineTick[];
  taskTypes: TaskTypeConfig[];
  dependencies: { id: string; fromId: string; toId: string; type: string; lag: number }[];
  timelineStart: Date;
  pxPerDay: number;
  width: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onUpdateDates: (id: string, startDate: string, endDate: string) => void;
}

interface DragState {
  taskId: string;
  mode: "move" | "resize-start" | "resize-end";
  startX: number;
  origStart: string;
  origEnd: string;
}

function Timeline({
  tasks,
  ticks,
  taskTypes,
  dependencies,
  timelineStart,
  pxPerDay,
  width,
  selectedId,
  onSelect,
  onUpdateDates
}: TimelineProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [todayLeft, setTodayLeft] = useState(0);
  useEffect(() => {
    setTodayLeft(differenceInDays(new Date(), timelineStart) * pxPerDay);
  }, [timelineStart, pxPerDay]);

  const beginDrag = (event: React.PointerEvent, task: TaskNode, mode: DragState["mode"]) => {
    event.stopPropagation();
    event.preventDefault();
    (event.target as Element).setPointerCapture(event.pointerId);
    setDrag({
      taskId: task.id,
      mode,
      startX: event.clientX,
      origStart: task.startDate,
      origEnd: task.endDate
    });
  };

  const moveDrag = (event: React.PointerEvent) => {
    if (!drag) return;
    const deltaPx = event.clientX - drag.startX;
    const deltaDays = Math.round(deltaPx / pxPerDay);
    const newStart = format(addDays(parseISO(drag.origStart), drag.mode === "resize-end" ? 0 : deltaDays), "yyyy-MM-dd");
    const newEnd = format(addDays(parseISO(drag.origEnd), drag.mode === "resize-start" ? 0 : deltaDays), "yyyy-MM-dd");
    if (newStart > newEnd) return;
    onUpdateDates(drag.taskId, newStart, newEnd);
  };

  const endDrag = () => setDrag(null);

  return (
    <div className="timeline">
      <div className="timeline-header" style={{ width }}>
        <div className="month-row">
          {ticks.map((tick, index) => (
            <div key={`${tick.date.toISOString()}-${index}`} style={{ width: tick.widthDays * pxPerDay }}>
              {tick.topLabel}
            </div>
          ))}
        </div>
        <div className="week-row">
          {ticks.map((tick, index) => (
            <div key={`${tick.date.toISOString()}-${index}`} style={{ width: tick.widthDays * pxPerDay }}>
              {tick.bottomLabel}
            </div>
          ))}
        </div>
      </div>

      <div
        className="timeline-body"
        style={{ width, height: Math.max(tasks.length * ROW_HEIGHT, 240) }}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="grid-lines" aria-hidden>
          {ticks.map((tick, index) => (
            <span key={`${tick.date.toISOString()}-${index}`} style={{ left: differenceInDays(tick.date, timelineStart) * pxPerDay }} />
          ))}
        </div>
        <div className="today-line" style={{ left: todayLeft }}>
          <strong>Today</strong>
        </div>

        <svg className="dependency-layer" width={width} height={Math.max(tasks.length * ROW_HEIGHT, 240)}>
          {dependencies.map((dep) => {
            const fromIndex = tasks.findIndex((task) => task.id === dep.fromId);
            const toIndex = tasks.findIndex((task) => task.id === dep.toId);
            if (fromIndex < 0 || toIndex < 0) return null;
            const fromTask = tasks[fromIndex];
            const toTask = tasks[toIndex];
            const x1 = differenceInDays(parseISO(fromTask.rollupEndDate ?? fromTask.endDate), timelineStart) * pxPerDay + pxPerDay;
            const x2 = differenceInDays(parseISO(toTask.rollupStartDate ?? toTask.startDate), timelineStart) * pxPerDay;
            const y1 = fromIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
            const y2 = toIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
            const mid = Math.max(x1 + 16, (x1 + x2) / 2);
            return (
              <g key={dep.id}>
                <path d={`M ${x1} ${y1} H ${mid} V ${y2} H ${x2 - 6}`} className="dependency" />
                <polygon points={`${x2 - 6},${y2 - 4} ${x2},${y2} ${x2 - 6},${y2 + 4}`} className="dependency-arrow" />
              </g>
            );
          })}
        </svg>

        {tasks.map((task, index) => (
          <div
            key={task.id}
            className={`timeline-row ${selectedId === task.id ? "selected" : ""}`}
            onClick={() => onSelect(task.id)}
            style={{ top: index * ROW_HEIGHT, height: ROW_HEIGHT }}
          >
            <Bar
              task={task}
              taskTypes={taskTypes}
              timelineStart={timelineStart}
              pxPerDay={pxPerDay}
              onPointerDown={(event, mode) => beginDrag(event, task, mode)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

interface BarProps {
  task: TaskNode;
  taskTypes: TaskTypeConfig[];
  timelineStart: Date;
  pxPerDay: number;
  onPointerDown: (event: React.PointerEvent, mode: DragState["mode"]) => void;
}

function Bar({ task, taskTypes, timelineStart, pxPerDay, onPointerDown }: BarProps) {
  const start = parseISO(task.rollupStartDate ?? task.startDate);
  const end = parseISO(task.rollupEndDate ?? task.endDate);
  const left = differenceInDays(start, timelineStart) * pxPerDay;
  const widthDays = differenceInDays(end, start) + 1;
  const typeConfig = taskTypeFor(taskTypes, task.taskType);
  const isParent = Boolean(typeConfig.isContainer);
  const progress = task.rollupProgress ?? task.progress;
  const tooltip = `${task.name}\n${fmtDate(task.startDate)} → ${fmtDate(task.endDate)}\n${progress}% complete`;

  if (typeConfig.isMilestone || isSameDay(start, end)) {
    return (
      <span
        className={`milestone ${typeConfig.symbol}`}
        style={{ left, background: typeConfig.color }}
        title={tooltip}
        onPointerDown={(event) => onPointerDown(event, "move")}
      />
    );
  }

  const width = Math.max(28, widthDays * pxPerDay);

  return (
    <span
      className={`bar ${isParent ? "summary" : ""} ${task.rollupStatus ?? task.status}`}
      style={{ left, width, background: isParent ? undefined : typeConfig.color, borderColor: typeConfig.color, color: typeConfig.color }}
      title={tooltip}
      onPointerDown={(event) => onPointerDown(event, "move")}
    >
      <span
        className="bar-progress"
        style={{ width: `${progress}%`, background: isParent ? typeConfig.color : "rgba(255,255,255,0.34)" }}
      />
      {!isParent && <strong>{task.name}</strong>}
      <span
        className="bar-resize start"
        onPointerDown={(event) => onPointerDown(event, "resize-start")}
        aria-hidden
      />
      <span
        className="bar-resize end"
        onPointerDown={(event) => onPointerDown(event, "resize-end")}
        aria-hidden
      />
    </span>
  );
}
