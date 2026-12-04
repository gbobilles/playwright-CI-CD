/** Simple test-data helpers. Swap for faker etc. if you need more. */
export const uid = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const todoTitles = (n: number, prefix = 'Task'): string[] =>
  Array.from({ length: n }, (_, i) => `${prefix} ${i + 1} ${uid()}`);
