// Static project-site smoke test. Runs over HTTP at a non-root path without an external server.
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const prefix = '/Project-Stickfight-private/';
const mime = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
};
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, url.slice(prefix.length) || 'index.html');
  const type = mime[file.split('.').pop()];
  if (!url.startsWith(prefix) || !file.startsWith(root + path.sep) || !type || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': type });
  fs.createReadStream(file).pipe(res);
});
async function run() {
  const binary =
    process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({ executablePath: binary, args: ['--enable-precise-memory-info'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const log = [];
  page.setDefaultTimeout(4500);
  page.on('pageerror', (e) => {
    log.push(e.stack);
    console.error(e);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) log.push(r.status() + ' ' + r.url());
  });
  page.on('requestfailed', (req) => log.push('Failed: ' + req.url()));
  page.on('console', (m) => {
    if (m.type() === 'error') log.push(m.text());
  });
  const tap = async (key) =>
    page
      .locator('[data-go="' + key + '"]')
      .first()
      .click();
  const field = (key) => page.locator('[data-field="' + key + '"]');
  const select = (key, v) => field(key).selectOption(String(v));
  const eq = async (view) => assert.equal(await page.evaluate(() => app.view), view);
  const press = (k) => page.keyboard.press(k);
  const pause = async () => {
    await press('Escape');
    await eq('pause');
  };
  const frames = async (n = 2) =>
    page.evaluate(
      (n) =>
        new Promise((resolve) => {
          function step() {
            if (--n <= 0) resolve();
            else requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        }),
      n
    );
  const snap = async (name) => {
    await page.waitForTimeout(235);
    const outside = await page.evaluate(() => {
      const stage = document.getElementById('stage').getBoundingClientRect();
      return [...document.querySelectorAll('button,select,input')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return (
            !el.closest('.scroll') &&
            (r.bottom > stage.bottom + 2 ||
              r.top < stage.top - 2 ||
              r.left < stage.left - 2 ||
              r.right > stage.right + 2)
          );
        })
        .map((el) => el.textContent.trim() || el.dataset.field);
    });
    assert.deepEqual(outside, [], name + ' has offscreen controls: ' + outside);
    if (process.env.SNAPSHOTS) await page.screenshot({ path: 'test-results/' + name + '.png' });
  };
  const attach = async () => {
    await page.evaluate(async () => {
      window.app = (await import('./js/main.js')).app;
      await document.fonts.ready;
    });
  };
  try {
    await page.goto('http://127.0.0.1:' + server.address().port + prefix);
    await attach();
    await eq('home');
    await snap('home');
    assert.equal(await page.evaluate(() => document.fonts.check('40px Anton')), true);
    assert.equal(await page.evaluate(() => !!app.audio.ctx), false);
    await tap('mute');
    assert.ok(await page.evaluate(() => app.settings.mute));
    await tap('mute');
    await tap('full');
    await page.waitForFunction(() => !!document.fullscreenElement);
    await tap('full');
    await page.waitForFunction(() => !document.fullscreenElement);
    await tap('settings');
    await snap('audio');
    await field('pref.music').press('Home');
    await field('pref.music').press('ArrowRight');
    assert.equal(await page.evaluate(() => app.settings.music), 1);
    await tap('soundTest');
    await tap('prefs:1');
    await select('pref.quality', 'Medium');
    await field('pref.fps').click();
    await snap('graphics');
    await tap('prefs:2');
    await select('pref.stocks', 5);
    await snap('gameplay');
    await tap('prefs:3');
    await field('pref.reduced').click();
    await field('pref.flash').click();
    await snap('access');
    await tap('prefs:4');
    await tap('controls');
    await snap('keys');
    await tap('bind:0:0');
    await press('KeyD');
    assert.equal(await page.evaluate(() => app.binding), '0:0');
    await press('KeyQ');
    assert.equal(await page.evaluate(() => app.settings.keys[0][0]), 'KeyQ');
    await tap('bind:-1:0');
    await press('F3');
    await select('pad.1', 0);
    await page.reload();
    await attach();
    assert.deepEqual(
      await page.evaluate(() => [
        app.settings.music,
        app.settings.keys[0][0],
        app.settings.admin,
        app.settings.stocks,
        app.settings.pads[1],
      ]),
      [1, 'KeyQ', 'F3', 5, 0]
    );
    await tap('controls');
    await tap('compact');
    assert.equal(await page.evaluate(() => app.settings.keys[3][0]), 'KeyV');
    await tap('tester');
    await page.keyboard.down('KeyA');
    await page.keyboard.down('KeyL');
    assert.equal(await page.locator('#held kbd').count(), 2);
    await snap('tester');
    await page.keyboard.up('KeyA');
    await page.keyboard.up('KeyL');
    await press('Escape');
    await tap('resetKeys');
    await tap('back');
    await tap('settings');
    await tap('defaults');
    await tap('back');
    await tap('profiles');
    await field('name.0').fill('A <hero>');
    await field('name.0').blur();
    await snap('profiles');
    await tap('profile:3');
    await tap('history');
    await snap('history');
    await tap('back');
    await tap('back');
    await tap('credits');
    await snap('credits');
    await tap('back');
    console.log(
      'Passed home, fullscreen, settings, persistence, profiles, credits, rebinding and input tester'
    );
    await tap('local');
    await snap('duel');
    await tap('mode:1');
    await snap('teams');
    await select('slot.1.team', 0);
    await tap('maps');
    await eq('lobby');
    await select('slot.1.team', 1);
    await tap('mode:2');
    await select('slot.2.role', 'Empty');
    await tap('join:2');
    await tap('rules');
    await snap('rules');
    await select('rule.stocks', 2);
    await select('rule.rarity', 'Rare');
    await tap('resetRules');
    await select('rule.duration', 60);
    await tap('back');
    await tap('maps');
    await field('rule.hazards').click();
    await tap('randomMap');
    await snap('maps');
    await tap('vote');
    for (const id of [3, 4, 3, 3]) await tap('map:' + id);
    assert.equal(await page.evaluate(() => app.rules.map), 3);
    await tap('map:0');
    await tap('start');
    await eq('fight');
    await snap('countdown');
    await page.waitForFunction(() => app.game.countdown === 0);
    const positions = await page.evaluate(() => app.game.fighters.map((f) => f.x));
    for (const key of ['KeyD', 'ArrowLeft', 'KeyL', 'Numpad4']) await page.keyboard.down(key);
    await page.waitForTimeout(180);
    for (const key of ['KeyD', 'ArrowLeft', 'KeyL', 'Numpad4']) await page.keyboard.up(key);
    const moved = await page.evaluate(() => app.game.fighters.map((f) => f.x));
    assert.deepEqual(
      moved.map((x, i) => Math.sign(x - positions[i])),
      [1, -1, 1, -1]
    );
    await snap('fight');
    await pause();
    const t = await page.evaluate(() => app.game.time);
    await snap('pause');
    assert.equal(t, await page.evaluate(() => app.game.time));
    await tap('settings');
    await tap('back');
    await tap('controls');
    await tap('back');
    await tap('resume');
    await press('F2');
    await eq('admin');
    await snap('admin');
    await select('admin.target', 2);
    await select('admin.seconds', 10);
    await tap('cmd:god:');
    assert.ok(await page.evaluate(() => app.game.fighters[2].mods.god));
    await select('admin.weapon', 6);
    await field('admin.damage').press('End');
    assert.equal(await page.evaluate(() => app.game.fighters[2].damage), 999);
    await tap('cmd:undo:');
    await tap('adminTab:1');
    await snap('global');
    await tap('cmd:rain:');
    await tap('cmd:meteors:');
    await tap('cmd:speedWorld:0');
    await tap('resume');
    const frozen = await page.evaluate(() => app.game.time);
    await frames(8);
    assert.equal(frozen, await page.evaluate(() => app.game.time));
    await press('F2');
    await tap('adminTab:2');
    await tap('cmd:rockets:');
    await snap('events');
    assert.ok(await page.evaluate(() => app.game.living.every((p) => p.weapon.id === 6)));
    await tap('randomChaos');
    await tap('adminTab:3');
    await snap('commands');
    await tap('cmd:reset:');
    assert.equal(await page.evaluate(() => Object.keys(app.game.effects).length), 0);
    await tap('resume');
    await frames(5);
    await pause();
    await tap('restart');
    await eq('fight');
    assert.ok(await page.evaluate(() => app.game.countdown > 0 && !app.game.history.length));
    await pause();
    await tap('home');
    await eq('home');
    console.log('Passed lobby, voting, four simultaneous humans, pause and local chaos controls');
    await tap('training');
    await tap('lab');
    await snap('lab');
    await tap('boxes');
    await select('lab.role', 'Bot');
    await select('lab.role', 'Dummy');
    for (let i = 0; i < 8; i++) {
      await select('lab.map', i);
      await tap('resume');
      await frames(4);
      assert.equal(await page.evaluate(() => app.game.stage.id), i);
      await snap('arena-' + i);
      await tap('lab');
    }
    await field('lab.damage').press('End');
    await select('lab.weapon', 4);
    await tap('resume');
    await press('KeyF');
    await page.waitForFunction(() => app.game.fighters[0].stats.dealt > 0);
    assert.ok(await page.evaluate(() => app.game.fighters[0].stats.dealt > 0));
    await tap('restart');
    await eq('fight');
    await tap('pause');
    await tap('home');
    await tap('tutorial');
    await press('KeyD');
    await frames(3);
    if (await page.evaluate(() => !app.lesson)) {
      await page.keyboard.down('KeyD');
      await frames(3);
      await page.keyboard.up('KeyD');
    }
    assert.equal(await page.evaluate(() => app.lesson), 1);
    await snap('tutorial');
    await press('KeyW');
    await frames(5);
    await press('KeyW');
    await frames(3);
    assert.equal(await page.evaluate(() => app.lesson), 2);
    await page.keyboard.down('KeyD');
    await press('KeyG');
    await frames(3);
    await page.keyboard.up('KeyD');
    assert.equal(await page.evaluate(() => app.lesson), 3);
    await page.waitForFunction(() => !!app.game.fighters[0].floor);
    await page.keyboard.down('KeyD');
    await page.waitForFunction(() => app.game.fighters[0].x >= 1030);
    await page.keyboard.up('KeyD');
    await page.waitForFunction(() => app.game.fighters[0].y === 625);
    await press('KeyF');
    await page.waitForFunction(() => app.lesson === 4);
    await page.waitForTimeout(450);
    await page.keyboard.down('KeyF');
    await page.waitForFunction(() => app.game.fighters[0].charge >= 0.55);
    await page.keyboard.up('KeyF');
    await page.waitForFunction(() => app.lesson === 5);
    await page.waitForFunction(() => !!app.game.items[0]?.floor);
    await press('KeyH');
    await page.waitForFunction(() => app.lesson === 6);
    await page.waitForFunction(() => app.game.fighters[0].cool === 0);
    await press('KeyF');
    await page.waitForFunction(() => app.lesson === 7);
    await snap('graduation');
    await tap('home');
    console.log('Passed arena renders, dummy shooting, training tools and all seven tutorial steps');
    await tap('play');
    await select('slot.0.role', 'Bot');
    await select('slot.0.level', 3);
    await tap('maps');
    await tap('start');
    await page.evaluate(() => {
      for (let i = 0; i < 25000 && !app.game.finished; i++) app.game.step();
    });
    await page.waitForFunction(() => app.view === 'results');
    await snap('results');
    await tap('restart');
    await eq('fight');
    await page.evaluate(() => {
      app.game.countdown = 0;
      app.game.rules.duration = 0.1;
      app.game.fighters[1].damage = 10;
    });
    await page.waitForFunction(() => app.view === 'results');
    await tap('maps');
    await tap('back');
    await tap('home');
    await tap('admin');
    await tap('cmd:god:');
    await tap('adminTab:1');
    await tap('cmd:add:');
    assert.equal(await page.evaluate(() => app.game.fighters.length), 3);
    await tap('home');
    await page.setViewportSize({ width: 1024, height: 768 });
    await snap('compact');
    await tap('training');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('HeapProfiler.collectGarbage');
    const before = await cdp.send('Runtime.getHeapUsage');
    await page.evaluate(() => {
      for (let i = 0; i < 100; i++) app.go('restart');
    });
    await frames(5);
    await cdp.send('HeapProfiler.collectGarbage');
    const after = await cdp.send('Runtime.getHeapUsage');
    console.log('Heap after GC for 100 training restarts:', before.usedSize, '→', after.usedSize);
    assert.ok(after.usedSize - before.usedSize < 1500000);
    const rate = await page.evaluate(async () => {
      const start = performance.now(),
        time = app.game.time;
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return ((app.game.time - time) * 1000) / (performance.now() - start);
    });
    assert.ok(rate > 0.8 && rate < 1.2, 'single simulation clock rate ' + rate);
    assert.deepEqual(log, []);
    console.log(
      'Passed results, rematches, heap and simulation clock checks. No uncaught errors or failed requests.'
    );
  } finally {
    await browser.close();
  }
}
server.listen(0, '127.0.0.1', () =>
  run()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => server.close())
);
