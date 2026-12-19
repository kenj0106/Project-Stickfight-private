# Project Stickfight

An original local platform fighter for phones, tablets and desktop browsers. Up to four people can play on one device. Fill open slots with bots, spectate a CPU match, or train against a dummy. No accounts, remote services or runtime packages are required.

![Project Stickfight title screen with the four fighters](docs/title.png)

## Play

[Play Project Stickfight](https://kenj0106.github.io/Project-Stickfight-private/) in a current browser. On a phone, start with **How to play** for a guided touch tutorial. Rotate to landscape for a wider arena.

**Portable edition** — Open the generated **Project-Stickfight.html** in a current desktop browser. Everything is embedded. To build it from this checkout with Node 20 or newer, run `npm run offline`. The result is in `dist/`. No installation step is needed for this command.

**From source** — Run this in the repository root with Python 3.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Visit <http://127.0.0.1:3000/>. On Windows, `py -m http.server 3000 --bind 127.0.0.1` works with the Python launcher. Stop the server with Ctrl+C. The source `index.html` imports JavaScript modules over HTTP. Use the portable edition for direct file opening.

1. Select **Play** for one human against a bot or **Local multiplayer** for two humans. Pick **2v2** or **Free for all** to open all four slots. Each slot can use a human or bot. Free for all also accepts empty slots.
2. In **Custom match**, set lives, time limit, weapons, physics, hazards, friendly fire and optional modifiers. Bot difficulty and team assignment are on the fighter cards.
3. Choose an arena or roll a random one. With multiple humans, **Map vote** lets each person choose once. The most votes win, with random resolution of ties.
4. Select **Fight!** and wait for the countdown. Sound starts after a tap, click or keypress. The speaker and fullscreen buttons are in the top right of the main menu.

For a guided first game choose **How to play**. **Training** has unlimited lives. The target button opens the dummy, weapon, percentage, arena and hitbox tools. The circular arrow resets practice immediately.

## How to win

Hit opponents to raise their damage. Higher damage means greater launch speed. Crossing 100% is survivable. A fighter loses one life when they cross a blast boundary. A respawn clears damage and grants up to 1.8 seconds of protection, which ends when attacking. There are three lives and a three-minute time limit by default.

The last surviving fighter or team wins. At time, remaining lives win, followed by lower total rounded damage. Tied contenders enter sudden death with one life at 180% and no new weapon drops. Simultaneous final KOs trigger a replay between those eliminated together. A recent attacker gets credit for a fall within seven seconds.

## Controls

### Touchscreens

- Drag the stick left or right to run. Aim up or diagonally with the stick. Pull down to drop through thin platforms or fall faster.
- Tap **Jump** once to jump and again in the air to double jump. Tap **Dash** while moving to dash or while stationary to dodge.
- Tap **Attack** for a quick hit, hold and release for a charged strike, or hold to fire a ranged weapon. Tap **Item** to pick up, swap or throw a weapon.
- The heart shows remaining lives. The colored bar under each player refills as their dodge recovers. Tap the pause icon to open the menu.
- Under **Controls → Touch controls**, **Auto** assigns the first two human slots on a touchscreen. Choose **One player**, **Two players** or **Off** to override it. Extra humans need a keyboard or gamepad. In **Local multiplayer**, the two sets of controls sit side by side in landscape and stack in portrait.

### Keyboard and gamepads

| Action | P1 Yellow | P2 Blue | P3 Orange | P4 Green | P4 compact |
|---|---|---|---|---|---|
| Move left / right | A / D | ← / → | J / L | Num 4 / 6 | V / N |
| Jump / jump again | W | ↑ | I | Num 8 | Y |
| Drop / fast fall | S | ↓ | K | Num 5 | B |
| Attack / shoot | F | Comma | U | Num 1 | 7 |
| Dodge / dash | G | Period | O | Num 2 | 8 |
| Pick up / throw | H | Slash | P | Num 3 | 9 |

- **Move** briefly to walk or hold to run. Jump again in the air, or press jump when touching the vertical edge of a thick platform to wall jump. A small grace period and buffered jumps help at ledges. Press down to pass through thin platforms. Hold down to descend quickly.
- **Attack** with a tap for a light strike. Hold and release for a charged unarmed or melee attack. Holding to full charge also releases it. Moving, striking in the air and chaining hits produce kicks. Hold up or down to direct the attack. Ranged weapons fire while held. Diagonal input changes aim.
- **Dodge** without moving to evade backwards, or with a direction to dash through attacks. The thin colored line below the HUD percentage refills as the dodge becomes available. The dots beneath the portrait are remaining lives.
- **Item** picks up a nearby drop, swaps weapons, or throws your weapon when no drop is in reach. Empty hands collect automatically by default. Discarded weapons keep their remaining ammo. Unused drops disappear after 15 seconds.
- **Esc** pauses, resumes or goes back. **F2** opens Chaos mode. Both menus also have clickable controls. Arrow keys and Enter navigate the main menu. Use Tab to move past a select or slider.
- **Controls** lets you rebind each action and the admin key. Conflicts are flagged. **No numpad layout** resets all bindings and uses the compact last column for P4. **Test keyboard** shows simultaneous key presses. Bindings use physical keyboard positions. Some keyboards cannot report certain key combinations. Rebind or use controllers if keys go missing.
- **Gamepads** use standard browser mappings. Assign each pad to a slot under Controls. Use the D-pad or left stick for directions, A to jump, X or right trigger to attack, B or right bumper to dodge, and Y or left bumper for items. Press a controller button to make it visible to the browser. Use touch, a keyboard or a mouse for menus.

## What's included

- Duel, teams, free for all, custom rules, training, seven tutorial steps and five CPU levels from Easy to Impossible.
- Eight original arenas. Skyline has gusts, Volcano has lava jets, Neon City has a laser, Ice Mountain has slippery and fragile surfaces, Factory has lifts and pistons, Outer Space has reduced gravity and meteors, and Forest Ruins has crumbling ledges. The Void has no hazards.
- Ten ranged weapons, six melee weapons and three explosive items. See [the arsenal](docs/ARSENAL.md) for exact tuning.
- A 120 Hz fixed simulation, procedural stick figures, joint-constrained hit and KO reactions, camera tracking, hitstop, slow-motion finishes, particles, shell casings, trails and generated audio.
- [Chaos mode](docs/CHAOS.md) with timed effects, command history, undo and a local reset.
- Four local profiles, names, statistics, six achievement rewards, combo and streak announcements, a secret input sequence and the last 20 match results. Open the profile icon to equip accessories. Completed human matches count toward unlocks, including custom and chaos matches. Practice does not.
- Separate sound, music and master levels, quality presets, shake and particle controls, motion and flash reduction, large HUD, high contrast and optional fighter labels. Preferences and profiles use this browser's local storage. Restore defaults resets options and bindings while keeping profiles and history.

## GitHub Pages

The root is deployable as-is. Sources and assets use relative URLs and the repository includes `.nojekyll`.

1. Push the game branch to GitHub. This project's game branch is `project-stickfight`.
2. In the repository's **Settings → Pages**, choose **Deploy from a branch**, select **project-stickfight**, select **/ (root)** and save.
3. Wait for the Pages deployment to succeed. Use **Visit site** in the Pages settings. The standard project URL would be `https://kenj0106.github.io/Project-Stickfight-private/` if enabled with default routing.
4. Check the menu, sound after a click, and a match at the deployed URL. A new push to the selected branch updates the build.

**Privacy:** Pages availability for private repositories depends on the account plan and organization policy. A Pages site may be public even when source access is private. Check visibility before enabling publication. Publishing is a separate owner action. The game does not send player or settings data to a server.

## Development and checks

The game uses ES modules, Canvas 2D and Web Audio. Use a current browser with Pointer Events for touch play. No build is necessary for HTTP or Pages. For development tests use Node 20+.

```sh
npm test
npm run test:stress
npm ci
npx playwright install chromium
npm run test:browser
npm run test:mobile
npm run test:offline
```

The Node tests use only built-in modules. Browser tests use Playwright as a development dependency. They prefer `CHROMIUM_PATH`, then `/usr/bin/chromium` if available, then Playwright's installed browser. Set `SNAPSHOTS=1` for browser screenshots in `test-results/`. The browser suite serves the game on an ephemeral loopback port under a project subdirectory and shuts the server down afterward.

| Change | Files |
|---|---|
| Main loop, screens and input | `js/main.js`, `js/navigation.js`, `js/input.js`, `js/touch.js`, `js/screens.js`, `js/preferences.js`, `js/panels.js` |
| Simulation and balance | `js/game.js`, `js/player.js`, `js/combat.js`, `js/weapons.js`, `js/bots.js`, `js/maps.js` |
| Art and sound | `js/title.js`, `js/scenery.js`, `js/actors.js`, `js/rig.js`, `js/effects.js`, `js/render.js`, `js/audio.js`, `css/game.css`, `css/mobile.css` |
| Local modifiers and saves | `js/chaos.js`, `js/storage.js` |

## Limits

This is local multiplayer. There is no matchmaking or network play. Shared touch play needs a screen that supports simultaneous contacts. Gamepad availability, fullscreen and storage depend on the browser, device, frame permissions and privacy settings. File-based storage may behave differently from HTTP. The simulation caps catch-up after a long frame. Lower graphics quality and particles on slower hardware. Extreme gravity, size and weapon combinations deliberately make fair play and reliable bot recovery difficult.

See [test evidence](docs/QA.md), [asset credits](LICENSES.md) and [development notes](PROGRESS.md).
