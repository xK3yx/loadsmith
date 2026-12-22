import { describe, expect, it } from 'vitest'
import { loadGameData } from './load.ts'

describe('loadGameData', () => {
  it('loads once and hands back the same data', async () => {
    const first = loadGameData()
    expect(loadGameData()).toBe(first)
    const data = await first
    expect(data.itemById(4956)?.name).toBe('Zenith')
    expect(await loadGameData()).toBe(data)
  })
})
