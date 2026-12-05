# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Terraria players on PC (Steam and GOG, Windows, Mac, Linux) who want to make or change a character: build any character they can imagine, give an existing one a different build, or jump straight to the strongest character possible. They know the game well (items, classes, modifiers, bosses) and expect the editor to speak its language. They usually arrive with their `.plr` file and a clear idea of what they want.

## Product Purpose

Loadsmith is a detailed Terraria character editor that runs entirely in the browser. Players can:
- create a character from scratch or open their own;
- edit appearance, stats, gear, the three equipment loadouts, vanity and dyes, inventory, coins and ammo, and personal storage (piggy bank, safe, Defender's Forge, Void Vault);
- edit hook, mount, pets, permanent boosters and Journey research;
- download a valid character file.

On top of the editor:
- "Make it max" builds the most powerful character for a chosen class and supported game version from built-in presets;
- "Make my gear perfect" sets every best modifier;
- the AI prompt flow covers custom goals.

Success: a player gets exactly the character they wanted, the file loads in the game the first time, and their original is never at risk.

## Positioning

Everything happens in the browser; the file never leaves the player's computer, enforced by a security policy that blocks all network requests. The save code is a faithful port of TEdit's player editor with byte-for-byte round-trip tests. Nothing illegal for the character's game version can be saved.

## Operating Context

- Static site on GitHub Pages; no server, no accounts, no analytics.
- Supported saves: PC characters saved in 1.4.4.9 through the latest supported version (1.4.5.8). Mobile, console and tModLoader saves are out of scope.
- Personal storage only; world files (world chests, bosses, NPCs) are never edited.
- A weekly GitHub Action syncs game data from TEdit and flags new items, modifiers and presets to review.
- Always saves a new copy; players are told to keep a backup.

## Capabilities and Constraints

- No game assets: no sprites, textures, logos or Terraria's typeface. Item names only (credits to TEdit, MS-PL, and the Terraria Wiki for facts and links).
- Not affiliated with Re-Logic; says so.
- Saves are written back in the version they were loaded in; never upgraded or downgraded.
- Pasted AI output is parsed and validated, never executed.

## Brand Commitments

Name: Loadsmith. Licence: MS-PL. Fan project.

## Evidence on Hand

Real data: TEdit item, modifier and version data; wiki research amounts and class setups. No user numbers or testimonials exist; none may be invented.

## Product Principles

1. The player's file is sacred: never send it anywhere, never write anything the game would reject.
2. Speak Terraria: items, slots and modifiers named and arranged the way players know them.
3. Every change is visible before download.
4. Power is one click away, but control is total.
5. Fast and offline-capable: everything works once the page has loaded.

## Accessibility & Inclusion

Keyboard-operable slot grids and item picker; WCAG 2.1 AA contrast; light and dark themes (the current app supports both).
