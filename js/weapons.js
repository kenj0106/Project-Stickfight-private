import { pick } from './math.js';

// Units are percentage points, pixels and seconds. Pitch also identifies a pickup motif.
const arsenal = [];
function add(name, kind, tier, damage, power, rate, ammo, recoil, speed, pitch, color, extras = {}) {
  const id = arsenal.length;
  arsenal.push({
    id,
    name,
    kind,
    tier,
    damage,
    power,
    rate,
    ammo,
    recoil,
    speed,
    pitch,
    color,
    spread: 0,
    count: 1,
    reach: 105,
    gravity: 0,
    life: 1.65,
    radius: 6,
    ...extras,
  });
}
add('Pistol', 'gun', 1, 9, 294, 0.31, 12, 70, 1280, 520, '#ffde83');
add('Dual pistols', 'gun', 2, 6, 238, 0.16, 20, 45, 1370, 670, '#ffc479', { spread: 0.045, dual: true });
add('Assault rifle', 'gun', 2, 5, 212, 0.119, 28, 33, 1540, 360, '#ff9a50', { spread: 0.032 });
add('Shotgun', 'gun', 2, 4, 205, 0.78, 6, 265, 1140, 145, '#ff7755', {
  count: 6,
  spread: 0.265,
  life: 0.26,
  radius: 5,
});
add('Sniper rifle', 'gun', 3, 27, 715, 1.2, 4, 310, 3550, 970, '#89f9ff', { pierce: true, radius: 7 });
add('Submachine gun', 'gun', 1, 3, 161, 0.083, 32, 23, 1070, 455, '#bbff82', { spread: 0.1, life: 0.73 });
add('Rocket launcher', 'gun', 3, 29, 731, 1.1, 3, 335, 690, 94, '#ff572b', {
  blast: 162,
  radius: 15,
  life: 2.2,
});
add('Laser gun', 'gun', 3, 11, 365, 0.255, 10, 48, 2750, 1420, '#ff43da', {
  pierce: true,
  radius: 9,
  laser: true,
});
add('Grenade launcher', 'gun', 2, 22, 605, 0.87, 5, 174, 723, 178, '#b9ff66', {
  blast: 142,
  radius: 12,
  gravity: 950,
  bounce: true,
  life: 1.36,
});
add('Minigun', 'gun', 3, 2.7, 154, 0.061, 60, 22, 1330, 292, '#ffac3e', {
  spread: 0.13,
  life: 0.91,
  spin: true,
});
add('Baseball bat', 'melee', 1, 15, 540, 0.48, 13, 58, 770, 215, '#ffc581', { reach: 130, lift: 0.68 });
add('Sword', 'melee', 2, 13, 455, 0.36, 16, 46, 930, 850, '#d3e5ff', { reach: 135, lift: 0.42 });
add('Hammer', 'melee', 3, 25, 749, 0.83, 7, 120, 570, 112, '#ff815f', { reach: 125, lift: 0.94 });
add('Spear', 'melee', 2, 12, 486, 0.52, 14, 52, 1160, 624, '#83e5ff', { reach: 180, lift: 0.22 });
add('Boxing gloves', 'melee', 1, 8, 304, 0.205, 24, 26, 875, 172, '#ff4756', { reach: 96, lift: 0.48 });
add('Energy blade', 'melee', 3, 18, 566, 0.42, 11, 62, 990, 1150, '#5dfff4', { reach: 149, lift: 0.37 });
add('Grenade', 'throw', 1, 21, 597, 0.67, 2, 60, 640, 392, '#98f458', {
  blast: 155,
  gravity: 1060,
  life: 1.58,
  bounce: true,
  radius: 13,
});
add('Dynamite', 'throw', 2, 30, 780, 0.85, 1, 78, 560, 251, '#ff514c', {
  blast: 199,
  gravity: 1150,
  life: 1.21,
  stick: true,
  radius: 12,
});
add('Explosive barrel', 'throw', 3, 36, 860, 1, 1, 138, 460, 79, '#ff8a37', {
  blast: 235,
  gravity: 1280,
  life: 2.6,
  radius: 22,
});
export const WEAPONS = arsenal;
export const rarityNames = ['', 'Common', 'Rare', 'Epic'];
export function randomWeapon(rarity = 'Mixed') {
  if (rarity === 'Any') return pick(arsenal);
  const roll = Math.random();
  const tier = rarity === 'Mixed' ? (roll < 0.5 ? 1 : roll < 0.84 ? 2 : 3) : rarityNames.indexOf(rarity);
  return pick(arsenal.filter((w) => w.tier === tier));
}
export function equip(game, f, w, pickup = false) {
  f.weapon = w;
  f.ammo = w?.ammo || 0;
  f.charge = 0;
  f.windup = null;
  f.charging = false;
  if (!w) return;
  if (pickup) f.stats.pickups++;
  f.pickup = 0.46;
  game.event('pickup', f.x, f.y - 52, { w, color: w.color });
}
export function drop(
  game,
  w = randomWeapon(game.rules.rarity),
  x,
  y = -55,
  vx = 0,
  lock = null,
  ammo = w.ammo
) {
  if (x === undefined) {
    const p = pick(game.stage.platforms.filter((p) => p.base));
    x = p.x + p.w * (0.1 + 0.8 * Math.random());
  }
  if (game.items.length >= 32) game.items.shift();
  game.items.push({ x, y, w, ammo, vx, vy: 5, age: 0, floor: null, lock });
}
export function updateDrops(game, dt) {
  if ((game.rules.frequency || game.effect('rain')) && !game.sudden) {
    game.dropTimer -= dt;
    if (game.dropTimer <= 0) {
      drop(game);
      game.dropTimer = game.effect('rain') ? 0.28 : game.rules.frequency * (0.8 + Math.random() * 0.4);
    }
  }
  for (let i = game.items.length - 1; i >= 0; i--) {
    const item = game.items[i];
    item.age += dt;
    if (item.age > 15 || item.y > 1000) {
      game.items.splice(i, 1);
      continue;
    }
    const p = item.floor;
    if (p && !p.broken && item.x >= p.x && item.x <= p.x + p.w) {
      item.x += p.dx;
      item.y = p.y - 28;
      continue;
    }
    item.floor = null;
    item.vy = Math.min(610, item.vy + dt * 840);
    item.x += item.vx * dt;
    const y = item.y;
    item.y += item.vy * dt;
    for (const platform of game.stage.platforms) {
      if (
        !platform.broken &&
        item.x >= platform.x &&
        item.x <= platform.x + platform.w &&
        y + 28 <= platform.y - platform.dy &&
        item.y + 28 >= platform.y
      ) {
        item.floor = platform;
        item.y = platform.y - 28;
        item.vy = 0;
        break;
      }
    }
  }
}
