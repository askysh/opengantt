import { differenceInDays, format, parseISO } from "date-fns";
import type { Project, Resource, TaskNode } from "./types";

export function fmtDate(value: string | undefined, pattern = "MMM d, yyyy") {
  if (!value) return "—";
  return format(parseISO(value), pattern);
}

export function fmtDateRange(start: string, end: string) {
  const startDate = parseISO(start);
  const endDate = parseISO(end);
  const sameYear = startDate.getFullYear() === endDate.getFullYear();
  const startFormat = sameYear ? "MMM d" : "MMM d, yyyy";
  return `${format(startDate, startFormat)} – ${format(endDate, "MMM d, yyyy")}`;
}

export function durationDays(start: string, end: string) {
  return Math.max(1, differenceInDays(parseISO(end), parseISO(start)) + 1);
}

export function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export function ownerInitials(ownerKey: string, resources: Resource[]): string {
  const match = resources.find((r) => r.initials === ownerKey || r.id === ownerKey);
  return match?.initials ?? ownerKey.slice(0, 2).toUpperCase();
}

export function resourceFor(ownerKey: string, resources: Resource[]): Resource | undefined {
  return resources.find((r) => r.initials === ownerKey || r.id === ownerKey);
}

export function projectChildren(project: Project, parentId: string | null): TaskNode[] {
  return project.tasks.filter((task) => task.parentId === parentId);
}

export function projectRootTasks(project: Project): TaskNode[] {
  return projectChildren(project, null);
}

export function visibleTasks(project: Project, collapsed: Set<string>, search: string, filterOn: boolean): TaskNode[] {
  const lower = search.trim().toLowerCase();
  const matches = (task: TaskNode) => {
    if (lower) {
      const hay = `${task.name} ${task.owner} ${task.wbsCode}`.toLowerCase();
      if (!hay.includes(lower)) return false;
    }
    if (filterOn) {
      const hasIssue = task.status === "at-risk" || task.status === "blocked" || task.priority === "high";
      if (!hasIssue) return false;
    }
    return true;
  };
  const matchesById = new Map(project.tasks.map((task) => [task.id, matches(task)]));
  const includeIds = new Set<string>();
  for (const task of project.tasks) {
    if (matchesById.get(task.id)) {
      includeIds.add(task.id);
      let cursor = task.parentId;
      while (cursor) {
        includeIds.add(cursor);
        cursor = project.tasks.find((t) => t.id === cursor)?.parentId ?? null;
      }
    }
  }
  return project.tasks.filter((task) => {
    if (!includeIds.has(task.id)) return false;
    let cursor = task.parentId;
    while (cursor) {
      if (collapsed.has(cursor)) return false;
      cursor = project.tasks.find((t) => t.id === cursor)?.parentId ?? null;
    }
    return true;
  });
}

export function nextWbs(project: Project, parentId: string | null): string {
  const siblings = project.tasks.filter((task) => task.parentId === parentId);
  if (parentId === null) {
    let max = 0;
    for (const sibling of siblings) {
      const head = Number.parseInt(sibling.wbsCode.split(".")[0] ?? "0", 10);
      if (Number.isFinite(head) && head > max) max = head;
    }
    return `${max + 1}`;
  }
  const parent = project.tasks.find((task) => task.id === parentId);
  if (!parent) return `${siblings.length + 1}`;
  let max = 0;
  for (const sibling of siblings) {
    const tail = sibling.wbsCode.split(".").pop() ?? "0";
    const value = Number.parseInt(tail, 10);
    if (Number.isFinite(value) && value > max) max = value;
  }
  return `${parent.wbsCode}.${max + 1}`;
}

export function tasksByOwner(workspaceProjects: Project[]): Map<string, TaskNode[]> {
  const map = new Map<string, TaskNode[]>();
  for (const project of workspaceProjects) {
    for (const task of project.tasks) {
      if (task.taskType === "milestone" || task.taskType === "task") {
        const arr = map.get(task.owner) ?? [];
        arr.push(task);
        map.set(task.owner, arr);
      }
    }
  }
  return map;
}

export function taskAccent(task: TaskNode) {
  return task.color || "#2563eb";
}

export function statusLabel(status: TaskNode["status"]) {
  switch (status) {
    case "in-progress":
      return "In Progress";
    case "at-risk":
      return "At Risk";
    case "blocked":
      return "Blocked";
    case "done":
      return "Done";
    default:
      return "Planned";
  }
}

export function priorityLabel(priority: TaskNode["priority"]) {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

export function clampDate(date: string, min: string, max: string) {
  if (date < min) return min;
  if (date > max) return max;
  return date;
}
