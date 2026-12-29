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

## Adding or replacing art

1. Use a transparent, tightly cropped building frame. Keep the same three-quarter view, upper-left light and ground plane as the other buildings. Omit concrete, selection marks and cast shadows. Check the alpha channel for stray pixels that enlarge the crop.
2. Use the same frame, pivot and dimensions for every animation frame, including construction and damage. Trim the union of the animation once. Independently trimming individual frames makes the building drift. Store moving parts and light locations in local image coordinates.
3. For a replacement, keep the building ID. For a new role, register its stats, roster and atlas slot, and add its square footprint to `BUILDING_SPECS`. Choose `n` in slabs and `rear` in world units. Add a matching expectation in [qa.cjs](qa.cjs). The guide derives the building list from the roster and the specs.
4. `fitBuilding` scales both axes by the same factor and anchors the bottom of the art inside the front edge. A short, wide building moves closer to the pad center. The default horizontal anchor is 0.5. An asymmetric structure can override it with `anchors: {2: 0.47}` for Ordos. This aligns the point at 47% of the image width to the pad center. Use `rim` to override the edge margin in world units. Both graphics modes use the master frame for geometry.
5. Define `exit` for a common door, or `exits` in Atreides, Harkonnen, Ordos, Fremen order. The tuple contains horizontal offset as a fraction of pad width from center, horizontal travel per unit south, stopping distance south of the pad, and additional approach distance. Positive horizontal values point east. Keep the orientation fixed when changing map corners.
6. For the Ordos refinery, `[0.23, 0.94, 40, 44]` starts the lane 33.12 units right of center on the southern edge. A harvester stops another 37.6 units right and 40 units down. It approaches along this line, backs up the ramp and pulls forward to leave.

The Ordos windtrap uses [the supplied triple intake](../dist/art/windtrap.webp). Its source has a diagonal plate. `windtrapFrame` masks the four pieces once during loading and `drawTrap` registers the nine blue lights in that same 640 × 640 source space. If this illustration is replaced, review both the cutout and the strip coordinates. The original files stay intact.

## Checks

Run `node tools/qa.cjs` from the repository root. The tests check snapping, surface coverage, scale invariance, door vectors, all 80 map starts, a blocked exit and a harvester returning from behind the refinery. Check the guide and an active skirmish at both graphics settings. Inspect the boundaries at minimum and maximum zoom, especially the small turrets, the radar tip, and the factory exit. For the three Houses, check that a single level pad is visible. For the Fremen, look for bare ground beneath the structure.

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
