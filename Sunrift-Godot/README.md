# Sunrift Skirmish v0.3

A native Godot 4.5.1 desktop port of the Sunrift browser game. The main scene runs in GDScript using Godot's 2D canvas and compatibility renderer. The five battlefields, four houses, balance data, directional sprites, voices, effects and Dust Meridian score come from the existing Sunrift project. The browser version stays independent.

## Play

Extract the entire download. For the source build, import `project.godot` in Godot 4.5.1 Standard. Let the first art import finish, then press F5. No browser, server, Node.js or Blender is needed to play.

On Mac, the separate desktop ZIP contains a universal app for Apple silicon and Intel. It has an ad hoc signature and has not been notarized. On Windows, keep the EXE and PCK together. These are test builds, and the operating system may flag the unsigned or unnotarized package. You can always run the source project in the editor.

Choose Skirmish, select a battlefield and click a starting corner in the preview. Pick a faction and set the rules. Play against three computer opponents. Destroy all three enemy headquarters while defending yours. Each skirmish runs in memory. Resume battle returns to a suspended game until you restart or exit.

## Command reference

| Action | Input |
| --- | --- |
| Select and deselect | Left-click a unit or empty ground |
| Group selection | Drag a box. Shift-click adds. Box selection keeps harvesters out of mixed combat squads. |
| Move, attack, collect spice or return cargo | Right-click the destination or target. Send a harvester to an explored spice field or friendly refinery to resume work. |
| Attack move or stop | T then left-click, or X to stop |
| Pan | Drag with the right or middle button, Alt-drag or arrow keys |
| Zoom, tactical view, home | Wheel, B, H. Click in tactical view to zoom back in there. |
| Control groups | Shift, Ctrl or Command plus 1–9 to assign. Press the number to recall, twice to center. |
| Combat army, commando, ability | A, C, Q |
| Place a building | Choose the card, wait for construction, then left-click clear rock near your base. Green indicates valid placement. |
| Cancel | Esc or right-click to cancel targeting. Right-click a production card for a refund. |
| Building service | R to repair, U to upgrade, or choose Sell, then click a building |
| Guide, HUD, fullscreen | F, V, F11 |
| Pause, speed, mute | Space, G, M |
| Music | Drop local WAV, OGG Vorbis or MP3 files into the window. In Controls & audio, choose Next track or Restore score. |

Power loss disables radar and slows production. Storage capacity limits spice unloading. Upgrade or add silos when the harvester waits with a full hold. Keep ramps clear of parked units. Worms strike open sand, including friendly ground units inside a caller's ring. Move to rock or outside the warning circle. With worms disabled, the Fremen commando uses Sand pulse instead.

## Project structure

- `main.tscn` connects the field, sound and interface to the match controller.
- `scripts/command.gd` handles the input, selection, orders and menu state.
- `scripts/battle.gd` runs a 30 Hz simulation with AStarGrid2D, production, economy, fog, combat, AI and worm hazards. The simulation runs without a display.
- `scripts/field.gd` draws terrain, blended pads, faction buildings, animated machinery, units, projectiles and fog.
- `scripts/interface.gd` draws the front end, skirmish configuration, guide and battle HUD.
- `scripts/sound.gd` handles local music playback, radio phrases, combat sounds and ambient loops.
- `data/maps.json` stores the map definitions. Each terrain file encodes a 256 × 192 navigation grid. The corresponding battlefield is 6,144 × 4,608 world units.

## Art registration

Keep gameplay and art independent. A grid tile spans 48 world units. In `data/roster.json`, each building has a pad size, rear exclusion and any exit offsets. These control placement, collision and docking. Fremen skip paving entirely. Change visualScale and maxHeight per faction to fit an image without affecting the grid. In `data/frames.json`, a faction and role pair selects a texture and its cropped x, y, width and height. For a replacement sprite, update its crop and the matching normalized machinery or light coordinates. The field and production portraits share these registrations.

Harvesters use four faction atlases. Keep the common 128 × 128 frame origin across all 32 headings and 12 rows. Rows 0–3 track travel, 4–7 show harvesting and 8–11 show the unloading lift. The production portrait uses that same atlas. Armor has independent chassis and weapon headings. Infantry use 16 headings. The Fremen windcatcher has a separate rotor and mast.

The optional `tools` folder reproduces the data extraction and texture bake from the trusted browser source in the repository's `dist` folder. Only use these scripts to reimport that source. They overwrite the corresponding generated files. Run `node tools/import.cjs ../dist` followed by `node tools/bake.cjs ../dist` with @napi-rs/canvas installed. Both tools read JavaScript from the source folder. Changes to the web source structure can require updating the importer.

## Verification and exports

From the extracted project directory, using Godot 4.5.1 on the command line, run the following.

```sh
godot --headless --import
godot --headless --script tests/check.gd
godot --headless --script tests/play.gd
godot --headless --script tests/combat.gd
```

The first suite covers all 20 map and house combinations with varied starting corners, initial placement, harvesting, reversing and docking. The second exercises interface hit regions, deployment, aircraft, abilities, victory and defeat. The third checks combat, friendly fire from worm attacks, power failures and AI recruitment and movement across difficulty levels. A passing run prints zero failures and no script errors. These are headless tests. They do not evaluate GPU frame pacing, speaker balance or platform-specific window behavior.

Install the matching Godot export templates to build desktop packages using the two presets.

```sh
godot --headless --export-release macOS ../Sunrift-Mac.zip
godot --headless --export-release Windows ../Sunrift-Windows.zip
```

This is a single-player skirmish port. Match timing and AI paths may differ from the web version. The browser's legacy archive and AUD/VOC sample import tools and graphics mode selector are outside this build. The game uses its bundled assets and runs offline. Godot's engine license is available under Controls & audio. Third-party artwork, audio and font rights remain with their respective owners.

