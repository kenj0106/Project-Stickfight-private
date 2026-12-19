# Verification report

Tested in a Linux cloud environment with Node 24 and headless Chromium. The browser suites run locally on a simulated GitHub Pages path.

| Check | Result |
|---|---|
| `npm test` | 50 passing checks. Movement, coyote and buffered jumps, wall contact, simultaneous input, combos, immunity, damage scaling, ammo, KOs, team scoring, time ties, training, each of 19 weapons, all eight arenas, profiles, chaos, speed scaling and rig stability. |
| `npm run test:stress` | Seeded four-bot chaos simulation across 60 sessions. 322,489 steps and 1,693 randomized command attempts. Maximum 15 projectiles at once. Position and velocity remained finite. History, item and projectile bounds held. |
| `npm run test:browser` | Chromium served under `/Project-Stickfight-private/`. No uncaught script errors, console errors or failed resource requests observed. |
| `npm run test:mobile` | Chromium touch emulation completed all seven tutorial steps. Tested simultaneous movement and jumping, two players with four contacts, aiming, dropping, cancellation, rotation, control settings, keyboard fallback and reassigned human slots. Checked portrait and landscape layouts from 320×568 to 1024×768. |
| `npm run test:offline` | The generated document rendered locally with networking disabled. Fonts, training and desktop and touch jumping worked with zero external requests. |
| Browser restarts | Garbage-collected JavaScript heap measured 3.71 MB before and 3.62 MB after 100 training restarts in one run. The simulation clock advanced at normal speed afterward. This is evidence against repeated loop creation, not proof of zero leaks. |
| Rendering and sound | Two 20-second 1280×720 headless samples averaged 59.9 and 59.6 FPS, with 95th-percentile frame intervals of 16.8 and 16.7 ms. Four bots, weapon rain, infinite weapons, meteors, explosive rain and explosive hits were active. The runs included 11 and 12 KOs. The second sample's measured post-compressor peak was 0.80. |

## Browser coverage

- Loaded the menu and local fonts. Used mute and fullscreen, settings categories, rebinding, conflict handling, compact layout, pad assignment, key testing, player names and reload persistence.
- Selected duel, teams and free for all. Checked unbalanced team validation, custom rules, random selection and a four-player map vote. Moved all four humans simultaneously with browser keyboard events.
- Verified pause time, resume, restart, admin powers, history, undo, reset, time freeze and granting rockets. Ran the dummy tools on every map and fired the sniper rifle. Completed all seven tutorial steps using the gameplay bindings.
- Advanced a CPU duel using live simulation steps. Checked results, a timed rematch, returning to map select and a smaller 4:3 viewport. Captured and inspected representative screenshots. Set `SNAPSHOTS=1` to collect images from this suite.
- Separately rendered 31 cues, including each weapon, with Web Audio's offline context and measured nonzero output. This did not include listening tests on speakers or headphones.

## Additional development checks

A balance pass of 320 simulated duels across the five CPU levels found a low-gravity recovery loop. After adjusting committed jumps across gaps, 317 duels finished before the 120-second cap in a follow-up run, including all 40 on Outer Space. Three used the time rule. These samples are diagnostic, not a win-rate guarantee. ESLint's recommended rules also passed for the JavaScript source and test files.

## Limits of testing

The browser suites use synthetic keyboard and touch events. No physical phone or tablet was used. Actual keyboard rollover, physical controllers, physical audio playback, different GPU/monitor combinations, Firefox, Safari, private-repository Pages permissions and a live GitHub Pages URL were not tested. The cloud browser disallows direct file navigation, so the portable HTML was loaded as document content offline. Automated checks sample representative combinations. They do not exhaust all control layouts, simultaneous modifiers, screen sizes or bot decisions.
