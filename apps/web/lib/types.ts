import type { TaskNode, TaskPriority, TaskStatus, TaskType } from "@opengantt/core";

export type { TaskNode, TaskPriority, TaskStatus, TaskType };

export type DependencyType = "FS" | "SS" | "FF" | "SF";

export interface Dependency {
  id: string;
  fromId: string;
  toId: string;
  type: DependencyType;
  lag: number;
}

export interface Resource {
  id: string;
  initials: string;
  name: string;
  role: string;
  email?: string;
  color: string;
  capacityHours: number;
}

export type RiskSeverity = "low" | "medium" | "high" | "critical";
export type RiskProbability = "low" | "medium" | "high";
export type RiskStatus = "open" | "monitoring" | "mitigated" | "closed";

export interface Risk {
  id: string;
  ganttId: string;
  projectId?: string;
  taskId?: string;
  title: string;
  description?: string;
  severity: RiskSeverity;
  probability: RiskProbability;
  status: RiskStatus;
  ownerId: string;
  mitigation?: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskSymbol = "circle" | "diamond" | "square" | "triangle" | "hexagon" | "flag" | "bracket";

export interface TaskTypeConfig {
  id: string;
  label: string;
  pluralLabel: string;
  symbol: TaskSymbol;
  color: string;
  isMilestone?: boolean;
  isContainer?: boolean;
  allowedParentTypeIds: string[];
}

export interface Gantt {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  status: TaskStatus | "on-hold";
  color: string;
  baseline?: string;
  tasks: TaskNode[];
  dependencies: Dependency[];
  createdAt: string;
  updatedAt: string;
}

export type Project = Gantt;

export interface Workspace {
  id: string;
  name: string;
  color: string;
  description: string;
  gantts: Gantt[];
  projects: Gantt[];
  taskTypes: TaskTypeConfig[];
  resources: Resource[];
  risks: Risk[];
}

export type MainView = "projects" | "planner" | "resources" | "risks" | "reports" | "settings";
export type PlannerView = "gantt" | "board" | "list" | "calendar";
export type GanttScope = "active" | "global";
export type ZoomLevel = "day" | "week" | "month" | "quarter" | "year";

export interface AppState {
  workspaces: Workspace[];
  activeWorkspaceId: string;
  activeGanttId: string | null;
  activeProjectId?: string | null;
  view: MainView;
  plannerView: PlannerView;
  selectedTaskId: string | null;
  collapsed: string[];
  searchText: string;
  filterOn: boolean;
  pxPerDay: number;
  zoomLevel: ZoomLevel;
  ganttScope: GanttScope;
  taskTypeFilter: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  showInspector: boolean;
  themeMode: "light" | "dark";
}
