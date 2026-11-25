const MAX_STEPS = 200
const MERGE_WINDOW_MS = 600

type MergeMark = { key: string; at: number }

export type History<Snapshot> = {
  past: Snapshot[]
  future: Snapshot[]
  lastMerge: MergeMark | null
}

export type HistoryStep<Snapshot> = {
  snapshot: Snapshot
  history: History<Snapshot>
}

export const emptyHistory: History<never> = {
  past: [],
  future: [],
  lastMerge: null,
}

const continuesSameGesture = (
  lastMerge: MergeMark | null,
  mergeKey: string | undefined,
  now: number,
) =>
  mergeKey !== undefined &&
  lastMerge?.key === mergeKey &&
  now - lastMerge.at < MERGE_WINDOW_MS

export const recordEdit = <Snapshot>(
  history: History<Snapshot>,
  before: Snapshot,
  mergeKey: string | undefined,
  now: number,
): History<Snapshot> => {
  const lastMerge = mergeKey ? { key: mergeKey, at: now } : null
  if (continuesSameGesture(history.lastMerge, mergeKey, now))
    return { ...history, lastMerge }
  return {
    past: [...history.past, before].slice(-MAX_STEPS),
    future: [],
    lastMerge,
  }
}

export const stepBack = <Snapshot>(
  history: History<Snapshot>,
  current: Snapshot,
): HistoryStep<Snapshot> | null => {
  const previous = history.past.at(-1)
  if (previous === undefined) return null
  return {
    snapshot: previous,
    history: {
      past: history.past.slice(0, -1),
      future: [current, ...history.future],
      lastMerge: null,
    },
  }
}

export const stepForward = <Snapshot>(
  history: History<Snapshot>,
  current: Snapshot,
): HistoryStep<Snapshot> | null => {
  if (!history.future.length) return null
  return {
    snapshot: history.future[0],
    history: {
      past: [...history.past, current],
      future: history.future.slice(1),
      lastMerge: null,
    },
  }
}

export const canStepBack = (history: History<unknown>) =>
  history.past.length > 0

export const canStepForward = (history: History<unknown>) =>
  history.future.length > 0
