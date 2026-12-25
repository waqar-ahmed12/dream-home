# Handoff: dream house, Stage 1 (materials library)

Work branch: `verify-duet`, made from `duet-work` on 25 Dec 2026 to check that work and fix it. **Never push to `main` or to `stage-1-materials`, and never merge: the supervisor decides that.** The repo was empty, so GitHub shows `stage-1-materials` as the default branch.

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
| `STAGE1.md` | The Stage 1 summary, 5 combinations for Rawalpindi and 12 questions for the owner |

## Check of `duet-work` (in progress on `verify-duet`)

**Savepoint, 25 Dec 2026.** Everything is committed. Work stopped in step B1 below.

### Finished
- Every change read, every fact and link of the new text checked, the page used at laptop, phone and sideways phone size.
- Page: all 79 materials open in both views; filters, search, facts, compare, tray, lights and low detail work. Fixed: the insect mesh was invisible, the list was hidden on a sideways phone, Compare dropped a piece without saying so, one label was cut off.
- Rust: a setting of 0.15 painted 28% of the metal, 0.3 painted 52%. Now the setting is the real share.
- Eleven builders replaced with better versions (floor, topping, rubble, laced, cutbrick, footing, rammed, jaliwall, steps, vault, tilepanel), the six tile drawings back in full colour, the samples of all brick and block walls rebuilt.
- `dev/checkall.js` now also finds floating parts, faces that point backwards (invisible in the room), parts under the table and pieces cut off by the camera. First run: 133 problems. Left in the finished builders: only the back of the `aac` wall (5.1%, limit 5%).

### A. Next: one wall in one piece
Walls with an opening are four boxes, so dark seams show at sill and lintel height (window, door, blind, brise). Add one helper in `shapes.js` that makes a wall with a square opening as a grid (a point about every 0.12 m, because the soft shade is stored per point) and use it in all four.

### B. Faults still in the older builders
1. **framewall**: corner boards do not meet; fibre-cement has no lap lines and orange wood flecks; falu-red sample has the grain across; stucco lath is a solid sheet instead of wire mesh.
2. **pitched**: gi-roof sample hangs in the air and shows back faces; standing-seam rib looks like a loose pipe; slate and asphalt samples cut into each other.
3. **window**: grille does not touch the frame; louvre-shutter has a gap above the louvres and black shapes in the glass; triple-window has a black area in the open sash and its sample does not show three panes; sash handle floats.
4. **door**: rosettes and studs point backwards, so they are invisible; the ring floats; the sample sinks into the table.
5. **blind**: the mat hangs from nothing.
6. **beamroof**: tiron T-irons are upside down (the flat side must be at the bottom to carry the tiles); jack-arch has open 8 mm gaps; the reed sample floats.
7. **ceiling**: grid hangs from nothing; naqqashi should use the six-colour drawing; tin relief is almost invisible; the camera shows mostly walls.
8. **slabedge**: bars float; render board stands in front of the foam; foam and concrete cut into each other in the sample.
9. **timberframe**: half-timber panels are broken (zigzag bricks, black slots); sample timbers sink and overlap; the back of dhajji shows back faces (16.9%).
10. **porch**: the deck has nothing under it, the top is cut off by the camera, the sample needs a framed mesh.
11. **thatch, chhappar, turf**: look like mattresses and a green plate. Use the `straw` surface, real courses and strands, grass blades.
12. **fence** (sample end floats), **clt** (outer boards float), **brise** (blades stick out above the ledge).

### C. Facts to correct in `materials.js`
- Guastavino article is gone (404). Use `https://web.archive.org/web/20221211193336/https://www.structuremag.org/?p=2046` and say it is an archived copy. Daily Times: drop `/amp` from the link.
- The Brighton paper (`shadepaper`) could not be opened; its "80 to 90%" came from a search summary. Remove it and use `sp41` (Part 2, Table 15, measured): plain glass 1.00, wire mesh outside 0.65, pale curtain inside 0.35, dark 0.40, glass 100% shaded 0.14, 75% shaded 0.34, 60% shaded 0.56. Touches `chik-blind` (heat, avoid), `louvre-shutter` heat, `triple-window` heat, `brise-soleil` values. Then 144 sources.
- UNESCO 1884 says the tomb's inside was plastered; it does not say white or lime. Correct `laced-brick` (joins, looks), `multani-kashi` (joins) and `cut-brick` (looks: geometric and flower patterns).
- Read only in part, keep and say so: the MIT thesis (blocked) and the termite study (abstract only).

### D. Text in `STAGE1.md` to rewrite
- Quotes and material names are right, but the advice clashes with our own data: no. 2 is called light and uses the heaviest roof (146 kg/m²), and puts lime plaster next to cement, which the data says to avoid; no. 3 puts bedrooms under a metal roof without our warning; no. 4 does not name its insulation; no. 5 is only a shade set; none names a foundation or damp course.
- The questions leave out privacy, light, garden and the feeling when coming home.
- `test.js` should then check that every quote is word for word in the facts and every named material can be bought.

### E. Then
All five lights and low detail by eye, light and dark theme, keyboard, copy button; 73 thumbnails; speed; `node test.js`, `node test.js links`, `await checkAll()`; rewrite this file. **Then stop** and wait for the owner's description.

## Done

- Page, room, lights, rain, filters, compare, tray, low-detail setting.
- Research and facts for all 79 materials (21 Rawalpindi, 18 South Punjab, 19 USA, 21 Europe) in `materials.js`, checked by `test.js`. All 13 parts of a house are covered.
- **Every material now has its 3D builder** (sample and house piece). `node test.js` lists no missing builder, surface or pattern. Added on `duet-work`: floor (10 materials), framewall (8), window (5), pitched (4), ceiling (3), beamroof (3), and footing, slabedge, jaliwall, rubble, topping, timberframe (2 each), plus rcslab, door, blind, laced, rammed, cutbrick, steps, porch, fence, thatch, turf, chhappar, jharoka, vault, clt, brise.
- The six missing tile drawings in `PATTERN`: plainblue, naqqashi, azulejo, azulejoBorder, cementflower, cementborder.
- `tilepanel` now also takes a square `tile` size, so azulejo builds (it crashed before, because its look has no `unit`). Its 10 mm thickness is for the drawing only.
- Card pictures that do not exist yet are hidden instead of showing a broken image.
- The Stage 1 summary, combinations and questions are in `STAGE1.md`.
- Thumbnails exist for the first 6 materials only.

## How the new pieces were checked

The cloud session that wrote them had no browser and no WebGL, so nothing was seen in the real page yet. Each piece was built in Node and drawn with a small CPU drawing tool (`dev/preview.js`, flat colours, no textures) from two angles, and fixed until the shapes, sizes and layers looked right. `dev/checkall.js` builds all 79 materials in both modes at both detail levels: no errors, no missing surfaces, no broken numbers. The heaviest house piece is brick-footing at about 171,000 triangles (cedar-shingle, made earlier, is about 160,000). `dev/pat.js` draws the tile patterns 2 x 2 to check that they repeat without seams.

## Left

1. **Look at every new piece in the real page, in every light.** Fix what looks fake, wrong colour or wrong scale (textures were never seen). Check that the camera framing (`r`, `y`, `x`, `az`, `el` returned by each builder) suits the room. Ceilings look up from below (`el` -32).
2. **Make the 73 missing thumbnails.** Start `python dev/server.py`, open http://127.0.0.1:8801/dev/sheet.html, and in the console run `await thumbs(MATERIALS.map(m => m.id))`.
3. Check source links by hand or with `node test.js links` (the cloud session could not reach the web from Node), phone width, landscape phone, dark and light, compare, low detail, speed on the RTX 5050 and the phone.
4. Then stop. Stage 2 starts only when the owner describes the house (see the questions in `STAGE1.md`).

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

Without a browser: `npm i --prefix ../tools three@0.160.1 pngjs @napi-rs/canvas` once, then with `NODE_PATH=../tools/node_modules`: `node dev/checkall.js` (builds everything), `node dev/montage.js out.png house slate gi-roof` (flat-colour drawings), `node dev/pat.js azulejo` (pattern check).

## Known problems

- 73 materials have no card picture yet (hidden until made).
- The new 3D pieces have not been seen with their real textures and lights.
- Not tested yet: the real phone, the RTX 5050 (tests so far ran on the laptop's built-in graphics), landscape on a phone, "look from below", low detail by eye, all source links.
- Some websites refuse automatic reading (403). Those pages were not used as sources, except one termite study, where only the abstract was read.

## Files that exist only on the laptop

Nothing the page needs. Everything below can be lost without harm:

- `%TEMP%\claude\s\330188819833\scratchpad`: my page readers, a text cache of the source pages, and test screenshots.
- `dev/shots/`: test screenshots, ignored by git.
- `..\.claude\launch.json`: an entry that starts the page on port 8800 inside the Claude app.
- `..\IDEAS.md`: the owner's own idea list, not part of this repo.
