// Every change the editor can make. Edits are pure: they return a new
// character or the reason they can't be made, and never touch the old one.

import { checkPrefix, itemById } from '../data/index.ts'
import { MaxHairStyles, MaxNameLength, type PlayerAppearance, type PlayerCharacter, type PlayerItem, emptyItem } from '../format/index.ts'
import { type ApplyResult, type Loadout, applyLoadout } from '../loadout/index.ts'
import { canFavorite, canPlace, checkAmount } from './rules.ts'
import { type SlotRef, getSlot, setSlot } from './slots.ts'

export type EditResult = { ok: true; character: PlayerCharacter } | { ok: false; reason: string }

const done = (character: PlayerCharacter): EditResult => ({ ok: true, character })
const no = (reason: string): EditResult => ({ ok: false, reason })

/** An item as it can be stored in a slot: favourites only where the file keeps them. */
function stored(item: PlayerItem, ref: SlotRef, saveVersion: number): PlayerItem {
  return { ...item, favorited: item.favorited && canFavorite(ref, saveVersion) }
}

export function placeItem(c: PlayerCharacter, ref: SlotRef, item: PlayerItem, saveVersion: number): EditResult {
  const verdict = canPlace(c, ref, item, saveVersion)
  return verdict.ok ? done(setSlot(c, ref, stored(item, ref, saveVersion))) : verdict
}

export function emptySlot(c: PlayerCharacter, ref: SlotRef): EditResult {
  return done(setSlot(c, ref, emptyItem()))
}

/** Moves an item, swapping when the target is occupied. Both directions are checked. */
export function moveItem(c: PlayerCharacter, from: SlotRef, to: SlotRef, saveVersion: number): EditResult {
  const moving = getSlot(c, from)
  if (moving.netId === 0) return no("There's nothing to move.")
  const other = getSlot(c, to)
  if (other === moving) return done(c)
  // Both slots are emptied first, so swapping two accessories isn't a duplicate.
  let next = setSlot(setSlot(c, from, emptyItem()), to, emptyItem())
  const forward = placeItem(next, to, moving, saveVersion)
  if (!forward.ok) return forward
  next = forward.character
  return other.netId === 0 ? done(next) : placeItem(next, from, other, saveVersion)
}

export function setPrefix(c: PlayerCharacter, ref: SlotRef, prefix: number, saveVersion: number): EditResult {
  const item = getSlot(c, ref)
  const record = itemById(item.netId)
  if (!record) return no('This slot is empty.')
  const check = checkPrefix(prefix, record, saveVersion)
  if (!check.ok && check.severity === 'error') return no(check.message)
  return done(setSlot(c, ref, { ...item, prefix }))
}

/** Judges only the amount, so another problem with a loaded item doesn't block it. */
export function setStack(c: PlayerCharacter, ref: SlotRef, stack: number): EditResult {
  const item = getSlot(c, ref)
  const record = itemById(item.netId)
  if (!record) return no('This slot is empty.')
  const amount = checkAmount(ref, record, stack)
  return amount.ok ? done(setSlot(c, ref, { ...item, stack })) : amount
}

export function setFavorite(c: PlayerCharacter, ref: SlotRef, on: boolean, saveVersion: number): EditResult {
  if (!canFavorite(ref, saveVersion)) return no("This character's file can't mark that slot as a favourite.")
  const item = getSlot(c, ref)
  if (item.netId === 0) return no('This slot is empty.')
  return done(setSlot(c, ref, { ...item, favorited: on }))
}

const byte = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 255
const below = (limit: number) => (n: unknown) => byte(n) && (n as number) < limit

export function setAppearance(c: PlayerCharacter, patch: Partial<PlayerAppearance>): EditResult {
  // Skin variants are numbered 0 to 11.
  const numbers: Record<string, (n: unknown) => boolean> = { hair: below(MaxHairStyles), hairDye: byte, skinVariant: below(12) }
  for (const [key, value] of Object.entries(patch)) {
    if (!Object.hasOwn(c.appearance, key)) return no(`There is no appearance setting "${key}".`)
    const check = numbers[key]
    const fits = check ? check(value) : typeof value === 'object' && value !== null && byte(value.r) && byte(value.g) && byte(value.b)
    if (!fits) return no(`That ${key} value is out of range.`)
  }
  return done({ ...c, appearance: structuredClone({ ...c.appearance, ...patch }) })
}

export function setName(c: PlayerCharacter, name: string): EditResult {
  const trimmed = name.trim()
  if (trimmed.length < 1 || trimmed.length > MaxNameLength) return no(`The name must be 1 to ${MaxNameLength} characters.`)
  return done({ ...c, name: trimmed })
}

const JOURNEY = 3

/** 0 Softcore, 1 Mediumcore, 2 Hardcore, 3 Journey. */
export function setDifficulty(c: PlayerCharacter, difficulty: number): EditResult {
  if (difficulty === c.difficulty) return done(c)
  if (difficulty === JOURNEY || c.difficulty === JOURNEY) return no("The game doesn't allow changing to or from Journey.")
  if (![0, 1, 2].includes(difficulty)) return no('That difficulty doesn\'t exist.')
  return done({ ...c, difficulty })
}

/** Life Crystals add 20 up to 400; Life Fruit then adds 5 up to 500. */
export function setLifeMax(c: PlayerCharacter, n: number): EditResult {
  const reachable = Number.isInteger(n) && n >= 100 && n <= 500 && (n <= 400 ? n % 20 === 0 : n % 5 === 0)
  return reachable ? done({ ...c, statLifeMax: n, statLife: n }) : no('Max life goes from 100 to 400 in steps of 20, then to 500 in steps of 5.')
}

/** Mana Crystals add 20, from 20 up to 200. */
export function setManaMax(c: PlayerCharacter, n: number): EditResult {
  const reachable = Number.isInteger(n) && n >= 20 && n <= 200 && n % 20 === 0
  return reachable ? done({ ...c, statManaMax: n, statMana: n }) : no('Max mana goes from 20 to 200 in steps of 20.')
}

export type BoosterKey =
  | 'usedAegisCrystal'
  | 'usedAegisFruit'
  | 'usedArcaneCrystal'
  | 'usedGalaxyPearl'
  | 'usedGummyWorm'
  | 'usedAmbrosia'
  | 'extraAccessory'
  | 'ateArtisanBread'
  | 'unlockedBiomeTorches'

export function setBooster(c: PlayerCharacter, key: BoosterKey, on: boolean): EditResult {
  // Torch God's Favor is two flags, set together as the loadout format does.
  const also = key === 'unlockedBiomeTorches' ? { usingBiomeTorches: on } : {}
  return done({ ...c, [key]: on, ...also })
}

export function applyLoadoutEdit(c: PlayerCharacter, loadout: Loadout): ApplyResult {
  return applyLoadout(c, loadout)
}
