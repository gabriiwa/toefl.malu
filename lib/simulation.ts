export type SimulationAction = 'pause' | 'reRecord' | 'showExplanation' | 'useWritingAssistance' | 'submit' | 'advance';
export function isActionAllowed(action: SimulationAction, strict: boolean, accessibilityPauseApproved = false) {
  if (!strict) return true;
  if (action === 'pause') return accessibilityPauseApproved;
  return !['reRecord', 'showExplanation', 'useWritingAssistance'].includes(action);
}
export function recoverAutosave<T extends { savedAt: string }>(local: T | null, remote: T | null): T | null {
  if (!local) return remote; if (!remote) return local;
  return new Date(local.savedAt).getTime() > new Date(remote.savedAt).getTime() ? local : remote;
}
export function canAccessRecording(ownerId: string, currentUserId: string) { return ownerId.length > 0 && ownerId === currentUserId; }
