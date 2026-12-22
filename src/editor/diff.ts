// What differs between the loaded character and the edited one.

import type { PlayerAppearance, PlayerCharacter, PlayerItem, Rgb } from '../format/index.ts'
import { sameItem } from './rules.ts'
import { AREA_SIZE, type Area, type SlotRef, getSlot } from './slots.ts'

export type SlotChangeType = 'added' | 'removed' | 'replaced' | 'modifier' | 'stack' | 'favorite'

export interface SlotDiff {
  kind: 'slot'
  ref: SlotRef
  before: PlayerItem
  after: PlayerItem
  type: SlotChangeType
  /** Where this item was before, when it left one slot and appeared here. */
  movedFrom?: SlotRef
}

export type Change =
  | SlotDiff
  | { kind: 'stat'; field: StatField; before: string | number | boolean; after: string | number | boolean }
  | { kind: 'appearance'; field: keyof PlayerAppearance; before: number | Rgb; after: number | Rgb }
  /** `id` is the item's internal name, as the file stores research. */
  | { kind: 'research'; id: string; before: number; after: number }

const STAT_FIELDS = [
  'name',
  'difficulty',
  'statLifeMax',
  'statManaMax',
  'extraAccessory',
  'ateArtisanBread',
  'usedAegisCrystal',
  'usedAegisFruit',
  'usedArcaneCrystal',
  'usedGalaxyPearl',
  'usedGummyWorm',
  'usedAmbrosia',
  'unlockedBiomeTorches',
  'usingBiomeTorches',
  'downedDD2EventAnyDifficulty',
  'superCartFlags',
] as const
type StatField = (typeof STAT_FIELDS)[number]

const PER_LOADOUT: readonly Area[] = ['armor', 'vanity', 'dye']

function allSlots(): SlotRef[] {
  const refs: SlotRef[] = []
  for (const [area, size] of Object.entries(AREA_SIZE) as [Area, number][]) {
    const loadouts = PER_LOADOUT.includes(area) ? ([0, 1, 2] as const) : [undefined]
    for (const loadout of loadouts) {
      for (let index = 0; index < size; index++) refs.push(loadout === undefined ? { area, index } : { area, loadout, index })
    }
  }
  return refs
}

function changeType(before: PlayerItem, after: PlayerItem): SlotChangeType {
  if (before.netId === 0) return 'added'
  if (after.netId === 0) return 'removed'
  if (before.netId !== after.netId) return 'replaced'
  if (before.prefix !== after.prefix) return 'modifier'
  return before.stack !== after.stack ? 'stack' : 'favorite'
}

function slotChanges(original: PlayerCharacter, current: PlayerCharacter): SlotDiff[] {
  const changes: SlotDiff[] = []
  for (const ref of allSlots()) {
    const before = getSlot(original, ref)
    const after = getSlot(current, ref)
    if (!sameItem(before, after)) changes.push({ kind: 'slot', ref, before, after, type: changeType(before, after) })
  }

  // Pair each arrival with one slot the same item left.
  const left = new Set(changes.filter((c) => c.before.netId !== 0 && c.before.netId !== c.after.netId))
  for (const change of changes) {
    if (change.after.netId === 0 || change.after.netId === change.before.netId) continue
    const source = [...left].find((c) => c.before.netId === change.after.netId && c.before.prefix === change.after.prefix)
    if (!source) continue
    change.movedFrom = source.ref
    left.delete(source)
  }
  return changes
}

export function diff(original: PlayerCharacter, current: PlayerCharacter): Change[] {
  const changes: Change[] = slotChanges(original, current)

  for (const field of STAT_FIELDS) {
    if (original[field] !== current[field]) changes.push({ kind: 'stat', field, before: original[field], after: current[field] })
  }

  for (const field of Object.keys(original.appearance) as (keyof PlayerAppearance)[]) {
    const before = original.appearance[field]
    const after = current.appearance[field]
    if (JSON.stringify(before) !== JSON.stringify(after)) changes.push({ kind: 'appearance', field, before, after })
  }

  const before = new Map(original.creativeSacrifices.map((s) => [s.key, s.value]))
  const after = new Map(current.creativeSacrifices.map((s) => [s.key, s.value]))
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const change = { kind: 'research' as const, id, before: before.get(id) ?? 0, after: after.get(id) ?? 0 }
    if (change.before !== change.after) changes.push(change)
  }
  return changes
}
