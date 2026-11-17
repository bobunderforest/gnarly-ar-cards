import type { CardDocument } from '../../../../shared/card/schema'

const MAX_STEPS = 200
const MERGE_WINDOW_MS = 600

type MergeMark = { key: string; at: number }

export type CardHistory = {
  past: CardDocument[]
  future: CardDocument[]
  lastMerge: MergeMark | null
}

export const emptyHistory: CardHistory = {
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

export const recordEdit = (
  history: CardHistory,
  before: CardDocument,
  mergeKey: string | undefined,
  now: number,
): CardHistory => {
  const lastMerge = mergeKey ? { key: mergeKey, at: now } : null
  if (continuesSameGesture(history.lastMerge, mergeKey, now))
    return { ...history, lastMerge }
  return {
    past: [...history.past, before].slice(-MAX_STEPS),
    future: [],
    lastMerge,
  }
}

export const stepBack = (history: CardHistory, current: CardDocument) => {
  const previous = history.past.at(-1)
  if (!previous) return null
  return {
    card: previous,
    history: {
      past: history.past.slice(0, -1),
      future: [current, ...history.future],
      lastMerge: null,
    },
  }
}

export const stepForward = (history: CardHistory, current: CardDocument) => {
  const next = history.future[0]
  if (!next) return null
  return {
    card: next,
    history: {
      past: [...history.past, current],
      future: history.future.slice(1),
      lastMerge: null,
    },
  }
}
