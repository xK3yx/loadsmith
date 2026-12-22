import { describe, expect, it } from 'vitest'
import { canFavorite, canPlace, slotNote, trayState } from './rules.ts'
import { type SlotRef, getSlot, setSlot } from './slots.ts'
import { blank, it_ } from './testing.ts'

const acc = (index: number, loadout: 0 | 1 | 2 = 0): SlotRef => ({ area: 'armor', loadout, index })
const refused = (reason: string) => ({ ok: false, reason })

describe('slot addressing', () => {
  it('maps each area onto the file fields without changing the original', () => {
    const c = blank()
    const item = it_('DirtBlock')
    const cases: [SlotRef, (p: typeof c) => unknown][] = [
      [{ area: 'inventory', index: 49 }, (p) => p.inventory[49]],
      [{ area: 'coins', index: 0 }, (p) => p.inventory[50]],
      [{ area: 'ammo', index: 3 }, (p) => p.inventory[57]],
      [acc(9), (p) => p.armor[9]],
      [{ area: 'vanity', loadout: 0, index: 0 }, (p) => p.armor[10]],
      [{ area: 'dye', loadout: 1, index: 2 }, (p) => p.loadouts[1]!.dye[2]],
      [{ area: 'misc', index: 4 }, (p) => p.miscEquips[4]],
      [{ area: 'miscDye', index: 0 }, (p) => p.miscDyes[0]],
      [{ area: 'piggy', index: 0 }, (p) => p.bank1[0]],
      [{ area: 'safe', index: 0 }, (p) => p.bank2[0]],
      [{ area: 'forge', index: 0 }, (p) => p.bank3[0]],
      [{ area: 'void', index: 39 }, (p) => p.bank4[39]],
    ]
    for (const [ref, read] of cases) {
      const next = setSlot(c, ref, item)
      expect(read(next), ref.area).toEqual(item)
      expect(getSlot(next, ref), ref.area).toEqual(item)
      expect(getSlot(c, ref).netId, ref.area).toBe(0)
    }
  })

  it('finds the worn loadout in the main slots whichever one is active', () => {
    const c = { ...blank(), currentLoadoutIndex: 1 }
    const next = setSlot(c, acc(3, 1), it_('Aglet'))
    expect(next.armor[3]!.netId).toBe(it_('Aglet').netId)
    expect(setSlot(c, acc(3, 0), it_('Aglet')).loadouts[0]!.armor[3]!.netId).toBe(it_('Aglet').netId)
  })

  it('rejects a slot that does not exist', () => {
    expect(() => getSlot(blank(), { area: 'coins', index: 4 })).toThrow(RangeError)
    expect(() => getSlot(blank(), acc(10))).toThrow(RangeError)
  })
})

describe('canPlace', () => {
  const place = (ref: SlotRef, item = it_('DirtBlock'), c = blank()) => canPlace(c, ref, item, c.version)

  it('keeps armour, accessories and dyes in their own slots', () => {
    expect(place({ area: 'armor', loadout: 0, index: 0 }, it_('HermesBoots'))).toEqual(refused('Only head armour goes in this slot.'))
    expect(place({ area: 'armor', loadout: 0, index: 1 }, it_('CopperHelmet'))).toEqual(refused('Only body armour goes in this slot.'))
    expect(place({ area: 'armor', loadout: 0, index: 2 }, it_('CopperHelmet'))).toEqual(refused('Only leg armour goes in this slot.'))
    expect(place(acc(3), it_('RedDye'))).toEqual(refused('Only accessories go in this slot.'))
    expect(place({ area: 'dye', loadout: 0, index: 0 }, it_('HermesBoots'))).toEqual(refused('Only dyes go in this slot.'))
    expect(place({ area: 'miscDye', index: 0 }, it_('RedDye'))).toEqual({ ok: true })
    expect(place({ area: 'vanity', loadout: 0, index: 0 }, it_('FamiliarWig'))).toEqual({ ok: true })
    expect(place({ area: 'vanity', loadout: 0, index: 0 }, it_('DirtBlock'))).toEqual(
      refused('Only armour, accessories or vanity items go in this slot.'),
    )
  })

  it('allows one of each accessory, and one pair of wings, per loadout', () => {
    const c = setSlot(blank(), acc(3), it_('CelestialShell'))
    expect(place(acc(4), it_('CelestialShell'), c)).toEqual(refused('This loadout already has Celestial Shell.'))
    expect(place(acc(3), it_('CelestialShell'), c)).toEqual({ ok: true })
    expect(place(acc(4, 1), it_('CelestialShell'), c)).toEqual({ ok: true })
    const winged = setSlot(blank(), acc(3), it_('AngelWings'))
    expect(place(acc(4), it_('DemonWings'), winged)).toEqual(refused('This loadout already has wings (Angel Wings).'))
  })

  it('fills the misc slots in the game order', () => {
    const hook = it_('GrapplingHook')
    expect(place({ area: 'misc', index: 4 }, hook)).toEqual({ ok: true })
    expect(place({ area: 'misc', index: 0 }, hook)).toEqual(refused('Only pets go in this slot.'))
    expect(place({ area: 'misc', index: 1 }, hook)).toEqual(refused('Only light pets go in this slot.'))
    expect(place({ area: 'misc', index: 2 }, hook)).toEqual(refused('Only minecarts go in this slot.'))
    expect(place({ area: 'misc', index: 3 }, hook)).toEqual(refused('Only mounts go in this slot.'))
    expect(place({ area: 'misc', index: 4 }, it_('Fish'))).toEqual(refused('Only hooks go in this slot.'))
  })

  it('takes only coins in coin slots and ammo in ammo slots', () => {
    expect(place({ area: 'coins', index: 0 })).toEqual(refused('Only coins go in this slot.'))
    expect(place({ area: 'ammo', index: 0 })).toEqual(refused('Only ammo goes in this slot.'))
    expect(place({ area: 'ammo', index: 0 }, it_('GoldCoin'))).toEqual({ ok: true })
    expect(place({ area: 'piggy', index: 0 }, it_('Zenith'))).toEqual({ ok: true })
  })

  it('checks the amount', () => {
    const slot: SlotRef = { area: 'inventory', index: 0 }
    expect(place(slot, it_('DirtBlock', { stack: 10000 }))).toEqual(refused('The most this item stacks to is 9999.'))
    expect(place(slot, it_('DirtBlock', { stack: 0 }))).toEqual(refused('The amount must be a whole number of at least 1.'))
    expect(place({ area: 'dye', loadout: 0, index: 0 }, it_('RedDye', { stack: 2 }))).toEqual(refused('This slot holds one item.'))
  })

  it('checks the modifier', () => {
    expect(place({ area: 'inventory', index: 0 }, it_('Zenith', { prefix: 65 }))).toEqual(refused("Warding can't go on Zenith."))
  })

  it('knows what the save version has', () => {
    const old = blank(279)
    const item = { netId: 6195, stack: 1, prefix: 0, favorited: false }
    const verdict = canPlace(old, { area: 'inventory', index: 0 }, item, 279)
    expect(verdict.ok ? '' : verdict.reason).toMatch(/is newer than Terraria 1\.4\.4\.9, this character's version\.$/)
    expect(canPlace(old, { area: 'inventory', index: 0 }, { ...item, netId: 99999 }, 279)).toEqual(refused("Item 99999 doesn't exist."))
  })
})

describe('labels, favourites and tray states', () => {
  it('labels the two accessory slots that depend on the world', () => {
    expect(slotNote(acc(8))).toBe('Works in Expert/Master worlds (Demon Heart)')
    expect(slotNote({ area: 'dye', loadout: 2, index: 9 })).toBe('Works in Master worlds only')
    expect(slotNote(acc(7))).toBeUndefined()
    expect(slotNote({ area: 'inventory', index: 8 })).toBeUndefined()
  })

  it('offers favourites only where the file stores them', () => {
    expect(canFavorite({ area: 'piggy', index: 0 }, 300)).toBe(false)
    expect(canFavorite({ area: 'piggy', index: 0 }, 326)).toBe(false)
    expect(canFavorite({ area: 'inventory', index: 0 }, 279)).toBe(true)
    expect(canFavorite({ area: 'coins', index: 0 }, 279)).toBe(true)
    expect(canFavorite({ area: 'void', index: 0 }, 279)).toBe(true)
    expect(canFavorite(acc(0), 321)).toBe(false)
    expect(canFavorite(acc(0), 322)).toBe(true)
    expect(canFavorite({ area: 'misc', index: 0 }, 326)).toBe(false)
  })

  it('tells loaded rule breaks apart from the player changes', () => {
    const loaded = setSlot(setSlot(blank(), acc(3), it_('CelestialShell')), acc(4), it_('CelestialShell'))
    expect(trayState(loaded, loaded, acc(3))).toBe('warning')
    expect(trayState(loaded, loaded, acc(4))).toBe('warning')
    expect(trayState(loaded, loaded, acc(5))).toBe('empty')
    expect(trayState(loaded, setSlot(loaded, acc(4), it_('Aglet')), acc(4))).toBe('changed')
    expect(trayState(loaded, setSlot(loaded, acc(4), it_('Aglet')), acc(3))).toBe('ok')
  })
})
