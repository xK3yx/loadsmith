// The rule for "no slot knows what to do with this item", shared by the app
// and scripts/check-categories.ts. Type imports only, so node can run it.

import type { ItemRecord } from './types.ts'

/** Not armour, an accessory, a classed weapon, a placeable, or in any category. */
export function isUncategorized(item: ItemRecord, categorized: ReadonlySet<number>, weaponKeys: ReadonlySet<string>): boolean {
  return !item.armor && !item.accessory && !item.placeable && !(item.key && weaponKeys.has(item.key)) && !categorized.has(item.id)
}
