# Test characters: a checklist for the owner

Three throwaway characters that the automated tests read and write. They're committed to the repository, so never use a character you care about.

All three must be saved by **Terraria 1.4.5.8 on PC**. The version is in the bottom-left corner of the title screen. **If it says anything else (1.4.6 or newer), stop and tell Claude.** A character saved by another version can't be used.

Names must be exactly as written, so the files are `blank.plr`, `journey-research.plr` and `classic-kit.plr`.

**Where the files are (Windows):** `Documents\My Games\Terraria\Players`. When you create a character, turn off "Move to Cloud" (the cloud button in the character list), or the file will be in `Steam\userdata\<your Steam ID>\105600\remote\players` instead.

## 1. blank

- [ ] In the game, choose Single Player, then New. Name it `blank`, leave the difficulty on Softcore (Classic) and don't change its looks.
- [ ] Create it. **Don't play it, not even once.**
- [ ] Copy `blank.plr` into this folder (`tests\fixtures`).

## 2. classic-kit

You don't have to farm anything: Loadsmith gives the items, and then you move some of them around in the game.

- [ ] Create a new Softcore character named `classic-kit`.
- [ ] Open [xk3yx.github.io/loadsmith](https://xk3yx.github.io/loadsmith/) and load `classic-kit.plr`. Skip the prompt: go to "Paste and edit" and paste everything in the box below.
- [ ] Download the new file and put it in the Players folder, replacing `classic-kit.plr`.

```json
{
  "schema": "loadsmith/1",
  "armor": ["Copper Helmet", "Copper Chainmail", "Copper Greaves"],
  "accessories": ["Hermes Boots"],
  "loadouts": {
    "2": { "armor": ["Iron Helmet", "Iron Chainmail", "Iron Greaves"], "accessories": ["Cloud in a Bottle"] },
    "3": { "armor": ["Gold Helmet", "Gold Chainmail", "Gold Greaves"], "accessories": ["Band of Regeneration"] }
  },
  "equipment": { "hook": "Grappling Hook", "mount": "Slimy Saddle", "minecart": "Mechanical Cart", "pet": "Fish", "light_pet": "Shadow Orb" },
  "ammo": [{ "item": "Wooden Arrow", "stack": 100 }],
  "coins": { "platinum": 1, "gold": 2, "silver": 3, "copper": 4 },
  "items": [
    { "item": "Lesser Healing Potion", "stack": 10, "favorite": true },
    "Familiar Wig",
    "Familiar Shirt",
    "Familiar Pants",
    { "item": "Red Dye", "stack": 3 },
    { "item": "Torch", "stack": 50 },
    { "item": "Dirt Block", "stack": 50 },
    "Aglet",
    "Anklet of the Wind"
  ],
  "storage": {
    "piggy_bank": { "items": [{ "item": "Stone Block", "stack": 20 }] },
    "safe": { "items": [{ "item": "Wood", "stack": 20 }] },
    "defenders_forge": { "items": [{ "item": "Gel", "stack": 20 }] },
    "void_vault": { "items": [{ "item": "Cobweb", "stack": 20 }] }
  },
  "character": { "boosters": ["vital_crystal", "aegis_fruit"] }
}
```

Then, in the game, enter any Classic world with `classic-kit` and open the inventory. The buttons 1, 2 and 3 near the armour switch between the three loadouts.

- [ ] Loadout 1: put the **Familiar Wig** in a vanity (social) slot and one **Red Dye** in a dye slot.
- [ ] Loadout 2: put the **Familiar Shirt** in a vanity slot and one **Red Dye** in a dye slot.
- [ ] Loadout 3: put the **Familiar Pants** in a vanity slot and one **Red Dye** in a dye slot.
- [ ] Switch back to loadout 1. Check that there's a favourited item (the healing potions) and at least 10 items in your inventory.
- [ ] Choose Save & Exit.
- [ ] Copy `classic-kit.plr` into this folder.

## 3. journey-research

- [ ] Create a new **Journey** character named `journey-research` and a small Journey world.
- [ ] Play until you have a few kinds of items: chop wood, dig some dirt, craft a work bench and some torches.
- [ ] In the Journey menu's Research tab, research a few things completely (for example the Copper Shortsword, which takes 1) and a couple only partly (for example put in 10 Dirt Blocks or 10 Wood, which take 100).
- [ ] Wear at least one accessory or piece of armour, and keep a few items in your inventory.
- [ ] Choose Save & Exit.
- [ ] Copy `journey-research.plr` into this folder.

## When you're done

Tell Claude the three files are in `tests\fixtures`. Don't commit them yourself.
