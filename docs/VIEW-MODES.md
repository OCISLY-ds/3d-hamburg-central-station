# Exterior and Cutaway

**Keep both views for now.** They share the platforms, stairs, lifts and underground connections. Switching at a fixed camera position is useful for seeing how a street entrance lines up with a platform.

- **Exterior** helps you recognise the street, tower and entrances. From above, the east forecourt naturally hides tracks 1/2. Fly beneath it or use the pedestrian button and select a starting platform.
- **Cutaway** exposes tracks 1/2 and the U-Bahn approaches while retaining the southeast tower, glazed arcade and stair landings as landmarks. The five transit labels open Free walk at platform level.

A permanently open model would lose the street context. A permanently closed model would hide the connections that make the station easy to understand. Showing entrance and platform pins together would also crowd the same area on a phone.

If simpler navigation becomes a priority, test one **Station** tab with a persistent **Cutaway** toggle. Keep the camera fixed on a toggle, swap the two marker sets, retain distinct reset framings and preserve existing links. Keep CityGML measurement in Exterior and leave Platforms and Transfers separate. Test whether a first-time visitor can find tracks 1/2 from Steindamm and follow the lower connection to U3 on a phone before changing the navigation.

## Verification and limits

- All 11 platform destinations opened from each view. All five entrance markers matched the walking camera position. `node checks/clearance.mjs` checked 515 route edges in each of the Exterior, Cutaway and walking scenes.
- The deck supports, clearances and continuation of the U1 lift lobby are illustrative estimates. This model cannot establish real-world accessibility.
- The CityGML settings menu fits at 320 px wide. `node checks/north-check.mjs` verifies that the menu leaves the dock buttons accessible at 320×844 and 390×844. At 320×568 and 360×640 the open menu still covers zoom and fullscreen controls. Close the menu with the gear to use them.
