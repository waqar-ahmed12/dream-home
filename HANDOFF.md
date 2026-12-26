# Handoff: dream house, Stage 1 (materials library)

## Savepoint, 26 December 2026 (newer than the rest of this file)

**Finished:** all 79 card pictures are made. Every sample and house piece was looked at in all five lights, in full and low detail, and the room in light and dark theme at laptop and phone sizes. Filters, fact sheets, Compare, tray, keyboard and copy button were used and repaired. The browser check of all 158 pieces found 0 problems.

**Speed** (measured on the laptop's built-in AMD graphics, not on the RTX 5050): one frame about 12 ms, at most 21 ms; low detail about 6 ms. Four heavy pieces in Compare: 21 to 34 ms. Textures: at most about 575 MB, in low detail about 100 MB, plus 128 MB for the shadow.

**Facts:** every number in `materials.js` was compared with its source, and every measured fact without a number was read beside its source. Wrong or too strong ones were corrected. These were old mistakes from before `duet-work`.

**Left**
1. After the last text changes of today, open the page once and look at some fact sheets (brownstone, chips-terrazzo, aluminium-window, rcc-slab). Only `node test.js` ran after them.
2. `adobe`, earthquake fact: its link `nmcode` opens only the list of sections. The two-storey rule is in section 14.7.4.9, the bond beam in 14.7.4.17.
3. Bring the rest of this file up to date, then report to the owner.
4. Owner or supervisor: test on a real phone and on the RTX 5050.

**Then stop. Stage 2 starts only when the owner describes the house (questions in `STAGE1.md`).**

A local git setting on the laptop lets a plain `git push` push only `verify-duet`. To undo it: `git config --unset remote.origin.push`.

Work branch: `verify-duet`, made from `duet-work` on 25 Dec 2026 to check that work and fix it. **Never push to `main` or to `stage-1-materials`, and never merge: the supervisor decides that.** The repo was empty, so GitHub shows `stage-1-materials` as the default branch.

Last updated: 26 Dec 2026. This file is updated with every push.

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

**Savepoint, 26 Dec 2026.** Everything is committed and pushed.

### Finished
- Every change read, every fact and link of the new text checked, the page used at laptop, phone and sideways phone size.
- Page: all 79 materials open in both views; filters, search, facts, compare, tray, lights and low detail work. Fixed: the insect mesh was invisible, the list was hidden on a sideways phone, Compare dropped a piece without saying so, one label was cut off.
- Rust: a setting of 0.15 painted 28% of the metal, 0.3 painted 52%. Now the setting is the real share.
- All 79 pieces and samples rebuilt or repaired where they were wrong. `dev/checkall.js` now also finds floating parts, faces that point backwards (invisible in the room), parts under the table and pieces cut off by the camera. First run: 133 problems. Last run: none.
- The lamp hangs above roof pieces, so that a roof is not black at night. Dull metal mirrors less sky.
- Facts: two dead links replaced; "80 to 90%" for outside shade removed, because it came from a search summary and not from a page that was read (now SP 41, measured); four sentences about the tomb of Rukn-e-Alam brought in line with what UNESCO writes.
- `STAGE1.md` rewritten: five complete combinations with ground, walls, roof, floors, windows, cost and weak point; twelve questions, one for each topic of the brief. `test.js` checks its quotes, numbers, counts and that every named material can be had in Rawalpindi.

### Left
1. All five lights and low detail by eye on the final pieces, light and dark theme, keyboard, copy button.
2. The 73 missing card pictures.
3. Speed on the final code.
4. All tests, then the final version of this file.
5. **Then stop. Stage 2 starts only when the owner describes the house (see the questions in `STAGE1.md`).**

## Sources that could be read only in part

- MIT thesis (`dspace.mit.edu/handle/1721.1/37358`): the site blocks automatic reading. It supports only one estimated sentence about the Catalan vault today.
- Termite study (`researcherslinks.com`): only the abstract was read.
- `node test.js links` names about ten links that refuse scripts or answer slowly (UNESCO, the Met, MIT, Daily Times, The Friday Times, the EU law site, the Internet Archive). They were opened by hand.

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

Without a browser (for a cloud session): `npm i --prefix ../tools three@0.160.1 pngjs @napi-rs/canvas` once, then with `NODE_PATH=../tools/node_modules`: `node dev/checkall.js` (builds everything), `node dev/montage.js out.png house slate gi-roof` (flat-colour drawings; red = a face that looks away and is invisible in the room), `node dev/pat.js azulejo` (pattern check). `checkall.js` takes about 5 minutes this way. On the laptop it and `montage.js` were run once with a borrowed copy of three.js (no problems); `pat.js` was not run, because its canvas package is not installed.

## Known problems

- 73 materials have no card picture yet (hidden until made).
- Not tested: the real phone and the RTX 5050. The tests ran on the laptop's built-in AMD graphics, which are slower.
- With full detail the page keeps up to about 800 MB of textures while you look at many pieces.

## Files that exist only on the laptop

Nothing the page needs. Everything below can be lost without harm:

- Commit `83c2958` on the local branch `stage-1-materials`: older work from before `duet-work`, never pushed. Its best parts are in `verify-duet`.
- `%TEMP%\claude\s\330188819833\scratchpad`: my page readers, a text cache of the source pages, and test screenshots.
- `dev/shots/`: test screenshots, ignored by git.
- `..\.claude\launch.json`: an entry that starts the page on port 8800 inside the Claude app.
- `..\IDEAS.md`: the owner's own idea list, not part of this repo.
