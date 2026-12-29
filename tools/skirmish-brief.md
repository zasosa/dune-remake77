# Sunrift skirmish build

## Prompt for the next development pass

Work in the existing Sunrift browser game. Preserve its illustrated 2D art, four distinct factions and quick matches. Deliver a playable build with one mode, Skirmish. Use the supplied sprite sheets and gameplay references for scale, light and motion. Keep the game’s own interface, maps, mechanics and original audio.

### From title to first order

- Open on a full-screen desert illustration with the Sunrift wordmark. Offer Skirmish, Field Guide and Controls & audio, plus Resume when a battle is in progress. Avoid placeholders for other modes.
- Offer five large maps with a preview, start position, three AI rivals, difficulty, starting funds, fog, worms and a zoom limit. Allow Atreides, Harkonnen, Ordos and Fremen as the player faction.
- Limit the camera to 20%, 25% or one third of each map dimension. Use 25% by default. The tactical view must obey the same limit. The radar may show the whole map.
- Let players click or drag to select, left-click open ground to clear, and right-click to issue a contextual order. Keep explicit targeting, touch orders and order confirmations intact.

### Base management and animation

- Keep Buildings, Defense, Infantry and Vehicles easy to identify. Show costs, prerequisites, production progress, refunds, repair, upgrades and sales. Keep construction and training independent across tab changes.
- Use warm desert light and contact shadows. Put lights inside the architecture. Tie brighter light, moving machinery, shutters, welding, smoke, repairs and deployment to production and damage. Stop animation when simulation time stops.
- Use the silver Ordos windtrap with animated blue intakes on a straight 2×2 pad. Keep all new buildings aligned to the [foundation standard](foundations.md). Keep the radar clear of the HUD and all deployed units off foundations. Reserve the front of each production door and line up harvesters with the refinery ramp.
- Seat Fremen buildings directly on rock. Use invisible footprints with no concrete in the field or guide. Gather the Fremen combat group in the courtyard and keep the refinery ramp and forge exit clear.
- Keep the Fremen windcatcher’s tower still. Rotate a single set of canvas sails around a brass hub with a little variation in wind speed. Project the same motion onto the sand. Check for painted blades or shadows left behind.
- Keep worm attacks readable from first rumble to surfacing, capture and retreat. Show an interactive preview in the guide. Respect fog and the worms setting.

### Sound and delivery

Bundle Dust Meridian, radio calls and effects in the game. Start playback on a user gesture. Keep mute, volume and pause controls reliable. Local audio is optional. Never require a streaming service. Only use additional music supplied directly for the project.

Run the simulation tests and inspect both desktop and narrow touch layouts in the browser. Check all twenty map and faction combinations, camera bounds, fog, production, movement, combat, powers, victory, defeat and audio controls. Review moving windcatchers at several points in a rotation. Check both the hosted build and the self-contained HTML. Report what passed, what changed and any remaining limits.
