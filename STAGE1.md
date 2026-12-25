# Stage 1: summary, five combinations and questions

Written 25 Dec 2026. This closes Stage 1. **No house is designed here.** Stage 2 starts only after you describe the house you want.

## What Stage 1 holds now

- **79 materials** in `materials.js`: 21 from Rawalpindi and Potohar, 18 from South Punjab, 19 from the United States and 21 from Europe, covering all 13 parts of a house. Every fact is marked measured, estimated or assumed, and 145 sources are listed. `node test.js` checks all of it.
- **A 3D piece for every material**, both as a small sample and as a piece of wall, roof, floor, window, ceiling or shade at true size, in `shapes.js`. All textures and tile drawings are made in code.
- **Still to do on your laptop** (see HANDOFF.md, "Left"): look at each piece in the real 3D page in all five lights, make the 73 missing card pictures, and open the source links by hand.

## Five combinations for Rawalpindi

Rawalpindi is in earthquake zone 2B and has hot summers with monsoon rain. Each combination below uses only materials from the library that you can get in Rawalpindi today. The notes in quotes come straight from each material's own facts in the library. These are starting points to compare, not a design. **Everything structural (walls, slabs, footings, anything that hangs out) must be checked by a licensed structural engineer.**

1. **The usual Pindi house, made cooler and safer**
   - Walls: `fired-brick`, tied with reinforced concrete bands and columns ("plain brick walls did extremely poorly... tied in with reinforced concrete they reach D").
   - Roof: `rcc-slab` with `xps-roof` foam on top ("the best heavy-duty roof in the Islamabad test: 32.2 °C inside at 3 pm against 36.2 °C under a bare slab").
   - Finish: `cement-plaster` with white weather shield; `chips-terrazzo` floors ("cool to walk on in summer").
   - Openings: `aluminium-window` with tempered glass low down, shaded outside by `louvre-shutter`.

2. **Old Pindi, kept light on the roof**
   - Walls: `fired-brick` with concrete bands, plastered with `kankar-plaster` ("softer than cement, so it follows small movements") and finished with `limewash` ("the best value in the Islamabad roof test").
   - Roof: `rcc-slab` with `mud-tile-topping`. It works for heat but is heavy ("about 146 kg on every square metre of roof. The structure must be designed for it").
   - Floors: `brick-tile-floor`. Shade: `deodar-jharoka` bolted to a concrete band, and `cement-jali` screens in frames.

3. **Light frame that forgives earthquakes**
   - Walls: `dhajji` ("the star of the 2005 earthquake"), but it scores poorly for termites, so the timber needs treating and checking.
   - Roof: `gi-roof` ("the lightest roof here, and light roofs are what earthquakes forgive"). It passes heat straight through, so it needs `glass-wool` and a `gypsum-ceiling` under it, with moving air.
   - Shade: `louvre-shutter` and `chik-blind`.

4. **Reinforced block shell, insulated**
   - Walls: `reinforced-block` ("two steps safer than plain brick"), insulated outside ("heavy, so it is slow. Insulate it outside").
   - Ground floor: `insulated-slab`. Roof: `rcc-slab` with `xps-roof`.
   - Sun: `brise-soleil` fins, made part of the frame ("heavy pieces hanging on a front must be part of the frame").

5. **Courtyard and outdoor shade set** (goes with any of the four above)
   - `cement-jali` or `terracotta-jali` screens, `chik-blind` on verandahs, a `screened-porch` for evenings.
   - Paving: `tuff-paver` (pale ones, because "grey concrete gets hot") or `brick-edge-paving`.
   - Walls in the sun: `limewash`.

## Questions for you (Stage 2 starts from your answers)

1. How big is the plot, and which side faces the road?
2. How many floors do you want, and do you want a basement?
3. Who will live there, and how many bedrooms do you need?
4. Do you want a courtyard, a verandah, or both?
5. Will you use the roof, for example for sleeping in summer or a kitchen garden?
6. Do you want the house to feel old Pindi, modern, or a mix?
7. Which rooms matter most to you: guest room, prayer room, study, kitchen?
8. Do you need parking, and for how many cars?
9. Roughly what budget level: low, medium or high?
10. How much upkeep are you happy with? Mud, lime and timber need more care than concrete.
11. Are there materials from the library you already like or dislike?
12. Is anything fixed already, such as an existing wall, a tree or a neighbour's wall?
