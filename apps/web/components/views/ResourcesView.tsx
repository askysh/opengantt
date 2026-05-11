"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, UserPlus } from "lucide-react";
import type { Resource, TaskNode } from "@/lib/types";
import { useStore, useActions, useNewIds } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { fmtDate, statusLabel } from "@/lib/utils";
import { EmptyState } from "@/components/EmptyState";

const COLORS = ["#2563eb", "#7c3aed", "#0891b2", "#10b981", "#f97316", "#ef4444", "#f59e0b", "#5797f6"];

export function ResourcesView() {
  const { workspace, state } = useStore();
  const { addResource, updateResource, deleteResource, selectTask, selectProject, setView, setPlannerView } = useActions();
  const newId = useNewIds();
  const toast = useToast();

  const [creating, setCreating] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftRole, setDraftRole] = useState("");
  const [draftInitials, setDraftInitials] = useState("");

  const tasksByOwner = useMemo(() => {
    const map = new Map<string, { gantt: { id: string; name: string; color: string }; task: TaskNode }[]>();
    for (const project of workspace.gantts) {
      for (const task of project.tasks) {
        if (task.taskType !== "task" && task.taskType !== "milestone") continue;
        const list = map.get(task.owner) ?? [];
        list.push({ gantt: { id: project.id, name: project.name, color: project.color }, task });
        map.set(task.owner, list);
      }
    }
    return map;
  }, [workspace.gantts]);

  const lower = state.searchText.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!lower) return workspace.resources;
    return workspace.resources.filter((resource) =>
      `${resource.name} ${resource.role} ${resource.initials} ${resource.email ?? ""}`.toLowerCase().includes(lower)
    );
  }, [workspace.resources, lower]);

  const submit = () => {
    const name = draftName.trim();
    const role = draftRole.trim();
    const initials = draftInitials.trim().toUpperCase().slice(0, 3);
    if (!name || !initials) {
      toast.notify("Name and initials are required", "warning");
      return;
    }
    addResource({
      id: `r-${newId()}`,
      name,
      role: role || "Contributor",
      initials,
      color: COLORS[workspace.resources.length % COLORS.length],
      capacityHours: 40
    });
    setCreating(false);
    setDraftName("");
    setDraftRole("");
    setDraftInitials("");
    toast.notify("Resource added", "success");
  };

  const onDelete = (resource: Resource) => {
    if (!window.confirm(`Remove ${resource.name}? Tasks will keep their owner initials.`)) return;
    deleteResource(resource.id);
    toast.notify("Resource removed", "info");
  };

  return (
    <div className="page resources-page">
      <header className="page-head">
        <div>
          <h1>Resources</h1>
          <p>Workspace members, their workload, and active assignments.</p>
        </div>
        <button className="primary-button" onClick={() => setCreating(true)}>
          <UserPlus size={15} /> Add resource
        </button>
      </header>

      {creating && (
        <section className="create-card">
          <h2>Add resource</h2>
          <div className="create-grid">
            <label>
              <span>Name</span>
              <input value={draftName} onChange={(event) => setDraftName(event.target.value)} placeholder="Avery Lopez" autoFocus />
            </label>
            <label>
              <span>Initials</span>
              <input value={draftInitials} onChange={(event) => setDraftInitials(event.target.value.toUpperCase())} placeholder="AL" maxLength={3} />
            </label>
            <label>
              <span>Role</span>
              <input value={draftRole} onChange={(event) => setDraftRole(event.target.value)} placeholder="Senior Engineer" />
            </label>
          </div>
          <div className="create-actions">
            <button className="ghost-button" onClick={() => setCreating(false)}>Cancel</button>
            <button className="primary-button" onClick={submit}>Add resource</button>
          </div>
        </section>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<UserPlus size={26} />}
          title="No resources match"
          description="Add a workspace member or change the search."
          action={<button className="primary-button" onClick={() => setCreating(true)}><Plus size={14} /> Add resource</button>}
        />
      ) : (
        <section className="resource-grid">
          {filtered.map((resource) => {
            const tasks = tasksByOwner.get(resource.initials) ?? [];
            const completed = tasks.filter((t) => t.task.status === "done").length;
            const inflight = tasks.filter((t) => t.task.status === "in-progress").length;
            const atRisk = tasks.filter((t) => t.task.status === "at-risk" || t.task.status === "blocked").length;
            const load = Math.min(100, tasks.reduce((sum, t) => sum + t.task.resourceLoad, 0) / Math.max(1, tasks.length));

            return (
              <article key={resource.id} className="resource-card">
                <header>
                  <span className="resource-pill" style={{ background: resource.color }}>{resource.initials}</span>
                  <div>
                    <strong>{resource.name}</strong>
                    <span>{resource.role}</span>
                    {resource.email && <small>{resource.email}</small>}
                  </div>
                  <div className="resource-actions">
                    <input
                      className="capacity-input"
                      type="number"
                      min={0}
                      max={80}
                      value={resource.capacityHours}
                      onChange={(event) => updateResource(resource.id, { capacityHours: Number(event.target.value) })}
                    />
                    <small>h/w</small>
                    <button className="icon-button danger" onClick={() => onDelete(resource)} aria-label={`Remove ${resource.name}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </header>

                <div className="resource-stats">
                  <div>
                    <small>Active</small>
                    <strong>{inflight}</strong>
                  </div>
                  <div>
                    <small>Risk</small>
                    <strong className={atRisk ? "danger" : ""}>{atRisk}</strong>
                  </div>
                  <div>
                    <small>Done</small>
                    <strong>{completed}</strong>
                  </div>
                  <div>
                    <small>Avg load</small>
                    <strong>{Math.round(load)}%</strong>
                  </div>
                </div>

                <div className="progress-track">
                  <span style={{ width: `${load}%`, background: resource.color }} />
                </div>

                <div className="resource-tasks">
                  {tasks.length === 0 ? (
                    <div className="inline-empty">No tasks assigned yet.</div>
                  ) : (
                    tasks.slice(0, 5).map(({ gantt, task }) => (
                      <button
                        key={task.id}
                        className="resource-task"
                        onClick={() => {
                          selectProject(gantt.id);
                          selectTask(task.id);
                          setView("planner");
                          setPlannerView("gantt");
                        }}
                      >
                        <span className="dot" style={{ background: gantt.color }} />
                        <strong>{task.name}</strong>
                        <small>{gantt.name}</small>
                        <span className={`status ${task.status}`}>{statusLabel(task.status)}</span>
                        <small>{fmtDate(task.endDate, "MMM d")}</small>
                      </button>
                    ))
                  )}
                  {tasks.length > 5 && <small className="more-link">+{tasks.length - 5} more assignments</small>}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
