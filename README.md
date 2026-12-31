# Sunrift

A 2D desert strategy game for desktop and browser. Pick a faction, choose one of five maps and defend your headquarters against three rivals. The skirmish menu controls fog, worms, starting position, difficulty, funds and maximum zoom.

## Sunrift Skirmish v0.3

[Desktop downloads and editable project](https://github.com/zasosa/dune-remake77/releases/tag/v0.3) · [Godot project and controls](Sunrift-Godot/README.md)

The desktop edition runs offline on macOS and Windows. To edit it, import `Sunrift-Godot/project.godot` into Godot 4.5.1 Standard. The original browser game remains in `dist`.

## Play the browser edition locally

Run `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` from the project root, then open [the local game](http://127.0.0.1:8000/). The game has no runtime dependencies or external asset requests.

## Skirmish

Choose Atreides, Harkonnen, Ordos or Fremen. Select Skirmish to start the included music and set up the match. Controls & audio has separate sliders for music, effects and radio. M toggles sound. No streaming account is needed.

Use Buildings and Defense for the construction queue. Infantry and Vehicles share the training queue. Select the war factory or barracks to switch directly to its catalog. Right-click a production icon to cancel. The Field Guide includes a playable sandworm preview.

## Field orders

Drag to select troops. Left-click empty ground to deselect. Right-click a location to move, a spice field to harvest or an enemy to attack. Tap to give a touch order. Use the wheel to zoom, Alt-drag to pan and H to return home. Select all combat units with A. B opens the tactical view. The wheel and tactical view both respect the 20%, 25% or 33% zoom-out cap. Space pauses the match. F compares the factions.

Select your commando with C and press Q to aim their ability. Left-click to deploy or right-click to cancel. You begin with one commando. If lost, train a replacement under Infantry for 900 credits.

| Faction | Commando | Ability |
| --- | --- | --- |
| Fremen | Tarik | Worm caller draws a worm to sand. Move all friendly ground troops clear of the ring. When worms are off, a seismic pulse slows enemy ground troops. |
| Harkonnen | Brakk | Breach charge damages a building or vehicle after a short fuse. |
| Ordos | Cipher | EMP interrupts nearby enemy vehicles, aircraft and defense towers. |
| Atreides | Mara | Field aid restores health to nearby friendly troops and vehicles. |

## Building scale

Open **Field guide → Foundations** to compare buildings across all four factions on the same grid. Each grid square is 48 × 48 world units. The three Houses use concrete. Fremen buildings sit directly on rock and their starting forces gather in the courtyard. Placement shows the footprint, the stopping point and an arrow along the exit lane.

See the [building and artwork standard](tools/foundations.md) for footprints, asset references, anchors and docking rules.

## Development

See the [skirmish brief](tools/skirmish-brief.md) for the current design and acceptance checks.

Run `node tools/qa.cjs` to simulate skirmishes and check movement, economy, combat, abilities and local audio import. The 2D unit animation bakers in `tools` use Node.js and the optional `sharp` package. The game ships with the rendered sprites.

The included audio is Sunrift's own score, sound effects and faction radio calls. The Controls & audio panel can read compatible local sound packs for the current session. No original Dune II or Dune 2000 game files are included. The separate OpenDUNE engine is not required to play.
