// One way to address any slot of a character. Edits never mutate: setSlot
// returns a new character that shares everything it didn't change.

import type { PlayerCharacter, PlayerItem } from '../format/index.ts'
import { AMMO, COINS } from '../loadout/slots.ts'

export type Area =
  | 'inventory'
  | 'coins'
  | 'ammo'
  | 'armor'
  | 'vanity'
  | 'dye'
  | 'misc'
  | 'miscDye'
  | 'piggy'
  | 'safe'
  | 'forge'
  | 'void'

/**
 * `loadout` (armor, vanity and dye only) is the in-game loadout number minus
 * one. Left out, it means the loadout the character is wearing.
 */
export type SlotRef = { area: Area; loadout?: 0 | 1 | 2; index: number }

/** Slots in each area. */
export const AREA_SIZE: Record<Area, number> = {
  inventory: 50,
  coins: 4,
  ammo: 4,
  armor: 10,
  vanity: 10,
  dye: 10,
  misc: 5,
  miscDye: 5,
  piggy: 40,
  safe: 40,
  forge: 40,
  void: 40,
}

/** armor[0..9] is worn gear, armor[10..19] the vanity slots beside it. */
const VANITY_START = 10

type Field = 'inventory' | 'miscEquips' | 'miscDyes' | 'bank1' | 'bank2' | 'bank3' | 'bank4'

const PLAIN: Record<Exclude<Area, 'armor' | 'vanity' | 'dye'>, { field: Field; start: number }> = {
  inventory: { field: 'inventory', start: 0 },
  coins: { field: 'inventory', start: COINS.start },
  ammo: { field: 'inventory', start: AMMO.start },
  misc: { field: 'miscEquips', start: 0 },
  miscDye: { field: 'miscDyes', start: 0 },
  piggy: { field: 'bank1', start: 0 },
  safe: { field: 'bank2', start: 0 },
  forge: { field: 'bank3', start: 0 },
  void: { field: 'bank4', start: 0 },
}

interface Place {
  list: PlayerItem[]
  at: number
  replace(c: PlayerCharacter, list: PlayerItem[]): PlayerCharacter
}

function locate(c: PlayerCharacter, ref: SlotRef): Place {
  const { area, index } = ref
  if (!Number.isInteger(index) || index < 0 || index >= AREA_SIZE[area]) {
    throw new RangeError(`There is no ${area} slot ${index}.`)
  }
  if (area === 'armor' || area === 'vanity' || area === 'dye') {
    const field = area === 'dye' ? 'dye' : 'armor'
    const at = area === 'vanity' ? VANITY_START + index : index
    const n = ref.loadout ?? c.currentLoadoutIndex
    // Terraria keeps the worn loadout's gear in the main slots (see src/loadout/slots.ts).
    if (n === c.currentLoadoutIndex) return { list: c[field], at, replace: (p, list) => ({ ...p, [field]: list }) }
    const loadout = c.loadouts[n]
    if (!loadout) throw new RangeError(`Character has no equipment loadout ${n + 1}.`)
    return {
      list: loadout[field],
      at,
      replace: (p, list) => ({ ...p, loadouts: p.loadouts.map((l, i) => (i === n ? { ...l, [field]: list } : l)) }),
    }
  }
  const { field, start } = PLAIN[area]
  return { list: c[field], at: start + index, replace: (p, list) => ({ ...p, [field]: list }) }
}

export function getSlot(c: PlayerCharacter, ref: SlotRef): PlayerItem {
  const { list, at } = locate(c, ref)
  return list[at]!
}

export function setSlot(c: PlayerCharacter, ref: SlotRef, item: PlayerItem): PlayerCharacter {
  const { list, at, replace } = locate(c, ref)
  return replace(c, list.map((old, i) => (i === at ? { ...item } : old)))
}
