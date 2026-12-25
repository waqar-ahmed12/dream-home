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
| `drafts/` | Facts written but not yet moved into `materials.js` (see below) |
| `dev/` | Test tools only, not part of the page |

## Done

- Page, room, lights, rain, filters, compare, tray, low-detail setting.
- 6 materials complete with 3D and thumbnails: fired-brick, chips-terrazzo, mud-brick, multani-kashi, cedar-shingle, canal-tile.
- Research for all 79 materials (21 Rawalpindi, 18 South Punjab, 19 USA, 21 Europe). All 13 parts of a house are covered.
- Facts for the other 73 written in `drafts/*.txt`, with a `look` recipe that says how each should be built in 3D.

## Left

1. **Merge the drafts.** Paste each `drafts/<region>.txt` under its region heading in `materials.js`, and `drafts/sources.txt` into `SOURCES`. Fix these while merging:
   - naqqashi-ceiling: use sources `naqqash` and `naqqash2` only; drop "300 years" and "no people or animals".
   - Shisham termite facts (laced-brick, shisham-door): the comparison with kikar and blue pine comes from `termites2`.
   - louvre-shutter: local name is `contraventana` (Spanish, `cypeshutter`).
   - brise-soleil: remove the key `suncalc`; that line is our own sun calculation, so `'e'` with no source.
   - aac and falu-red: price and local supply were not found, so say that.
   - slate: the heat value 1.72 W/mK is from `sp41`.
   - clinker: water fact must match the page (denser, resists water and frost, lets more heat through than normal brick).
   - Check every `px: 2`. It means "bake this surface at double size", so keep it only for the main surface.
2. **Write the builders** named in each `look.build` that `shapes.js` does not have yet: rubble, rcslab, beamroof, topping, floor, jharoka, jaliwall, ceiling, pitched, timberframe, window, footing, laced, chhappar, blind, door, cutbrick, rammed, framewall, slabedge, steps, porch, fence, thatch, turf, vault, clt, brise. `brickwall` still needs hollow blocks, bars, a backing wall and vigas.
3. **Add surfaces and patterns** in `textures.js`: glass, insect mesh, cork; patterns naqqashi, plainblue, azulejo, azulejoBorder, cementflower, cementborder.
4. `ui.js`: show local names right to left only when they are in Arabic script, and handle an empty pronunciation.
5. Look at every sample and house piece in every light. Fix what looks fake. Make the missing thumbnails.
6. `test.js`: required fields, source keys, 60 to 80 entries, every part and place covered, every builder exists, sun position.
7. Check source links, phone width, landscape phone, dark and light, compare, low detail, speed.
8. Publish privately, then the Stage 1 summary, combinations and questions. Then stop.

## Run it

No build step and nothing to install. It needs internet for three.js (cdnjs) and the fonts.

```powershell
python -m http.server 8800
```

Then open http://localhost:8800

## Test it

```powershell
node --check materials.js
```

```powershell
python dev/server.py
```

Then open http://127.0.0.1:8801/dev/sheet.html. In the browser console, `await contact('test.jpg', [['fired-brick','house','noon']], 1)` saves a picture to `dev/shots/`, and `await thumbs(['fired-brick'])` makes a card picture.

## Known problems

- The page shows only the 6 finished materials until the drafts are merged and the builders exist.
- An entry whose builder is missing cannot be opened in the room.
- Not tested yet: the real phone, the RTX 5050 (tests so far ran on the laptop's built-in graphics), landscape on a phone, "look from below", low detail by eye, all source links.
- Some websites refuse automatic reading (403). Those pages were not used as sources, except one termite study, where only the abstract was read.

## Files that exist only on the laptop

Nothing the page needs. Everything below can be lost without harm:

- `%TEMP%\claude\s\330188819833\scratchpad`: my page readers, a text cache of the source pages, and test screenshots.
- `dev/shots/`: test screenshots, ignored by git.
- `..\.claude\launch.json`: an entry that starts the page on port 8800 inside the Claude app.
- `..\IDEAS.md`: the owner's own idea list, not part of this repo.
