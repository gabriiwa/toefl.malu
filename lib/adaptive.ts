export type Candidate = { id: string; difficulty: 'Foundation' | 'Standard' | 'Advanced'; skills: string[]; lastSeenAt?: string; previouslyMissed?: boolean };
export function selectAdaptiveQuestion(candidates: Candidate[], mastery: Record<string, number>, now = Date.now()): Candidate | undefined {
  return [...candidates].sort((a, b) => {
    const score = (item: Candidate) => {
      const weak = Math.min(...item.skills.map((skill) => mastery[skill] ?? 0.35));
      const desired = weak > 0.78 ? 'Advanced' : weak > 0.48 ? 'Standard' : 'Foundation';
      const difficultyFit = item.difficulty === desired ? 3 : 0;
      const spacing = item.lastSeenAt ? Math.min(2, (now - new Date(item.lastSeenAt).getTime()) / 86_400_000 / 4) : 2;
      return difficultyFit + spacing + (item.previouslyMissed ? 1.5 : 0) + (1 - weak) * 2;
    };
    return score(b) - score(a);
  })[0];
}
