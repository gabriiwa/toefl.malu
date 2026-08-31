export type TestSection = 'reading' | 'listening' | 'writing' | 'speaking';
export type TestBlueprint = {
  id: string; name: string; kind: 'diagnostic' | 'mini' | 'half' | 'full' | 'section'; version: string;
  adaptive: boolean; approximateMinutes: number;
  sections: Array<{ section: TestSection; approximateMinutes: number; approximateItems: number; modules: Array<{
    taskType: string; itemRange: [number, number]; difficultyMix: Record<'foundation' | 'standard' | 'advanced', number>;
    replayLimit?: number; preparationSeconds?: number; responseSeconds?: number; poolKey?: string;
  }> }>;
};
const mix = { foundation: 0.2, standard: 0.55, advanced: 0.25 };
export const fullTest2026: TestBlueprint = {
  id: 'toefl-ibt-2026-full-v1', name: 'Full 2026 TOEFL iBT simulation', kind: 'full', version: '2026.1', adaptive: true, approximateMinutes: 120,
  sections: [
    { section: 'reading', approximateMinutes: 30, approximateItems: 50, modules: [
      { taskType: 'complete-the-words', itemRange: [16, 18], difficultyMix: mix },
      { taskType: 'read-in-daily-life', itemRange: [14, 16], difficultyMix: mix },
      { taskType: 'academic-passage', itemRange: [16, 18], difficultyMix: mix },
    ] },
    { section: 'listening', approximateMinutes: 29, approximateItems: 47, modules: [
      { taskType: 'choose-a-response', itemRange: [12, 14], difficultyMix: mix, replayLimit: 0 },
      { taskType: 'conversation', itemRange: [10, 12], difficultyMix: mix, replayLimit: 0 },
      { taskType: 'announcement', itemRange: [9, 11], difficultyMix: mix, replayLimit: 0 },
      { taskType: 'academic-talk', itemRange: [12, 14], difficultyMix: mix, replayLimit: 0 },
    ] },
    { section: 'writing', approximateMinutes: 23, approximateItems: 12, modules: [
      { taskType: 'build-a-sentence', itemRange: [8, 10], difficultyMix: mix },
      { taskType: 'email', itemRange: [1, 1], difficultyMix: mix },
      { taskType: 'academic-discussion', itemRange: [1, 1], difficultyMix: mix },
    ] },
    { section: 'speaking', approximateMinutes: 8, approximateItems: 11, modules: [
      { taskType: 'listen-and-repeat', itemRange: [6, 7], difficultyMix: mix, replayLimit: 0, preparationSeconds: 3, responseSeconds: 12 },
      { taskType: 'interview', itemRange: [4, 5], difficultyMix: mix, replayLimit: 0, preparationSeconds: 15, responseSeconds: 45 },
    ] },
  ],
};
export const halfTest2026: TestBlueprint = {
  ...fullTest2026, id: 'toefl-ibt-2026-half-v1', name: 'Half-length 2026 TOEFL iBT simulation', kind: 'half', approximateMinutes: 60,
  sections: fullTest2026.sections.map((section) => ({ ...section, approximateMinutes: Math.max(4, Math.round(section.approximateMinutes / 2)),
    approximateItems: Math.max(5, Math.round(section.approximateItems / 2)), modules: section.modules.map((module) => ({ ...module,
      itemRange: [Math.max(1, Math.floor(module.itemRange[0] / 2)), Math.max(1, Math.ceil(module.itemRange[1] / 2))] })) })),
};
export const diagnostic2026: TestBlueprint = {
  id: 'toefl-ibt-2026-diagnostic-v1', name: 'Four-skill diagnostic', kind: 'diagnostic', version: '2026.1', adaptive: false, approximateMinutes: 35,
  sections: [
    { section: 'reading', approximateMinutes: 10, approximateItems: 3, modules: [
      { taskType: 'academic-passage', itemRange: [3, 3], difficultyMix: mix },
    ] },
    { section: 'listening', approximateMinutes: 10, approximateItems: 3, modules: [
      { taskType: 'academic-talk', itemRange: [3, 3], difficultyMix: mix, replayLimit: 0 },
    ] },
    { section: 'writing', approximateMinutes: 9, approximateItems: 3, modules: [
      { taskType: 'build-a-sentence', itemRange: [1, 1], difficultyMix: mix },
      { taskType: 'email', itemRange: [2, 2], difficultyMix: mix },
    ] },
    { section: 'speaking', approximateMinutes: 7, approximateItems: 2, modules: [
      { taskType: 'interview', itemRange: [2, 2], difficultyMix: mix, replayLimit: 0, preparationSeconds: 15, responseSeconds: 45 },
    ] },
  ],
};
export const miniTest2026: TestBlueprint = {
  ...halfTest2026,
  id: 'toefl-ibt-2026-mini-v1',
  name: 'Daily mixed-skill mini-test',
  kind: 'mini',
  approximateMinutes: 15,
  sections: halfTest2026.sections.map((section) => ({ ...section, approximateMinutes: Math.max(2, Math.round(section.approximateMinutes / 3)), approximateItems: 3, modules: section.modules.slice(0, 1).map((module) => ({ ...module, itemRange: [3, 3], poolKey: 'mini-a' })) })),
};
export const fullTestB2026: TestBlueprint = {
  ...fullTest2026,
  id: 'toefl-ibt-2026-full-b-v1',
  name: 'Full 2026 TOEFL iBT simulation B',
  sections: fullTest2026.sections.map((section) => ({
    ...section,
    modules: section.modules.map((module) => ({ ...module, difficultyMix: { foundation: 0.15, standard: 0.55, advanced: 0.3 }, poolKey: `${section.section}-${module.taskType}-pool-b` })),
  })),
};
export const testBlueprints = [fullTest2026, fullTestB2026, halfTest2026, diagnostic2026, miniTest2026];

const taskKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^(read-|listen-to-|write-|take-)/, '').replace(/^an-/, '').replace(/-$/, '');
export function selectBlueprintPool<T extends { id: string; section: string; taskType: string }>(blueprint: TestBlueprint, bank: T[]): T[] {
  const isPoolB = blueprint.id === fullTestB2026.id;
  const selected: T[] = [];
  for (const section of blueprint.sections) {
    for (const blueprintModule of section.modules) {
      const candidates = bank.filter((item) => item.section.toLowerCase() === section.section && (
        taskKey(item.taskType).includes(taskKey(blueprintModule.taskType)) || taskKey(blueprintModule.taskType).includes(taskKey(item.taskType))
      ));
      const partition = blueprint.kind === 'full' ? candidates.filter((_, index) => index % 2 === (isPoolB ? 1 : 0)) : candidates;
      selected.push(...partition.slice(0, Math.min(blueprintModule.itemRange[0], partition.length)));
    }
  }
  return selected;
}
