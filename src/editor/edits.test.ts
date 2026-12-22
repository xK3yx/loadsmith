import { describe, expect, it } from 'vitest'
import { diff } from './diff.ts'
import {
  type EditResult,
  emptySlot,
  moveItem,
  placeItem,
  setAppearance,
  setBooster,
  setDifficulty,
  setFavorite,
  setLifeMax,
  setManaMax,
  setName,
  setPrefix,
  setStack,
} from './edits.ts'
import { commit, createHistory, redo, undo } from './history.ts'
import { type SlotRef, getSlot, setSlot } from './slots.ts'
import { blank, it_ } from './testing.ts'

const inv = (index: number): SlotRef => ({ area: 'inventory', index })
const vault = (index: number): SlotRef => ({ area: 'void', index })
const accessory = (index: number): SlotRef => ({ area: 'armor', loadout: 0, index })
const done = (r: EditResult) => {
  if (!r.ok) throw new Error(r.reason)
  return r.character
}

describe('placing and moving', () => {
  it('places an item without touching the original, and undo gives it back', () => {
    const original = blank()
    const copy = structuredClone(original)
    const history = commit(createHistory(original), done(placeItem(original, inv(0), it_('Zenith'), 326)))
    expect(getSlot(history.present, inv(0))).toEqual(it_('Zenith'))
    expect(original).toStrictEqual(copy)
    expect(undo(history).present).toStrictEqual(original)
  })

  it('refuses a second copy of an accessory and changes nothing', () => {
    const c = setSlot(blank(), accessory(3), it_('CelestialShell'))
    const copy = structuredClone(c)
    expect(placeItem(c, accessory(4), it_('CelestialShell'), 326)).toEqual({
      ok: false,
      reason: 'This loadout already has Celestial Shell.',
    })
    expect(c).toStrictEqual(copy)
  })

  it('drops the favourite where the file cannot store it', () => {
    const c = done(placeItem(blank(), { area: 'piggy', index: 0 }, it_('Zenith', { favorited: true }), 326))
    expect(c.bank1[0]!.favorited).toBe(false)
  })

  it('swaps two occupied slots, and one undo restores both', () => {
    const c = setSlot(setSlot(blank(), inv(0), it_('Zenith', { favorited: true })), vault(3), it_('DirtBlock', { stack: 50 }))
    const next = done(moveItem(c, inv(0), vault(3), 326))
    expect(getSlot(next, vault(3))).toEqual(it_('Zenith', { favorited: true }))
    expect(getSlot(next, inv(0))).toEqual(it_('DirtBlock', { stack: 50 }))
    expect(undo(commit(createHistory(c), next)).present).toStrictEqual(c)
    const changes = diff(c, next)
    expect(changes).toHaveLength(2)
    expect(changes).toMatchObject([
      { kind: 'slot', ref: inv(0), type: 'replaced', movedFrom: vault(3) },
      { kind: 'slot', ref: vault(3), type: 'replaced', movedFrom: inv(0) },
    ])
  })

  it('swaps two accessories of one loadout', () => {
    const c = setSlot(setSlot(blank(), accessory(3), it_('Aglet')), accessory(4), it_('HermesBoots'))
    const next = done(moveItem(c, accessory(3), accessory(4), 326))
    expect(next.armor[4]!.netId).toBe(c.armor[3]!.netId)
    expect(next.armor[3]!.netId).toBe(c.armor[4]!.netId)
  })

  it('checks both directions of a swap', () => {
    const hook: SlotRef = { area: 'misc', index: 4 }
    const c = setSlot(setSlot(blank(), inv(0), it_('DirtBlock')), hook, it_('GrapplingHook'))
    expect(moveItem(c, hook, inv(0), 326)).toEqual({ ok: false, reason: 'Only hooks go in this slot.' })
    expect(moveItem(c, inv(1), inv(2), 326)).toEqual({ ok: false, reason: "There's nothing to move." })
    expect(done(moveItem(c, hook, inv(5), 326)).inventory[5]).toEqual(it_('GrapplingHook'))
  })

  it('empties a slot', () => {
    const c = setSlot(blank(), inv(0), it_('Zenith'))
    expect(getSlot(done(emptySlot(c, inv(0))), inv(0))).toEqual({ netId: 0, stack: 0, prefix: 0, favorited: false })
  })
})

describe('changing one thing about a slot', () => {
  const c = setSlot(setSlot(blank(), inv(0), it_('Zenith')), inv(1), it_('DirtBlock'))

  it('sets the modifier, amount and favourite', () => {
    expect(getSlot(done(setPrefix(c, inv(0), 81, 326)), inv(0)).prefix).toBe(81)
    expect(setPrefix(c, inv(0), 65, 326)).toEqual({ ok: false, reason: "Warding can't go on Zenith." })
    expect(getSlot(done(setStack(c, inv(1), 9999)), inv(1)).stack).toBe(9999)
    expect(setStack(c, inv(1), 10000)).toEqual({ ok: false, reason: 'The most this item stacks to is 9999.' })
    expect(getSlot(done(setFavorite(c, inv(0), true, 326)), inv(0)).favorited).toBe(true)
  })

  it('refuses an empty slot and a favourite the file cannot store', () => {
    expect(setStack(c, inv(9), 2)).toEqual({ ok: false, reason: 'This slot is empty.' })
    const piggy: SlotRef = { area: 'piggy', index: 0 }
    expect(setFavorite(setSlot(c, piggy, it_('Zenith')), piggy, true, 321)).toEqual({
      ok: false,
      reason: "This character's file can't mark that slot as a favourite.",
    })
  })
})

describe('character edits', () => {
  it('limits the name to what the game takes', () => {
    expect(done(setName(blank(), '  Ari ')).name).toBe('Ari')
    const refused = { ok: false, reason: 'The name must be 1 to 20 characters.' }
    expect(setName(blank(), '   ')).toEqual(refused)
    expect(setName(blank(), 'x'.repeat(21))).toEqual(refused)
  })

  it('never switches to or from Journey', () => {
    const refused = { ok: false, reason: "The game doesn't allow changing to or from Journey." }
    expect(done(setDifficulty(blank(), 2)).difficulty).toBe(2)
    expect(setDifficulty(blank(), 3)).toEqual(refused)
    expect(setDifficulty({ ...blank(), difficulty: 3 }, 0)).toEqual(refused)
  })

  it('follows the Life Crystal, Life Fruit and Mana Crystal steps', () => {
    for (const n of [100, 400, 410, 450, 455, 500]) expect(done(setLifeMax(blank(), n)).statLifeMax, `${n}`).toBe(n)
    for (const n of [80, 110, 390, 402, 505]) expect(setLifeMax(blank(), n).ok, `${n}`).toBe(false)
    expect(done(setManaMax(blank(), 200)).statMana).toBe(200)
    for (const n of [0, 30, 220]) expect(setManaMax(blank(), n).ok, `${n}`).toBe(false)
  })

  it('switches boosters, both Torch God flags together', () => {
    const c = done(setBooster(blank(), 'unlockedBiomeTorches', true))
    expect([c.unlockedBiomeTorches, c.usingBiomeTorches]).toEqual([true, true])
    expect(done(setBooster(blank(), 'usedGummyWorm', true)).usedGummyWorm).toBe(true)
  })

  it('takes only appearance values the file can hold', () => {
    const c = done(setAppearance(blank(), { hair: 12, hairColor: { r: 1, g: 2, b: 3 } }))
    expect(c.appearance.hair).toBe(12)
    expect(c.appearance.hairColor).toEqual({ r: 1, g: 2, b: 3 })
    for (const patch of [{ hair: 228 }, { skinVariant: 12 }, { hairDye: -1 }, { eyeColor: { r: 256, g: 0, b: 0 } }]) {
      expect(setAppearance(blank(), patch).ok, JSON.stringify(patch)).toBe(false)
    }
  })
})

describe('history', () => {
  it('keeps 100 steps and drops the oldest', () => {
    let h = createHistory(blank())
    for (let i = 1; i <= 101; i++) h = commit(h, { ...h.present, taxMoney: i })
    let steps = 0
    for (; h.canUndo; steps++) h = undo(h)
    expect(steps).toBe(100)
    expect(h.present.taxMoney).toBe(1)
  })

  it('redoes, and forgets the redo after a new change', () => {
    const start = createHistory(blank())
    expect([start.canUndo, start.canRedo]).toEqual([false, false])
    const one = commit(start, { ...start.present, taxMoney: 1 })
    const back = undo(one)
    expect(back.canRedo).toBe(true)
    expect(redo(back).present.taxMoney).toBe(1)
    expect(commit(back, { ...back.present, taxMoney: 2 }).canRedo).toBe(false)
    expect(commit(one, one.present)).toBe(one)
  })
})
