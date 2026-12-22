// What may go in which slot. These rules apply to new placements only:
// content that came with the loaded file is kept and shown as a warning.

import {
  type ItemRecord,
  checkPrefix,
  displayName,
  gameVersionName,
  itemById,
  itemExistsIn,
  maxStackFor,
} from '../data/index.ts'
import { type SlotCategory, isCategory } from '../data/slotCategories.ts'
import type { PlayerCharacter, PlayerItem } from '../format/index.ts'
import { ACCESSORY, ARMOR_KINDS } from '../loadout/slots.ts'
import { type SlotRef, getSlot } from './slots.ts'

export type Verdict = { ok: true } | { ok: false; reason: string }

export interface PlacedItem {
  netId: number
  stack: number
  prefix: number
}

/** miscEquips order. */
const MISC: readonly [SlotCategory, string][] = [
  ['pet', 'Only pets go in this slot.'],
  ['lightPet', 'Only light pets go in this slot.'],
  ['minecart', 'Only minecarts go in this slot.'],
  ['mount', 'Only mounts go in this slot.'],
  ['hook', 'Only hooks go in this slot.'],
]

const ARMOR_REASONS = [
  'Only head armour goes in this slot.',
  'Only body armour goes in this slot.',
  'Only leg armour goes in this slot.',
]

/** Areas whose stack isn't stored in the file. */
const SINGLE_AREAS = new Set(['armor', 'vanity', 'dye', 'misc', 'miscDye'])

const no = (reason: string): Verdict => ({ ok: false, reason })

export function canPlace(c: PlayerCharacter, ref: SlotRef, item: PlacedItem, saveVersion: number): Verdict {
  const record = itemById(item.netId)
  if (!record) return no(`Item ${item.netId} doesn't exist.`)
  if (!itemExistsIn(item.netId, saveVersion)) {
    return no(`${record.name} is newer than Terraria ${gameVersionName(saveVersion)}, this character's version.`)
  }
  const amount = checkAmount(ref, record, item.stack)
  if (!amount.ok) return amount
  const prefix = checkPrefix(item.prefix, record, saveVersion)
  if (!prefix.ok && prefix.severity === 'error') return no(prefix.message)
  return fitsArea(c, ref, record, saveVersion)
}

export function checkAmount(ref: SlotRef, item: ItemRecord, stack: number): Verdict {
  if (!Number.isInteger(stack) || stack < 1) return no('The amount must be a whole number of at least 1.')
  if (SINGLE_AREAS.has(ref.area) && stack !== 1) return no('This slot holds one item.')
  const max = maxStackFor(item).max
  return stack > max ? no(`The most this item stacks to is ${max}.`) : { ok: true }
}

function fitsArea(c: PlayerCharacter, ref: SlotRef, item: ItemRecord, saveVersion: number): Verdict {
  const is = (category: SlotCategory) => isCategory(item.id, category)
  const need = (fits: boolean, reason: string): Verdict => (fits ? { ok: true } : no(reason))
  switch (ref.area) {
    case 'armor':
      if (ref.index < ACCESSORY.start) return need(item.armor === ARMOR_KINDS[ref.index], ARMOR_REASONS[ref.index]!)
      return accessoryFits(c, ref, item, saveVersion)
    case 'vanity':
      return need(!!item.armor || !!item.accessory || is('vanity'), 'Only armour, accessories or vanity items go in this slot.')
    case 'dye':
    case 'miscDye':
      return need(is('dye'), 'Only dyes go in this slot.')
    case 'misc': {
      const [category, reason] = MISC[ref.index]!
      return need(is(category), reason)
    }
    case 'coins':
      return need(is('coin'), 'Only coins go in this slot.')
    case 'ammo':
      return need(is('ammo'), 'Only ammo goes in this slot.')
    default:
      return { ok: true }
  }
}

/** One of each accessory, and one pair of wings, per loadout. */
function accessoryFits(c: PlayerCharacter, ref: SlotRef, item: ItemRecord, saveVersion: number): Verdict {
  if (!item.accessory) return no('Only accessories go in this slot.')
  for (let index = ACCESSORY.start; index <= ACCESSORY.end; index++) {
    if (index === ref.index) continue
    const worn = itemById(getSlot(c, { ...ref, index }).netId)
    if (!worn) continue
    if (worn.id === item.id) return no(`This loadout already has ${displayName(item, saveVersion)}.`)
    if (item.wings && worn.wings) return no(`This loadout already has wings (${displayName(worn, saveVersion)}).`)
  }
  return { ok: true }
}

/** The world-difficulty label of the two accessory slots that need one. */
export function slotNote(ref: SlotRef): string | undefined {
  if (ref.area !== 'armor' && ref.area !== 'vanity' && ref.area !== 'dye') return undefined
  if (ref.index === ACCESSORY.end - 1) return 'Works in Expert/Master worlds (Demon Heart)'
  if (ref.index === ACCESSORY.end) return 'Works in Master worlds only'
  return undefined
}

/** Whether the file stores a favourite flag for this slot (see playerFile.ts). */
export function canFavorite(ref: SlotRef, saveVersion: number): boolean {
  switch (ref.area) {
    case 'inventory':
    case 'coins':
    case 'ammo':
    case 'void':
      return true
    case 'armor':
    case 'vanity':
    case 'dye':
      return saveVersion >= 322
    default:
      return false
  }
}

export type TrayState = 'empty' | 'ok' | 'changed' | 'warning'

export function sameItem(a: PlayerItem, b: PlayerItem): boolean {
  return a.netId === b.netId && a.stack === b.stack && a.prefix === b.prefix && a.favorited === b.favorited
}

export function trayState(original: PlayerCharacter, current: PlayerCharacter, ref: SlotRef): TrayState {
  const item = getSlot(current, ref)
  if (!sameItem(item, getSlot(original, ref))) return 'changed'
  if (item.netId === 0) return 'empty'
  return canPlace(current, ref, item, current.version).ok ? 'ok' : 'warning'
}
