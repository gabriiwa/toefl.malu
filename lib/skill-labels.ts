export function formatSkillLabel(value: string): string {
  return value
    .trim()
    .replace(/^[rlsw]_/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
