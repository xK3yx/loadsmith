# Loadsmith editor: design

Date: 2026-12-06 · Status: draft for owner approval · Product brief: `PRODUCT.md` · Mockups: `docs/design/loadsmith-mockups/` (chosen board: `Main.dc.html`) · Existing plan: `PLAN.md` (save-format rules still hold)

## 1. Intent and why

Loadsmith today is a guided four-step flow: load a character, copy an AI prompt, paste the AI's loadout and fix it, then download. The owner wants it to become a detailed character editor, in his words: "a detailed character editing app where the user can make any terraria character they want with any build, item, chest items and stuff but there should be an option to make the most powerful character possible for any game version." "Chest items" means personal storage (piggy bank, safe, Defender's Forge, Void Vault); world chests are out of scope.

He also called the current look "bland and AI generated". The app is in good technical shape (219 tests, a strict content security policy, a weekly data sync), with two risks found in the review:
1. The round-trip tests on real characters are skipped, because `tests/fixtures/` is empty.
2. The page loads 1.2 MB of JavaScript (258 KB gzipped) before anything shows, most of it item data.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Full editor:** create a new character or open a `.plr`, then edit:
  - appearance, name, difficulty and stats;
  - the three equipment loadouts (armour, accessories, vanity, dyes, hide toggles);
  - misc equips (hook, mount, pet, light pet, minecart) with their dyes;
  - the 50-slot inventory, coins and ammo;
  - the four personal storages;
  - permanent boosters, and Journey research for Journey characters.
- **Most powerful character:** "Make it max" builds the strongest character for a chosen class from built-in presets, valid for the character's game version. "Make my gear perfect" and the AI prompt flow stay.
- **A clear review before download:** every change is listed, removals are struck through, and nothing is lost silently.
- **The specimen-cabinet look** (direction A), with an Overview screen borrowed from direction C.
- **Real test characters in CI,** and a first screen that appears fast.

**Non-goals**
- World files (world chests, bosses, NPCs, world difficulty).
- Saves older than 1.4.4.9, mobile, console and tModLoader saves.
- Buffs, spawn points, achievements and other TEdit fields players rarely touch. They are read and written back unchanged.
- Game art of any kind.

**Anti-goals** (count as failure even if the app works)
- A file the game rejects, or one that silently loses an item the player didn't remove.
- Any network request carrying player data.
- Upgrading or downgrading a save's version.

## 3. Constraints

All hard rules in `CLAUDE.md` and `PLAN.md` stand: TEdit port, byte-for-byte round trip, write back in the loaded version, never trust input, no game assets, MS-PL credits, no personal saves in git. Plus:

- **Stack:** Vite + React 19 + TypeScript strict, zod, Vitest, oxlint; GitHub Pages; Node 24 for development.
- **Security policy:** CSP `connect-src 'none'` stays. Fonts are self-hosted (no Google Fonts requests).
- **Supported versions:** 1.4.4.9 through the newest version in `versions.json` that TEdit supports (1.4.5.8 today).
- **Commits:** authored by xK3yx with no AI trailers. This repo's style is plain imperative subjects ("Add …", "Fix …"), not conventional-commit prefixes.

## 4. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **1** | **Grow the existing app into an editor (chosen).** Keep the format code, data sync and tests; add editor screens; "Make it max" and the AI flow sit on top. | Reuses everything proven; the work is UI plus a few new model operations. |
| 2 | Port all of TEdit's player editor (buffs, spawn points, achievements, every flag). | Most coverage, but every extra field is another way to corrupt a file, for fields few players touch. |
| 3 | A desktop app reading the Players folder directly. | Loses "just open a website" and the network-free guarantee. |

**Owner's decisions:**
- Approach 1.
- "Most powerful" through **both** built-in presets (the main path, no AI) and the existing AI prompt.
- Personal storage only.
- Direction A, the specimen cabinet.

## 5. The design

### 5.1 Editing model

- **Snapshots:** a single `Character` (the parsed file) stays the source of truth. Every edit is a pure function `(Character, Edit) → Character`, kept in an undo stack (Ctrl+Z / Ctrl+Shift+Z, 100 steps).
- **Change list:** `diff(original, current) → Change[]` drives the "changed by you" marks, the Overview's change list and the review.
- **Slot addressing:** one type, `SlotRef = {area, loadout?, index}`. Areas: `inventory`, `coins`, `ammo`, `armor`, `vanity`, `dye`, `misc`, `miscDye`, `piggy`, `safe`, `forge`, `void`.
- **Slot rules** (`canPlace(item, SlotRef, version)`), built from the existing data and rules:
  - armour pieces only in their armour slot; accessories only in accessory slots, with no duplicate accessory in one loadout (the game rule);
  - dyes only in dye slots; coins and ammo slots only accept coins and ammo;
  - extra accessory slots: the file stores all accessory slots, but which ones work in-game depends on the **world's** difficulty, which the character file doesn't contain. The Demon Heart slot works in Expert and Master worlds once `extraAccessory` is set, and Master worlds add one more. Loadsmith lets you fill them and labels them "works in Expert/Master worlds (Demon Heart)" / "works in Master worlds only". Filling the Demon Heart slot offers to set `extraAccessory` too;
  - the item must exist in the save's version;
  - stack ≤ `maxStack`, and the modifier must be valid for the item (existing rules).
  
  An illegal placement is refused at the moment it's made, with a plain reason ("Accessories can't go in the helmet slot"). It's never stored and found later.
- **Slot-category data** *(my call)*: `items.json` only marks armour, accessory, mount, wings, food and placeable. A curated, committed `src/data/rules/slot-categories.json` lists item IDs per category: dye, hair dye, hook, pet, light pet, minecart, mount, ammo, coin, potion, tool, vanity. These are facts (which items are dyes), drawn from the game data and the wiki's item lists, with no wiki text copied. A test checks that every id exists. The weekly update action flags new items with no category. Phase 1 builds this file.
- **What loaded content gets** *(my call)*: rules apply to **new** placements only. Content that came in the loaded file and breaks a rule (a duplicate accessory, an odd stack, a weapon with no class) is kept as is and shown with a **warning** mark ("came with your file"). It never blocks the round trip. The edit model has three states per tray: ok, warning (existing), changed. Download is blocked only by the existing hard rules (unknown items, items or modifiers newer than the save).
- **Favourites** *(my call)*: the toggle appears only on slots where the file stores a favourite flag for that save version (inventory and Void Vault, plus armour and dye from save version 322); elsewhere it's hidden.
- **Downloads** keep today's behaviour: always a new copy, the original file name, read back and verified before it's offered, with a tick required before any deletion.

### 5.2 New characters

- **Starting point:** "New character" opens a **built-in blank template** (the bytes of the owner-made, unplayed fixture character, shipped with the app) and patches it: name, character difficulty (Softcore, Mediumcore, Hardcore or Journey) and appearance. This keeps PLAN.md's "patch, never build from scratch" rule. PLAN.md's decision row is updated to say new characters come from a shipped blank template. New characters are offered only for versions with a template: 1.4.5.8 now, and 1.4.4.9 only if the owner provides a blank 1.4.4.9 character.
- **Starting items:** the game's new-character defaults, with the starting kit (Copper Shortsword, Copper Pickaxe, Copper Axe) unless "Start empty" is ticked.
- **Test:** a new character serialised and parsed back equals the template for every field except name, difficulty and appearance.

### 5.3 "Make it max" (presets)

- **Data file:** `src/data/presets/presets.json`, curated and committed, one entry per class: `melee | ranged | magic | summoner | all-rounder`. Each entry lists:
  - armour, accessories (up to 7), weapons, ammo, potions and buff items, hook, mount;
  - the modifier for each;
  - the booster set; life 500 and mana 200 (the boosters' effect: max life 500 and max mana 200 are the game caps);
  - Journey research toggled to fully researched for those items.
- **Versions:** each item carries `since` (taken from the item data). When building for an older version, any item newer than the save is replaced by that slot's `fallback` list, the first valid one. Every preset has a fallback chain down to 1.4.4.9.
- **Source:** the wiki's class setup guide (endgame tier), linked and credited. Claude drafts the file and the owner approves it (**owner STOP**).
- **Presets are `loadsmith/1` loadouts** *(my call)*: each preset file entry is a loadout in the same schema the AI writes, so it goes through the existing `applyLoadout`. That means the same validation, the same displaced-item policy (inventory, then piggy bank, safe, forge, Void Vault, as today) and the same preview.
- **Preset contents** follow the AI prompt's own rules: Loadout 1 is the class's main combat set, Loadout 2 a defensive set, Loadout 3 an exploring/mobility set; weapons on the hotbar, potions and ammo in inventory; the all-rounder preset puts three classes across the three loadouts, as the prompt does.
- **Applying** is one undoable edit, with a preview first.
- **Upkeep:** the weekly update action gains a check that every preset item still exists, and it flags new items that might belong in a preset.

### 5.4 The AI flow

It stays as a tab ("AI loadout"). `applyLoadout` keeps its current behaviour and tests; its result is recorded as **one undoable edit**, so it shows up in the change list like any other change. The paste step keeps its "fix the AI's answer" table with did-you-mean buttons inside the AI tab, before applying. After applying, any tray can be changed in the editor. The prompt and the schema `loadsmith/1` are unchanged.

### 5.5 Screens (direction A)

A walnut **cabinet rail** across the top holds: the character name, mode and version; "Make my gear perfect"; "Make it max" (opens the class picker); and "Review and download (N changes)". Left navigation:

1. **Overview** (from direction C): compact modules for character, equipment summary, storage counts, an inventory summary, and "changes this session". It's the first screen after loading.
2. **Character:**
   - name; difficulty can change only among Softcore, Mediumcore and Hardcore (a confirmed action), never to or from Journey, since the game doesn't allow it;
   - hair style number, hair dye and colours: hair, skin, eyes, shirt, undershirt, pants, shoes (colour pickers with hex input);
   - skin variant, life and mana max, boosters.
   
   A small appearance swatch shows the chosen colours as flat blocks, not a drawn character.
3. **Equipment:** tabs for Loadout 1/2/3, each a drawer of trays laid out the way the game does: equipped column, vanity column, dye column. Below them, a misc drawer (pet, light pet, minecart, mount, hook, plus dyes).
4. **Inventory:** 50 trays (10×5), 4 coin trays, 4 ammo trays.
5. **Storage:** tabs for Piggy Bank, Safe, Defender's Forge and Void Vault, each 40 trays.
6. **Extras:** Journey research (search, "research everything in this loadout", "research all" with a warning), and anything else that fits no other screen.
7. **AI loadout.**
8. **Review:** grouped changes (added, moved, replaced, modifier changed, removed struck through, stats). Download sits at the bottom.

**Trays:**
- **Label card:** catalogue number (item ID), name, modifier, stack, and a rarity stripe. Empty trays are dashed.
- **Changed trays** have a 2 px border in the reserved "changed" colour.
- **Selecting a tray** opens the specimen card in the right panel: name, number, rarity, modifier select (best marked), amount, favourite, "Change item", "Empty tray", "Changed: was X".

**Item picker** ("Change item", or typing on a selected tray):
- full-text search over all items, with filters (weapon class, armour, accessory, ammo, potion, dye, vanity, tool, block…);
- results as a packed grid of label cards, keyboard navigable;
- items newer than the save, or not allowed in this slot, are shown disabled with the reason.

**Interaction:**
- drag and drop between trays, and across areas when allowed;
- copy and paste a tray;
- keyboard: arrows move, Enter opens, Delete empties, Ctrl+C/V.

**Responsive:** trays reflow to 5 columns under 900 px; the specimen card becomes a bottom sheet on phones; it stays usable down to 360 px.

**Accessibility:**
- each tray is a `button` labelled "Inventory slot 3: Zenith, Legendary, 1";
- grids use roving tabindex;
- WCAG 2.1 AA in light and dark themes;
- "changed" is shown by border **and** a text marker in the card and the review, never by colour alone.

### 5.6 Speed

- **App shell first:** the shell renders before item data loads. `items.json` and the rules load via dynamic import (and a Web Worker for search indexing) right after first paint. Loading a character waits for them only if they're not ready yet.
- **Slimmer data:** item data is trimmed to the fields Loadsmith uses at build time (`sync-data` writes a slim `items.min.json`).
- **Targets:** first paint JS < 120 KB gzipped; full data < 200 KB gzipped; item search < 30 ms per keystroke over 5,500 items.

### 5.7 Test characters

- **Committed throwaway characters** in `tests/fixtures/`, all saved in 1.4.5.8: a Classic character with varied gear and all storages used, a Journey character with some research, and a brand-new unplayed character (§5.2).
- **The owner makes them in the game** (**owner task**: Claude gives an exact checklist of what to put on each character).
- **CI:** the fixture check becomes required again (not warn-only). Round-trip, edit-then-reparse and "new character" tests run on every push.
- **Optional:** a 1.4.4.9 Classic fixture as well, if the owner can save one.

### 5.8 Phases

1. **Foundations:**
   - owner-made fixtures, with the fixture check required;
   - the editing model (edits, undo, diff, slot rules) with tests;
   - new-character creation;
   - lazy data loading and slim data.
   
   No visible redesign yet; the old four-step UI must keep working (not rewired).
   **Order:** the fixture checklist goes to the owner first (**owner task**). The edit model, slot categories and lazy loading proceed meanwhile. Phase 1 can't merge until the fixtures are committed and the fixture check is required and green.
2. **Presets:**
   - the preset file and fallback chains (**owner STOP** to approve);
   - the "Make it max" apply flow with displaced-item handling;
   - preset checks in the weekly action.
3. **Editor UI:**
   - direction A across all screens: Overview, Character, Equipment, Inventory, Storage, Extras, AI loadout, Review, item picker;
   - drag and drop, keyboard, dark theme, responsive;
   - then impeccable critique and polish;
   - an in-game acceptance: the owner loads 3 edited characters in Terraria.

Phases merge into a `rebuild` branch; `main` (the live site) keeps the current app until phase 3 is accepted.

## 6. My calls (the owner can overrule any)

- **Overview:** borrowed from direction C as the first screen.
- **Edits and undo:** an edit/undo model with a diff, and illegal placements refused at once.
- **New characters:** start with the game's starting kit (optional "Start empty").
- **Presets:** five classes including all-rounder, endgame tier only (no "best pre-Hardmode" presets; the AI flow covers custom stages), with displaced items going to the Void Vault and then the Safe by choice.
- **Difficulty:** changing it is allowed, behind a confirmation.
- **Untouched fields:** buffs and spawn points are left untouched.
- **Fonts:** self-hosted.
- **Data loading:** item data loads lazily, in a worker.
- **Slot categories:** a curated slot-category file, checked weekly.
- **Loaded content:** content from the loaded file is never blocked; it's marked as a warning.
- **Presets:** they are `loadsmith/1` loadouts through `applyLoadout`, following the prompt's loadout rules.
- **New characters** are patched from a shipped blank template (1.4.5.8; 1.4.4.9 if you provide one).
- **No Journey switching.**
- **Favourite toggle** only where the file can store it.
- **Fixtures:** made by the owner in-game, from a checklist.
- **Commit style:** this repo's plain imperative style.
- **Branching:** phases on a `rebuild` branch.

## 7. Left to the builder

- Component structure, state library (or none).
- The exact rarity contrast adjustments.
- Drag-and-drop implementation.
- Wording within PRODUCT.md's principles.
- How the worker and the index are built.
