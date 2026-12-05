# Loadsmith mockups

Direction boards from the December 2026 redesign round. **Chosen: A, the specimen cabinet (`Main.dc.html`).** The other boards are kept for reference only.

| File | Direction | Status |
|---|---|---|
| `Main.dc.html` | A · Specimen cabinet | **Chosen** |
| `Sheet.dc.html` | B · Character sheet | Not chosen |
| `Dense.dc.html` | C · Dense modules | Not chosen; its one-screen overview is borrowed as the Overview screen |
| `Canon.dc.html` | The standard game-tool look | Comparison only |

The boards are Design canvas artboards (`.dc.html`). They need the canvas runtime (`support.js`) to render, but the markup and inline styles read as plain HTML.

## Direction A tokens (light)

| Role | Value |
|---|---|
| Ground (gallery) | `#e4e8e2` |
| Tray / panel surface | `#ffffff` |
| Empty tray | `#f2f4f0` with a `#b8beb3` dashed border |
| Rules and tray borders | `#c4c9c0`; inputs `#8f968a` |
| Ink | `#1c1c1a`; secondary `#555b52`; label small text `#5f655b` |
| Cabinet rail (top bar), primary buttons | walnut `#3b2a20`, text on it `#f3eee8`, muted `#d8cdc2` |
| Changed by you (reserved for this one meaning) | `#c2410c` |

Rarity stripes use the game's rarity colours as a 4–5 px bar on each label: White `#c8c8c8` (darkened for contrast), Blue `#9696ff`, Green `#96ff96`, Orange `#ffc896`, Light Red `#ff9696`, Pink `#ff96ff`, Light Purple `#d2a0ff`, Lime `#96ff0a`, Yellow `#ffff0a`, Cyan `#05c8ff`, Red `#ff2864`, Purple `#b428ff`. The stripe is decoration; rarity is also written on the specimen card.

A dark theme is required (the current app has one). It keeps the same structure: ground `#1a1c19`, trays `#242722`, walnut rail `#2a1e17`, ink `#e8eae4`, changed `#fb923c`. Final values are set in the build and checked for contrast.

Type: **Courier Prime** (400/700) for label cards, catalogue numbers and counts; **Work Sans** (400–700) for the interface.

Signature: the label card. Every slot is a tray whose typed label (catalogue number, name, modifier, stack, rarity stripe) carries what a sprite would. No game art is used anywhere.

Sample character "Wren" uses real item names and IDs from `src/data/tedit/items.json`.
