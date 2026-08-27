export type TimerState = { remainingSeconds: number; running: boolean; expired: boolean };
export function tickTimer(state: TimerState, seconds = 1): TimerState {
  if (!state.running || state.expired) return state;
  const remainingSeconds = Math.max(0, state.remainingSeconds - Math.max(0, seconds));
  return { remainingSeconds, running: remainingSeconds > 0, expired: remainingSeconds === 0 };
}
export function timerWarning(remainingSeconds: number): 'none' | 'five-minutes' | 'one-minute' | 'expired' {
  if (remainingSeconds <= 0) return 'expired'; if (remainingSeconds <= 60) return 'one-minute'; if (remainingSeconds <= 300) return 'five-minutes'; return 'none';
}
