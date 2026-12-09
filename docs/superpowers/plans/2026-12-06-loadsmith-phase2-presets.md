# Loadsmith Phase 2: "Make it max" Presets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use anthropic-skills:lean-plan-execution with superpowers:executing-plans: do the tasks yourself in this session, one at a time, no implementer subagents. Before the PR, run one realistic end-to-end check (see CLAUDE.md, Working lean). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One click builds the most powerful character for a class, valid for the character's game version. Built-in presets are written as `loadsmith/1` loadouts, have per-item fallbacks for older versions, go through the existing `applyLoadout`, and are checked weekly.

**Architecture:**
- **Presets file:** `src/data/presets/presets.json` holds one `loadsmith/1` loadout per class, plus a fallback map.
- **`buildPreset`** resolves fallbacks for the save version and returns a plain `Loadout`.
- **`makeItMax`** = `applyLoadoutEdit(character, buildPreset(...))`, so validation, displaced-item placement and the preview are the existing tested code.
- **UI:** a "Make it max" button joins today's load screen (the full editor UI is phase 3).

**Tech Stack:** TypeScript, zod, Vitest, existing `src/loadout` and `src/data`, `src/editor` from phase 1.

**Spec:** `docs/superpowers/specs/2026-12-06-loadsmith-editor-design.md` (§5.3, §5.8 phase 2)

## Global Constraints

- **Branch:** `phase2/presets` from `rebuild` (after phase 1 merged); PR into `rebuild`. Commits by xK3yx, plain imperative subjects, no AI trailers.
- **Classes:** `melee | ranged | magic | summon | all-rounder` (the schema's names).
- **Tier:** endgame only (post-Moon Lord).
- **Loadout layout** follows `prompt/loadout-prompt.md`'s rules: loadout 1 = the class's main combat set, 2 = defensive, 3 = exploring/mobility; weapons on the hotbar; potions and ammo in inventory; the all-rounder puts three classes across the three loadouts as the prompt describes.
- **Modifiers and stats:** every preset sets `best_modifiers: true` and `character: { max_life: 500, max_mana: 200, demon_heart: true, minecart_upgrade: true, boosters: "all" }`; Journey characters also get `journey_research: "full"`.
- **Version-safe:** a built preset never contains an item or modifier newer than the save version. Every item newer than 1.4.4.9 has a fallback chain ending in an item that exists in 1.4.4.9.
- **Sources:** credit the Terraria Wiki class setups page (facts and links only, no copied text), recorded in the file's `_sources`.

## Review Focus

1. **A 1.4.4.9 save:** "Make it max" swaps every newer item for its fallback, and the preview's notes say which ("Shellphone isn't in 1.4.4.9; used Cell Phone").
2. **A full inventory and storages:** displaced items follow `applyLoadout`'s existing policy; anything that can't fit is listed, and the download is blocked until the player resolves it (today's behaviour).
3. **Running "Make it max" twice:** the second run produces no changes (idempotent).
4. **A Journey character:** research is set to full for preset items; a Classic character's research fields are untouched.
5. **The weekly sync renames or removes a preset item:** the update report flags it, and the preset test fails loudly with the item name.

---

### Task 1: Preset format and builder

**Files:**
- Create: `src/data/presets/presets.json` (a two-class stub for tests until Task 2), `src/data/presets/index.ts`
- Test: `src/data/presets/presets.test.ts`

**Interfaces:**
- **JSON:** `{ "_sources": [{title, url}], "fallbacks": { "<item name>": ["<older item>", ...] }, "presets": { "<class>": <loadsmith/1 Loadout> } }`, with each preset's `class` field set.
- `PresetFile = z.object({...})`, validated with the existing `LoadoutSchema` for each preset.
- `buildPreset(cls: Class, saveVersion: number, mode: 'classic'|'journey') -> { loadout: Loadout; substitutions: {from: string, to: string}[] }`:
  - walks every item ref in the loadout (use the existing loadout traversal helper if there is one; else a local walker over armor/accessories/weapons/hotbar/ammo/equipment/loadouts/items/storage)
  - replaces each item newer than `saveVersion` with the first fallback that exists in that version
  - sets `journey_research` only for journey mode
  - throws `PresetError` if an item has no valid fallback

- [ ] **Step 1: Write failing tests** (stub presets: melee, and magic using Shellphone, with fallback Cell Phone)
  - built for 1.4.5.8 → no substitutions
  - built for 1.4.4.9 → Shellphone→Cell Phone recorded
  - classic mode has no `journey_research`
  - a stub item with no fallback → `PresetError` naming it
  - every built preset passes `LoadoutSchema` and the existing `validate` with no errors against a fixture character of that version
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `Add the preset format and version-aware builder`

### Task 2: Draft the five presets. **Owner STOP**

**Files:**
- Modify: `src/data/presets/presets.json`
- Create: `docs/presets-review.md`

- [ ] **Step 1:** Draft five endgame presets from the wiki's class setups (endgame/post-Moon Lord section) and the game data:
  - armour, 7 accessories, weapons, ammo, potions and buff items, hook, mount, light pet, and loadouts 2 and 3 per the prompt's rules
  - fallback chains for every item added after 1.4.4.9 (use `since` from the item data)
  - every name must resolve with `itemByName` (the test enforces it)
- [ ] **Step 2:** Generate `docs/presets-review.md`: per class, a table of slot → item → modifier, the fallbacks, and one line on why each pick (from the wiki facts), with links.
- [ ] **Step 3:** Run `npm test`. Expected: the presets test passes for all five classes, for 1.4.4.9 and 1.4.5.8 targets.
- [ ] **Step 4: Commit** `Add endgame presets for all five classes`
- [ ] **STOP: owner reads `docs/presets-review.md` and approves or asks for swaps** before Task 3.

### Task 3: makeItMax

**Files:**
- Create: `src/editor/makeItMax.ts`
- Test: `src/editor/makeItMax.test.ts`, `tests/loadout/apply-saves.test.ts` (add preset cases on the fixtures)

**Interfaces:**
- `makeItMax(c: PlayerCharacter, cls: Class) -> { character: PlayerCharacter; result: ApplyResult; substitutions; changes: Change[] }`, where:
  - mode comes from `isJourney(c)`
  - the loadout comes from `buildPreset(cls, c.version, mode)`
  - then `applyLoadoutEdit`, then `diff` against the input
- No new placement logic: displaced items follow `applyLoadout`.

- [ ] **Step 1: Write failing tests** on each fixture (classic-kit, journey-research, blank) × each class:
  - the result has 0 errors
  - armour and accessories in loadout 1 match the preset
  - life 500 and mana 200
  - all boosters set
  - the round trip `savePlayer`→`loadPlayer` equals the result
  - a second `makeItMax` gives `changes.length === 0`
  - classic-kit's original items are all still somewhere in the character, unless the preset replaced a slot and the item was relocated per `applyLoadout`'s report
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `Add Make it max on top of applyLoadout`

### Task 4: "Make it max" in today's UI

**Files:**
- Modify: `src/ui/LoadStep.tsx` (or its current equivalent), `src/App.tsx`, `src/ui/state.ts`
- Test: `tests/ui/app.test.tsx`

**Interfaces:**
- On the load step, after a character loads, a "Make it max" button sits next to "Make my gear perfect". It opens a small class choice (five radio options + Apply) and goes straight to the existing preview step with the result.
- Substitutions show as preview notes.
- Uses `useGameData()` readiness from phase 1.

- [ ] **Step 1: Write failing UI tests**
  - load the classic fixture, click Make it max, pick magic, Apply → the preview lists the magic preset's loadout-1 weapons and "Max life: 500"
  - the download button is enabled when there are no blocking issues
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `Add Make it max to the load screen`

### Task 5: Weekly preset check

**Files:**
- Create: `scripts/check-presets.ts`
- Modify: `scripts/update-report.ts`, `.github/workflows/update.yml`
- Test: `tests/scripts/scripts.test.ts`

**Interfaces:**
- `check-presets.ts` prints:
  - preset items that no longer resolve (renamed or removed): **errors**
  - items added since the last sync that are weapons, accessories or armour (by data flags or weapon class): "consider for presets"
  - fallbacks pointing at missing items: errors
- The weekly PR body gains a "Presets" section with that output. Errors make the weekly run open the PR marked "needs attention".

- [ ] **Step 1: Write failing tests** with a fake items diff: a renamed preset item → reported as error; a new accessory → reported as consider.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `Check presets in the weekly update`

### Task 6: In-game check and PR. **Owner STOP**

- [ ] **Step 1:** Build a preview (`npm run build && npm run preview`) and give the owner three files to load in Terraria 1.4.5.8:
  - the classic fixture after "Make it max" (melee)
  - the journey fixture after "Make it max" (summon)
  - a new character from the template after "Make it max" (all-rounder)
- [ ] **Step 2: STOP: owner confirms all three load in the game and look right.**
- [ ] **Step 3:** Open a PR `phase2/presets` → `rebuild` titled "Make it max: built-in endgame presets for every class".
