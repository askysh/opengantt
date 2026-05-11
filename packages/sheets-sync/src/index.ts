export const canonicalTabs = [
  "Tasks",
  "Dependencies",
  "Resources",
  "Assignments",
  "Risks",
  "Costs",
  "Baselines",
  "_OpenGanttMeta"
] as const;

export function hashSheetRow(row: Record<string, unknown>) {
  const input = JSON.stringify(row);
  let hash = 2_166_136_261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(16);
}
