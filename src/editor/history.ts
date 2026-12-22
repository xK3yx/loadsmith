// Undo and redo over whole-character snapshots. Edits share what they don't
// change, so a snapshot costs little.

import type { PlayerCharacter } from '../format/index.ts'

export const MAX_UNDO = 100

export interface History {
  past: readonly PlayerCharacter[]
  present: PlayerCharacter
  future: readonly PlayerCharacter[]
  canUndo: boolean
  canRedo: boolean
}

function history(past: readonly PlayerCharacter[], present: PlayerCharacter, future: readonly PlayerCharacter[]): History {
  return { past, present, future, canUndo: past.length > 0, canRedo: future.length > 0 }
}

export function createHistory(c: PlayerCharacter): History {
  return history([], c, [])
}

export function commit(h: History, c: PlayerCharacter): History {
  if (c === h.present) return h
  return history([...h.past, h.present].slice(-MAX_UNDO), c, [])
}

export function undo(h: History): History {
  const previous = h.past.at(-1)
  return previous ? history(h.past.slice(0, -1), previous, [h.present, ...h.future]) : h
}

export function redo(h: History): History {
  const [next, ...rest] = h.future
  return next ? history([...h.past, h.present], next, rest) : h
}
