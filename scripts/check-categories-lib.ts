import type { ItemRecord } from '../src/data/types.ts'
import { isUncategorized } from '../src/data/uncategorized.ts'

/** Items added since `before` that no slot category covers. */
export function newUncategorized(
  before: readonly ItemRecord[],
  after: readonly ItemRecord[],
  categorized: ReadonlySet<number>,
  weaponKeys: ReadonlySet<string>,
): ItemRecord[] {
  const old = new Set(before.map((i) => i.id))
  return after.filter((i) => !old.has(i.id) && isUncategorized(i, categorized, weaponKeys))
}
