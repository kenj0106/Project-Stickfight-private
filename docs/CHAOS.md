# Chaos mode

F2 opens the local admin panel during play. You can rebind it in **Controls**, use **Esc → Admin panel**, or start a new human-versus-bot duel from the main menu's **Admin panel**. Gameplay pauses while the panel is open. Use **Resume** or F2 to return to play.

Pick a fighter and an effect duration at the top. Choose 5, 10, 20, 30 or 60 seconds, or keep an effect until removed. Duration applies to new continuous effects. The timer uses unpaused time so a timed freeze can expire. Yellow buttons indicate active powers. Click again to switch one off. **Active** lists modifiers and remaining time.

## Player

| Command | Effect |
|---|---|
| God mode | Blocks hits and rescues the selected fighter at blast boundaries. Forced elimination still works. |
| Infinite lives / ammo / jumps | Prevent stock loss or ammo consumption, or allow repeated air jumps. |
| Super speed / strength | Increase movement or outgoing damage and force. |
| Freeze / Unfreeze | Stop or restart the fighter's physical updates. |
| Disable movement | Suppress movement input while allowing attacks and gravity. |
| Launch / Teleport | Apply an upward sideways impulse or move to a random platform. |
| Eliminate / Revive | Spend a stock, or respawn with at least one stock and protection. Revive before resuming if this would end the match. |
| Give weapon / Remove weapon | Equip any of the 19 weapons at full ammo or return to unarmed combat. |
| Damage / Reset damage | Set a percentage from 0 to 999 or clear it. |
| Size / Gravity | Adjust body scale or the player's gravity multiplier. Set either to 1 to clear it. |

## Global

- Change gravity to low, zero, reverse or high. Slow motion, fast motion and freeze time share a separate speed setting.
- Infinite weapons supplies unarmed fighters and stops ammo use. Weapon rain, explosive rain and meteor shower create frequent drops. Random weapons periodically replaces gear.
- Enable sudden death, one-hit KOs, extreme knockback, explosive hits, screen shake, giant or tiny bodies, invisible fighters, super jumps, random gravity, random teleports or a shrinking arena.
- Add bots while slots remain, change arenas immediately or restart from the original match setup. Adding a bot to a duel expands it to free for all. The limit is four active slots.

## Events and recovery

**Events** includes rockets for everyone, tiny fighters, extra-high jumps, weapon storms, unpredictable gravity, a shrinking arena, explosive strikes, 999% damage and a random giant boss. **Random chaos** picks one of these. The most recent 36 commands are shown in History.

- **Undo last** restores the simulation snapshot taken immediately before the last command, including positions, timer, stocks and gear. There is one undo slot.
- **Reset all effects** clears continuous modifiers, size and gravity overrides, loose items, projectiles and shake. A command that already changed a stock, weapon, arena or score is a one-off action. Use Undo or Restart to reverse those changes.
- **Restart match** clears admin changes and starts fresh with the chosen setup. A modifier selected in Custom match still applies. Returning to the main menu discards the session. As in normal play, finishing a match can update local history and profile statistics.

The panel runs only predefined in-game actions. It has no console for script execution, remote access or operating-system commands.
