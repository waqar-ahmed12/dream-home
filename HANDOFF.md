# Handoff: dream house, Stage 1 (materials library)

Work branch: `stage-1-materials`. **Never push to `main`.** The repo was empty, so GitHub shows this branch as the default one.

Last updated: 25 Dec 2026. This file is updated with every push.

## What this project is

A dream house designed in 3D, in two stages.

- **Stage 1 (now): a 3D materials room.** 60 to 80 real building materials from Rawalpindi and Potohar, South Punjab, the United States and Europe. Each one is a sample you can turn and zoom, and also a small piece of wall, roof or floor. Five lights: morning, harsh summer noon, sunset, rain, lamp light. Filters, compare up to four, and a "my house" tray.
- **STOP after Stage 1.** Give a short summary, 5 material combinations that suit Rawalpindi's climate and earthquake risk, and up to 12 simple questions. **Do not design any house before the owner has described it.**
- **Stage 2 (only after the description):** 1) repeat it back as a brief, marking what was said and what was assumed; 2) show 3 simple 3D layouts with floor plans and wait for a choice; 3) build the chosen one with materials from this library: walk through, view from above, remove the roof, change time and season with the correct sun for Rawalpindi, swap materials live; 4) room sizes in feet and metres, and a plain warning if an idea would make the house hot, dark, damp, unsafe or too expensive.
- It is a design to explore, not a construction plan. Mark everything structural that a licensed engineer or architect must check.

### Rules that must not be broken

- Never invent a source, price or value. If something was not found, write "not found".
- Every fact is marked `'m'` measured, `'e'` estimated or `'a'` assumed, and has a source key if it came from a source.
- Textures are made in code. No photos, no downloaded images.
- All material data stays in one file, `materials.js`, because Stage 2 will use it.
- Must be smooth on a laptop with an RTX 5050 and usable on an Infinix Note 50 Pro (low-detail setting).

## Files

| File | What it is |
|---|---|
| `index.html` | The page and its styles |
| `ui.js` | Filters, cards, fact sheet, compare, tray |
| `materials.js` | All material data. The header explains the format |
| `room.js` | Sun, sky, lamp, rain, camera, baked shade, drawing |
| `shapes.js` | Shapes and the builders (`BUILD`) that make each sample and house piece |
| `textures.js` | Surface recipes (`SURF`), drawn patterns (`PATTERN`), baking, rain on surfaces |
| `thumbs/` | Small card pictures, made with `dev/sheet.html` |
| `research/` | Notes from the Punjab government price list (second half of 2026) |
| `test.js` | Checks the data. Run it after every change |
| `dev/` | Test tools only, not part of the page |

## Done

- Page, room, lights, rain, filters, compare, tray, low-detail setting.
- Research and facts for all 79 materials (21 Rawalpindi, 18 South Punjab, 19 USA, 21 Europe) in `materials.js`, checked by `test.js`. All 13 parts of a house are covered.
- 6 materials complete with 3D and thumbnails: fired-brick, chips-terrazzo, mud-brick, multani-kashi, cedar-shingle, canal-tile.

## Left

1. **Write the missing builders.** `node test.js` prints which builders, surfaces, patterns and thumbnails are still to make. Each entry's `look` in `materials.js` names its builder, options and surface slots. `brickwall` also still needs hollow blocks, steel bars, a backing wall and vigas (see `look` of concrete-block, reinforced-block, gutka-facing, cork, adobe).
2. Look at every sample and house piece in every light. Fix what looks fake. Then make its thumbnail.
3. Check source links (`node test.js links`), phone width, landscape phone, dark and light, compare, low detail, speed.
4. Publish privately, then the Stage 1 summary, combinations and questions. Then stop.

## Run it

No build step and nothing to install. It needs internet for three.js (cdnjs) and the fonts.

```powershell
python -m http.server 8800
```

Then open http://localhost:8800

## Test it

```powershell
node test.js
```

It checks the facts, sources and sun position, and lists what is still to make. `node test.js links` also opens every source link.

```powershell
python dev/server.py
```

Then open http://127.0.0.1:8801/dev/sheet.html. In the browser console, `await contact('test.jpg', [['fired-brick','house','noon']], 1)` saves a picture to `dev/shots/`, and `await thumbs(['fired-brick'])` makes a card picture.

## Known problems

- Materials without a builder show their facts, but a message instead of the 3D picture.
- Not tested yet: the real phone, the RTX 5050 (tests so far ran on the laptop's built-in graphics), landscape on a phone, "look from below", low detail by eye, all source links.
- Some websites refuse automatic reading (403). Those pages were not used as sources, except one termite study, where only the abstract was read.

## Files that exist only on the laptop

Nothing the page needs. Everything below can be lost without harm:

- `%TEMP%\claude\s\330188819833\scratchpad`: my page readers, a text cache of the source pages, and test screenshots.
- `dev/shots/`: test screenshots, ignored by git.
- `..\.claude\launch.json`: an entry that starts the page on port 8800 inside the Claude app.
- `..\IDEAS.md`: the owner's own idea list, not part of this repo.
