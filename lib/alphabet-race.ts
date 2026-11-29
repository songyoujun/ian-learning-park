export const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
export type RaceState = {
  phase: 'idle' | 'ready' | 'running' | 'finished';
  index: number;
  mistakes: number;
  startedAt: number | null;
  elapsedMs: number;
  feedback: string;
};
export function newRace(phase: RaceState['phase'] = 'idle'): RaceState {
  return {
    phase,
    index: 0,
    mistakes: 0,
    startedAt: null,
    elapsedMs: 0,
    feedback: '',
  };
}
export function advanceRace(
  state: RaceState,
  key: string,
  now: number,
): RaceState {
  if (!['ready', 'running'].includes(state.phase) || key.length !== 1)
    return state;
  if (key !== ALPHABET[state.index])
    return {
      ...state,
      mistakes: state.mistakes + 1,
      feedback: /^[A-Z]$/.test(key)
        ? '请用小写字母，松开 Shift 或关闭 Caps Lock。'
        : `再试一次，现在轮到 ${ALPHABET[state.index]}。`,
    };
  const startedAt = state.startedAt ?? now;
  const index = state.index + 1;
  return {
    phase: index === ALPHABET.length ? 'finished' : 'running',
    index,
    mistakes: state.mistakes,
    startedAt,
    elapsedMs: Math.max(0, now - startedAt),
    feedback: '',
  };
}
