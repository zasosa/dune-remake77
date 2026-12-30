# Building foundations and artwork

Open **Field guide → Foundations** to compare all four houses at a fixed scale. Use the arrows to change buildings. The corner marks show the building footprint. A silo should look one third as wide as a factory pad even when its source texture is larger.

## Grid

One concrete slab is **48 × 48 world units** and covers **2 × 2 navigation cells**. Zoom, display density and source resolution do not change this measurement.

| Building | IDs | Pad | Slabs | World size | Navigation cells |
| --- | --- | --- | ---: | --- | --- |
| Gun and missile towers, spice silo or stockpile | 4, 16, 23 | 1 × 1 | 1 | 48 × 48 | 2 × 2 |
| Windtrap or windcatcher, radar and barracks | 3, 5, 17 | 2 × 2 | 4 | 96 × 96 | 4 × 4 |
| HQ or Sietch, refinery and heavy factory | 0, 15, 1, 2 | 3 × 3 | 9 | 144 × 144 | 6 × 6 |

The source of truth is `BUILDING_SPECS` in [game.js](../dist/game.js). Each role has the same footprint across factions. Atreides, Harkonnen and Ordos use concrete. Fremen build directly on rock, including in the placement preview and Field guide. Their invisible footprint still controls alignment, collisions and exits. Their starting combat units gather in the courtyard between the refinery and the forge. Harvesters use the southern approach.

- Start layouts specify the **top-left slab**, in whole tiles relative to the base origin. For example, `set(2,10,4)` puts a 3 × 3 factory on columns 10 through 12 and rows 4 through 6.
- World positions are pad centers. The center of an odd-width pad falls half a slab beyond a grid line. An even-width pad centers on a grid intersection. Use `snapped(point, id)` before `canPlace`. The latter rejects off-grid positions.
- The full square must be supported by clear rock. Ground units and other structures must stay outside it. The narrow extra clearance behind a tall building is recorded in `rear` and reserved for the sprite. It adds no concrete.
- The placement outline follows the grid. A dot marks the vehicle stop and the arrow shows the route to the approach point. The same positions drive docking, production and lane reservation. The refinery, factory and barracks require room outside the pad.

## Surface and light

`SunriftArt.paving` in [visuals.js](../dist/visuals.js) registers the supplied concrete sheet. A 1 × 1, 2 × 2 or 3 × 3 square uses one crop of the corresponding size. The dark row belongs to Harkonnen. Source coordinates are relative to the sheet’s original 2048 × 1152 resolution. Change the rectangles if the tile layout changes. The cracked tile is registered separately for eroded courtyard edges.

`padMaterial` combines the source with warm aggregate, faint joints and worn edges. Its alpha lets the actual terrain show through. The renderer caches the result by faction, size and a variant chosen from grid coordinates. Zooming and placing a preview keep the same pattern. Fremen skip this pass entirely. The cast shadow projects the visible shape across the ground and a second, softer shadow darkens the foot. Both follow the registered pose.

## Terrain and courtyards

Run `node tools/terrain.cjs` with Node, sharp and a C++17 compiler to bake the five maps. Pass one map index (0 through 4) to rebuild only that battlefield. The navigation grids in `dist/maps.js` are the input, and the script writes only WebP surfaces and their previews. The four materials in `tools/strata.webp` supply sand, dune, rock and aggregate detail. Relief and sunlight are calculated at 6144 × 4608. Change the terrain revision in `dist/game.js` and script revision in `dist/index.html` on release.

`yardPlan` connects nearby pads, leaves the gates walkable and fills clear rock around facing buildings. The extra pavement has no effect on collision or buildability. Each team uses only its visible structures. A Fremen group produces zero slabs. The ground canvas caches worn edges, cracks and bay traffic marks beneath live vehicle tracks and all unit shadows. Rebuild the offline edition with `node tools/export.cjs ../Sunrift-Skirmish.html`.

## Adding or replacing art

1. Put transparent artwork in `dist/art`. Omit pads, selection markers and baked cast shadows. Keep the camera angle and upper-left light consistent. Use the four faction sheets in `SunriftArt.atlases` for the standard 4 × 4 layout. The `slot` table maps game IDs to cells independently of menu order. The silo has its own sheet.
2. For a single replacement, add a key to `assets` in [visuals.js](../dist/visuals.js). The key is the house index followed by the role ID, separated by a colon. House indices are 0 Atreides, 1 Harkonnen, 2 Ordos and 3 Fremen. Use a single-quoted asset path for the offline exporter. The Ordos intake and Harkonnen foundry use their higher-resolution individual images.
3. For an animation, keep identical cell sizes and a common pivot through all poses. The renderer computes one union of the visible pixels in the idle, work and poster frames. It applies the same crop to all frames before making classic and HD textures. Use normalized `bounds: [left,top,width,height]` for controlled overscan or a faint silhouette. Change `alpha` from 180 if the art requires it.
4. `visualScale` is the trimmed width divided by the pad width. `maxHeight` caps height in pad widths while preserving aspect ratio. `anchor` is the normalized point in the trimmed art. The default midpoint lands at `center` on the pad, normally [0.5,0.5] or [0.5,0.46] for exits. These values affect only drawing. A new role needs a gameplay entry in `BUILDING_SPECS`, its stats, roster registration and a size assertion in [qa.cjs](qa.cjs).

For example, this entry replaces the Ordos factory with a 4 × 2 animated sheet. Frames count from zero in row order. The guide, build card and placement ghost use the poster.

```js
'2:2': {
  src: 'art/factory-cycle.webp',
  columns: 4, rows: 2, poster: 0, fps: 8,
  idle: [0, 1], work: [2, 3, 4, 5, 6, 7],
  visualScale: 1.02, maxHeight: 1.10
}
```

Standalone images use their own frames by default. Only assign an existing `effect` when the illustrated details match its coordinates. The 13 Ordos intake bands use the full 1114 × 990 reference frame. Built-in faction sheet lights use a 200 × 200 coordinate system on the visible crop. The Fremen windcatcher has a fixed tower and a rotating six-sail wheel with a shared clock for its shadow. For different windcatcher art, replace the sails entry with a standalone sheet and omit the rig.

## Doors and vehicles

A common `exit` or per-house `exits` tuple stores the lateral fraction of pad width from center, horizontal travel per unit south, stopping gap and advance to the approach point. Positive horizontal values point east. Keep the orientation fixed across starting corners. For the Ordos refinery, [0.23, 0.94, 40, 44] starts the lane 33.12 units right of center on the southern edge. The harvester stops another 37.6 units right and 40 units down. Update the lane when the illustrated ramp changes sides.

Combat vehicle portraits use the same directional hull and weapon layers as moving units. `SunriftArt.chassis`, `mount` and `vehicle` register rows and headings of `armor.webp`. The poster is heading 20. A replacement sheet can change resolution while keeping square cells.

The Blender harvesters use one transparent sheet per faction. Each has 32 columns clockwise from north, with an identical camera and pivot for every frame. Rows 0–3 advance by a quarter track shoe. Rows 4–7 run the collection tool. Rows 8–11 open the discharge mechanism and play in reverse to close it. The menu uses row 0, column 20 of the same sheet. Keep the transparent margins. Each square spans 7.72 metres and its centre is 1.05 metres above the ground. For a different camera or scale update the projection and pitch in `SunriftArt.harvester`. The physical footprint, movement and refinery approach are independent of sprite dimensions.

## Checks

Run `node tools/qa.cjs` from the repository root. It tests footprints, material transparency, pose registration, portrait layers, all 80 starts, blocked exits and rear-to-front harvester returns. Inspect **Field guide → Foundations**, construction previews and live production at multiple zoom levels. Check active lamps against their windows, a clear exit, a stationary building pivot and bare rock for the Fremen. Run `node tools/export.cjs ../Sunrift-Skirmish.html` to produce the offline build.

## Asset references

These are references for locating and understanding the original data. The game uses the supplied Sunrift artwork. No original game archives are embedded.

- [OpenDUNE installation](https://github.com/OpenDUNE/OpenDUNE#readme) describes the required Dune II 1.07 data. The [sprite loader](https://github.com/OpenDUNE/OpenDUNE/blob/master/src/sprites.c) reads ICON.ICN, ICON.MAP and unit SHP files. See the [format index](https://github.com/OpenDUNE/OpenDUNE/wiki/Dune-II-file-formats) and [structure layouts](https://github.com/OpenDUNE/OpenDUNE/blob/master/src/table/structureinfo.c).
- [Dune 2000 format notes](https://github.com/OpenD2K/opend2k/blob/main/docs/formats.md) document DATA.R16 and DATA.R8 for buildings, units and effects, BLOX terrain sets and Templates.bin. The 32 × 32 source terrain size is independent of Sunrift's world grid.
- OpenRA's [structure rules](https://github.com/OpenRA/OpenRA/blob/bleed/mods/d2k/rules/structures.yaml) and [animation sequences](https://github.com/OpenRA/OpenRA/blob/bleed/mods/d2k/sequences/structures.yaml) distinguish building dimensions, occupied cells, door locations and animation states. [OpenRA's content instructions](https://www.openra.net/download/) describe the separate game data.

| Sunrift role | OpenDUNE layout reference | OpenRA Dune 2000 sequence to inspect |
| --- | --- | --- |
| HQ | Const Yard, 2 × 2 | conyard.ordos |
| Windtrap | Windtrap, 2 × 2 | power.ordos, including idle-zaps |
| Barracks | Barracks, 2 × 2 | barracks.ordos |
| Radar | Outpost, 2 × 2 | outpost.ordos, including idle-dish |
| Refinery | Refinery, 3 × 2 | refinery.ordos |
| Factory | Heavy Fctry, 3 × 2 | heavy.ordos |
| Silo | Spice Silo, 2 × 2 | silo.ordos |
| Towers | Turret and R-Turret, 1 × 1 | medium_gun_turret and large_gun_turret |

The first table defines Sunrift placement. The reference games use different footprints for several roles.
