"use client";

import { useMemo } from "react";
import { CalendarDays, Plus } from "lucide-react";
import type { Project, Resource, TaskNode, TaskStatus } from "@/lib/types";
import { useStore, useActions, useNewIds } from "@/lib/store";
import { fmtDate } from "@/lib/utils";
import { useToast } from "@/components/Toast";

interface BoardViewProps {
  project: Project;
  resources: Resource[];
}

const COLUMNS: { key: TaskStatus; label: string }[] = [
  { key: "planned", label: "Planned" },
  { key: "in-progress", label: "In Progress" },
  { key: "at-risk", label: "At Risk" },
  { key: "blocked", label: "Blocked" },
  { key: "done", label: "Done" }
];

export function BoardView({ project, resources }: BoardViewProps) {
  const { state } = useStore();
  const { selectTask, updateTask, addTask } = useActions();
  const newId = useNewIds();
  const toast = useToast();

  const cards = useMemo(() => {
    const lower = state.searchText.trim().toLowerCase();
    return project.tasks.filter((task) => {
      if (task.taskType !== "task" && task.taskType !== "milestone") return false;
      if (!lower) return true;
      return `${task.name} ${task.owner}`.toLowerCase().includes(lower);
    });
  }, [project.tasks, state.searchText]);

  const grouped = useMemo(() => {
    const map = new Map<TaskStatus, TaskNode[]>();
    for (const column of COLUMNS) map.set(column.key, []);
    for (const task of cards) {
      const list = map.get(task.status) ?? [];
      list.push(task);
      map.set(task.status, list);
    }
    return map;
  }, [cards]);

  const onDrop = (event: React.DragEvent, status: TaskStatus) => {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain");
    if (id) {
      updateTask(id, { status }, project.id);
      toast.notify(`Moved to ${status.replace("-", " ")}`, "info");
    }
  };

  const onAddCard = (status: TaskStatus) => {
    const id = newId();
    const today = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const due = new Date(today);
    due.setDate(today.getDate() + 7);
    const taskCount = project.tasks.length;
    addTask(
      {
        id,
        parentId: null,
        path: [id],
        depth: 0,
        wbsCode: `${taskCount + 1}`,
        name: "New card",
        owner: resources[0]?.initials ?? "AK",
        status,
        priority: "medium",
        taskType: "task",
        startDate: fmt(today),
        endDate: fmt(due),
        progress: 0,
        color: project.color,
        resourceLoad: 30
      },
      undefined,
      project.id
    );
    selectTask(id);
    toast.notify("Card added", "success");
  };

  return (
    <div className="board">
      {COLUMNS.map((column) => {
        const items = grouped.get(column.key) ?? [];
        return (
          <section
            key={column.key}
            className={`board-column status-${column.key}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => onDrop(event, column.key)}
          >
            <header>
              <span className={`status ${column.key}`}>{column.label}</span>
              <small>{items.length}</small>
              <button
                className="icon-button ghost"
                aria-label={`Add to ${column.label}`}
                onClick={() => onAddCard(column.key)}
              >
                <Plus size={14} />
              </button>
            </header>

            <div className="board-cards">
              {items.length === 0 && <div className="board-empty">No cards</div>}
              {items.map((task) => {
                const isSelected = task.id === state.selectedTaskId;
                return (
                  <article
                    key={task.id}
                    className={`board-card ${isSelected ? "selected" : ""}`}
                    style={{ borderLeftColor: task.color }}
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData("text/plain", task.id)}
                    onClick={() => selectTask(task.id)}
                  >
                    <strong>{task.name}</strong>
                    <div className="board-meta">
                      <span className="owner" style={{ background: task.color, color: "white" }}>
                        {task.owner}
                      </span>
                      <span className={`pri pri-${task.priority}`}>{task.priority}</span>
                    </div>
                    <div className="board-foot">
                      <span>
                        <CalendarDays size={11} /> {fmtDate(task.endDate, "MMM d")}
                      </span>
                      <small>{task.progress}%</small>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
