"use client";

import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Calendar,
  ChevronDown,
  KanbanSquare,
  LayoutGrid,
  ListChecks,
  Settings,
  Users
} from "lucide-react";
import { useStore, useActions } from "@/lib/store";
import type { MainView } from "@/lib/types";

const main: Array<[MainView, string, typeof Briefcase]> = [
  ["projects", "Gantts", LayoutGrid],
  ["planner", "Planner", KanbanSquare],
  ["resources", "Resources", Users],
  ["risks", "Risks", AlertTriangle],
  ["reports", "Reports", BarChart3],
  ["settings", "Settings", Settings]
];

export function SidebarNav() {
  const { state, workspace } = useStore();
  const { setView, selectProject } = useActions();

  return (
    <aside className="sidebar">
      <div className="workspace-card">
        <div className="workspace-pill" style={{ background: workspace.color }}>
          {workspace.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="workspace-meta">
          <span>Workspace</span>
          <strong>{workspace.name}</strong>
        </div>
        <ChevronDown size={14} />
      </div>

      <nav className="nav-section">
        <div className="section-title">
          <span>Workspace</span>
        </div>
        {main.map(([key, label, Icon]) => (
          <button
            key={key}
            className={`nav-item ${state.view === key ? "active" : ""}`}
            onClick={() => setView(key)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>

      <nav className="nav-section">
        <div className="section-title">
          <span>Gantts</span>
          <small>{workspace.gantts.length}</small>
        </div>
        {workspace.gantts.map((project) => (
          <button
            key={project.id}
            className={`nav-item project-pin ${state.activeGanttId === project.id && state.view === "planner" ? "active" : ""}`}
            onClick={() => {
              selectProject(project.id);
              setView("planner");
            }}
          >
            <span className="project-dot" style={{ background: project.color }} />
            <span className="project-name">{project.name}</span>
            <small className={`status ${project.status}`}>
              {project.status === "in-progress" ? "Live" : project.status === "at-risk" ? "Risk" : project.status}
            </small>
          </button>
        ))}
      </nav>

      <div className="nav-section views">
        <div className="section-title">
          <span>Saved views</span>
        </div>
        <button className="nav-item">
          <ListChecks size={15} />
          My open tasks
        </button>
        <button className="nav-item">
          <Calendar size={15} />
          This week
        </button>
        <button className="nav-item">
          <AlertTriangle size={15} />
          At risk only
        </button>
      </div>

      <div className="license">
        <span>OpenGantt v0.8.0</span>
        <small>© 2026 · License TBD</small>
      </div>
    </aside>
  );
}
