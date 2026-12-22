// @vitest-environment jsdom
// On a slow connection the shell and load step show first, and a chosen file
// waits for the game data.

import { render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from '../../src/App.tsx'
import { useGameData } from '../../src/data/load.ts'
import { createEmptyPlayer, savePlayer } from '../../src/format/index.ts'

const gate = vi.hoisted(() => {
  let open = () => {}
  const opened = new Promise<void>((resolve) => (open = resolve))
  return { open: () => open(), opened }
})

vi.mock('../../src/ui/game.ts', async (original) => {
  await gate.opened
  return original()
})

describe('slow data', () => {
  it('shows the load step first and reads the file once the data arrives', async () => {
    const p = createEmptyPlayer(326)
    p.name = 'Slowpoke'
    const file = new File([(await savePlayer(p)) as Uint8Array<ArrayBuffer>], 'Slowpoke.plr')

    render(<App />)
    expect(screen.getByRole('heading', { name: 'Load your character' })).toBeTruthy()
    await userEvent.upload(screen.getByLabelText('Character file'), file)
    expect(screen.getByRole('button', { name: 'Reading…' })).toBeTruthy()

    gate.open()
    expect(await screen.findByRole('heading', { name: 'Your character' }, { timeout: 4000 })).toBeTruthy()
  })
})

describe('useGameData', () => {
  it('is ready once the data has loaded', async () => {
    const { result } = renderHook(() => useGameData())
    await waitFor(() => expect(result.current.ready).toBe(true))
    expect(result.current.data?.itemById(4956)?.name).toBe('Zenith')
  })
})
