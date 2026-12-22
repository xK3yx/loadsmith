// npm run check-categories -- --before <dir>
//
// Prints (as Markdown, for the weekly pull request) the items added since
// <dir>/items.json that have no slot category in
// src/data/rules/slot-categories.json.

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ItemRecord } from '../src/data/types.ts'
import { newUncategorized } from './check-categories-lib.ts'

const ROOT = join(import.meta.dirname, '..')
const MAX_LISTED = 100

async function json<T>(...path: string[]): Promise<T> {
  return JSON.parse(await readFile(join(...path), 'utf8')) as T
}

const at = process.argv.indexOf('--before')
const before = at === -1 ? undefined : process.argv[at + 1]
if (!before) throw new Error('Missing --before')

const categories = await json<Record<string, unknown>>(ROOT, 'src', 'data', 'rules', 'slot-categories.json')
const classes = await json<{ weapons: { key: string }[] }>(ROOT, 'src', 'data', 'rules', 'weapon-classes.json')
const found = newUncategorized(
  await json<ItemRecord[]>(before, 'items.json'),
  await json<ItemRecord[]>(ROOT, 'src', 'data', 'tedit', 'items.json'),
  new Set(Object.entries(categories).flatMap(([name, ids]) => (name === '_sources' ? [] : (ids as number[])))),
  new Set(classes.weapons.map((w) => w.key)),
)

console.log('\n## New items with no slot category\n')
if (found.length === 0) console.log('None.')
for (const item of found.slice(0, MAX_LISTED)) console.log(`- ${item.name} (${item.id})`)
if (found.length > MAX_LISTED) console.log(`- and ${found.length - MAX_LISTED} more`)
