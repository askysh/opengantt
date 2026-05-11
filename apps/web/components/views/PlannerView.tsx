"use client";

import { useMemo } from "react";
import { rollupTaskTree } from "@opengantt/core";
import { CalendarDays, KanbanSquare, LayoutGrid, List, Plus } from "lucide-react";
import { useStore, useActions } from "@/lib/store";
import type { PlannerView as PlannerViewKey } from "@/lib/types";
import { Inspector } from "@/components/Inspector";
import { GanttView } from "./GanttView";
import { BoardView } from "./BoardView";
import { ListView } from "./ListView";
import { CalendarView } from "./CalendarView";
import { EmptyState } from "@/components/EmptyState";

const TABS: { key: PlannerViewKey; label: string; icon: typeof KanbanSquare }[] = [
  { key: "gantt", label: "Gantt", icon: LayoutGrid },
  { key: "board", label: "Board", icon: KanbanSquare },
  { key: "list", label: "List", icon: List },
  { key: "calendar", label: "Calendar", icon: CalendarDays }
];

export function PlannerView() {
  const { state, workspace, activeProject } = useStore();
  const { setView, setPlannerView, selectTask } = useActions();

  const rolledTasks = useMemo(
    () => (activeProject ? rollupTaskTree(activeProject.tasks) : []),
    [activeProject]
  );
  const selectedRolled = useMemo(
    () => rolledTasks.find((task) => task.id === state.selectedTaskId) ?? null,
    [rolledTasks, state.selectedTaskId]
  );

  if (!activeProject) {
    return (
      <div className="page planner-page">
        <EmptyState
          icon={<LayoutGrid size={28} />}
          title="No project selected"
          description="Pick a project from the sidebar or create one to start planning."
          action={
            <button
              className="primary-button"
              onClick={() => {
                setView("projects");
              }}
            >
              Browse projects
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="page planner-page">
      <div className="planner-head">
        <div className="planner-title">
          <span className="project-stripe sm" style={{ background: activeProject.color }} />
          <div>
            <h1>{activeProject.name}</h1>
            <p>{activeProject.description}</p>
          </div>
        </div>
        <div className="planner-tabs">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={state.plannerView === key ? "active" : ""}
              onClick={() => setPlannerView(key)}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={`planner-body ${state.showInspector && selectedRolled ? "with-inspector" : ""}`}>
        <div className="planner-main">
          {state.plannerView === "gantt" && (
            <GanttView project={activeProject} resources={workspace.resources} />
          )}
          {state.plannerView === "board" && (
            <BoardView project={activeProject} resources={workspace.resources} />
          )}
          {state.plannerView === "list" && (
            <ListView project={activeProject} resources={workspace.resources} />
          )}
          {state.plannerView === "calendar" && (
            <CalendarView project={activeProject} resources={workspace.resources} />
          )}
        </div>

        {state.showInspector && selectedRolled && (
          <Inspector
            task={selectedRolled}
            project={activeProject}
            resources={workspace.resources}
            risks={workspace.risks}
            taskTypes={workspace.taskTypes}
            onClose={() => selectTask(null)}
          />
        )}
      </div>
    </div>
  );
}
