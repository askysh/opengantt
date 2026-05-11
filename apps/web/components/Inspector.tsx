"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronDown, MoreVertical, Plus, Trash2, X } from "lucide-react";
import type { Project, Resource, Risk, TaskNode, TaskTypeConfig } from "@/lib/types";
import { useActions, useNewIds } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { durationDays, fmtDate, statusLabel, priorityLabel } from "@/lib/utils";

const swatches = [
  "#2563eb",
  "#5797f6",
  "#7c3aed",
  "#8b5cf6",
  "#0891b2",
  "#67c9d6",
  "#10b981",
  "#79c58a",
  "#f97316",
  "#ef4444",
  "#f59e0b",
  "#9aa0a6"
];

interface InspectorProps {
  task: TaskNode;
  project: Project;
  resources: Resource[];
  risks: Risk[];
  taskTypes?: TaskTypeConfig[];
  onClose: () => void;
}

type Tab = "details" | "subtasks" | "resources" | "risks";

export function Inspector({ task, project, resources, risks, taskTypes = [], onClose }: InspectorProps) {
  const { updateTask, deleteTask, addTask, selectTask, addRisk } = useActions();
  const newId = useNewIds();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("details");

  const subtasks = useMemo(() => project.tasks.filter((t) => t.parentId === task.id), [project, task.id]);
  const taskRisks = useMemo(() => risks.filter((r) => r.taskId === task.id), [risks, task.id]);
  const typeOptions = useMemo(() => {
    const parent = task.parentId ? project.tasks.find((candidate) => candidate.id === task.parentId) : null;
    return taskTypes.filter((type) =>
      parent ? type.allowedParentTypeIds.includes(parent.taskType) : type.allowedParentTypeIds.length === 0
    );
  }, [project.tasks, task.parentId, taskTypes]);
  const childType = useMemo(
    () => taskTypes.find((type) => type.allowedParentTypeIds.includes(task.taskType)) ?? taskTypes.find((type) => type.id === "task"),
    [task.taskType, taskTypes]
  );

  const update = (patch: Partial<TaskNode>) => updateTask(task.id, patch, project.id);

  const onDelete = () => {
    if (!window.confirm(`Delete "${task.name}" and all its subtasks?`)) return;
    deleteTask(task.id, project.id);
    selectTask(null);
    toast.notify("Task deleted", "info");
  };

  const onAddSubtask = () => {
    const id = newId();
    const wbs = `${task.wbsCode}.${subtasks.length + 1}`;
    const newTask: TaskNode = {
      id,
      parentId: task.id,
      path: [...task.path, id],
      depth: task.depth + 1,
      wbsCode: wbs,
      name: "New subtask",
      owner: task.owner,
      status: "planned",
      priority: "medium",
      taskType: childType?.id ?? "task",
      startDate: task.startDate,
      endDate: task.endDate,
      progress: 0,
      color: childType?.color ?? task.color,
      resourceLoad: 30
    };
    addTask(newTask, task.id, project.id);
    toast.notify("Subtask added", "success");
  };

  const onCreateRisk = () => {
    const id = `risk-${newId()}`;
    addRisk({
      id,
      ganttId: project.id,
      projectId: project.id,
      taskId: task.id,
      title: `Risk on ${task.name}`,
      severity: "medium",
      probability: "medium",
      status: "open",
      ownerId: resources[0]?.id ?? "r-ak",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    toast.notify("Risk added", "success");
  };

  return (
    <aside className="inspector">
      <div className="inspector-head">
        <div>
          <span>Task · {task.taskType}</span>
          <strong>{task.wbsCode}</strong>
          <input
            className="task-title-input"
            value={task.name}
            onChange={(event) => update({ name: event.target.value })}
          />
        </div>
        <button aria-label="More actions" className="icon-button">
          <MoreVertical size={15} />
        </button>
        <button aria-label="Close inspector" className="icon-button" onClick={onClose}>
          <X size={15} />
        </button>
      </div>

      <div className="tabs">
        <button className={tab === "details" ? "active" : ""} onClick={() => setTab("details")}>
          Details
        </button>
        <button className={tab === "subtasks" ? "active" : ""} onClick={() => setTab("subtasks")}>
          Subtasks <span>{subtasks.length}</span>
        </button>
        <button className={tab === "resources" ? "active" : ""} onClick={() => setTab("resources")}>
          Resources
        </button>
        <button className={tab === "risks" ? "active" : ""} onClick={() => setTab("risks")}>
          Risks <span>{taskRisks.length}</span>
        </button>
      </div>

      {tab === "details" && (
        <div className="inspector-scroll">
          <dl className="fields">
            <Field label="Status">
              <select
                className="select-input"
                value={task.status}
                onChange={(event) => update({ status: event.target.value as TaskNode["status"] })}
              >
                <option value="planned">Planned</option>
                <option value="in-progress">In Progress</option>
                <option value="at-risk">At Risk</option>
                <option value="blocked">Blocked</option>
                <option value="done">Done</option>
              </select>
            </Field>
            <Field label="Priority">
              <select
                className="select-input"
                value={task.priority}
                onChange={(event) => update({ priority: event.target.value as TaskNode["priority"] })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Field>
            <Field label="Owner">
              <select
                className="select-input"
                value={task.owner}
                onChange={(event) => update({ owner: event.target.value })}
              >
                {resources.map((resource) => (
                  <option key={resource.id} value={resource.initials}>
                    {resource.initials} · {resource.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Type">
              <select
                className="select-input"
                value={task.taskType}
                onChange={(event) => update({ taskType: event.target.value as TaskNode["taskType"] })}
              >
                {(typeOptions.length ? typeOptions : taskTypes).map((type) => (
                  <option key={type.id} value={type.id}>{type.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Progress">
              <div className="range-line">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={task.progress}
                  onChange={(event) => update({ progress: Number(event.target.value) })}
                />
                <strong>{task.progress}%</strong>
              </div>
            </Field>
            <Field label="Color">
              <div className="swatches">
                {swatches.map((color) => (
                  <button
                    key={color}
                    className={task.color === color ? "active" : ""}
                    style={{ background: color }}
                    onClick={() => update({ color })}
                    aria-label={`Use ${color}`}
                  />
                ))}
              </div>
            </Field>
            <Field label="Start">
              <input
                type="date"
                className="date-input"
                value={task.startDate}
                onChange={(event) => update({ startDate: event.target.value })}
              />
            </Field>
            <Field label="Finish">
              <input
                type="date"
                className="date-input"
                value={task.endDate}
                onChange={(event) => update({ endDate: event.target.value })}
              />
            </Field>
            <Field label="Actual start">
              <input
                type="date"
                className="date-input"
                value={task.actualStartDate ?? ""}
                onChange={(event) => update({ actualStartDate: event.target.value || undefined })}
              />
            </Field>
            <Field label="Actual finish">
              <input
                type="date"
                className="date-input"
                value={task.actualEndDate ?? ""}
                onChange={(event) => update({ actualEndDate: event.target.value || undefined })}
              />
            </Field>
            <Field label="Duration">
              <span>{durationDays(task.startDate, task.endDate)} days</span>
            </Field>
            <Field label="Resource load">
              <div className="range-line">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={task.resourceLoad}
                  onChange={(event) => update({ resourceLoad: Number(event.target.value) })}
                />
                <strong>{task.resourceLoad}%</strong>
              </div>
            </Field>
          </dl>

          <div className="inspector-summary">
            <div>
              <small>Status</small>
              <strong className={`status ${task.status}`}>{statusLabel(task.status)}</strong>
            </div>
            <div>
              <small>Priority</small>
              <strong>{priorityLabel(task.priority)}</strong>
            </div>
            <div>
              <small>Type</small>
              <strong>{task.taskType}</strong>
            </div>
            <div>
              <small>Updated</small>
              <strong>{fmtDate(project.updatedAt, "MMM d")}</strong>
            </div>
          </div>

          <div className="inspector-actions">
            <button className="ghost-button" onClick={onAddSubtask}>
              <Plus size={14} /> Add subtask
            </button>
            <button className="danger-button" onClick={onDelete}>
              <Trash2 size={14} /> Delete task
            </button>
          </div>
        </div>
      )}

      {tab === "subtasks" && (
        <div className="inspector-scroll">
          <div className="inspector-actions sticky">
            <button className="ghost-button" onClick={onAddSubtask}>
              <Plus size={14} /> Add subtask
            </button>
          </div>
          {subtasks.length === 0 ? (
            <div className="inline-empty">No subtasks yet. Break this down into smaller items.</div>
          ) : (
            <ul className="subtask-list">
              {subtasks.map((sub) => (
                <li key={sub.id}>
                  <button onClick={() => selectTask(sub.id)}>
                    <span className="dot" style={{ background: sub.color }} />
                    <strong>{sub.name}</strong>
                    <small>{fmtDate(sub.startDate, "MMM d")} – {fmtDate(sub.endDate, "MMM d")}</small>
                    <span className={`status ${sub.status}`}>{statusLabel(sub.status)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === "resources" && (
        <div className="inspector-scroll">
          <ul className="resource-list">
            {resources.map((resource) => {
              const isOwner = resource.initials === task.owner;
              return (
                <li key={resource.id}>
                  <button
                    className={isOwner ? "active" : ""}
                    onClick={() => update({ owner: resource.initials })}
                  >
                    <span className="resource-pill" style={{ background: resource.color }}>
                      {resource.initials}
                    </span>
                    <div>
                      <strong>{resource.name}</strong>
                      <small>{resource.role}</small>
                    </div>
                    {isOwner && <span className="status in-progress">Owner</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {tab === "risks" && (
        <div className="inspector-scroll">
          <div className="inspector-actions sticky">
            <button className="ghost-button" onClick={onCreateRisk}>
              <Plus size={14} /> New risk for this task
            </button>
          </div>
          {taskRisks.length === 0 ? (
            <div className="inline-empty">No risks linked to this task.</div>
          ) : (
            <ul className="risk-mini-list">
              {taskRisks.map((risk) => (
                <li key={risk.id} className={`risk-tile ${risk.severity}`}>
                  <strong>{risk.title}</strong>
                  <div>
                    <span className={`risk-pill ${risk.severity}`}>{risk.severity}</span>
                    <span className={`risk-pill prob-${risk.probability}`}>{risk.probability} prob</span>
                    <span className={`status ${risk.status === "closed" ? "done" : risk.status === "open" ? "at-risk" : "in-progress"}`}>
                      {risk.status}
                    </span>
                  </div>
                  {risk.mitigation && <p>{risk.mitigation}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
