import { describe, expect, it } from 'vitest'
import { applyLoadoutEdit } from '../../src/editor/edits.ts'
import { createEmptyPlayer } from '../../src/format/index.ts'
import { applyLoadout, parseLoadoutText } from '../../src/loadout/index.ts'
import { planExampleText } from './helpers.ts'

describe('applying a loadout in the editor', () => {
  it('gives exactly what applyLoadout gives', () => {
    const parsed = parseLoadoutText(planExampleText())
    if (!parsed.ok) throw new Error('parse')
    const c = createEmptyPlayer(326)
    c.difficulty = 3
    const result = applyLoadoutEdit(c, parsed.loadout)
    expect(result.ok).toBe(true)
    expect(result).toEqual(applyLoadout(c, parsed.loadout))
  })
})
