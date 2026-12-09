# Loadsmith Phase 1: Foundations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use anthropic-skills:lean-plan-execution with superpowers:executing-plans: do the tasks yourself in this session, one at a time, no implementer subagents. Before the PR, run one realistic end-to-end check (see CLAUDE.md, Working lean). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lay the ground for the full editor without changing what players see. That means real test characters in CI, an edit model (edits, undo, diff, slot rules, warning states), slot-category data, new characters patched from a blank template, and a faster first paint.

**Architecture:**
- **Edit model:** pure modules under `src/editor/` operate on the existing `PlayerCharacter` type. Edits are pure functions, history is an undo stack of snapshots, and `diff` compares against the loaded original.
- **Slot rules** combine the existing item, prefix and stack rules with a new curated `slot-categories.json`.
- **New characters** patch a shipped blank template.
- **Item data** moves behind a dynamic import so the app shell paints first.
- The old four-step UI keeps working untouched.

**Tech Stack:** TypeScript strict, React 19, Vite, Vitest, zod, existing `src/format` (TEdit port) and `src/data`.

**Spec:** `docs/superpowers/specs/2026-12-06-loadsmith-editor-design.md` (§3, §5.1, §5.2, §5.6, §5.7, §5.8 phase 1). `CLAUDE.md` and `PLAN.md` hard rules apply.

## Global Constraints

- **Branches:** create `rebuild` from `main`; work on `phase1/foundations`; PR into `rebuild`. `main` (live site) is untouched.
- **Commits:** authored by xK3yx, no AI trailers, plain imperative subjects ("Add …", "Fix …").
- **Byte-for-byte round trip** on every committed fixture. Write back in the loaded version only.
- **Network:** no new network access; CSP `connect-src 'none'` stays.
- **No game assets.** Fixtures are throwaway characters only.
- **Supported:** saves 1.4.4.9 through 1.4.5.8. New characters only from a shipped template (1.4.5.8).
- **Classes** use the schema's names: `melee | ranged | magic | summon | all-rounder`.
- **Old UI:** all existing tests keep passing; the old UI isn't rewired.

## Review Focus

1. **A loaded save that already breaks a rule** (two copies of the same accessory, a stack above max): it loads, the trays show `warning` (not `changed`), it round-trips byte for byte, and download isn't blocked.
2. **Undo after an edit that moved several items** (a swap across areas): one undo restores both slots exactly.
3. **Placing an item into an accessory slot that the loadout already has** (the game rule: no duplicates in one loadout): refused with the reason, and the state is unchanged.
4. **Opening the app on a slow connection:** the shell (header and load step) paints before `items.json` finishes; loading a character while data is still in flight waits and then proceeds.
5. **A favourite toggled on a slot the file can't store** (piggy bank in save version < 322): the API refuses it; `canFavorite` returns false.

---

### Task 1: Fixture checklist for the owner. **Owner task**

**Files:**
- Create: `tests/fixtures/README.md`

- [ ] **Step 1:** Write the checklist. All three characters are saved in **Terraria 1.4.5.8** on PC and named exactly as given.
  - `classic-kit.plr`: Softcore. A few items in every area:
    - at least 1 item in each of the three loadouts' armour, accessory, vanity and dye slots;
    - hook, mount, pet, light pet and minecart;
    - 10+ inventory items, including a favourited one;
    - coins in all four coin slots and ammo in an ammo slot;
    - at least 1 item in each of the Piggy Bank, Safe, Defender's Forge and Void Vault;
    - two permanent boosters used.
  - `journey-research.plr`: Journey. A few items researched and a couple partly researched, plus some gear.
  - `blank.plr`: a character created and saved immediately, never played: Softcore, default look, the starting kit untouched.
  
  Include where the Players folder is (from the README) and "make a new character in the game, put the items in with Journey mode or cheat-free play, quit to the menu so it saves, copy the file here".
- [ ] **Step 2: Commit** `Add the fixture checklist`, then tell the owner and continue with Tasks 2–6. Task 7 waits for the files.

### Task 2: Slot-category data

**Files:**
- Create: `src/data/rules/slot-categories.json`, `src/data/slotCategories.ts`, `scripts/check-categories.ts`
- Modify: `src/data/rules/index.ts`, `.github/workflows/update.yml` (add the check to the weekly report)
- Test: `src/data/slotCategories.test.ts`

**Interfaces:**
- **JSON shape:** `{ "dye":[ids], "hairDye":[ids], "hook":[ids], "pet":[ids], "lightPet":[ids], "minecart":[ids], "mount":[ids], "ammo":[ids], "coin":[ids], "potion":[ids], "tool":[ids], "vanity":[ids] }`.
  - Build it from `items.json` names and keys (e.g. every key ending in `Dye` → dye; `HairDye` → hairDye; the four coins), plus curated lists for hooks, pets, light pets and minecarts.
  - Facts only; record the wiki category pages used in a `_sources` array.
- **Helpers:**
  - `categoryOf(id: number): SlotCategory[]`
  - `isCategory(id, cat): boolean`
  - `uncategorized(ids: number[]): number[]`, for items that are neither armour, accessory, weapon (has a weapon class), placeable, nor in any category
- **Weekly report:** `scripts/check-categories.ts` prints new items with no category.

- [ ] **Step 1: Write failing tests**
  - every id in the file exists in `items.json`
  - `isCategory(4956 /* Zenith */, 'dye') === false`
  - Gold Coin is `coin`
  - Grappling Hook (84) is `hook`
  - Lunar Hook is `hook`
  - Cosmic Car Key is `mount` (also flagged as `mount` in items.json)
  - no id appears in both `pet` and `lightPet`
- [ ] **Step 2–4:** FAIL → build the file and helpers → PASS.
- [ ] **Step 5: Commit** `Add slot categories for dyes, hooks, pets, mounts and more`

### Task 3: Slot rules and tray states

**Files:**
- Create: `src/editor/slots.ts`, `src/editor/rules.ts`
- Test: `src/editor/rules.test.ts`

**Interfaces:**
- `type Area = 'inventory'|'coins'|'ammo'|'armor'|'vanity'|'dye'|'misc'|'miscDye'|'piggy'|'safe'|'forge'|'void'`
- `type SlotRef = { area: Area; loadout?: 0|1|2; index: number }`
- `getSlot(c: PlayerCharacter, ref: SlotRef): PlayerItem` and `setSlot(c, ref, item): PlayerCharacter` (immutable). These map onto the existing fields:
  - inventory 0–49 → `inventory[0..49]`; coins → `inventory[50..53]`; ammo → `inventory[54..57]`
  - armour, vanity and dye per loadout: loadout index 0 is the current set (`armor`/`dye`), 1–2 are `loadouts[]`; match the existing `src/loadout/slots.ts` mapping
  - `misc`/`miscDye` → `miscEquips`/`miscDyes`
  - piggy/safe/forge/void → `bank1..bank4`
- `type Verdict = { ok: true } | { ok: false; reason: string }`
- `canPlace(c, ref, item: {netId, stack, prefix}, saveVersion): Verdict`:
  - item exists in the version
  - stack between 1 and max
  - prefix valid for the item (reuse `src/data` rules)
  - area fits:
    - armour slot 0/1/2 → head/body/legs piece
    - armour 3–9 → accessory, with no duplicate netId among the same loadout's 3–9
    - vanity → armour or accessory or vanity
    - dye/miscDye → dye
    - misc 0..4 in the existing order → pet / light pet / minecart / mount / hook
    - coins → coin; ammo → ammo
    - others → any
- `slotNote(ref): string | undefined` returns the world-difficulty labels for the Demon Heart and Master accessory slots (spec §5.1).
- `canFavorite(ref, saveVersion): boolean`: inventory and void always; armour and dye from save version 322; else false.
- `trayState(original, current, ref): 'empty'|'ok'|'changed'|'warning'`: `changed` if it differs from the original; `warning` if unchanged and `canPlace` would refuse it now; otherwise ok or empty.

- [ ] **Step 1: Write failing tests**, each asserting the exact `reason` string:
  - accessory in a head slot → "Only head armour goes in this slot."
  - duplicate accessory in loadout 1 → "This loadout already has Celestial Shell."
  - the same accessory in loadouts 1 and 2 → ok
  - dye in an accessory slot → refused
  - Grappling Hook in misc hook slot → ok, and in the pet slot → refused
  - stack 10000 of a 9999 item → "The most this item stacks to is 9999."
  - an item newer than a 1.4.4.9 save → refused with the version named
  - `canFavorite({area:'piggy',index:0}, 300) === false`
  - `trayState` for a loaded duplicate accessory → `warning`
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `Add slot rules and tray states for the editor`

### Task 4: Edits, history and diff

**Files:**
- Create: `src/editor/edits.ts`, `src/editor/history.ts`, `src/editor/diff.ts`
- Test: `src/editor/edits.test.ts`, `src/editor/diff.test.ts`

**Interfaces:**
- **Edits** (each returns `{ ok: true, character } | { ok: false, reason }` and never mutates):
  - `placeItem(c, ref, item, v)`: uses `canPlace`
  - `emptySlot(c, ref)`
  - `moveItem(c, from, to, v)`: a swap when the target is occupied; both directions are validated
  - `setPrefix(c, ref, prefix, v)`, `setStack(c, ref, stack, v)`, `setFavorite(c, ref, on, v)`
  - `setAppearance(c, patch: Partial<PlayerAppearance>)`
  - `setName(c, name)`: 1–20 characters, the game's limit; trimmed
  - `setDifficulty(c, d)`: only among 0/1/2 (Softcore/Mediumcore/Hardcore); 3 (Journey) in either direction → refused "The game doesn't allow changing to or from Journey."
  - `setLifeMax(c, n)`: 100–500, step 20 up to 400, then step 5 up to 500 (the game's crystal and fruit increments); `setManaMax(c, n)`: 20–200, step 20
  - `setBooster(c, key, on)`: the six `used*` flags, `extraAccessory` and `ateArtisanBread`, `unlockedBiomeTorches`
  - `applyLoadoutEdit(c, loadout)`: wraps the existing `applyLoadout`; returns its result unchanged plus the new character
- **History:** `createHistory(c) -> { present, canUndo, canRedo }`; `commit(h, c)`, `undo(h)`, `redo(h)`. Cap 100 states; redo is cleared on commit.
- **Diff:** `diff(original, current) -> Change[]`, where `Change =`
  - `{kind:'slot', ref, before: PlayerItem, after: PlayerItem, type:'added'|'removed'|'replaced'|'modifier'|'stack'|'favorite'}`
  - `{kind:'stat', field, before, after}`
  - `{kind:'appearance', field, before, after}`
  - `{kind:'research', id, before, after}`
  
  Moves show as two slot changes plus a `movedFrom` hint when the same item leaves one slot and appears in another.

- [ ] **Step 1: Write failing tests**
  - `placeItem` then `undo` gives back the identical object (`toStrictEqual` to the original)
  - `moveItem` swap from inventory 0 to the void vault 3 when both are full, then a diff shows two changes with `movedFrom`
  - a refused edit returns its reason and leaves the history untouched
  - the 101st commit drops the oldest
  - `setDifficulty` 3 → 0 refused
  - `setLifeMax(450)` ok, `setLifeMax(455)` ok, `setLifeMax(410)` refused
  - `applyLoadoutEdit` on the PLAN example loadout matches `applyLoadout`'s output
  - `diff` on an unchanged character → `[]`
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `Add editor edits, undo history and change diff`

### Task 5: Lazy, slimmer item data

**Files:**
- Modify: `scripts/sync-data.ts` (also writes `src/data/tedit/items.min.json` with only the fields `src/` reads), `src/data/items.ts`, `prefixes.ts`, `index.ts`
- Create: `src/data/load.ts`
- Modify: `src/App.tsx`, `src/ui/logic/character.ts` (await data before parsing a character)
- Test: `src/data/load.test.ts`, `tests/ui/app.test.tsx` (existing; must pass)

**Interfaces:**
- `loadGameData(): Promise<GameData>`, memoised; dynamic-imports the JSON. `GameData` exposes today's lookup functions (`itemById`, `itemByName`, `suggest`, prefix lookups) as methods.
- A `useGameData()` React hook returns `{ready, data}`.
- Existing synchronous exports stay for tests and scripts via `src/data/sync.ts`. The UI imports only from `load.ts`.
- Measure with `npx vite build`, comparing before and after (record both in the PR):
  - the entry chunk is < 120 KB gzipped
  - the data chunk is separate

- [ ] **Step 1: Write failing tests**
  - `loadGameData()` resolves once and returns the same object twice
  - `items.min.json` keeps every field used (a test greps `src/` for `ItemRecord` fields, or lists them explicitly)
  - the app renders its load step before data resolves (mock a delayed import)
- [ ] **Step 2–4:** FAIL → implement → PASS. Run `npm test && npm run typecheck && npm run lint && npm run build`. Expected: all green, chunk sizes as above.
- [ ] **Step 5: Commit** `Load item data after first paint and slim it down`

### Task 6: New character from a blank template

**Files:**
- Create: `src/editor/newCharacter.ts`, `src/data/templates/` (holds `blank-1.4.5.8.plr` once Task 7 lands; until then the tests skip with a clear message)
- Modify: `PLAN.md` (Key decisions row "Editing model": "Patch an existing character, or the shipped blank template for new characters; never build from scratch")
- Test: `src/editor/newCharacter.test.ts`

**Interfaces:**
- `availableTemplates(): {version: string, saveVersion: number}[]`
- `async newCharacter({version, name, difficulty: 0|1|2|3, appearance?: Partial<PlayerAppearance>, startEmpty?: boolean}) -> PlayerCharacter`. It loads the template bytes via `loadPlayer`, then applies `setName`, the difficulty (Journey allowed here at creation, since the game allows choosing it when creating a character), the appearance, and clears the starting kit when `startEmpty`.
- The template file is a byte copy of `tests/fixtures/blank.plr`. A test asserts the two are equal, so the template can't drift.

- [ ] **Step 1: Write failing tests** (skipped until the template exists)
  - `newCharacter({version:'1.4.5.8', name:'Ari', difficulty:3})` then `savePlayer`/`loadPlayer` round trip → name Ari, difficulty 3, every other field equal to the template
  - `startEmpty` → inventory all empty
  - unknown version → throws "No template for 1.4.4.9."
- [ ] **Step 2–4:** FAIL → implement → PASS (after Task 7).
- [ ] **Step 5: Commit** `Create new characters from a shipped blank template`

### Task 7: Fixtures in CI and the PR

**Waits for:** the owner's three `.plr` files.

- [ ] **Step 1:** Copy the owner's files into `tests/fixtures/`. Copy `blank.plr` to `src/data/templates/blank-1.4.5.8.plr`.
  - Run `npm run check-fixtures`. Expected: Classic and Journey 1.4.5.8 found.
  - Remove `--warn-only` from CI (`.github/workflows/ci.yml`).
- [ ] **Step 2:** Run `npm test`. Expected: the golden round-trip, edited, flow and apply-save tests now run on the fixtures and pass, with 0 skipped apart from the documented 1.4.4.9 local-only tests. Task 6's tests pass.
- [ ] **Step 3: Commit** `Add test characters and require them in CI`
- [ ] **Step 4:** Run the whole suite, typecheck, lint and build. Then open a PR `phase1/foundations` → `rebuild` titled "Editor foundations: edit model, slot rules, templates, faster load", with the bundle sizes and a test count. The live site is unchanged.
