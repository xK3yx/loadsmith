// The app shell must paint before the item data arrives, so nothing the entry
// imports statically may lead to it.

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = join(import.meta.dirname, '..', '..', 'src')

/** Files reached from the entry by static imports, ignoring type-only ones. */
function reachable(from: string, seen = new Set<string>()): Set<string> {
  if (seen.has(from)) return seen
  seen.add(from)
  if (!/\.tsx?$/.test(from)) return seen
  const text = readFileSync(from, 'utf8')
  for (const m of text.matchAll(/^(?:import|export)(?!\s+type\b)[^'"()]*?['"](\.[^'"?]+)(?:\?raw)?['"]/gm)) {
    const next = join(dirname(from), m[1]!)
    if (existsSync(next)) reachable(next, seen)
  }
  return seen
}

describe('entry chunk', () => {
  it('imports no game data', () => {
    const files = [...reachable(join(SRC, 'main.tsx'))].map((f) => relative(SRC, f).replaceAll('\\', '/'))
    expect(files).toContain('ui/LoadStep.tsx')
    expect(files.filter((f) => /^data\/(tedit|rules)\//.test(f))).toEqual([])
  })
})
