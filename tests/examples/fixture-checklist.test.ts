// The checklist asks the owner to paste a loadout into Loadsmith, so it has
// to apply cleanly to a freshly created 1.4.5.8 character.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createEmptyPlayer } from '../../src/format/index.ts'
import { applyLoadout, parseLoadoutText } from '../../src/loadout/index.ts'

const readme = () => readFileSync(join(import.meta.dirname, '..', 'fixtures', 'README.md'), 'utf8')

describe('fixture checklist loadout', () => {
  it('applies to a new 1.4.5.8 Softcore character with nothing to fix', () => {
    const json = /```json\n([\s\S]*?)```/.exec(readme().replace(/\r\n/g, '\n'))?.[1] ?? ''
    const parsed = parseLoadoutText(json)
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues))
    const result = applyLoadout(createEmptyPlayer(326), parsed.loadout)
    if (!result.ok) throw new Error(JSON.stringify(result.errors))
    expect(result.preview.warnings).toEqual([])
    const c = result.character
    expect(c.miscEquips.every((i) => i.netId !== 0)).toBe(true)
    expect(c.inventory.slice(50, 54).every((i) => i.netId !== 0)).toBe(true)
    expect([c.bank1, c.bank2, c.bank3, c.bank4].every((b) => b.some((i) => i.netId !== 0))).toBe(true)
    expect(c.inventory.some((i) => i.favorited)).toBe(true)
  })
})
