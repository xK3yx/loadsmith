// Loads the game data after the first paint, as a separate chunk.

import { useCallback, useEffect, useState } from 'react'

export type GameData = typeof import('./sync.ts')

/** Runs `load` once and shares the result; a failed load can be tried again. */
export function once<T>(load: () => Promise<T>): () => Promise<T> {
  let result: Promise<T> | undefined
  return () =>
    (result ??= load().catch((err: unknown) => {
      result = undefined
      throw err
    }))
}

/** Starts a load once the component is on screen. `load` asks again. */
export function useLoaded<T>(loader: () => Promise<T>): { value: T | undefined; load: () => Promise<T> } {
  const [value, setValue] = useState<T>()
  const load = useCallback(async () => {
    const loaded = await loader()
    setValue(() => loaded)
    return loaded
  }, [loader])
  useEffect(() => {
    // A failure here is reported when something needs the data, which calls load again.
    loader().then(
      (loaded) => setValue(() => loaded),
      () => {},
    )
  }, [loader])
  return { value, load }
}

export const loadGameData: () => Promise<GameData> = once(() => import('./sync.ts'))

export function useGameData(): { ready: boolean; data: GameData | undefined } {
  const { value } = useLoaded(loadGameData)
  return { ready: value !== undefined, data: value }
}
