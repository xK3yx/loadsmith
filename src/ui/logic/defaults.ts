// Starting values the app state needs. Kept apart from prompt.ts so the first
// screen doesn't pull in the game data.

import type { PromptChoices } from './prompt.ts'

export const DEFAULT_CHOICES: PromptChoices = { goal: 'bosses', bestModifiers: true }

export const PERFECT_GEAR_LOADOUT = { schema: 'loadsmith/1', best_modifiers: true } as const
