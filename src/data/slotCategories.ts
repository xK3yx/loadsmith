// Which slots an item fits, from rules/slot-categories.json.

import { itemById } from './items.ts'
import { SLOT_CATEGORIES, type SlotCategory } from './rules/index.ts'
import { isUncategorized } from './uncategorized.ts'
import { WEAPON_CLASSES } from './weapons.ts'

export type { SlotCategory } from './rules/index.ts'

const byCategory = new Map(Object.entries(SLOT_CATEGORIES).map(([c, ids]) => [c as SlotCategory, new Set(ids)]))
const categorized = new Set(Object.values(SLOT_CATEGORIES).flat())
const weaponKeys = new Set(Object.keys(WEAPON_CLASSES))

export function categoryOf(id: number): SlotCategory[] {
  return [...byCategory].filter(([, ids]) => ids.has(id)).map(([c]) => c)
}

export function isCategory(id: number, category: SlotCategory): boolean {
  return byCategory.get(category)!.has(id)
}

export function uncategorized(ids: number[]): number[] {
  return ids.filter((id) => {
    const item = itemById(id)
    return item !== undefined && isUncategorized(item, categorized, weaponKeys)
  })
}
