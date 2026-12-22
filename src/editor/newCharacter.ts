// A new character is the shipped blank template, patched. Nothing is built
// from scratch.

import { saveVersionFor } from '../data/index.ts'
import { type PlayerAppearance, type PlayerCharacter, emptyItem, loadPlayer } from '../format/index.ts'
import { type EditResult, setAppearance, setName } from './edits.ts'

// Inlined as data URLs: the page's security policy blocks fetching them.
const files = import.meta.glob<string>('../data/templates/*.plr', { query: '?inline', import: 'default' })

const path = (version: string) => `../data/templates/blank-${version}.plr`

export function availableTemplates(): { version: string; saveVersion: number }[] {
  return Object.keys(files).flatMap((file) => {
    const version = /blank-([\d.]+)\.plr$/.exec(file)?.[1]
    const saveVersion = version === undefined ? undefined : saveVersionFor(version)
    return saveVersion === undefined ? [] : [{ version: version!, saveVersion }]
  })
}

export async function templateBytes(version: string): Promise<Uint8Array> {
  const load = files[path(version)]
  if (!load) throw new Error(`No template for ${version}.`)
  const url = await load()
  return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
}

function done(result: EditResult): PlayerCharacter {
  if (!result.ok) throw new Error(result.reason)
  return result.character
}

export interface NewCharacter {
  version: string
  name: string
  /** 0 Softcore, 1 Mediumcore, 2 Hardcore, 3 Journey (chosen at creation only). */
  difficulty: 0 | 1 | 2 | 3
  appearance?: Partial<PlayerAppearance>
  /** Leave out the starting kit. */
  startEmpty?: boolean
}

export async function newCharacter({ version, name, difficulty, appearance, startEmpty }: NewCharacter): Promise<PlayerCharacter> {
  let c = await loadPlayer(await templateBytes(version))
  if (![0, 1, 2, 3].includes(difficulty)) throw new Error("That difficulty doesn't exist.")
  c = { ...done(setName(c, name)), difficulty }
  if (appearance) c = done(setAppearance(c, appearance))
  if (startEmpty) c = { ...c, inventory: c.inventory.map(() => emptyItem()) }
  return c
}
