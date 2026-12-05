export const MAX_HISTORY_SNAPSHOTS = 50;

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createHistoryState<T>(initial: T): HistoryState<T> {
  return {
    past: [],
    present: structuredClone(initial),
    future: [],
  };
}

export function areSnapshotsEqual<T>(a: T, b: T): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  maxSnapshots: number = MAX_HISTORY_SNAPSHOTS,
): HistoryState<T> {
  if (areSnapshotsEqual(state.present, next)) {
    return state;
  }

  const nextPast = [...state.past, state.present];
  const trimmedPast =
    nextPast.length > maxSnapshots
      ? nextPast.slice(nextPast.length - maxSnapshots)
      : nextPast;

  return {
    past: trimmedPast,
    present: structuredClone(next),
    future: [],
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) {
    return state;
  }

  const previous = state.past[state.past.length - 1]!;
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) {
    return state;
  }

  const next = state.future[0]!;
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  };
}

export function resetHistory<T>(initial: T): HistoryState<T> {
  return createHistoryState(initial);
}
