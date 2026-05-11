"use client";

import { useMemo } from "react";
import { rollupTaskTree } from "@opengantt/core";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  TrendingUp,
  Users
} from "lucide-react";
import { differenceInDays, parseISO } from "date-fns";
import type { TaskNode } from "@/lib/types";
import { useStore } from "@/lib/store";
import { fmtDate } from "@/lib/utils";

export function ReportsView() {
  const { workspace } = useStore();

  const data = useMemo(() => {
    let totalTasks = 0;
    let doneTasks = 0;
    let atRiskTasks = 0;
    let blockedTasks = 0;
    let overdueTasks: { task: TaskNode; ganttName: string; ganttColor: string }[] = [];
    let totalProgress = 0;
    let progressCount = 0;
    const today = new Date();

    const ganttSummaries = workspace.gantts.map((project) => {
      const rolled = rollupTaskTree(project.tasks);
      const root = rolled.find((task) => task.parentId === null);
      const tasks = project.tasks.filter((t) => t.taskType === "task" || t.taskType === "milestone");
      totalTasks += tasks.length;
      for (const task of tasks) {
        if (task.status === "done") doneTasks += 1;
        if (task.status === "at-risk") atRiskTasks += 1;
        if (task.status === "blocked") blockedTasks += 1;
        if (task.status !== "done" && parseISO(task.endDate) < today) {
          overdueTasks.push({ task, ganttName: project.name, ganttColor: project.color });
        }
      }
      if (root) {
        totalProgress += root.rollupProgress ?? 0;
        progressCount += 1;
      }
      return { project, root, tasks };
    });

    overdueTasks = overdueTasks
      .sort((a, b) => parseISO(a.task.endDate).getTime() - parseISO(b.task.endDate).getTime())
      .slice(0, 8);

    const utilization = workspace.resources.map((resource) => {
      const owned = workspace.gantts.flatMap((project) =>
        project.tasks
          .filter((task) => task.owner === resource.initials && (task.taskType === "task" || task.taskType === "milestone"))
          .map((task) => ({ task, project }))
      );
      const load =
        owned.length === 0
          ? 0
          : owned.reduce((sum, item) => sum + item.task.resourceLoad, 0) / owned.length;
      return { resource, load, count: owned.length };
    });

    const portfolioProgress = progressCount === 0 ? 0 : Math.round(totalProgress / progressCount);
    const openRisks = workspace.risks.filter((r) => r.status === "open" || r.status === "monitoring").length;
    const criticalRisks = workspace.risks.filter((r) => r.severity === "critical" && r.status !== "closed" && r.status !== "mitigated").length;

    return {
      ganttSummaries,
      totalTasks,
      doneTasks,
      atRiskTasks,
      blockedTasks,
      overdueTasks,
      portfolioProgress,
      utilization,
      openRisks,
      criticalRisks
    };
  }, [workspace]);

  const lookahead = useMemo(() => {
    const today = new Date();
    const upcoming: { task: TaskNode; ganttName: string; daysOut: number }[] = [];
    for (const project of workspace.gantts) {
      for (const task of project.tasks) {
        if (task.status === "done") continue;
        const days = differenceInDays(parseISO(task.endDate), today);
        if (days >= 0 && days <= 21 && (task.taskType === "task" || task.taskType === "milestone")) {
          upcoming.push({ task, ganttName: project.name, daysOut: days });
        }
      }
    }
    return upcoming.sort((a, b) => a.daysOut - b.daysOut).slice(0, 8);
  }, [workspace]);

  return (
    <div className="page reports-page">
      <header className="page-head">
        <div>
          <h1>Portfolio Reports</h1>
          <p>Live aggregated metrics for {workspace.name}.</p>
        </div>
      </header>

      <section className="metric-grid">
        <Metric icon={<TrendingUp size={20} />} label="Average progress" value={`${data.portfolioProgress}%`} bar={data.portfolioProgress} note="duration-weighted" />
        <Metric icon={<CheckCircle2 size={20} />} label="Tasks complete" value={`${data.doneTasks} / ${data.totalTasks}`} note={`${Math.round(((data.doneTasks || 0) / Math.max(1, data.totalTasks)) * 100)}% done`} />
        <Metric icon={<AlertTriangle size={20} />} label="At-risk + blocked" value={`${data.atRiskTasks + data.blockedTasks}`} tone={data.atRiskTasks + data.blockedTasks > 0 ? "danger" : "neutral"} note={`${data.atRiskTasks} at risk · ${data.blockedTasks} blocked`} />
        <Metric icon={<CalendarClock size={20} />} label="Overdue tasks" value={`${data.overdueTasks.length}`} tone={data.overdueTasks.length > 0 ? "danger" : "neutral"} note="open & past due" />
        <Metric icon={<Clock3 size={20} />} label="Open risks" value={`${data.openRisks}`} note={`${data.criticalRisks} critical`} tone={data.criticalRisks > 0 ? "danger" : "neutral"} />
        <Metric icon={<Users size={20} />} label="Active resources" value={`${workspace.resources.length}`} note={`${workspace.gantts.length} Gantts`} />
      </section>

      <div className="report-row">
        <section className="report-block">
          <header>
            <h2>Gantt health</h2>
          </header>
          <table className="report-table">
            <thead>
              <tr>
                <th>Gantt</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Window</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              {data.ganttSummaries.map(({ project, root, tasks }) => {
                const owner = workspace.resources.find((r) => r.id === project.ownerId);
                const start = root?.rollupStartDate ?? tasks[0]?.startDate;
                const end = root?.rollupEndDate ?? tasks[0]?.endDate;
                return (
                  <tr key={project.id}>
                    <td>
                      <span className="project-tag" style={{ borderColor: project.color }}>
                        <span className="dot" style={{ background: project.color }} />
                        {project.name}
                      </span>
                    </td>
                    <td>
                      {owner && <span className="owner" style={{ background: owner.color, color: "white" }}>{owner.initials}</span>}
                    </td>
                    <td>
                      <span className={`status ${project.status}`}>{project.status.replace("-", " ")}</span>
                    </td>
                    <td>{start && end ? `${fmtDate(start, "MMM d")} → ${fmtDate(end, "MMM d")}` : "—"}</td>
                    <td>
                      <div className="list-progress">
                        <div className="progress-track sm">
                          <span style={{ width: `${root?.rollupProgress ?? 0}%`, background: project.color }} />
                        </div>
                        <small>{root?.rollupProgress ?? 0}%</small>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="report-block">
          <header>
            <h2>Resource utilization</h2>
          </header>
          <ul className="utilization-list">
            {data.utilization.map(({ resource, load, count }) => (
              <li key={resource.id}>
                <span className="resource-pill" style={{ background: resource.color }}>{resource.initials}</span>
                <div>
                  <strong>{resource.name}</strong>
                  <small>{count} active assignment{count === 1 ? "" : "s"}</small>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${Math.min(100, load)}%`, background: resource.color }} />
                </div>
                <strong className="util-pct">{Math.round(load)}%</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="report-row">
        <section className="report-block">
          <header><h2>Overdue tasks</h2></header>
          {data.overdueTasks.length === 0 ? (
            <div className="inline-empty">Nothing overdue. Nice work.</div>
          ) : (
            <ul className="lookahead-list">
              {data.overdueTasks.map(({ task, ganttName, ganttColor }) => (
                <li key={task.id}>
                  <span className="dot" style={{ background: ganttColor }} />
                  <strong>{task.name}</strong>
                  <small>{ganttName}</small>
                  <span className="status at-risk">due {fmtDate(task.endDate, "MMM d")}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="report-block">
          <header><h2>Next 21 days</h2></header>
          {lookahead.length === 0 ? (
            <div className="inline-empty">Quiet ahead — no tasks land in the next 3 weeks.</div>
          ) : (
            <ul className="lookahead-list">
              {lookahead.map(({ task, ganttName, daysOut }) => (
                <li key={task.id}>
                  <span className="dot" style={{ background: task.color }} />
                  <strong>{task.name}</strong>
                  <small>{ganttName}</small>
                  <span className="status in-progress">in {daysOut}d</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  note,
  bar,
  tone
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note?: string;
  bar?: number;
  tone?: "neutral" | "danger";
}) {
  return (
    <article className={`metric ${tone ?? ""}`}>
      <header>
        {icon}
        <span>{label}</span>
      </header>
      <strong>{value}</strong>
      {bar !== undefined && (
        <div className="progress-track sm">
          <span style={{ width: `${Math.min(100, bar)}%` }} />
        </div>
      )}
      {note && <small>{note}</small>}
    </article>
  );
}
