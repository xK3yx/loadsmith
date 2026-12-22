import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { slimItems } from '../../scripts/sync-data-lib.ts'
import { ITEMS } from '../../src/data/items.ts'
import type { ItemRecord } from '../../src/data/types.ts'

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'src', 'data', 'tedit', file), 'utf8'))

describe('items.min.json', () => {
  it('is what sync-data makes from items.json', () => {
    expect(read('items.min.json')).toEqual(slimItems(read('items.json') as ItemRecord[]))
  })

  it('loses nothing the app reads', () => {
    expect(ITEMS).toEqual(read('items.json'))
  })
})
