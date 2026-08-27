export type RotationHistory = Record<string, { attempts: number; lastSeenAt?: string | null }>;

export function selectRotatingItem<T extends { id: string }>(items: T[], history: RotationHistory): T | null {
  const order = new Map(items.map((item, index) => [item.id, index]));
  return [...items].sort((left, right) => {
    const leftHistory = history[left.id];
    const rightHistory = history[right.id];
    const attemptDifference = (leftHistory?.attempts ?? 0) - (rightHistory?.attempts ?? 0);
    if (attemptDifference !== 0) return attemptDifference;
    const leftSeen = leftHistory?.lastSeenAt ? new Date(leftHistory.lastSeenAt).getTime() : 0;
    const rightSeen = rightHistory?.lastSeenAt ? new Date(rightHistory.lastSeenAt).getTime() : 0;
    if (leftSeen !== rightSeen) return leftSeen - rightSeen;
    return (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0);
  })[0] ?? null;
}
