import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(join(import.meta.dirname, '..', '..', path), 'utf8')

describe('weekly update workflow', () => {
  // TEdit renamed master to main once; HEAD is whatever GitHub calls default today.
  it('syncs from the default branch of TEdit, whatever its name', () => {
    expect(read('.github/workflows/update.yml')).toMatch(/npm run sync-data -- --ref HEAD$/m)
  })

  it('names no TEdit branch in the workflow, scripts or docs', () => {
    for (const path of ['.github/workflows/update.yml', 'scripts/sync-data.ts', 'scripts/update-report.ts', 'scripts/update-report-lib.ts', 'README.md', 'PLAN.md']) {
      expect(read(path), path).not.toMatch(/--ref (master|main)\b|TEdit master/)
    }
  })
})
