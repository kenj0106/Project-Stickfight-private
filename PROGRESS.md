# Project Stickfight development log

## Setup
- Inspected the empty project on the GitHub default branch `codex-access-test`. Preserved the connection check. Game work lives on `project-stickfight`.
- Selected static ES modules, Canvas 2D, synthesized Web Audio, a 120 Hz simulation and Node's built-in test runner. No runtime downloads or application server.
- Consulted the registry distributions of Matter.js (runner and distance constraints), tinykeys, PathFinding.js, howler, canvas-confetti and gh-pages. Direct web documentation was blocked. Bundled Barlow, Barlow Condensed and Anton with their OFL texts.
- Next milestones are playable simulation, presentation, menus, local chaos tools, persistent extras, balance, browser verification and delivery.

## Simulation and gameplay
- Implemented fixed steps, movement buffers, jumps and dodges, wall contacts, one-way platforms, melee and projectile combat, charging, hit reactions, stocks, respawns and time limits.
- Added 19 weapons, five bot difficulty profiles, eight arenas, moving and fragile platforms, hazards, team rules, training and sudden death.
- First four-bot simulations completed on all eight maps in 54–64 simulated seconds. Instrumented inputs, visuals and UI follow.

## Presentation and controls
- Built original layered arena artwork, hero poses, animated joint chains, distance-constrained knockout ragdolls, tracking camera, damage HUD, effects, keyboard edges and controller polling.
- Added reversible local commands with duration handling and a single pre-command snapshot. Stored preferences and profile records separately.
- Balance iteration across 320 bot duels found a low-gravity recovery loop. After tuning airborne commitment and edge safety all 40 Outer Space duels finished before the time limit in the follow-up run.

## Playable build
- Added menu animation, audio synthesis and score, lobby, arena selection and voting, match flow, training tools, settings, input testing, chaos panel, player profiles, rewards, history, tutorial and results.
- Local Chromium smoke test reached a four-fighter match, paused and opened the admin panel without console errors. Inspected title, lobby, maps, HUD and chaos screens. Fixing preview scaling and panel overflow before the broader regression pass.

## Browser verification and refinements
- Verified the game over a GitHub Pages style subdirectory. Tested persistence, local input, map voting, menus, every training map, pause, chaos, results and 100 restarts with Chromium. Corrected preview transforms, admin sizing and a hit event collision that suppressed impact effects and tutorial progress. All seven tutorial steps passed using keyboard input.
- Preserved ammunition in thrown or replaced weapons, added constrained launch reactions, weapon-specific pickup effects and additional percussion, synth and impact layers. Fast/slow modifiers use the same fixed physics step.
- Added an offline HTML packager. Browser policy blocked direct file navigation. Verified the generated document using Playwright with networking disabled instead.
