"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import type { Project, Resource, TaskNode } from "@/lib/types";
import { useStore, useActions } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { fmtDate, statusLabel } from "@/lib/utils";

interface ListViewProps {
  project: Project;
  resources: Resource[];
}

type SortKey = "wbsCode" | "name" | "owner" | "status" | "priority" | "startDate" | "endDate" | "progress";

export function ListView({ project, resources }: ListViewProps) {
  const { state } = useStore();
  const { selectTask, deleteTask } = useActions();
  const toast = useToast();
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "wbsCode", dir: "asc" });

  const rows = useMemo(() => {
    const lower = state.searchText.trim().toLowerCase();
    return project.tasks
      .filter((task) => task.taskType === "task" || task.taskType === "milestone")
      .filter((task) => {
        if (!lower) return true;
        return `${task.name} ${task.owner} ${task.wbsCode}`.toLowerCase().includes(lower);
      });
  }, [project.tasks, state.searchText]);

  const sorted = useMemo(() => {
    const list = [...rows];
    list.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      const aStr = String(av ?? "");
      const bStr = String(bv ?? "");
      const compare =
        typeof av === "number" && typeof bv === "number" ? av - bv : aStr.localeCompare(bStr);
      return sort.dir === "asc" ? compare : -compare;
    });
    return list;
  }, [rows, sort]);

  const sortBy = (key: SortKey) => {
    setSort((current) =>
      current.key === key ? { key, dir: current.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }
    );
  };

  const onDelete = (task: TaskNode) => {
    if (!window.confirm(`Delete "${task.name}"?`)) return;
    deleteTask(task.id, project.id);
    toast.notify("Task deleted", "info");
  };

  const sortIndicator = (key: SortKey) =>
    sort.key !== key ? null : sort.dir === "asc" ? <ArrowUp size={11} /> : <ArrowDown size={11} />;

  return (
    <div className="list-view">
      <table className="list-table">
        <thead>
          <tr>
            <th className="sortable" onClick={() => sortBy("wbsCode")}>WBS {sortIndicator("wbsCode")}</th>
            <th className="sortable" onClick={() => sortBy("name")}>Task {sortIndicator("name")}</th>
            <th className="sortable" onClick={() => sortBy("owner")}>Owner {sortIndicator("owner")}</th>
            <th className="sortable" onClick={() => sortBy("status")}>Status {sortIndicator("status")}</th>
            <th className="sortable" onClick={() => sortBy("priority")}>Priority {sortIndicator("priority")}</th>
            <th className="sortable" onClick={() => sortBy("startDate")}>Start {sortIndicator("startDate")}</th>
            <th className="sortable" onClick={() => sortBy("endDate")}>Finish {sortIndicator("endDate")}</th>
            <th className="sortable" onClick={() => sortBy("progress")}>Progress {sortIndicator("progress")}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={9} className="list-empty">
                No matching tasks. Adjust filters or add one in the Gantt view.
              </td>
            </tr>
          ) : (
            sorted.map((task) => {
              const owner = resources.find((r) => r.initials === task.owner);
              return (
                <tr
                  key={task.id}
                  className={state.selectedTaskId === task.id ? "selected" : ""}
                  onClick={() => selectTask(task.id)}
                >
                  <td className="mono">{task.wbsCode}</td>
                  <td>
                    <span className="task-dot" style={{ background: task.color }} />
                    <strong>{task.name}</strong>
                    {task.taskType === "milestone" && <small className="ms-tag">Milestone</small>}
                  </td>
                  <td>
                    <span className="owner" style={{ background: owner?.color ?? "#cbd5e1", color: "white" }}>
                      {task.owner}
                    </span>
                  </td>
                  <td>
                    <span className={`status ${task.status}`}>{statusLabel(task.status)}</span>
                  </td>
                  <td>
                    <span className={`pri pri-${task.priority}`}>{task.priority}</span>
                  </td>
                  <td>{fmtDate(task.startDate, "MMM d, yyyy")}</td>
                  <td>{fmtDate(task.endDate, "MMM d, yyyy")}</td>
                  <td>
                    <div className="list-progress">
                      <div className="progress-track sm">
                        <span style={{ width: `${task.progress}%`, background: task.color }} />
                      </div>
                      <small>{task.progress}%</small>
                    </div>
                  </td>
                  <td className="row-actions">
                    <button
                      className="icon-button danger"
                      onClick={(event) => {
                        event.stopPropagation();
                        onDelete(task);
                      }}
                      aria-label={`Delete ${task.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
