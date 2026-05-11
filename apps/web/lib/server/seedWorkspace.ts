import "server-only";
import {
  dependencies,
  gantts,
  getDb,
  resources,
  risks,
  taskTypeConfigs,
  tasks,
  workspaces,
  workspaceMembers
} from "@opengantt/db";
import { seedGantts, seedResources, seedRisks, seedTaskTypes } from "@/lib/seed";

const RESOURCE_INITIALS_TO_KEY: Record<string, string> = {
  AK: "r-ak",
  MP: "r-mp",
  SC: "r-sc",
  JL: "r-jl",
  JB: "r-jb"
};

export async function createWorkspaceForUser(opts: {
  userId: string;
  workspaceName: string;
  loadSampleData: boolean;
}): Promise<string> {
  const db = getDb();
  const [workspace] = await db
    .insert(workspaces)
    .values({
      name: opts.workspaceName,
      ownerId: opts.userId
    })
    .returning();

  await db.insert(workspaceMembers).values({
    workspaceId: workspace.id,
    userId: opts.userId,
    role: "owner"
  });

  await db.insert(taskTypeConfigs).values(
    seedTaskTypes.map((type, index) => ({
      id: type.id,
      workspaceId: workspace.id,
      label: type.label,
      pluralLabel: type.pluralLabel,
      symbol: type.symbol,
      color: type.color,
      isContainer: Boolean(type.isContainer),
      isMilestone: Boolean(type.isMilestone),
      allowedParentTypeIds: type.allowedParentTypeIds,
      sortOrder: index
    }))
  );

  if (!opts.loadSampleData) return workspace.id;

  const resourceRows = await db
    .insert(resources)
    .values(
      seedResources.map((res) => ({
        workspaceId: workspace.id,
        externalKey: res.id,
        name: res.name,
        initials: res.initials,
        role: res.role,
        email: res.email ?? null,
        color: res.color,
        capacityHours: String(res.capacityHours)
      }))
    )
    .returning();

  const resourceByKey = new Map(resourceRows.map((r) => [r.externalKey ?? "", r.id]));

  for (const seedGantt of seedGantts) {
    const ownerResourceId = resourceByKey.get(seedGantt.ownerId) ?? null;
    const [ganttRow] = await db
      .insert(gantts)
      .values({
        workspaceId: workspace.id,
        name: seedGantt.name,
        description: seedGantt.description,
        color: seedGantt.color,
        status: seedGantt.status,
        ownerResourceId,
        baseline: seedGantt.baseline ?? null
      })
      .returning();

    const taskIdByLegacy = new Map<string, string>();
    const sortedTasks = [...seedGantt.tasks].sort((a, b) => a.depth - b.depth);
    for (const [index, t] of sortedTasks.entries()) {
      const ownerInitials = t.owner;
      const owner = ownerInitials ? resourceByKey.get(RESOURCE_INITIALS_TO_KEY[ownerInitials] ?? "") ?? null : null;
      const [row] = await db
        .insert(tasks)
        .values({
          ganttId: ganttRow.id,
          parentId: t.parentId ? taskIdByLegacy.get(t.parentId) ?? null : null,
          externalKey: t.id,
          path: t.id,
          depth: t.depth,
          sortOrder: index,
          wbsCode: t.wbsCode ?? t.id,
          name: t.name,
          taskTypeId: t.taskType,
          startDate: new Date(t.startDate),
          endDate: new Date(t.endDate),
          actualStartDate: t.actualStartDate ? new Date(t.actualStartDate) : null,
          actualEndDate: t.actualEndDate ? new Date(t.actualEndDate) : null,
          progress: t.progress,
          status: t.status,
          priority: t.priority,
          ownerResourceId: owner,
          ownerInitials,
          color: t.color,
          resourceLoad: t.resourceLoad ?? 0,
          isMilestone: t.taskType === "milestone"
        })
        .returning();
      taskIdByLegacy.set(t.id, row.id);
    }

    for (const dep of seedGantt.dependencies) {
      const fromId = taskIdByLegacy.get(dep.fromId);
      const toId = taskIdByLegacy.get(dep.toId);
      if (!fromId || !toId) continue;
      await db.insert(dependencies).values({
        ganttId: ganttRow.id,
        fromTaskId: fromId,
        toTaskId: toId,
        type: dep.type,
        lagMinutes: dep.lag * 60
      });
    }

    const ganttRisks = seedRisks.filter((r) => r.ganttId === seedGantt.id);
    if (ganttRisks.length) {
      await db.insert(risks).values(
        ganttRisks.map((r) => ({
          workspaceId: workspace.id,
          ganttId: ganttRow.id,
          taskId: r.taskId ? taskIdByLegacy.get(r.taskId) ?? null : null,
          title: r.title,
          description: r.description ?? null,
          severity: r.severity,
          probability: r.probability,
          status: r.status,
          ownerResourceId: r.ownerId ? resourceByKey.get(r.ownerId) ?? null : null,
          mitigation: r.mitigation ?? null
        }))
      );
    }
  }

  return workspace.id;
}

