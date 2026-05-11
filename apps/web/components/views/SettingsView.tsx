"use client";

import { useMemo, useState } from "react";
import { Database, Github, Plus, Sheet, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import { useStore, useActions } from "@/lib/store";
import { useToast } from "@/components/Toast";
import type { TaskSymbol } from "@/lib/types";

const PALETTES = [
  ["#2563eb", "#7c3aed", "#0891b2", "#10b981", "#f97316", "#ef4444"],
  ["#0ea5e9", "#6366f1", "#14b8a6", "#84cc16", "#f59e0b", "#fb7185"],
  ["#1f2937", "#475569", "#64748b", "#94a3b8", "#d4d4d4", "#9ca3af"],
  ["#a78bfa", "#f472b6", "#fbbf24", "#34d399", "#60a5fa", "#fb923c"]
];

const SYMBOLS: TaskSymbol[] = ["circle", "diamond", "square", "triangle", "hexagon", "flag", "bracket"];

export function SettingsView() {
  const { workspace, state } = useStore();
  const { resetData, setThemeMode, updateProject, addTaskType, updateTaskType, deleteTaskType } = useActions();
  const toast = useToast();
  const [draftLabel, setDraftLabel] = useState("");

  const stats = useMemo(() => {
    const tasks = workspace.gantts.reduce((sum, project) => sum + project.tasks.length, 0);
    const dependencies = workspace.gantts.reduce((sum, project) => sum + project.dependencies.length, 0);
    return { tasks, dependencies };
  }, [workspace.gantts]);

  const onApplyPalette = (palette: string[]) => {
    workspace.gantts.forEach((project, index) => {
      updateProject(project.id, { color: palette[index % palette.length] });
    });
    toast.notify("Palette applied to Gantts", "success");
  };

  const onReset = () => {
    if (!window.confirm("Reset all data to seed defaults? This wipes locally saved tasks.")) return;
    resetData();
    toast.notify("Workspace reset to seed", "info");
  };

  const addConfiguredType = () => {
    const label = draftLabel.trim();
    if (!label) {
      toast.notify("Task type name is required", "warning");
      return;
    }
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!id || workspace.taskTypes.some((type) => type.id === id)) {
      toast.notify("Task type key must be unique", "warning");
      return;
    }
    const symbol = SYMBOLS.find((candidate) => !workspace.taskTypes.some((type) => type.symbol === candidate));
    if (!symbol) {
      toast.notify("Every configured symbol is already in use", "warning");
      return;
    }
    addTaskType({
      id,
      label,
      pluralLabel: `${label}s`,
      symbol,
      color: PALETTES.flat()[workspace.taskTypes.length % PALETTES.flat().length],
      allowedParentTypeIds: workspace.taskTypes.map((type) => type.id)
    });
    setDraftLabel("");
    toast.notify("Task type added", "success");
  };

  return (
    <div className="page settings-page">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Workspace defaults, sync, and data lifecycle.</p>
        </div>
      </header>

      <section className="settings-grid">
        <article className="settings-card">
          <header>
            <h2>Theme</h2>
            <p>Switch between light and dark. Applies instantly across the workspace.</p>
          </header>
          <div className="theme-toggle">
            <button
              className={state.themeMode === "light" ? "active" : ""}
              onClick={() => setThemeMode("light")}
            >
              Light
            </button>
            <button
              className={state.themeMode === "dark" ? "active" : ""}
              onClick={() => setThemeMode("dark")}
            >
              Dark
            </button>
          </div>
        </article>

        <article className="settings-card">
          <header>
            <h2>Gantt palettes</h2>
            <p>Quickly recolor every Gantt. Bar visuals come from configurable task types.</p>
          </header>
          <div className="palette-list">
            {PALETTES.map((palette, index) => (
              <button key={index} className="palette" onClick={() => onApplyPalette(palette)}>
                {palette.map((color) => (
                  <span key={color} style={{ background: color }} />
                ))}
              </button>
            ))}
          </div>
        </article>

        <article className="settings-card wide">
          <header>
            <h2>Gantt task types</h2>
            <p>Configure nomenclature, symbols, colors, and allowed parent-child relationships.</p>
          </header>
          <div className="type-create-row">
            <input
              value={draftLabel}
              onChange={(event) => setDraftLabel(event.target.value)}
              placeholder="Program Task"
            />
            <button className="primary-button" onClick={addConfiguredType}>
              <Plus size={14} /> Add type
            </button>
          </div>
          <div className="task-type-config-list">
            {workspace.taskTypes.map((type) => (
              <div key={type.id} className="task-type-config-row">
                <span
                  className={`task-symbol ${type.symbol}`}
                  style={{ color: type.color, borderColor: type.color, backgroundColor: `${type.color}1f` }}
                />
                <input
                  value={type.label}
                  onChange={(event) => updateTaskType(type.id, { label: event.target.value })}
                  aria-label={`${type.label} label`}
                />
                <select
                  value={type.symbol}
                  onChange={(event) => {
                    const symbol = event.target.value as TaskSymbol;
                    if (workspace.taskTypes.some((candidate) => candidate.id !== type.id && candidate.symbol === symbol)) {
                      toast.notify("Each task type must use a unique symbol", "warning");
                      return;
                    }
                    updateTaskType(type.id, { symbol });
                  }}
                >
                  {SYMBOLS.map((symbol) => (
                    <option
                      key={symbol}
                      value={symbol}
                      disabled={workspace.taskTypes.some((candidate) => candidate.id !== type.id && candidate.symbol === symbol)}
                    >
                      {symbol}
                    </option>
                  ))}
                </select>
                <input
                  type="color"
                  value={type.color}
                  onChange={(event) => updateTaskType(type.id, { color: event.target.value })}
                  aria-label={`${type.label} color`}
                />
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(type.isContainer)}
                    onChange={(event) => updateTaskType(type.id, { isContainer: event.target.checked })}
                  />
                  Container
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(type.isMilestone)}
                    onChange={(event) => updateTaskType(type.id, { isMilestone: event.target.checked })}
                  />
                  Milestone
                </label>
                <select
                  multiple
                  value={type.allowedParentTypeIds}
                  onChange={(event) =>
                    updateTaskType(type.id, {
                      allowedParentTypeIds: Array.from(event.currentTarget.selectedOptions).map((option) => option.value)
                    })
                  }
                  aria-label={`${type.label} allowed parents`}
                >
                  {workspace.taskTypes.filter((candidate) => candidate.id !== type.id).map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>{candidate.label}</option>
                  ))}
                </select>
                <button
                  className="icon-button danger"
                  disabled={workspace.taskTypes.length <= 1}
                  onClick={() => {
                    const fallback = workspace.taskTypes.find((candidate) => candidate.id !== type.id);
                    if (!fallback) return;
                    deleteTaskType(type.id, fallback.id);
                    toast.notify("Task type removed and existing tasks moved to fallback type", "info");
                  }}
                  aria-label={`Delete ${type.label}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </article>

        <article className="settings-card">
          <header>
            <h2>Data</h2>
            <p>{workspace.gantts.length} Gantts · {stats.tasks} tasks · {stats.dependencies} dependencies. Saved locally to your browser.</p>
          </header>
          <div className="settings-actions">
            <button
              className="ghost-button"
              onClick={() => {
                const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `${workspace.name.toLowerCase().replace(/\s+/g, "-")}.json`;
                link.click();
                URL.revokeObjectURL(url);
                toast.notify("Workspace exported", "success");
              }}
            >
              Export JSON
            </button>
            <button className="danger-button" onClick={onReset}>
              <TriangleAlert size={14} /> Reset to seed
            </button>
          </div>
        </article>

        <article className="settings-card">
          <header>
            <h2>Integrations</h2>
            <p>Sheets sync and Postgres persistence are scaffolded. Live wiring is next.</p>
          </header>
          <ul className="integration-list">
            <li>
              <Sheet size={18} className="green" />
              <div>
                <strong>Google Sheets</strong>
                <small>Two-way sync · OAuth queued</small>
              </div>
              <span className="status planned">Queued</span>
            </li>
            <li>
              <Database size={18} className="indigo" />
              <div>
                <strong>Postgres</strong>
                <small>Drizzle schema in <code>packages/db</code></small>
              </div>
              <span className="status planned">Queued</span>
            </li>
            <li>
              <Sparkles size={18} className="violet" />
              <div>
                <strong>AI assist</strong>
                <small>Deferred — focus is data correctness first</small>
              </div>
              <span className="status planned">Deferred</span>
            </li>
            <li>
              <Github size={18} />
              <div>
                <strong>License</strong>
                <small>TBD before public release</small>
              </div>
              <span className="status planned">TBD</span>
            </li>
          </ul>
        </article>
      </section>
    </div>
  );
}
