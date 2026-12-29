# Sunrift

A 2D desert strategy game for the browser. Pick a faction, choose one of five maps and defend your headquarters against three rivals. The skirmish menu controls fog, worms, starting position, difficulty, funds and maximum zoom.

## Play locally

Run `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` from the project root, then open [the local game](http://127.0.0.1:8000/). The game has no runtime dependencies or external asset requests.

## Field orders

Drag to select troops. Click a location to move or an enemy to attack. Use the wheel to zoom, Alt-drag to pan and H to return home. Select all combat units with A. B opens the tactical view. Space pauses the match. F compares the factions.

Select your commando with C and press Q to aim their ability. Left-click to deploy or right-click to cancel. You begin with one commando. If lost, train a replacement in the Units column for 900 credits.

| Faction | Commando | Ability |
| --- | --- | --- |
| Fremen | Tarik | Worm caller draws a worm to sand. Move all friendly ground troops clear of the ring. When worms are off, a seismic pulse slows enemy ground troops. |
| Harkonnen | Brakk | Breach charge damages a building or vehicle after a short fuse. |
| Ordos | Cipher | EMP interrupts nearby enemy vehicles, aircraft and defense towers. |
| Sunrift | Mara | Field aid restores health to nearby friendly troops and vehicles. |

## Development

Run `node tools/qa.cjs` to simulate skirmishes and check movement, economy, combat, abilities and local audio import. The 2D unit animation bakers in `tools` use Node.js and the optional `sharp` package. The game ships with the rendered sprites.

The included audio is Sunrift's own score, sound effects and faction radio calls. The Controls & audio panel can read compatible local sound packs for the current session. No original Dune II or Dune 2000 game files are included. The separate OpenDUNE engine is not required to play.
