import { describe, expect, it } from 'vitest'
import { newUncategorized } from '../../scripts/check-categories-lib.ts'
import { itemById, itemByKey } from './items.ts'
import { SLOT_CATEGORIES } from './rules/index.ts'
import { categoryOf, isCategory, uncategorized } from './slotCategories.ts'

const id = (key: string) => itemByKey(key)!.id

describe('slot categories', () => {
  it('only lists items that exist', () => {
    for (const [category, ids] of Object.entries(SLOT_CATEGORIES)) {
      expect(ids.filter((i) => !itemById(i)), category).toEqual([])
    }
  })

  it('sorts items into their slots', () => {
    expect(isCategory(4956 /* Zenith */, 'dye')).toBe(false)
    expect(isCategory(id('GoldCoin'), 'coin')).toBe(true)
    expect(isCategory(84 /* Grappling Hook */, 'hook')).toBe(true)
    expect(isCategory(id('LunarHook'), 'hook')).toBe(true)
    expect(isCategory(id('CosmicCarKey'), 'mount')).toBe(true)
    expect(isCategory(id('MinecartMech'), 'minecart')).toBe(true)
    expect(isCategory(id('MinecartMech'), 'mount')).toBe(false)
    expect(isCategory(id('MinecartTrack'), 'mount')).toBe(false)
    expect(isCategory(id('LifeHairDye'), 'hairDye')).toBe(true)
    expect(isCategory(id('LifeHairDye'), 'dye')).toBe(false)
    expect(isCategory(id('Fish'), 'pet')).toBe(true)
    expect(isCategory(id('ShadowOrb'), 'lightPet')).toBe(true)
    // Bait is used from the ammo slots, so it goes there too.
    expect(isCategory(id('MasterBait'), 'ammo')).toBe(true)
    expect(categoryOf(id('GoldCoin'))).toEqual(['ammo', 'coin'])
  })

  it('keeps pets and light pets apart', () => {
    expect(SLOT_CATEGORIES.pet.filter((i) => SLOT_CATEGORIES.lightPet.includes(i))).toEqual([])
  })

  it('finds items that nothing places', () => {
    const ids = [id('Zenith'), id('CopperHelmet'), id('HermesBoots'), id('DirtBlock'), id('RedDye'), id('FallenStar'), id('FamiliarWig')]
    expect(uncategorized(ids)).toEqual([])
    expect(uncategorized([id('Torch'), id('Gel'), id('LifeCrystal')])).toEqual([id('LifeCrystal')])
  })

  it('reports only new uncategorized items for the weekly update', () => {
    const item = (n: number, extra = {}) => ({ id: n, name: `New ${n}`, key: `New${n}`, maxStack: 1, ...extra })
    const found = newUncategorized([item(1)], [item(1), item(2), item(3, { placeable: true }), item(4), item(5)], new Set([4]), new Set(['New5']))
    expect(found.map((i) => i.id)).toEqual([2])
  })
})
