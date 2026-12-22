// The shipped template is a byte copy of the owner's unplayed character.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '..', '..')
const fixture = join(ROOT, 'tests', 'fixtures', 'blank.plr')
const template = join(ROOT, 'src', 'data', 'templates', 'blank-1.4.5.8.plr')
const missing = !existsSync(fixture) && !existsSync(template)

describe.skipIf(missing)(missing ? "blank template (SKIPPED: the owner's blank.plr is not there yet)" : 'blank template', () => {
  it('cannot drift from tests/fixtures/blank.plr', () => {
    expect(readFileSync(template).equals(readFileSync(fixture))).toBe(true)
  })
})
