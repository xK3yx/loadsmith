import { describe, expect, it } from 'vitest'
import { diff } from './diff.ts'
import { type SlotRef, setSlot } from './slots.ts'
import { blank, it_ } from './testing.ts'

const inv: SlotRef = { area: 'inventory', index: 0 }

describe('diff', () => {
  it('finds nothing on an unchanged character', () => {
    const c = setSlot(blank(), inv, it_('Zenith'))
    expect(diff(c, structuredClone(c))).toEqual([])
  })

  it('names what changed in a slot', () => {
    const from = setSlot(blank(), inv, it_('DirtBlock'))
    const type = (to: typeof from, original = from) => diff(original, to).map((c) => c.kind === 'slot' && c.type)
    expect(type(setSlot(from, inv, it_('Torch')))).toEqual(['replaced'])
    expect(type(setSlot(from, inv, it_('DirtBlock', { stack: 2 })))).toEqual(['stack'])
    expect(type(setSlot(from, inv, it_('DirtBlock', { favorited: true })))).toEqual(['favorite'])
    expect(type(setSlot(from, inv, it_('DirtBlock', { prefix: 1 })))).toEqual(['modifier'])
    expect(type(setSlot(from, inv, { netId: 0, stack: 0, prefix: 0, favorited: false }))).toEqual(['removed'])
    expect(type(from, blank())).toEqual(['added'])
  })

  it('looks in every loadout once', () => {
    const c = blank()
    const next = setSlot(setSlot(c, { area: 'dye', loadout: 2, index: 0 }, it_('RedDye')), { area: 'vanity', loadout: 0, index: 1 }, it_('FamiliarShirt'))
    expect(diff(c, next).map((x) => x.kind === 'slot' && x.ref)).toEqual([
      { area: 'vanity', loadout: 0, index: 1 },
      { area: 'dye', loadout: 2, index: 0 },
    ])
  })

  it('lists stats, appearance and research', () => {
    const c = blank()
    const next = {
      ...c,
      name: 'Ari',
      statLifeMax: 500,
      appearance: { ...c.appearance, hair: 3 },
      creativeSacrifices: [{ key: 'DirtBlock', value: 100 }],
    }
    expect(diff(c, next)).toEqual([
      { kind: 'stat', field: 'name', before: '', after: 'Ari' },
      { kind: 'stat', field: 'statLifeMax', before: 100, after: 500 },
      { kind: 'appearance', field: 'hair', before: 0, after: 3 },
      { kind: 'research', id: 'DirtBlock', before: 0, after: 100 },
    ])
  })
})
