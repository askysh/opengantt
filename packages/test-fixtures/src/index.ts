export function createTaskFixture(count = 10_000) {
  return Array.from({ length: count }, (_, index) => ({
    id: `task-${index + 1}`,
    name: `Fixture Task ${index + 1}`,
    startOffset: index % 120,
    durationDays: 3 + (index % 12)
  }));
}
