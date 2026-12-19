# Arsenal

Mixed drops roll 50% common, 34% rare and 16% epic, then pick within that tier. Any gives every weapon equal odds. A specific rarity restricts all ordinary drops to that tier. Set frequency to Off to disable normal spawns.

Damage is in percentage points per hit or pellet. Power is the base launch speed before scaling. Delay is the minimum interval in seconds. Ammo counts shots, swings or throws. Recoil is a backward impulse for guns and forward commitment for melee. Explosions lose strength with distance.

| Weapon | Tier | Damage | Power | Delay | Ammo | Recoil | Behavior |
|---|---|---:|---:|---:|---:|---:|---|
| Pistol | Common | 9 | 294 | 0.31 | 12 | 70 | Precise single rounds |
| Dual pistols | Rare | 6 | 238 | 0.16 | 20 | 45 | Alternating muzzle heights |
| Assault rifle | Rare | 5 | 212 | 0.119 | 28 | 33 | Accurate sustained fire |
| Shotgun | Rare | 4 | 205 | 0.78 | 6 | 265 | Six short-range pellets |
| Sniper rifle | Epic | 27 | 715 | 1.2 | 4 | 310 | Very fast piercing shot |
| Submachine gun | Common | 3 | 161 | 0.083 | 32 | 23 | Fast close-range spread |
| Rocket launcher | Epic | 29 | 731 | 1.1 | 3 | 335 | Exploding rocket |
| Laser gun | Epic | 11 | 365 | 0.255 | 10 | 48 | Piercing energy bolt |
| Grenade launcher | Rare | 22 | 605 | 0.87 | 5 | 174 | Bouncing timed explosive |
| Minigun | Epic | 2.7 | 154 | 0.061 | 60 | 22 | Rapid sustained spread |
| Baseball bat | Common | 15 | 540 | 0.48 | 13 | 58 | High lifting swing |
| Sword | Rare | 13 | 455 | 0.36 | 16 | 46 | Quick broad cut |
| Hammer | Epic | 25 | 749 | 0.83 | 7 | 120 | Slow heavy upward slam |
| Spear | Rare | 12 | 486 | 0.52 | 14 | 52 | Long horizontal reach |
| Boxing gloves | Common | 8 | 304 | 0.205 | 24 | 26 | Short rapid jabs |
| Energy blade | Epic | 18 | 566 | 0.42 | 11 | 62 | Long fast slash |
| Grenade | Common | 21 | 597 | 0.67 | 2 | 60 | Bounces on landing |
| Dynamite | Rare | 30 | 780 | 0.85 | 1 | 78 | Sticks to platforms |
| Explosive barrel | Epic | 36 | 860 | 1 | 1 | 138 | Heavy impact explosion |

## Launch model

After damage is applied, base force is multiplied by (1 + 0.73 × charge) and (0.77 + 0.0145 × damage + 0.000016 × damage²). The attack direction sets the launch angle. Attacker momentum and residual victim velocity influence the final result. Rapid hits retain more momentum but have limited consecutive stun. Strength settings and chaos modifiers can override normal balance.

Use Training to compare weapons. Set the dummy to a high percentage, enable hitboxes and try a charged attack. The green outlines mark targets, and the red overlays show strikes and projectiles.
