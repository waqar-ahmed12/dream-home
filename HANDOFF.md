# Handoff: dream house, Stage 1 (materials library)

**State on 26 December 2026: Stage 1 is finished, and the check of `duet-work` is finished.** What is left can only be done by a person: see "Left".

Work branch: `verify-duet`, made from `duet-work` on 25 Dec 2026 to check that work and fix it. **Never push to `main` or to `stage-1-materials`, and never merge: the supervisor decides that.** There is no `main` on GitHub yet. The repo was empty, so GitHub shows `stage-1-materials` as the default branch.

This file is updated with every push.

## Left

1. **The supervisor's test**, with the steps in `TEST-GUIDE.html`: a real phone, the RTX 5050, and by eye whether the materials look like the real ones.
2. **The supervisor's decision** about the branch.
3. **Then stop. Stage 2 starts only when the owner describes the house** (the twelve questions are in `STAGE1.md` and in the test guide).

## What this project is

A dream house designed in 3D, in two stages.

- **Stage 1 (done): a 3D materials room.** 79 real building materials from Rawalpindi and Potohar, South Punjab, the United States and Europe. Each one is a sample you can turn and zoom, and also a small piece of wall, roof or floor. Five lights: morning, harsh summer noon, sunset, rain, lamp light. Filters, compare up to four, and a "my house" tray.
- **STOP after Stage 1.** The short summary, 5 material combinations that suit Rawalpindi's climate and earthquake risk, and 12 simple questions are in `STAGE1.md`. **Do not design any house before the owner has described it.**
- **Stage 2 (only after the description):** 1) repeat it back as a brief, marking what was said and what was assumed; 2) show 3 simple 3D layouts with floor plans and wait for a choice; 3) build the chosen one with materials from this library: walk through, view from above, remove the roof, change time and season with the correct sun for Rawalpindi, swap materials live; 4) room sizes in feet and metres, and a plain warning if an idea would make the house hot, dark, damp, unsafe or too expensive.
- It is a design to explore, not a construction plan. Mark everything structural that a licensed engineer or architect must check.

### Rules that must not be broken

- Never invent a source, price or value. If something was not found, write "not found".
- Every fact is marked `'m'` measured, `'e'` estimated or `'a'` assumed, and has a source key if it came from a source. Read the page itself before you use it as a source. A summary shown by a search engine is not a source.
- Textures are made in code. No photos, no downloaded images.
- All material data stays in one file, `materials.js`, because Stage 2 will use it.
- The room must open without internet. `test.js` checks that it loads only its own scripts.
- Must be smooth on a laptop with an RTX 5050 and usable on an Infinix Note 50 Pro (low-detail setting).

## Run it

Double-click `index.html`. Nothing to install, no internet needed. With internet it also gets its two web fonts; without, it uses the fonts of the computer.

For a phone in the same Wi-Fi, or a phone whose hotspot the laptop uses:

```powershell
python -m http.server 8800
```

Then open `http://<address of the laptop>:8800` on the phone. `ipconfig` shows the address.

## Files

| File | What it is |
|---|---|
| `index.html` | The page and its styles |
| `ui.js` | Filters, cards, fact sheet, compare, tray |
| `materials.js` | All material data. The header explains the format |
| `room.js` | Sun, sky, lamp, rain, camera, baked shade, drawing |
| `shapes.js` | Shapes and the builders (`BUILD`) that make each sample and house piece |
| `textures.js` | Surface recipes (`SURF`), drawn patterns (`PATTERN`), baking, rain on surfaces |
| `three.min.js` | The 3D library three.js 0.160.1 (MIT licence), the same file as on cdnjs |
| `thumbs/` | Small card pictures, made with `dev/sheet.html` |
| `STAGE1.md` | The Stage 1 summary, 5 combinations for Rawalpindi and 12 questions for the owner |
| `TEST-GUIDE.html` | What the supervisor tests, and how. Works without internet |
| `research/` | Notes from the Punjab government price list (second half of 2026) |
| `test.js` | Checks the data. Run it after every change |
| `dev/` | Test tools only, not part of the page |

## Test it

```powershell
node test.js
```

It checks the facts, the sources, `STAGE1.md`, the numbers and questions repeated in `TEST-GUIDE.html`, the card pictures and the height of the sun. `node test.js links` also opens every source link.

```powershell
node dev/checkall.js
```

It builds all 158 pieces in full and low detail and names everything that floats, looks away, sinks or does not fit the camera. It takes some minutes and needs no packages.

```powershell
python dev/server.py
```

Then open http://127.0.0.1:8801/dev/sheet.html. In the browser console, `await checkAll()` is the same check with the real graphics, `await contact('test.jpg', [['fired-brick','house','noon']], 1)` saves a picture to `dev/shots/`, and `await thumbs(['fired-brick'])` makes a card picture. This server also saves files, so it answers only this computer.

Pictures without a browser: `npm i --prefix ../tools pngjs @napi-rs/canvas` once, then with `NODE_PATH=../tools/node_modules`: `node dev/montage.js out.png house slate gi-roof` (flat-colour drawings; red = a face that looks away and is invisible in the room) or `node dev/pat.js azulejo` (pattern check; not run on the laptop, its canvas package is not installed).

## The check of `duet-work`

**Right:** the facts file was not touched, quotes were exact, every material it named can be had in Rawalpindi, it said honestly that nothing had been seen in a browser, and many pieces look good.

**Wrong, and fixed:**
- The first full check found 133 faults in the 3D pieces: parts that float, sink or face backwards (door studs invisible, insect mesh invisible, T-irons upside down, a ceiling grid hanging from nothing).
- Its combinations clashed with our own facts (a "light" house with the heaviest roof, lime plaster next to cement), and its questions left out privacy, light, garden and coming home. `STAGE1.md` was rewritten.
- 73 card pictures were missing. All 79 are made.

**Wrong in the older work from before `duet-work`, found on the way, and fixed:**
- Facts: every number and every measured sentence was read next to its source. About 30 said more than the source, had a price from the wrong line, or came from a search summary. The termite facts for deodar and spruce now rest on an eight-year field test.
- Compare: black joints in low detail, a piece dropped without a word, buttons over the pictures.
- Light: stripes in lamp light, a too bright sunset, brown ceilings. Rust: a setting of 0.3 painted 52%.
- The list was hidden on a sideways phone, the keyboard lost its place, "Copy my list" failed over plain http, "Yes. Yes." on 47 fact sheets.
- The room needed the internet for its 3D library.

**Tested on the final version:** all pieces and samples in five lights, full and low detail; the page at 1536×730, 360×740, 812×375, 700×900, in light and dark theme, with and without internet; filters, search, 79 fact sheets, compare, tray, copy button, keyboard. The test guide was followed step by step: in Edge from the folder without internet, closed and opened again, and the phone part over Wi-Fi in a phone-sized window.

**Speed**, measured on the laptop's built-in AMD graphics, not on the RTX 5050: one frame about 12 ms, at most 21 ms; low detail about 6 ms. Four heavy pieces in Compare: 21 to 34 ms. Opening a piece: about 0.1 s, at most 0.7 s.

## Known problems

- Not tested: the real phone and the RTX 5050. On 26 December Windows had stopped that chip with an error, so the browser could not use it. Part 7 of the test guide says what to do.
- Memory: up to about 575 MB of textures in full detail and 100 MB in low detail, plus 128 MB for the shadow.
- Small things left as they are: thin white outlines at the foot of some samples at noon; joints of the light concrete block (`aac`) are faint in lamp light; three ceilings touch the sides of the picture on a tall narrow screen.
- The MIT thesis (`dspace.mit.edu/handle/1721.1/37358`) blocks automatic reading. It supports one estimated sentence about the Catalan vault today.
- `node test.js links` names about eight links that refuse scripts or answer slowly (UNESCO, the Met, MIT, Daily Times, The Friday Times, the Internet Archive). Open those by hand.
- Prices are official rates for July to December 2026. From January 2027 they are old.

## Things that exist only on the laptop

Nothing the page needs.

- Commit `83c2958` on the local branch `stage-1-materials`: older work from before `duet-work`, never pushed. Its best parts are in `verify-duet`.
- A git setting that lets a plain `git push` push only `verify-duet`. To undo it: `git config --unset remote.origin.push`.
- `dev/shots/`: test screenshots, ignored by git.
- `..\.claude\launch.json`: an entry that starts the page on port 8800 inside the Claude app.
- `..\IDEAS.md`: the owner's own idea list, not part of this repo.
