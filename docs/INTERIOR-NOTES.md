# Hamburg Hbf interior layout notes

The explorer illustrates connections and sightlines. Use the operator’s current information for travel. The model uses curved rail platforms and estimated interior dimensions.

## Reading the plans

Compare EG and 1. OG separately on the [DB track plan](https://db.info/hamburg-hbf/karte?gruppe=gleis). Check the [general map](https://db.info/hamburg-hbf/karte?gruppe=auto) for destinations, [Wege](https://db.info/hamburg-hbf/karte?gruppe=wege) for stair banks and [Barrierefrei](https://db.info/hamburg-hbf/karte?gruppe=barrierefrei) for lifts and the southwest ramp. Switch to −1 to follow the southern connections.

Use the three local screenshots under `images/map-highlighted/` as follows.

- `wandelhalle-north-east-entries-layout.png` separates the shop blocks from the walking areas. On EG the high doorway and smaller Kirchenallee entrance share a north–south link. The short steps beside the high door serve a business. On 1. OG the central crossing continues between enclosed blocks to the platform balcony. The space above the west entrance aisle stays open.
- `southside-walkingarea-south-east.png` shows the walking area continuing around the east end of the Südsteg shops. Keep the rear 3/4 opening separate from the way to 1/2.
- `south-west-entry-coming-from-underground.png` distinguishes the descending Mö-Passage from the street door alongside it. Keep the two paths at different elevations.

## Rail level

Follow the −1 plan along each island before comparing the two ends of an access on EG. `platform-plan.js` records the width changes, outer ends, enclosed pavilion footprints and the 27 section positions. The [platform references and dimensions](../README.md#rail-platforms) distinguish the DB lengths, OSM alignment and CityGML roof points from the fitted geometry.

- On 7/8 the fixed and moving stairs north of the lift lead straight into the Wandelhalle. The main Nordsteg bank is a second connection. On 11/12 the Nordsteg stairs have an escalator on each side.
- The front and rear Südsteg landings follow the skew of the crosswalk. On the rear row the fixed stair is west of the escalator for 3/4, 11/12 and 13/14, east for 7/8. Only the fixed stair serves the rear of 5/6. The two S-Bahn transfer stairways go below the platform under the rear banks. Check the walking surface and the thicker slab separately here.
- The five farther staircases face south and climb directly to Steintordamm. The model divides the wider 7/8, 11/12 and 13/14 stairs down the middle. These connections are separate from the stairs in the Südsteg shop row.

## Photo comparisons

Run `npm run register` to see the 25 saved positions in `tools/photo-register/registrations.json`. All are marked **rough**. Their floors and obstacle clearance have been checked in Free walk. Their exact positions, bearings and lens settings remain approximate.

| Local reference under images/interior | Visual checks |
| --- | --- |
| nordsteg-eg-platform-overview | Lift recesses, passage lighting, clock, steelwork and the low ceiling at the S-Bahn end |
| nordsteg-high-1og | Balcony width, curved lookout and the westward jog. See the level uncertainty below. |
| northeast-entry | Two views from the same east stair position, showing the high portal and the side passage |
| second-north-east-entry-more-towards-south | Smaller vaulted door, shop corner opposite, porch and S-Bahn steps |
| IMG_8270, 8275, 8279, 8281, 8284 | Südsteg in both directions, paired departure boards and rear stairs to 11/12 and 13/14 |
| IMG_8305, 8311, 8312 | Gallery openings and lookout |
| IMG_8317, 8318, 8322, 8323 | East junction, low ceiling and turn toward 3/4 |
| IMG_8337 | Lift entrance and transverse paving on 11/12 |

## Open points and working assumptions

1. **Nordsteg depth.** The LoD3 north wall fixes the arcade angle. The 14.4 m passages and 28.5 m offset from the hall axis to the platform edge are estimates in hall coordinates. The edge follows the arcade between square stair mouths. This supersedes the earlier constant 11 m extension. A measured distance from a lift face to its stair mouth would improve the fit.
2. **Passage identities.** The east junction, capture order and visible lift recess suggest 5/6 for the first passage looking toward the hall and 7/8 for the second. A readable platform sign in either view would confirm the sequence.
3. **Upper level.** The west-facing photo in `nordsteg-high-1og` fits the rounded lookout. The east-facing one is provisionally placed on EG because of the paving, eye-level shops and overhead railing. Its folder and capture sequence leave the level uncertain. Gallery height, balcony ends, truss setback and the short business stair rise are estimates.
4. **Southern levels.** The rear stair mouths, underground ramp grade and lower floor at Y = 4.48 m are illustrative. Mö-Passage stops before the next junction. The central display position is estimated. Smaller information screens and seasonal decorations are omitted.
5. **Routing.** Static escalators with uncertain directions are available in Free walk and excluded from automatic routing. Lifts only permits level changes by lift, so the ramp-only Mö-Passage endpoint is unavailable in that mode. This filter makes no assessment of accessibility or current equipment status.
