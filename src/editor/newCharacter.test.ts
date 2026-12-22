import { describe, expect, it } from 'vitest'
import { loadPlayer, savePlayer } from '../format/index.ts'
import { availableTemplates, newCharacter, templateBytes } from './newCharacter.ts'

const VERSION = '1.4.5.8'
const missing = !availableTemplates().some((t) => t.version === VERSION)
const title = missing
  ? `new characters (SKIPPED: src/data/templates/blank-${VERSION}.plr is not there yet; it needs the owner's blank character, see tests/fixtures/README.md)`
  : 'new characters'

describe('templates', () => {
  it('refuses a version with no template', async () => {
    await expect(newCharacter({ version: '1.4.4.9', name: 'Ari', difficulty: 0 })).rejects.toThrow('No template for 1.4.4.9.')
  })
})

describe.skipIf(missing)(title, () => {
  const template = async () => loadPlayer(await templateBytes(VERSION))

  it('changes only the name and difficulty, through a save and load', async () => {
    const made = await newCharacter({ version: VERSION, name: 'Ari', difficulty: 3 })
    const back = await loadPlayer(await savePlayer(made))
    expect(back).toEqual({ ...(await template()), name: 'Ari', difficulty: 3 })
  })

  it('applies the chosen looks', async () => {
    const made = await newCharacter({ version: VERSION, name: 'Ari', difficulty: 0, appearance: { hair: 7 } })
    expect(made.appearance).toEqual({ ...(await template()).appearance, hair: 7 })
  })

  it('can start with an empty inventory', async () => {
    const made = await newCharacter({ version: VERSION, name: 'Ari', difficulty: 0, startEmpty: true })
    expect(made.inventory.every((i) => i.netId === 0)).toBe(true)
  })

  it('refuses a name, difficulty or look the game would not take', async () => {
    const ask = { version: VERSION, name: 'Ari', difficulty: 0 as const }
    await expect(newCharacter({ ...ask, name: ' ' })).rejects.toThrow('The name must be 1 to 20 characters.')
    await expect(newCharacter({ ...ask, difficulty: 4 as never })).rejects.toThrow("That difficulty doesn't exist.")
    await expect(newCharacter({ ...ask, appearance: { hair: 999 } })).rejects.toThrow('That hair value is out of range.')
  })
})
