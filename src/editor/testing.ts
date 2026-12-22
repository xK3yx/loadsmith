// Small builders shared by the editor tests.

import { itemByKey } from '../data/index.ts'
import { type PlayerCharacter, type PlayerItem, createEmptyPlayer } from '../format/index.ts'

export function id(key: string): number {
  const item = itemByKey(key)
  if (!item) throw new Error(`No item ${key}`)
  return item.id
}

export function it_(key: string, extra: Partial<PlayerItem> = {}): PlayerItem {
  return { netId: id(key), stack: 1, prefix: 0, favorited: false, ...extra }
}

export function blank(version = 326): PlayerCharacter {
  return createEmptyPlayer(version)
}
