"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import type {
  AppState,
  Dependency,
  Gantt,
  MainView,
  PlannerView,
  Resource,
  Risk,
  TaskTypeConfig,
  TaskNode,
  Workspace
} from "./types";
import { seedTaskTypes, seedWorkspace } from "./seed";

const STORAGE_KEY_BASE = "opengantt:state:v2";
const storageKeyFor = (userId: string | null | undefined) =>
  userId ? `${STORAGE_KEY_BASE}:${userId}` : STORAGE_KEY_BASE;

const initialState: AppState = {
  workspaces: [seedWorkspace],
  activeWorkspaceId: seedWorkspace.id,
  activeGanttId: seedWorkspace.gantts[0]?.id ?? null,
  view: "projects",
  plannerView: "gantt",
  selectedTaskId: null,
  collapsed: [],
  searchText: "",
  filterOn: false,
  pxPerDay: 18,
  zoomLevel: "week",
  ganttScope: "active",
  taskTypeFilter: "all",
  dateRangeStart: "",
  dateRangeEnd: "",
  showInspector: true,
  themeMode: "light"
};

type Action =
  | { type: "hydrate"; payload: AppState }
  | { type: "setView"; view: MainView }
  | { type: "setPlannerView"; view: PlannerView }
  | { type: "selectGantt"; ganttId: string | null }
  | { type: "selectTask"; taskId: string | null }
  | { type: "toggleCollapsed"; taskId: string }
  | { type: "setSearch"; value: string }
  | { type: "setFilter"; value: boolean }
  | { type: "setPxPerDay"; value: number }
  | { type: "setZoomLevel"; value: AppState["zoomLevel"] }
  | { type: "setGanttScope"; value: AppState["ganttScope"] }
  | { type: "setTaskTypeFilter"; value: string }
  | { type: "setDateRange"; start: string; end: string }
  | { type: "setShowInspector"; value: boolean }
  | { type: "setThemeMode"; value: "light" | "dark" }
  | { type: "createGantt"; gantt: Gantt }
  | { type: "deleteGantt"; ganttId: string }
  | { type: "updateGantt"; ganttId: string; patch: Partial<Gantt> }
  | { type: "addTask"; ganttId: string; task: TaskNode; afterTaskId?: string }
  | { type: "updateTask"; ganttId: string; taskId: string; patch: Partial<TaskNode> }
  | { type: "deleteTask"; ganttId: string; taskId: string }
  | { type: "moveTaskOrder"; ganttId: string; taskId: string; direction: "up" | "down" }
  | { type: "indentTask"; ganttId: string; taskId: string }
  | { type: "outdentTask"; ganttId: string; taskId: string }
  | { type: "addResource"; resource: Resource }
  | { type: "updateResource"; resourceId: string; patch: Partial<Resource> }
  | { type: "deleteResource"; resourceId: string }
  | { type: "addRisk"; risk: Risk }
  | { type: "updateRisk"; riskId: string; patch: Partial<Risk> }
  | { type: "deleteRisk"; riskId: string }
  | { type: "addDependency"; ganttId: string; dependency: Dependency }
  | { type: "deleteDependency"; ganttId: string; dependencyId: string }
  | { type: "addTaskType"; taskType: TaskTypeConfig }
  | { type: "updateTaskType"; taskTypeId: string; patch: Partial<TaskTypeConfig> }
  | { type: "deleteTaskType"; taskTypeId: string; fallbackTypeId: string }
  | { type: "resetData" };

function recomputeTaskMeta(tasks: TaskNode[]): TaskNode[] {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const result: TaskNode[] = [];
  for (const task of tasks) {
    const path: string[] = [];
    let cursorId: string | null = task.id;
    let depth = 0;
    while (cursorId) {
      const node = byId.get(cursorId);
      if (!node) break;
      path.unshift(node.id);
      cursorId = node.parentId;
      if (path.length > 50) break;
    }
    depth = path.length - 1;
    result.push({ ...task, path, depth });
  }
  return result;
}

function normalizeWorkspace(workspace: Workspace): Workspace {
  const legacyProjects = (workspace.projects ?? []) as Gantt[];
  const gantts = workspace.gantts?.length ? workspace.gantts : legacyProjects;
  const taskTypes = workspace.taskTypes?.length ? workspace.taskTypes : seedTaskTypes;
  return {
    ...workspace,
    gantts,
    projects: gantts,
    taskTypes,
    risks: workspace.risks.map((risk) => ({ ...risk, ganttId: risk.ganttId ?? risk.projectId ?? "" }))
  };
}

function normalizeState(state: AppState): AppState {
  const workspaces = state.workspaces.map(normalizeWorkspace);
  const workspace = workspaces.find((w) => w.id === state.activeWorkspaceId) ?? workspaces[0];
  const requestedGanttId = state.activeGanttId ?? state.activeProjectId ?? null;
  const activeGanttId = workspace?.gantts.some((gantt) => gantt.id === requestedGanttId)
    ? requestedGanttId
    : workspace?.gantts[0]?.id ?? null;
  return {
    ...initialState,
    ...state,
    workspaces,
    activeGanttId,
    pxPerDay: state.pxPerDay ?? initialState.pxPerDay,
    zoomLevel: state.zoomLevel ?? initialState.zoomLevel,
    ganttScope: state.ganttScope ?? initialState.ganttScope,
    taskTypeFilter: state.taskTypeFilter ?? initialState.taskTypeFilter,
    dateRangeStart: state.dateRangeStart ?? "",
    dateRangeEnd: state.dateRangeEnd ?? ""
  };
}

function isTaskTypeSymbolUnique(taskTypes: TaskTypeConfig[], candidate: TaskTypeConfig) {
  return !taskTypes.some((type) => type.id !== candidate.id && type.symbol === candidate.symbol);
}

function canAssignTaskType(task: TaskNode, taskTypes: TaskTypeConfig[], tasks: TaskNode[], nextTypeId: string) {
  const config = taskTypes.find((type) => type.id === nextTypeId);
  if (!config) return false;
  const parent = task.parentId ? tasks.find((candidate) => candidate.id === task.parentId) : null;
  if (!parent) return config.allowedParentTypeIds.length === 0;
  return config.allowedParentTypeIds.includes(parent.taskType);
}

function withGantt(state: AppState, ganttId: string, fn: (gantt: Gantt, workspace: Workspace) => Gantt): AppState {
  return {
    ...state,
    workspaces: state.workspaces.map((workspace) => {
      if (workspace.id !== state.activeWorkspaceId) return workspace;
      const gantts = workspace.gantts.map((gantt) => (gantt.id === ganttId ? fn(gantt, workspace) : gantt));
      return { ...workspace, gantts, projects: gantts };
    })
  };
}

function withWorkspace(state: AppState, fn: (workspace: Workspace) => Workspace): AppState {
  return {
    ...state,
    workspaces: state.workspaces.map((workspace) =>
      workspace.id === state.activeWorkspaceId ? normalizeWorkspace(fn(workspace)) : workspace
    )
  };
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "hydrate":
      return normalizeState(action.payload);
    case "setView":
      return { ...state, view: action.view };
    case "setPlannerView":
      return { ...state, plannerView: action.view };
    case "selectGantt":
      return { ...state, activeGanttId: action.ganttId, selectedTaskId: null };
    case "selectTask":
      return { ...state, selectedTaskId: action.taskId };
    case "toggleCollapsed": {
      const next = new Set(state.collapsed);
      if (next.has(action.taskId)) next.delete(action.taskId);
      else next.add(action.taskId);
      return { ...state, collapsed: Array.from(next) };
    }
    case "setSearch":
      return { ...state, searchText: action.value };
    case "setFilter":
      return { ...state, filterOn: action.value };
    case "setPxPerDay":
      return { ...state, pxPerDay: action.value };
    case "setZoomLevel": {
      const pxByZoom: Record<AppState["zoomLevel"], number> = { day: 30, week: 18, month: 8, quarter: 3, year: 1 };
      return { ...state, zoomLevel: action.value, pxPerDay: pxByZoom[action.value] };
    }
    case "setGanttScope":
      return { ...state, ganttScope: action.value, selectedTaskId: null };
    case "setTaskTypeFilter":
      return { ...state, taskTypeFilter: action.value };
    case "setDateRange":
      return { ...state, dateRangeStart: action.start, dateRangeEnd: action.end };
    case "setShowInspector":
      return { ...state, showInspector: action.value };
    case "setThemeMode":
      return { ...state, themeMode: action.value };
    case "createGantt":
      return withWorkspace(state, (workspace) => ({
        ...workspace,
        gantts: [...workspace.gantts, action.gantt]
      }));
    case "deleteGantt":
      return normalizeState(withWorkspace(state, (workspace) => {
        const gantts = workspace.gantts.filter((gantt) => gantt.id !== action.ganttId);
        return {
          ...workspace,
          gantts,
          risks: workspace.risks.filter((risk) => risk.ganttId !== action.ganttId)
        };
      }));
    case "updateGantt":
      return withGantt(state, action.ganttId, (gantt) => ({
        ...gantt,
        ...action.patch,
        updatedAt: new Date().toISOString()
      }));
    case "addTask":
      return withGantt(state, action.ganttId, (gantt, workspace) => {
        if (!canAssignTaskType(action.task, workspace.taskTypes, gantt.tasks, action.task.taskType)) return gantt;
        const tasks = [...gantt.tasks];
        if (action.afterTaskId) {
          const index = tasks.findIndex((task) => task.id === action.afterTaskId);
          if (index >= 0) {
            tasks.splice(index + 1, 0, action.task);
          } else {
            tasks.push(action.task);
          }
        } else {
          tasks.push(action.task);
        }
        return { ...gantt, tasks: recomputeTaskMeta(tasks), updatedAt: new Date().toISOString() };
      });
    case "updateTask":
      return withGantt(state, action.ganttId, (gantt, workspace) => ({
        ...gantt,
        tasks: recomputeTaskMeta(gantt.tasks.map((task) => {
          if (task.id !== action.taskId) return task;
          const next = { ...task, ...action.patch };
          if (action.patch.taskType && !canAssignTaskType(task, workspace.taskTypes, gantt.tasks, action.patch.taskType)) {
            return task;
          }
          return next;
        })),
        updatedAt: new Date().toISOString()
      }));
    case "deleteTask":
      return withGantt(state, action.ganttId, (gantt) => {
        const toRemove = new Set<string>();
        const visit = (id: string) => {
          toRemove.add(id);
          for (const child of gantt.tasks) {
            if (child.parentId === id) visit(child.id);
          }
        };
        visit(action.taskId);
        return {
          ...gantt,
          tasks: gantt.tasks.filter((task) => !toRemove.has(task.id)),
          dependencies: gantt.dependencies.filter((dep) => !toRemove.has(dep.fromId) && !toRemove.has(dep.toId)),
          updatedAt: new Date().toISOString()
        };
      });
    case "moveTaskOrder":
      return withGantt(state, action.ganttId, (gantt) => {
        const index = gantt.tasks.findIndex((task) => task.id === action.taskId);
        if (index < 0) return gantt;
        const target = action.direction === "up" ? index - 1 : index + 1;
        if (target < 0 || target >= gantt.tasks.length) return gantt;
        const tasks = [...gantt.tasks];
        const [moved] = tasks.splice(index, 1);
        tasks.splice(target, 0, moved);
        return { ...gantt, tasks, updatedAt: new Date().toISOString() };
      });
    case "indentTask":
      return withGantt(state, action.ganttId, (gantt, workspace) => {
        const index = gantt.tasks.findIndex((task) => task.id === action.taskId);
        if (index <= 0) return gantt;
        const previous = gantt.tasks[index - 1];
        const current = gantt.tasks[index];
        const config = workspace.taskTypes.find((type) => type.id === current.taskType);
        if (!config?.allowedParentTypeIds.includes(previous.taskType)) return gantt;
        if (previous.id === current.parentId) return gantt;
        const tasks = gantt.tasks.map((task) =>
          task.id === action.taskId ? { ...task, parentId: previous.id } : task
        );
        return { ...gantt, tasks: recomputeTaskMeta(tasks), updatedAt: new Date().toISOString() };
      });
    case "outdentTask":
      return withGantt(state, action.ganttId, (gantt, workspace) => {
        const target = gantt.tasks.find((task) => task.id === action.taskId);
        if (!target?.parentId) return gantt;
        const parent = gantt.tasks.find((task) => task.id === target.parentId);
        const nextParent = parent?.parentId ? gantt.tasks.find((task) => task.id === parent.parentId) : null;
        const config = workspace.taskTypes.find((type) => type.id === target.taskType);
        if (nextParent && !config?.allowedParentTypeIds.includes(nextParent.taskType)) return gantt;
        if (!nextParent && config?.allowedParentTypeIds.length) return gantt;
        const tasks = gantt.tasks.map((task) =>
          task.id === action.taskId ? { ...task, parentId: parent?.parentId ?? null } : task
        );
        return { ...gantt, tasks: recomputeTaskMeta(tasks), updatedAt: new Date().toISOString() };
      });
    case "addResource":
      return withWorkspace(state, (workspace) => ({ ...workspace, resources: [...workspace.resources, action.resource] }));
    case "updateResource":
      return withWorkspace(state, (workspace) => ({
        ...workspace,
        resources: workspace.resources.map((resource) =>
          resource.id === action.resourceId ? { ...resource, ...action.patch } : resource
        )
      }));
    case "deleteResource":
      return withWorkspace(state, (workspace) => ({
        ...workspace,
        resources: workspace.resources.filter((resource) => resource.id !== action.resourceId)
      }));
    case "addRisk":
      return withWorkspace(state, (workspace) => ({ ...workspace, risks: [...workspace.risks, { ...action.risk, ganttId: action.risk.ganttId ?? action.risk.projectId ?? "" }] }));
    case "updateRisk":
      return withWorkspace(state, (workspace) => ({
        ...workspace,
        risks: workspace.risks.map((risk) =>
          risk.id === action.riskId ? { ...risk, ...action.patch, updatedAt: new Date().toISOString() } : risk
        )
      }));
    case "deleteRisk":
      return withWorkspace(state, (workspace) => ({
        ...workspace,
        risks: workspace.risks.filter((risk) => risk.id !== action.riskId)
      }));
    case "addDependency":
      return withGantt(state, action.ganttId, (gantt) => ({
        ...gantt,
        dependencies: [...gantt.dependencies, action.dependency]
      }));
    case "deleteDependency":
      return withGantt(state, action.ganttId, (gantt) => ({
        ...gantt,
        dependencies: gantt.dependencies.filter((dep) => dep.id !== action.dependencyId)
      }));
    case "addTaskType":
      return withWorkspace(state, (workspace) => {
        if (workspace.taskTypes.some((type) => type.id === action.taskType.id)) return workspace;
        if (!isTaskTypeSymbolUnique(workspace.taskTypes, action.taskType)) return workspace;
        return { ...workspace, taskTypes: [...workspace.taskTypes, action.taskType] };
      });
    case "updateTaskType":
      return withWorkspace(state, (workspace) => {
        const current = workspace.taskTypes.find((type) => type.id === action.taskTypeId);
        if (!current) return workspace;
        const next = { ...current, ...action.patch, id: current.id };
        if (!isTaskTypeSymbolUnique(workspace.taskTypes, next)) return workspace;
        return { ...workspace, taskTypes: workspace.taskTypes.map((type) => (type.id === action.taskTypeId ? next : type)) };
      });
    case "deleteTaskType":
      return withWorkspace(state, (workspace) => {
        if (workspace.taskTypes.length <= 1) return workspace;
        const fallback = workspace.taskTypes.find((type) => type.id === action.fallbackTypeId);
        if (!fallback || fallback.id === action.taskTypeId) return workspace;
        return {
          ...workspace,
          taskTypes: workspace.taskTypes.filter((type) => type.id !== action.taskTypeId),
          gantts: workspace.gantts.map((gantt) => ({
            ...gantt,
            tasks: gantt.tasks.map((task) =>
              task.taskType === action.taskTypeId ? { ...task, taskType: fallback.id, color: fallback.color } : task
            )
          }))
        };
      });
    case "resetData":
      return { ...initialState, workspaces: [seedWorkspace], view: state.view };
    default:
      return state;
  }
}

interface StoreContext {
  state: AppState;
  workspace: Workspace;
  activeGantt: Gantt | null;
  activeProject: Gantt | null;
  dispatch: React.Dispatch<Action>;
}

const Ctx = createContext<StoreContext | null>(null);

export function StoreProvider({ children, userId }: { children: React.ReactNode; userId?: string | null }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const hydratedRef = useRef(false);
  const storageKey = storageKeyFor(userId);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed?.workspaces?.length) {
          dispatch({ type: "hydrate", payload: { ...initialState, ...parsed } });
        }
      } else {
        // Migrate legacy unscoped key once
        const legacy = window.localStorage.getItem(STORAGE_KEY_BASE);
        if (legacy) {
          const parsed = JSON.parse(legacy) as AppState;
          if (parsed?.workspaces?.length) {
            dispatch({ type: "hydrate", payload: { ...initialState, ...parsed } });
            window.localStorage.setItem(storageKey, legacy);
          }
        }
      }
    } catch {
      // ignore corrupt storage; fall back to seed
    }
    hydratedRef.current = true;
  }, [storageKey]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // storage may be full / unavailable
    }
  }, [state, storageKey]);

  const workspace = useMemo(
    () => state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? state.workspaces[0],
    [state.workspaces, state.activeWorkspaceId]
  );

  const activeGantt = useMemo(
    () => workspace?.gantts.find((gantt) => gantt.id === state.activeGanttId) ?? null,
    [workspace, state.activeGanttId]
  );

  const value = useMemo(
    () => ({ state, workspace, activeGantt, activeProject: activeGantt, dispatch }),
    [state, workspace, activeGantt]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export function useActions() {
  const { dispatch, state, workspace } = useStore();
  return useMemo(() => {
    const ganttId = () => state.activeGanttId ?? workspace?.gantts[0]?.id ?? "";
    return {
      setView: (view: MainView) => dispatch({ type: "setView", view }),
      setPlannerView: (view: PlannerView) => dispatch({ type: "setPlannerView", view }),
      selectGantt: (id: string | null) => dispatch({ type: "selectGantt", ganttId: id }),
      selectProject: (id: string | null) => dispatch({ type: "selectGantt", ganttId: id }),
      selectTask: (id: string | null) => dispatch({ type: "selectTask", taskId: id }),
      toggleCollapsed: (id: string) => dispatch({ type: "toggleCollapsed", taskId: id }),
      setSearch: (value: string) => dispatch({ type: "setSearch", value }),
      setFilter: (value: boolean) => dispatch({ type: "setFilter", value }),
      setPxPerDay: (value: number) => dispatch({ type: "setPxPerDay", value }),
      setZoomLevel: (value: AppState["zoomLevel"]) => dispatch({ type: "setZoomLevel", value }),
      setGanttScope: (value: AppState["ganttScope"]) => dispatch({ type: "setGanttScope", value }),
      setTaskTypeFilter: (value: string) => dispatch({ type: "setTaskTypeFilter", value }),
      setDateRange: (start: string, end: string) => dispatch({ type: "setDateRange", start, end }),
      setShowInspector: (value: boolean) => dispatch({ type: "setShowInspector", value }),
      setThemeMode: (value: "light" | "dark") => dispatch({ type: "setThemeMode", value }),
      createGantt: (gantt: Gantt) => dispatch({ type: "createGantt", gantt }),
      createProject: (gantt: Gantt) => dispatch({ type: "createGantt", gantt }),
      deleteGantt: (id: string) => dispatch({ type: "deleteGantt", ganttId: id }),
      deleteProject: (id: string) => dispatch({ type: "deleteGantt", ganttId: id }),
      updateGantt: (id: string, patch: Partial<Gantt>) => dispatch({ type: "updateGantt", ganttId: id, patch }),
      updateProject: (id: string, patch: Partial<Gantt>) => dispatch({ type: "updateGantt", ganttId: id, patch }),
      addTask: (task: TaskNode, afterTaskId?: string, ganttIdOverride?: string) =>
        dispatch({ type: "addTask", ganttId: ganttIdOverride ?? ganttId(), task, afterTaskId }),
      updateTask: (taskId: string, patch: Partial<TaskNode>, ganttIdOverride?: string) =>
        dispatch({ type: "updateTask", ganttId: ganttIdOverride ?? ganttId(), taskId, patch }),
      deleteTask: (taskId: string, ganttIdOverride?: string) =>
        dispatch({ type: "deleteTask", ganttId: ganttIdOverride ?? ganttId(), taskId }),
      moveTaskOrder: (taskId: string, direction: "up" | "down") =>
        dispatch({ type: "moveTaskOrder", ganttId: ganttId(), taskId, direction }),
      indentTask: (taskId: string, ganttIdOverride?: string) =>
        dispatch({ type: "indentTask", ganttId: ganttIdOverride ?? ganttId(), taskId }),
      outdentTask: (taskId: string, ganttIdOverride?: string) =>
        dispatch({ type: "outdentTask", ganttId: ganttIdOverride ?? ganttId(), taskId }),
      addResource: (resource: Resource) => dispatch({ type: "addResource", resource }),
      updateResource: (id: string, patch: Partial<Resource>) => dispatch({ type: "updateResource", resourceId: id, patch }),
      deleteResource: (id: string) => dispatch({ type: "deleteResource", resourceId: id }),
      addRisk: (risk: Risk) => dispatch({ type: "addRisk", risk }),
      updateRisk: (id: string, patch: Partial<Risk>) => dispatch({ type: "updateRisk", riskId: id, patch }),
      deleteRisk: (id: string) => dispatch({ type: "deleteRisk", riskId: id }),
      addDependency: (dependency: Dependency) =>
        dispatch({ type: "addDependency", ganttId: ganttId(), dependency }),
      deleteDependency: (id: string) =>
        dispatch({ type: "deleteDependency", ganttId: ganttId(), dependencyId: id }),
      addTaskType: (taskType: TaskTypeConfig) => dispatch({ type: "addTaskType", taskType }),
      updateTaskType: (id: string, patch: Partial<TaskTypeConfig>) =>
        dispatch({ type: "updateTaskType", taskTypeId: id, patch }),
      deleteTaskType: (id: string, fallbackTypeId: string) =>
        dispatch({ type: "deleteTaskType", taskTypeId: id, fallbackTypeId }),
      resetData: () => dispatch({ type: "resetData" })
    };
  }, [dispatch, state.activeGanttId, workspace]);
}

export function useNewIds() {
  return useCallback(() => {
    const random = Math.random().toString(36).slice(2, 8);
    return `${Date.now().toString(36)}-${random}`;
  }, []);
}
