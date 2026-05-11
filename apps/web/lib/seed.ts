import type { Gantt, Resource, Risk, TaskNode, TaskTypeConfig, Workspace } from "./types";

function task(
  id: string,
  parentId: string | null,
  name: string,
  owner: string,
  status: TaskNode["status"],
  priority: TaskNode["priority"],
  taskType: TaskNode["taskType"],
  startDate: string,
  endDate: string,
  actualStartDate: string | undefined,
  actualEndDate: string | undefined,
  progress: number,
  color: string,
  resourceLoad: number
): TaskNode {
  const path = id.split(".").reduce<string[]>((acc, _part, index, parts) => {
    acc.push(parts.slice(0, index + 1).join("."));
    return acc;
  }, []);
  return {
    id,
    parentId,
    path,
    depth: path.length - 1,
    wbsCode: id,
    name,
    owner,
    status,
    priority,
    taskType,
    startDate,
    endDate,
    actualStartDate,
    actualEndDate,
    progress,
    color,
    resourceLoad
  };
}

const platformTasks: TaskNode[] = [
  task("1", null, "Platform Engineering Program", "AK", "in-progress", "high", "program", "2026-05-04", "2026-08-21", undefined, undefined, 42, "#2f6fdf", 64),
  task("1.1", "1", "Dev Platform Modernization", "AK", "in-progress", "high", "project", "2026-05-04", "2026-07-10", undefined, undefined, 48, "#4f8ff7", 58),
  task("1.1.1", "1.1", "Requirements & Discovery", "AK", "done", "medium", "task", "2026-05-04", "2026-05-15", "2026-05-04", "2026-05-14", 100, "#79c58a", 80),
  task("1.1.2", "1.1", "Architecture Design", "JL", "done", "medium", "task", "2026-05-12", "2026-05-23", "2026-05-12", "2026-05-25", 100, "#8bd09b", 76),
  task("1.1.3", "1.1", "Core Services Build", "MP", "in-progress", "high", "task", "2026-05-23", "2026-06-19", "2026-05-26", "2026-07-05", 62, "#5797f6", 72),
  task("1.1.4", "1.1", "Quality & Security", "SC", "in-progress", "high", "task", "2026-05-23", "2026-06-05", "2026-05-26", "2026-06-12", 35, "#74aaf6", 86),
  task("1.1.5", "1.1", "Platform Beta Launch", "AK", "planned", "medium", "milestone", "2026-06-19", "2026-06-19", undefined, undefined, 0, "#9aa0a6", 22),
  task("1.1.6", "1.1", "GA Release", "AK", "planned", "medium", "milestone", "2026-07-10", "2026-07-10", undefined, undefined, 0, "#6f55c9", 12),
  task("1.2", "1", "Developer Experience", "JL", "in-progress", "medium", "project", "2026-05-18", "2026-07-14", undefined, undefined, 28, "#2f6fdf", 44),
  task("1.2.1", "1.2", "Portal & Docs", "JL", "in-progress", "medium", "task", "2026-05-18", "2026-06-05", "2026-05-18", undefined, 40, "#74aaf6", 54),
  task("1.2.2", "1.2", "CLI & Tooling", "MP", "in-progress", "medium", "task", "2026-05-23", "2026-06-12", "2026-05-23", undefined, 25, "#5797f6", 48),
  task("1.2.3", "1.2", "Templates & Scaffolding", "MP", "planned", "medium", "task", "2026-06-15", "2026-07-03", undefined, undefined, 0, "#9aa0a6", 22),
  task("1.2.4", "1.2", "Onboarding Improvements", "JL", "planned", "low", "task", "2026-06-22", "2026-07-14", undefined, undefined, 0, "#9aa0a6", 18)
];

const portalTasks: TaskNode[] = [
  task("2", null, "Customer Portal", "SC", "at-risk", "high", "project", "2026-05-04", "2026-09-04", undefined, undefined, 31, "#7c3aed", 68),
  task("2.1", "2", "UX / UI Design", "SC", "done", "medium", "task", "2026-05-04", "2026-05-22", "2026-05-04", "2026-05-22", 100, "#79c58a", 88),
  task("2.2", "2", "Frontend Build", "JB", "in-progress", "high", "task", "2026-05-18", "2026-06-12", "2026-05-22", undefined, 55, "#8b5cf6", 70),
  task("2.3", "2", "Backend Services", "AK", "in-progress", "high", "task", "2026-06-01", "2026-06-26", "2026-06-04", undefined, 25, "#a78bfa", 62),
  task("2.4", "2", "Integration & E2E", "JB", "planned", "medium", "task", "2026-06-22", "2026-07-17", undefined, undefined, 0, "#9aa0a6", 32),
  task("2.5", "2", "UAT & Launch", "JB", "planned", "high", "milestone", "2026-08-25", "2026-09-04", undefined, undefined, 0, "#6f55c9", 24)
];

const dataTasks: TaskNode[] = [
  task("3", null, "Data Platform Initiative", "MP", "in-progress", "medium", "project", "2026-05-04", "2026-08-07", undefined, undefined, 22, "#0891b2", 38),
  task("3.1", "3", "Data Ingestion Pipeline", "MP", "in-progress", "medium", "task", "2026-05-04", "2026-05-22", "2026-05-04", undefined, 30, "#67c9d6", 52),
  task("3.2", "3", "Data Warehouse", "SC", "planned", "medium", "task", "2026-05-25", "2026-06-19", undefined, undefined, 0, "#9aa0a6", 28),
  task("3.3", "3", "Analytics & Reporting", "SC", "planned", "medium", "task", "2026-06-08", "2026-07-10", undefined, undefined, 0, "#9aa0a6", 26),
  task("3.4", "3", "ML Foundations", "MP", "planned", "low", "task", "2026-07-06", "2026-08-07", undefined, undefined, 0, "#9aa0a6", 18)
];

const mobileTasks: TaskNode[] = [
  task("4", null, "Mobile App Refresh", "JL", "in-progress", "medium", "project", "2026-05-04", "2026-06-22", undefined, undefined, 18, "#f97316", 36),
  task("4.1", "4", "Discovery & Research", "JL", "done", "medium", "task", "2026-05-04", "2026-05-15", "2026-05-04", "2026-05-14", 100, "#79c58a", 80),
  task("4.2", "4", "iOS Rebuild", "JB", "in-progress", "medium", "task", "2026-05-15", "2026-06-08", "2026-05-15", undefined, 35, "#fb923c", 58),
  task("4.3", "4", "Android Rebuild", "MP", "in-progress", "medium", "task", "2026-05-15", "2026-06-08", "2026-05-15", undefined, 28, "#f97316", 56),
  task("4.4", "4", "Beta Testing", "JL", "planned", "high", "task", "2026-06-08", "2026-06-22", undefined, undefined, 0, "#9aa0a6", 28)
];

export const seedResources: Resource[] = [
  { id: "r-ak", initials: "AK", name: "Akash Kumar", role: "Engineering Lead", email: "akash@opengantt.dev", color: "#2563eb", capacityHours: 40 },
  { id: "r-mp", initials: "MP", name: "Michael Park", role: "Senior Engineer", email: "michael@opengantt.dev", color: "#5797f6", capacityHours: 40 },
  { id: "r-sc", initials: "SC", name: "Sarah Chen", role: "Tech Lead", email: "sarah@opengantt.dev", color: "#7c3aed", capacityHours: 40 },
  { id: "r-jl", initials: "JL", name: "Julia Lee", role: "Product Designer", email: "julia@opengantt.dev", color: "#10b981", capacityHours: 40 },
  { id: "r-jb", initials: "JB", name: "Jordan Brooks", role: "Frontend Engineer", email: "jordan@opengantt.dev", color: "#f97316", capacityHours: 40 }
];

export const seedTaskTypes: TaskTypeConfig[] = [
  {
    id: "program",
    label: "Program",
    pluralLabel: "Programs",
    symbol: "bracket",
    color: "#2563eb",
    isContainer: true,
    allowedParentTypeIds: []
  },
  {
    id: "project",
    label: "Project",
    pluralLabel: "Projects",
    symbol: "square",
    color: "#7c3aed",
    isContainer: true,
    allowedParentTypeIds: ["program"]
  },
  {
    id: "phase",
    label: "Phase",
    pluralLabel: "Phases",
    symbol: "hexagon",
    color: "#0891b2",
    isContainer: true,
    allowedParentTypeIds: ["program", "project"]
  },
  {
    id: "task",
    label: "Task",
    pluralLabel: "Tasks",
    symbol: "circle",
    color: "#10b981",
    allowedParentTypeIds: ["program", "project", "phase", "task"]
  },
  {
    id: "milestone",
    label: "Milestone",
    pluralLabel: "Milestones",
    symbol: "diamond",
    color: "#f59e0b",
    isMilestone: true,
    allowedParentTypeIds: ["program", "project", "phase", "task"]
  }
];

export const seedRisks: Risk[] = [
  {
    id: "risk-1",
    ganttId: "p-portal",
    projectId: "p-portal",
    taskId: "2.3",
    title: "Backend integration with legacy auth",
    description: "Legacy auth schemas may force refactor of new portal services.",
    severity: "high",
    probability: "high",
    status: "open",
    ownerId: "r-ak",
    mitigation: "Spike legacy auth adapter in week 23.",
    createdAt: "2026-05-01T10:00:00Z",
    updatedAt: "2026-05-08T14:00:00Z"
  },
  {
    id: "risk-2",
    ganttId: "p-portal",
    projectId: "p-portal",
    taskId: "2.5",
    title: "UAT slippage threatens GA cutover",
    description: "User acceptance scope expanded by stakeholders.",
    severity: "critical",
    probability: "medium",
    status: "monitoring",
    ownerId: "r-sc",
    mitigation: "Scope freeze + weekly stakeholder review.",
    createdAt: "2026-05-02T09:00:00Z",
    updatedAt: "2026-05-09T11:30:00Z"
  },
  {
    id: "risk-3",
    ganttId: "p-data",
    projectId: "p-data",
    taskId: "3.2",
    title: "Warehouse vendor delivery dates shifting",
    severity: "medium",
    probability: "high",
    status: "open",
    ownerId: "r-mp",
    mitigation: "Lock alternate vendor by week 22.",
    createdAt: "2026-04-28T08:00:00Z",
    updatedAt: "2026-05-05T16:00:00Z"
  },
  {
    id: "risk-4",
    ganttId: "p-platform",
    projectId: "p-platform",
    taskId: "1.1.4",
    title: "Security review queue is constrained",
    severity: "medium",
    probability: "medium",
    status: "mitigated",
    ownerId: "r-sc",
    mitigation: "Pre-booked review slot for week 24.",
    createdAt: "2026-04-25T10:00:00Z",
    updatedAt: "2026-05-07T13:00:00Z"
  },
  {
    id: "risk-5",
    ganttId: "p-mobile",
    projectId: "p-mobile",
    title: "App Store compliance changes",
    description: "Apple announced new privacy policy enforcement for next release window.",
    severity: "low",
    probability: "low",
    status: "monitoring",
    ownerId: "r-jl",
    createdAt: "2026-04-20T08:00:00Z",
    updatedAt: "2026-05-03T10:00:00Z"
  }
];

const now = new Date().toISOString();

export const seedGantts: Gantt[] = [
  {
    id: "p-platform",
    name: "Platform Engineering",
    description: "Internal platform modernization and developer experience tooling.",
    ownerId: "r-ak",
    status: "in-progress",
    color: "#2563eb",
    baseline: "FY26 Plan v2",
    tasks: platformTasks,
    dependencies: [
      { id: "dep-1", fromId: "1.1.2", toId: "1.1.3", type: "FS", lag: 0 },
      { id: "dep-2", fromId: "1.1.3", toId: "1.1.5", type: "FS", lag: 0 },
      { id: "dep-3", fromId: "1.1.4", toId: "1.1.5", type: "SS", lag: 5 }
    ],
    createdAt: now,
    updatedAt: now
  },
  {
    id: "p-portal",
    name: "Customer Portal",
    description: "New customer-facing self-service portal with billing and admin.",
    ownerId: "r-sc",
    status: "at-risk",
    color: "#7c3aed",
    baseline: "FY26 Plan v2",
    tasks: portalTasks,
    dependencies: [
      { id: "dep-4", fromId: "2.1", toId: "2.2", type: "FS", lag: 0 },
      { id: "dep-5", fromId: "2.2", toId: "2.4", type: "FS", lag: 0 },
      { id: "dep-6", fromId: "2.3", toId: "2.4", type: "FS", lag: 0 }
    ],
    createdAt: now,
    updatedAt: now
  },
  {
    id: "p-data",
    name: "Data Platform",
    description: "Unified analytics warehouse and ML foundations.",
    ownerId: "r-mp",
    status: "in-progress",
    color: "#0891b2",
    baseline: "FY26 Plan v1",
    tasks: dataTasks,
    dependencies: [
      { id: "dep-7", fromId: "3.1", toId: "3.2", type: "FS", lag: 0 },
      { id: "dep-8", fromId: "3.2", toId: "3.3", type: "FS", lag: 0 }
    ],
    createdAt: now,
    updatedAt: now
  },
  {
    id: "p-mobile",
    name: "Mobile App Refresh",
    description: "iOS + Android rebuild with shared design system.",
    ownerId: "r-jl",
    status: "in-progress",
    color: "#f97316",
    tasks: mobileTasks,
    dependencies: [
      { id: "dep-9", fromId: "4.1", toId: "4.2", type: "FS", lag: 0 },
      { id: "dep-10", fromId: "4.1", toId: "4.3", type: "FS", lag: 0 },
      { id: "dep-11", fromId: "4.2", toId: "4.4", type: "FS", lag: 0 },
      { id: "dep-12", fromId: "4.3", toId: "4.4", type: "FS", lag: 0 }
    ],
    createdAt: now,
    updatedAt: now
  }
];

export const seedWorkspace: Workspace = {
  id: "w-default",
  name: "OpenGantt Demo",
  color: "#2563eb",
  description: "Default OpenGantt sample workspace.",
  gantts: seedGantts,
  projects: seedGantts,
  taskTypes: seedTaskTypes,
  resources: seedResources,
  risks: seedRisks
};

export const seedTasks: TaskNode[] = [
  ...platformTasks,
  ...portalTasks,
  ...dataTasks,
  ...mobileTasks
];
