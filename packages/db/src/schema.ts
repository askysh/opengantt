import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";

/* ------------------------------ enums ------------------------------ */
export const taskStatus = pgEnum("task_status", [
  "planned",
  "in-progress",
  "at-risk",
  "blocked",
  "done"
]);
export const taskPriority = pgEnum("task_priority", ["low", "medium", "high"]);
export const ganttStatus = pgEnum("gantt_status", [
  "planned",
  "in-progress",
  "at-risk",
  "blocked",
  "done",
  "on-hold"
]);
export const dependencyType = pgEnum("dependency_type", ["FS", "SS", "FF", "SF"]);
export const riskSeverity = pgEnum("risk_severity", ["low", "medium", "high", "critical"]);
export const riskProbability = pgEnum("risk_probability", ["low", "medium", "high"]);
export const riskStatus = pgEnum("risk_status", ["open", "monitoring", "mitigated", "closed"]);
export const memberRole = pgEnum("member_role", ["owner", "editor", "viewer"]);
export const syncJobStatus = pgEnum("sync_job_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
  "conflict"
]);
export const themeMode = pgEnum("theme_mode", ["light", "dark"]);

/* ------------------------------ users ------------------------------ */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workosUserId: text("workos_user_id").notNull(),
    email: text("email").notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    avatarUrl: text("avatar_url"),
    onboarded: boolean("onboarded").notNull().default(false),
    themePreference: themeMode("theme_preference").notNull().default("light"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    uniqueIndex("users_workos_user_id_unique").on(t.workosUserId),
    uniqueIndex("users_email_unique").on(t.email)
  ]
);

/* ------------------------------ workspaces ------------------------------ */
export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  color: text("color").notNull().default("#2563eb"),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull().default("owner"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [uniqueIndex("workspace_members_pk").on(t.workspaceId, t.userId)]
);

/* ------------------------------ portfolios ------------------------------ */
export const portfolios = pgTable("portfolios", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  color: text("color").notNull().default("#6366f1"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

/* ------------------------------ gantts ------------------------------ */
export const gantts = pgTable("gantts", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  portfolioId: uuid("portfolio_id").references(() => portfolios.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  color: text("color").notNull().default("#2563eb"),
  status: ganttStatus("status").notNull().default("planned"),
  ownerResourceId: uuid("owner_resource_id"),
  baseline: text("baseline"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

/* ------------------------------ task type configs ------------------------------ */
export const taskTypeConfigs = pgTable(
  "task_type_configs",
  {
    id: text("id").primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    pluralLabel: text("plural_label").notNull(),
    symbol: text("symbol").notNull(),
    color: text("color").notNull(),
    isContainer: boolean("is_container").notNull().default(false),
    isMilestone: boolean("is_milestone").notNull().default(false),
    allowedParentTypeIds: text("allowed_parent_type_ids").array().notNull().default([]),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    uniqueIndex("task_type_workspace_symbol_unique").on(t.workspaceId, t.symbol)
  ]
);

/* ------------------------------ calendars ------------------------------ */
export const calendars = pgTable("calendars", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  weeklyHours: jsonb("weekly_hours").notNull().default({}),
  timezone: text("timezone").notNull().default("UTC"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const calendarExceptions = pgTable("calendar_exceptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  calendarId: uuid("calendar_id")
    .notNull()
    .references(() => calendars.id, { onDelete: "cascade" }),
  date: timestamp("date", { withTimezone: true }).notNull(),
  hours: numeric("hours", { precision: 5, scale: 2 }).notNull().default("0"),
  note: text("note")
});

/* ------------------------------ resources ------------------------------ */
export const resources = pgTable("resources", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  externalKey: text("external_key"),
  name: text("name").notNull(),
  initials: text("initials").notNull(),
  role: text("role").notNull().default(""),
  email: text("email"),
  color: text("color").notNull().default("#2563eb"),
  capacityHours: numeric("capacity_hours", { precision: 6, scale: 2 }).notNull().default("40"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

/* ------------------------------ tasks ------------------------------ */
export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ganttId: uuid("gantt_id")
      .notNull()
      .references(() => gantts.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id"),
    externalKey: text("external_key"),
    path: text("path").notNull().default(""),
    depth: integer("depth").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    wbsCode: text("wbs_code").notNull().default(""),
    name: text("name").notNull(),
    taskTypeId: text("task_type_id").notNull().default("task"),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    endDate: timestamp("end_date", { withTimezone: true }).notNull(),
    actualStartDate: timestamp("actual_start_date", { withTimezone: true }),
    actualEndDate: timestamp("actual_end_date", { withTimezone: true }),
    durationMinutes: integer("duration_minutes"),
    progress: integer("progress").notNull().default(0),
    status: taskStatus("status").notNull().default("planned"),
    priority: taskPriority("priority").notNull().default("medium"),
    ownerResourceId: uuid("owner_resource_id").references(() => resources.id, {
      onDelete: "set null"
    }),
    ownerInitials: text("owner_initials"),
    calendarId: uuid("calendar_id").references(() => calendars.id, { onDelete: "set null" }),
    color: text("color").notNull().default("#2563eb"),
    resourceLoad: integer("resource_load").notNull().default(0),
    isMilestone: boolean("is_milestone").notNull().default(false),
    rollupStart: timestamp("rollup_start", { withTimezone: true }),
    rollupEnd: timestamp("rollup_end", { withTimezone: true }),
    rollupProgress: integer("rollup_progress"),
    rollupStatus: taskStatus("rollup_status"),
    revision: integer("revision").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    index("tasks_gantt_idx").on(t.ganttId),
    index("tasks_parent_idx").on(t.parentId)
  ]
);

/* ------------------------------ dependencies ------------------------------ */
export const dependencies = pgTable(
  "dependencies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ganttId: uuid("gantt_id")
      .notNull()
      .references(() => gantts.id, { onDelete: "cascade" }),
    fromTaskId: uuid("from_task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    toTaskId: uuid("to_task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    type: dependencyType("type").notNull().default("FS"),
    lagMinutes: integer("lag_minutes").notNull().default(0)
  },
  (t) => [index("dependencies_gantt_idx").on(t.ganttId)]
);

/* ------------------------------ assignments ------------------------------ */
export const assignments = pgTable("assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  resourceId: uuid("resource_id")
    .notNull()
    .references(() => resources.id, { onDelete: "cascade" }),
  allocationPct: integer("allocation_pct").notNull().default(100)
});

/* ------------------------------ risks ------------------------------ */
export const risks = pgTable("risks", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  ganttId: uuid("gantt_id").references(() => gantts.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  description: text("description"),
  severity: riskSeverity("severity").notNull().default("medium"),
  probability: riskProbability("probability").notNull().default("medium"),
  status: riskStatus("status").notNull().default("open"),
  ownerResourceId: uuid("owner_resource_id").references(() => resources.id, {
    onDelete: "set null"
  }),
  mitigation: text("mitigation"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

/* ------------------------------ issues / costs / budgets ------------------------------ */
export const issues = pgTable("issues", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  ganttId: uuid("gantt_id").references(() => gantts.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const costItems = pgTable("cost_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  ganttId: uuid("gantt_id")
    .notNull()
    .references(() => gantts.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const budgets = pgTable("budgets", {
  id: uuid("id").primaryKey().defaultRandom(),
  ganttId: uuid("gantt_id")
    .notNull()
    .references(() => gantts.id, { onDelete: "cascade" }),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull().default("0"),
  currency: text("currency").notNull().default("USD"),
  notes: text("notes")
});

/* ------------------------------ baselines ------------------------------ */
export const baselines = pgTable("baselines", {
  id: uuid("id").primaryKey().defaultRandom(),
  ganttId: uuid("gantt_id")
    .notNull()
    .references(() => gantts.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow()
});

export const baselineTasks = pgTable("baseline_tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  baselineId: uuid("baseline_id")
    .notNull()
    .references(() => baselines.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").notNull(),
  startDate: timestamp("start_date", { withTimezone: true }).notNull(),
  endDate: timestamp("end_date", { withTimezone: true }).notNull(),
  progress: integer("progress").notNull().default(0)
});

/* ------------------------------ custom fields ------------------------------ */
export const customFields = pgTable("custom_fields", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  type: text("type").notNull(),
  options: jsonb("options").notNull().default({})
});

export const customFieldValues = pgTable("custom_field_values", {
  id: uuid("id").primaryKey().defaultRandom(),
  fieldId: uuid("field_id")
    .notNull()
    .references(() => customFields.id, { onDelete: "cascade" }),
  entityId: uuid("entity_id").notNull(),
  value: jsonb("value")
});

/* ------------------------------ saved views / reports / dashboards ------------------------------ */
export const savedViews = pgTable("saved_views", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  config: jsonb("config").notNull().default({})
});

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  config: jsonb("config").notNull().default({})
});

export const dashboardWidgets = pgTable("dashboard_widgets", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  config: jsonb("config").notNull().default({})
});

/* ------------------------------ sheets sync ------------------------------ */
export const sheetConnections = pgTable("sheet_connections", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  spreadsheetId: text("spreadsheet_id").notNull(),
  accessTokenEnc: text("access_token_enc").notNull(),
  refreshTokenEnc: text("refresh_token_enc").notNull(),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const sheetMappings = pgTable("sheet_mappings", {
  id: uuid("id").primaryKey().defaultRandom(),
  connectionId: uuid("connection_id")
    .notNull()
    .references(() => sheetConnections.id, { onDelete: "cascade" }),
  recordType: text("record_type").notNull(),
  sheetTab: text("sheet_tab").notNull(),
  columnMap: jsonb("column_map").notNull().default({})
});

export const syncJobs = pgTable("sync_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  connectionId: uuid("connection_id")
    .notNull()
    .references(() => sheetConnections.id, { onDelete: "cascade" }),
  status: syncJobStatus("status").notNull().default("queued"),
  direction: text("direction").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  error: text("error")
});

export const syncEvents = pgTable("sync_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobId: uuid("job_id")
    .notNull()
    .references(() => syncJobs.id, { onDelete: "cascade" }),
  recordType: text("record_type").notNull(),
  recordId: text("record_id").notNull(),
  action: text("action").notNull(),
  payload: jsonb("payload")
});

export const syncConflicts = pgTable("sync_conflicts", {
  id: uuid("id").primaryKey().defaultRandom(),
  connectionId: uuid("connection_id")
    .notNull()
    .references(() => sheetConnections.id, { onDelete: "cascade" }),
  recordType: text("record_type").notNull(),
  recordId: text("record_id").notNull(),
  dbValue: jsonb("db_value"),
  sheetValue: jsonb("sheet_value"),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export type Schema = typeof import("./schema");
