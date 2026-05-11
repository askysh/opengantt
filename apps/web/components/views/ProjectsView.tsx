"use client";

import { useMemo, useState } from "react";
import { rollupTaskTree } from "@opengantt/core";
import { AlertTriangle, ArrowRight, ChevronDown, Plus, Sparkles, Trash2 } from "lucide-react";
import { useStore, useActions, useNewIds } from "@/lib/store";
import { fmtDate, fmtDateRange } from "@/lib/utils";
import type { Project } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/Toast";

interface GanttSummary {
  project: Project;
  rolledRoot: ReturnType<typeof rollupTaskTree>[number] | undefined;
  taskCount: number;
  doneCount: number;
  riskCount: number;
  ownerInitials: string;
}

const GANTT_COLORS = ["#2563eb", "#7c3aed", "#0891b2", "#f97316", "#10b981", "#ef4444", "#f59e0b", "#14b8a6"];

export function ProjectsView() {
  const { workspace } = useStore();
  const { createProject, deleteProject, selectProject, setView, setPlannerView } = useActions();
  const newId = useNewIds();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftDescription, setDraftDescription] = useState("");

  const summaries: GanttSummary[] = useMemo(() => {
    return workspace.gantts.map((project) => {
      const rolled = rollupTaskTree(project.tasks);
      const root = rolled.find((task) => task.parentId === null);
      const taskCount = project.tasks.filter((t) => t.taskType === "task" || t.taskType === "milestone").length;
      const doneCount = project.tasks.filter((t) => t.status === "done").length;
      const riskCount = workspace.risks.filter((r) => r.ganttId === project.id && r.status !== "closed" && r.status !== "mitigated").length;
      const ownerInitials = workspace.resources.find((r) => r.id === project.ownerId)?.initials ?? "AK";
      return { project, rolledRoot: root, taskCount, doneCount, riskCount, ownerInitials };
    });
  }, [workspace]);

  const overall = useMemo(() => {
    if (summaries.length === 0) {
      return { progress: 0, atRisk: 0, active: 0, totalTasks: 0, doneTasks: 0 };
    }
    const totalProgress = summaries.reduce((sum, s) => sum + (s.rolledRoot?.rollupProgress ?? 0), 0);
    const atRisk = summaries.filter((s) => s.project.status === "at-risk" || s.project.status === "blocked").length;
    const active = summaries.filter((s) => s.project.status === "in-progress").length;
    const totalTasks = summaries.reduce((sum, s) => sum + s.taskCount, 0);
    const doneTasks = summaries.reduce((sum, s) => sum + s.doneCount, 0);
    return { progress: Math.round(totalProgress / summaries.length), atRisk, active, totalTasks, doneTasks };
  }, [summaries]);

  const submit = () => {
    if (!draftName.trim()) {
      toast.notify("Gantt name is required", "warning");
      return;
    }
    const id = `p-${newId()}`;
    const baseStart = new Date();
    const baseEnd = new Date();
    baseEnd.setDate(baseStart.getDate() + 28);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const rootId = newId();
    const rootType = workspace.taskTypes.find((type) => type.allowedParentTypeIds.length === 0) ?? workspace.taskTypes[0];
    createProject({
      id,
      name: draftName.trim(),
      description: draftDescription.trim() || "Newly created gantt.",
      ownerId: workspace.resources[0]?.id ?? "r-ak",
      status: "planned",
      color: GANTT_COLORS[workspace.gantts.length % GANTT_COLORS.length],
      tasks: [
        {
          id: rootId,
          parentId: null,
          path: [rootId],
          depth: 0,
          wbsCode: "1",
          name: draftName.trim(),
          owner: workspace.resources[0]?.initials ?? "AK",
          status: "planned",
          priority: "medium",
          taskType: rootType.id,
          startDate: fmt(baseStart),
          endDate: fmt(baseEnd),
          progress: 0,
          color: rootType.color,
          resourceLoad: 30
        }
      ],
      dependencies: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    setCreating(false);
    setDraftName("");
    setDraftDescription("");
    selectProject(id);
    setPlannerView("gantt");
    setView("planner");
    toast.notify("Gantt created", "success");
  };

  const onDelete = (project: Project) => {
    if (!window.confirm(`Delete "${project.name}"? This removes its tasks and linked risks.`)) return;
    deleteProject(project.id);
    toast.notify("Gantt deleted", "info");
  };

  return (
    <div className="page projects-page">
      <header className="page-head">
        <div>
          <h1>Gantts</h1>
          <p>Browse, open, or stand up new Gantts in {workspace.name}.</p>
        </div>
        <button className="primary-button" onClick={() => setCreating(true)}>
          <Plus size={15} />
          New Gantt
        </button>
      </header>

      <section className="overview-grid">
        <OverviewCard label="Active Gantts" value={`${overall.active}`} note={`${summaries.length - overall.active} in other states`} />
        <OverviewCard label="Average progress" value={`${overall.progress}%`} bar={overall.progress} note="across all Gantts" />
        <OverviewCard label="At-risk Gantts" value={`${overall.atRisk}`} tone={overall.atRisk > 0 ? "danger" : "neutral"} note="Includes blocked" />
        <OverviewCard label="Tasks complete" value={`${overall.doneTasks} / ${overall.totalTasks}`} note="Across portfolio" />
      </section>

      {creating && (
        <section className="create-card">
          <h2>
            <Sparkles size={16} />
            Create a new Gantt
          </h2>
          <div className="create-grid">
            <label>
              <span>Name</span>
              <input
                placeholder="Q3 Platform Hardening"
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                autoFocus
              />
            </label>
            <label>
              <span>Description</span>
              <input
                placeholder="One-line summary"
                value={draftDescription}
                onChange={(event) => setDraftDescription(event.target.value)}
              />
            </label>
          </div>
          <div className="create-actions">
            <button className="ghost-button" onClick={() => setCreating(false)}>
              Cancel
            </button>
            <button className="primary-button" onClick={submit}>
              Create Gantt
            </button>
          </div>
        </section>
      )}

      {summaries.length === 0 ? (
        <EmptyState
          icon={<Plus size={28} />}
          title="No Gantts yet"
          description="Stand up a Gantt to start planning tasks, dates, and dependencies."
          action={
            <button className="primary-button" onClick={() => setCreating(true)}>
              <Plus size={15} /> Create your first Gantt
            </button>
          }
        />
      ) : (
        <section className="project-grid">
          {summaries.map(({ project, rolledRoot, taskCount, doneCount, riskCount, ownerInitials }) => {
            const start = rolledRoot?.rollupStartDate ?? rolledRoot?.startDate ?? project.tasks[0]?.startDate;
            const end = rolledRoot?.rollupEndDate ?? rolledRoot?.endDate ?? project.tasks[0]?.endDate;
            const progress = rolledRoot?.rollupProgress ?? 0;

            return (
              <article key={project.id} className={`project-card status-${project.status}`}>
                <header>
                  <span className="project-stripe" style={{ background: project.color }} />
                  <div>
                    <strong>{project.name}</strong>
                    <span>{project.description}</span>
                  </div>
                  <button
                    className="icon-button danger"
                    aria-label={`Delete ${project.name}`}
                    onClick={() => onDelete(project)}
                  >
                    <Trash2 size={14} />
                  </button>
                </header>
                <dl>
                  <div>
                    <dt>Status</dt>
                    <dd>
                      <span className={`status ${project.status}`}>{project.status.replace("-", " ")}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>Owner</dt>
                    <dd>
                      <span className="owner">{ownerInitials}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>Window</dt>
                    <dd>{start && end ? fmtDateRange(start, end) : "—"}</dd>
                  </div>
                  <div>
                    <dt>Tasks</dt>
                    <dd>
                      {doneCount} / {taskCount} done
                    </dd>
                  </div>
                  {riskCount > 0 && (
                    <div>
                      <dt>Risks</dt>
                      <dd className="risk-count">
                        <AlertTriangle size={13} /> {riskCount} open
                      </dd>
                    </div>
                  )}
                </dl>
                <div className="progress-row">
                  <div className="progress-track">
                    <span style={{ width: `${progress}%`, background: project.color }} />
                  </div>
                  <strong>{progress}%</strong>
                </div>
                <footer>
                  <span>Updated {fmtDate(project.updatedAt, "MMM d")}</span>
                  <button
                    className="open-button"
                    onClick={() => {
                      selectProject(project.id);
                      setPlannerView("gantt");
                      setView("planner");
                    }}
                  >
                    Open planner <ArrowRight size={13} />
                  </button>
                </footer>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

function OverviewCard({
  label,
  value,
  note,
  tone,
  bar
}: {
  label: string;
  value: string;
  note?: string;
  tone?: "neutral" | "danger";
  bar?: number;
}) {
  return (
    <article className={`overview-card ${tone ?? ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {bar !== undefined && (
        <div className="progress-track sm">
          <span style={{ width: `${bar}%` }} />
        </div>
      )}
      {note && <small>{note}</small>}
    </article>
  );
}
