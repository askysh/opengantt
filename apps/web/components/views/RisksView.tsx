"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import type { Risk, RiskProbability, RiskSeverity, RiskStatus } from "@/lib/types";
import { useStore, useActions, useNewIds } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { fmtDate } from "@/lib/utils";
import { EmptyState } from "@/components/EmptyState";

const SEVERITIES: RiskSeverity[] = ["low", "medium", "high", "critical"];
const PROBABILITIES: RiskProbability[] = ["low", "medium", "high"];
const STATUSES: RiskStatus[] = ["open", "monitoring", "mitigated", "closed"];

export function RisksView() {
  const { workspace, state } = useStore();
  const { addRisk, updateRisk, deleteRisk, selectTask, selectProject, setView, setPlannerView } = useActions();
  const newId = useNewIds();
  const toast = useToast();

  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({
    title: "",
    ganttId: workspace.gantts[0]?.id ?? "",
    severity: "medium" as RiskSeverity,
    probability: "medium" as RiskProbability,
    ownerId: workspace.resources[0]?.id ?? "",
    mitigation: ""
  });

  const lower = state.searchText.trim().toLowerCase();
  const filtered = useMemo(() => {
    return workspace.risks
      .filter((risk) => {
        if (!lower) return true;
        const project = workspace.gantts.find((p) => p.id === risk.ganttId);
        return `${risk.title} ${risk.mitigation ?? ""} ${project?.name ?? ""}`.toLowerCase().includes(lower);
      })
      .sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
  }, [workspace.risks, workspace.gantts, lower]);

  const summary = useMemo(() => {
    const open = workspace.risks.filter((r) => r.status === "open").length;
    const monitoring = workspace.risks.filter((r) => r.status === "monitoring").length;
    const critical = workspace.risks.filter((r) => r.severity === "critical" && r.status !== "closed").length;
    return { open, monitoring, critical, total: workspace.risks.length };
  }, [workspace.risks]);

  const submit = () => {
    if (!draft.title.trim() || !draft.ganttId) {
      toast.notify("Title and Gantt are required", "warning");
      return;
    }
    const id = `risk-${newId()}`;
    addRisk({
      id,
      ganttId: draft.ganttId,
      projectId: draft.ganttId,
      title: draft.title.trim(),
      severity: draft.severity,
      probability: draft.probability,
      status: "open",
      ownerId: draft.ownerId,
      mitigation: draft.mitigation.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    setCreating(false);
    setDraft({ ...draft, title: "", mitigation: "" });
    toast.notify("Risk logged", "success");
  };

  const onDelete = (risk: Risk) => {
    if (!window.confirm("Delete this risk?")) return;
    deleteRisk(risk.id);
    toast.notify("Risk removed", "info");
  };

  return (
    <div className="page risks-page">
      <header className="page-head">
        <div>
          <h1>Risks</h1>
          <p>Track and mitigate threats across the portfolio.</p>
        </div>
        <button className="primary-button" onClick={() => setCreating(true)}>
          <Plus size={15} /> Log risk
        </button>
      </header>

      <section className="overview-grid four">
        <OverviewCard label="Total risks" value={`${summary.total}`} />
        <OverviewCard label="Open" value={`${summary.open}`} tone={summary.open > 0 ? "danger" : "neutral"} />
        <OverviewCard label="Monitoring" value={`${summary.monitoring}`} />
        <OverviewCard label="Critical (live)" value={`${summary.critical}`} tone={summary.critical > 0 ? "danger" : "neutral"} />
      </section>

      {creating && (
        <section className="create-card">
          <h2>Log a new risk</h2>
          <div className="create-grid risks">
            <label>
              <span>Title</span>
              <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="What could go wrong?" autoFocus />
            </label>
            <label>
              <span>Gantt</span>
              <select value={draft.ganttId} onChange={(event) => setDraft({ ...draft, ganttId: event.target.value })}>
                {workspace.gantts.map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Severity</span>
              <select value={draft.severity} onChange={(event) => setDraft({ ...draft, severity: event.target.value as RiskSeverity })}>
                {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label>
              <span>Probability</span>
              <select value={draft.probability} onChange={(event) => setDraft({ ...draft, probability: event.target.value as RiskProbability })}>
                {PROBABILITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            <label>
              <span>Owner</span>
              <select value={draft.ownerId} onChange={(event) => setDraft({ ...draft, ownerId: event.target.value })}>
                {workspace.resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </label>
            <label className="full">
              <span>Mitigation</span>
              <input value={draft.mitigation} onChange={(event) => setDraft({ ...draft, mitigation: event.target.value })} placeholder="What's the plan?" />
            </label>
          </div>
          <div className="create-actions">
            <button className="ghost-button" onClick={() => setCreating(false)}>Cancel</button>
            <button className="primary-button" onClick={submit}>Save risk</button>
          </div>
        </section>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle size={26} />}
          title="No risks logged"
          description="Track threats early to reduce surprise. Log your first risk."
          action={<button className="primary-button" onClick={() => setCreating(true)}><Plus size={14} /> Log risk</button>}
        />
      ) : (
        <table className="risks-table">
          <thead>
            <tr>
              <th>Severity</th>
              <th>Risk</th>
              <th>Gantt</th>
              <th>Probability</th>
              <th>Status</th>
              <th>Owner</th>
              <th>Updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((risk) => {
              const project = workspace.gantts.find((p) => p.id === risk.ganttId);
              const owner = workspace.resources.find((r) => r.id === risk.ownerId);
              return (
                <tr key={risk.id} className={`severity-${risk.severity}`}>
                  <td>
                    <select
                      className={`risk-pill ${risk.severity}`}
                      value={risk.severity}
                      onChange={(event) => updateRisk(risk.id, { severity: event.target.value as RiskSeverity })}
                    >
                      {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>
                    <strong>{risk.title}</strong>
                    {risk.mitigation && <p className="risk-mitigation">{risk.mitigation}</p>}
                    {risk.taskId && project && (
                      <button
                        className="link-button"
                        onClick={() => {
                          selectProject(project.id);
                          selectTask(risk.taskId ?? null);
                          setView("planner");
                          setPlannerView("gantt");
                        }}
                      >
                        Linked task →
                      </button>
                    )}
                  </td>
                  <td>
                    <span className="project-tag" style={{ borderColor: project?.color }}>
                      <span className="dot" style={{ background: project?.color }} />
                      {project?.name ?? "—"}
                    </span>
                  </td>
                  <td>
                    <select
                      className={`risk-pill prob-${risk.probability}`}
                      value={risk.probability}
                      onChange={(event) => updateRisk(risk.id, { probability: event.target.value as RiskProbability })}
                    >
                      {PROBABILITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </td>
                  <td>
                    <select
                      className="select-input compact"
                      value={risk.status}
                      onChange={(event) => updateRisk(risk.id, { status: event.target.value as RiskStatus })}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>
                    {owner ? (
                      <span className="owner" style={{ background: owner.color, color: "white" }}>{owner.initials}</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td><small>{fmtDate(risk.updatedAt, "MMM d")}</small></td>
                  <td>
                    <button className="icon-button danger" onClick={() => onDelete(risk)} aria-label="Delete risk">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

function OverviewCard({ label, value, tone }: { label: string; value: string; tone?: "neutral" | "danger" }) {
  return (
    <article className={`overview-card ${tone ?? ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function severityRank(severity: RiskSeverity) {
  switch (severity) {
    case "critical":
      return 4;
    case "high":
      return 3;
    case "medium":
      return 2;
    default:
      return 1;
  }
}
