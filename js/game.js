import { pick } from './math.js';
import { makeStage, spawnPoint, updateStage } from './maps.js';
import { fighter, place, moveFighter, idle } from './player.js';
import { updateDrops, WEAPONS, equip } from './weapons.js';
import { hit, projectiles, enemies } from './combat.js';
import { think } from './bots.js';
import { updateChaos } from './chaos.js';

export const STEP = 1 / 120;
export const defaults = {
  mode: 'Duel',
  stocks: 3,
  duration: 180,
  map: 0,
  frequency: 5,
  auto: true,
  rarity: 'Mixed',
  gravity: 1,
  knockback: 1,
  damage: 1,
  friendly: false,
  hazards: true,
  modifier: 'None',
};
export const slots = () =>
  ['Human', 'Bot', 'Empty', 'Empty'].map((role, id) => ({
    id,
    role,
    level: 1,
    team: id % 2,
    name: 'Player ' + (id + 1),
    hat: 'None',
  }));

export class Game {
  constructor(rules = {}, players = slots(), onEvent = () => {}) {
    this.rules = { ...defaults, ...rules };
    this.players = structuredClone(players);
    this.training = this.rules.mode === 'Training';
    this.stage = makeStage(this.rules.map);
    this.onEvent = onEvent;
    this.fighters = players.filter((p) => p.role !== 'Empty').map((p) => fighter(p, this.rules.stocks));
    this.time = 0;
    this.remainder = 0;
    this.countdown = this.training ? 0 : 3;
    this.stop = 0;
    this.shake = 0;
    this.items = [];
    this.shots = [];
    this.notices = [];
    this.dropTimer = 1.55;
    this.effects = {};
    this.history = [];
    this.sudden = false;
    this.winner = null;
    this.finished = false;
    this.outro = 0;
    this.box = null;
    this.hitboxes = false;
    this.chaosTimer = 0;
    for (const f of this.fighters) this.spawn(f);
    if (this.rules.modifier !== 'None') {
      const mod =
        this.rules.modifier === 'Random'
          ? pick(['rain', 'tiny', 'leap', 'boom', 'rockets'])
          : this.rules.modifier;
      if (mod === 'rockets') for (const f of this.fighters) equip(this, f, WEAPONS[6]);
      else this.effects[mod] = { start: 0, remaining: Infinity, label: mod };
      this.announce('Modifier • ' + mod.toUpperCase());
    }
  }
  get living() {
    return this.fighters.filter((f) => !f.out && !f.respawn);
  }
  get gravity() {
    return (
      (this.effects.unstable?.value ?? this.effects.gravity?.value ?? this.rules.gravity) *
      (this.stage.gravity || 1)
    );
  }
  get scale() {
    return this.finished ? 0.22 : (this.effects.speed?.value ?? 1);
  }
  effect(id) {
    return !!this.effects[id];
  }
  effectAge(id) {
    return this.time - this.effects[id].start;
  }
  event(type, x, y, data = {}) {
    this.onEvent({ ...data, type, x, y });
  }
  hit(...args) {
    return hit(this, ...args);
  }
  announce(text, color = '#fff') {
    this.notices.unshift({ text, color, until: this.time + 2.6 });
    this.notices.length = Math.min(3, this.notices.length);
  }
  spawn(f, protect = false) {
    const pos = spawnPoint(this.stage, this.fighters.indexOf(f), this.fighters.length);
    place(f, pos, protect ? 1.8 : 0);
    if (protect) {
      f.y -= 120;
      f.floor = null;
      this.event('respawn', f.x, f.y, { color: f.color });
    }
  }
  meteor(x) {
    this.shots.push({
      w: WEAPONS[18],
      owner: null,
      x,
      y: -100,
      vx: 0,
      vy: 470,
      age: 0,
      hit: new Set(),
      life: 2.3,
      meteor: true,
    });
  }
  eliminate(f, forced = false) {
    if (f.out || f.respawn || (f.mods.god && !forced)) {
      if (f.mods.god && !f.out && !f.respawn) this.spawn(f, true);
      return;
    }
    const attacker = this.fighters.find((o) => o.id === f.lastHit?.id && this.time - f.lastHit.time < 7);
    f.stats.deaths++;
    f.stats.streak = 0;
    if (!this.training && !f.mods.lives) f.stocks--;
    f.out = f.stocks <= 0;
    f.respawn = f.out ? 0 : this.training ? 0.52 : 1.45;
    this.shake = 21;
    this.event('ko', f.x, f.y, { color: f.color, vx: f.vx, vy: f.vy });
    if (attacker && enemies(this, attacker, f)) {
      attacker.stats.kills++;
      attacker.stats.streak++;
      attacker.stats.bestStreak = Math.max(attacker.stats.bestStreak, attacker.stats.streak);
      const streak = attacker.stats.streak;
      this.announce(
        attacker.name + ' KO’d ' + f.name + (streak > 1 ? '  •  ' + streak + ' streak' : ''),
        attacker.color
      );
    } else this.announce(f.name + (f.out ? ' is out!' : ' fell!'), f.color);
    f.deadAt = this.time;
  }
  contenders() {
    const teams = new Map();
    for (const f of this.fighters) {
      if (f.out) continue;
      const id = this.rules.mode === 'Teams' ? f.team : f.id;
      if (!teams.has(id)) teams.set(id, { id, stocks: 0, damage: 0, group: [] });
      const t = teams.get(id);
      t.group.push(f);
      t.stocks += f.stocks;
      t.damage += Math.round(f.damage);
    }
    return [...teams.values()].sort((a, b) => b.stocks - a.stocks || a.damage - b.damage);
  }
  suddenDeath(group = this.fighters.filter((f) => !f.out)) {
    this.sudden = true;
    this.items = [];
    this.shots = [];
    this.suddenAt = this.time;
    for (const f of this.fighters) {
      if (!group.includes(f)) {
        f.out = true;
        f.respawn = 0;
        continue;
      }
      this.spawn(f);
      f.stocks = 1;
      f.damage = 180;
      f.mods.lives = false;
    }
    this.announce('SUDDEN DEATH', '#ff725e');
    this.event('sudden', 800, 450);
  }
  checkWin() {
    if (this.training || this.finished) return;
    const teams = this.contenders();
    if (!teams.length) {
      this.suddenDeath(this.fighters.filter((f) => f.deadAt === this.time));
      return;
    }
    if (teams.length > 1) {
      if (this.sudden || !this.rules.duration || this.time < this.rules.duration) return;
      const tied = teams.filter((t) => t.stocks === teams[0].stocks && t.damage === teams[0].damage);
      if (tied.length > 1) {
        this.suddenDeath(tied.flatMap((t) => t.group));
        return;
      }
    }
    this.winner = teams[0].id;
    this.finished = true;
    this.outro = 1.12;
    this.event('win', 800, 350);
  }
  won(f) {
    return this.finished && (this.rules.mode === 'Teams' ? f.team : f.id) === this.winner;
  }
  ranked() {
    return [...this.fighters].sort(
      (a, b) =>
        Number(this.won(b)) - Number(this.won(a)) ||
        b.stocks - a.stocks ||
        b.deadAt - a.deadAt ||
        a.damage - b.damage ||
        b.stats.kills - a.stats.kills
    );
  }
  changeMap(id) {
    this.stage = makeStage(id);
    this.rules.map = id;
    this.items = [];
    this.shots = [];
    for (const f of this.living)
      Object.assign(f, spawnPoint(this.stage, this.fighters.indexOf(f), this.fighters.length), {
        vx: 0,
        vy: 0,
      });
    this.event('map', 800, 450);
  }
  // All match time, including hitstop, is advanced by the single fixed-step loop.
  step(dt = STEP, read = () => idle) {
    if (this.countdown > 0) {
      const prev = Math.ceil(this.countdown);
      this.countdown = Math.max(0, this.countdown - dt);
      if (Math.ceil(this.countdown) !== prev) this.event(this.countdown ? 'count' : 'start', 800, 450);
      return;
    }
    if (this.stop > 0) {
      this.stop -= dt;
      return;
    }
    if (this.finished) {
      this.outro = Math.max(0, this.outro - dt);
      return;
    }
    updateChaos(this, dt);
    if (!this.scale) return;
    this.remainder += dt * this.scale;
    while (this.remainder >= STEP && !this.finished && this.stop <= 0) {
      this.remainder -= STEP;
      this.simulate(STEP, read);
    }
  }
  simulate(dt, read) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 53);
    this.notices = this.notices.filter((n) => n.until > this.time);
    updateStage(this, dt);
    updateDrops(this, dt);
    for (const f of this.fighters) {
      if (f.out) continue;
      if (f.respawn) {
        f.respawn = Math.max(0, f.respawn - dt);
        if (!f.respawn) this.spawn(f, true);
        continue;
      }
      const input = f.role === 'Human' ? read(f.id) : think(this, f, dt);
      moveFighter(this, f, input || idle, dt);
      if (f.x < -120 || f.x > 1720 || f.y < -245 || f.y > 1030) this.eliminate(f);
    }
    projectiles(this, dt);
    this.checkWin();
  }
}
