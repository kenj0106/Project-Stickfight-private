const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { server, prefix } = require('./site.cjs');

async function run() {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
    });
    const errors = [];
    page.setDefaultTimeout(6000);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const tap = (key) =>
      page
        .locator('[data-go="' + key + '"]')
        .first()
        .tap();
    const pad = (key, id = 0) => page.locator(`[data-player="${id}"] [data-action="${key}"]`);
    const mode = (value) => page.locator('[data-field="pref.touch"]').selectOption(value);
    const session = await page.context().newCDPSession(page);
    const point = async (node, id = 1, x = 0.5, y = 0.5) => {
      const box = await node.boundingBox();
      return { id, x: box.x + box.width * x, y: box.y + box.height * y };
    };
    const touches = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    const release = () => touches('touchEnd');
    const lesson = (n) => page.waitForFunction((n) => app.lesson === n, n);
    const attach = () =>
      page.evaluate(async () => {
        window.app = (await import('./js/main.js')).app;
        await document.fonts.ready;
      });
    const bounds = async (name) => {
      const outside = await page.evaluate(() => {
        const controls = document.querySelectorAll(
          '.stick, .padButton, .score, .tools button, #arena, .lesson'
        );
        return [...controls]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.x < -1 ||
              r.y < -1 ||
              r.right > innerWidth + 1 ||
              r.bottom > innerHeight + 1 ||
              r.height < 28 ||
              (el.matches('.score') && el.scrollWidth > el.clientWidth + 1)
            );
          })
          .map((el) => [el.className || el.id, el.getBoundingClientRect().toJSON(), el.scrollWidth]);
      });
      assert.deepEqual(outside, [], name);
    };
    await page.goto('http://127.0.0.1:' + server.address().port + prefix);
    await attach();
    await tap('tutorial');
    await bounds('portrait tutorial');
    assert.match(await page.locator('.lesson').innerText(), /Drag/);
    const start = await point(pad('move'));
    const right = await point(pad('move'), 1, 0.92);
    await touches('touchStart', start);
    await touches('touchMove', right);
    await lesson(1);
    assert.equal(await pad('move').evaluate((e) => e.classList.contains('held')), true);
    const jump = await point(pad(2), 2);
    await touches('touchStart', right, jump);
    await page.waitForFunction(() => app.game.fighters[0].vy < 0 && app.game.fighters[0].vx > 0);
    await release();
    await pad(2).tap();
    await lesson(2);
    await touches('touchStart', right, await point(pad(5), 2));
    await lesson(3);
    await release();
    await page.waitForFunction(() => !!app.game.fighters[0].floor);
    await touches('touchStart', right);
    await page.waitForFunction(() => app.game.fighters[0].x >= 1030);
    await release();
    await page.waitForFunction(() => app.game.fighters[0].y === 625);
    await pad(4).tap();
    await lesson(4);
    await page.waitForFunction(() => !app.game.fighters[0].cool);
    await touches('touchStart', await point(pad(4)));
    await page.waitForFunction(() => app.game.fighters[0].charge >= 0.5);
    await release();
    await lesson(5);
    await page.waitForFunction(() => !!app.game.items[0]?.floor);
    await pad(6).tap();
    await lesson(6);
    await page.waitForFunction(() => !app.game.fighters[0].cool);
    await pad(4).tap();
    await lesson(7);
    await tap('home');
    console.log('Completed all seven lessons with touch, including simultaneous move and jump.');

    await tap('training');
    await touches('touchStart', await point(pad('move'), 1, 0.5, 0.1));
    await page.waitForFunction(() => app.input.down.has('touch0-7'));
    assert.ok(await page.evaluate(() => !app.input.down.has('touch0-2')));
    await touches('touchMove', await point(pad('move'), 1, 0.5, 0.95));
    await page.waitForFunction(() => app.input.down.has('touch0-3'));
    await touches('touchCancel');
    await page.waitForFunction(() => !app.input.down.size);
    await touches('touchStart', await point(pad('move'), 1, 0.95));
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => !app.input.down.size && !document.querySelector('.held'));
    await release();
    await bounds('landscape training');
    await tap('pause');
    await tap('controls');
    await mode('Off');
    await tap('back');
    await tap('resume');
    assert.equal(await page.locator('.pad').count(), 0);
    await page.keyboard.press('w');
    await page.waitForFunction(() => app.game.fighters[0].vy < 0);
    await page.reload();
    await attach();
    assert.equal(await page.evaluate(() => app.settings.touch), 'Off');
    await tap('controls');
    await mode('Auto');
    await tap('back');
    console.log(
      'Passed aim, drop, cancellation, rotation, pause, keyboard fallback and persistent controls.'
    );

    await tap('local');
    await tap('maps');
    await tap('start');
    await bounds('shared landscape');
    await page.waitForFunction(() => !app.game.countdown);
    const p1 = await point(pad('move'), 1, 0.91);
    const p2 = await point(pad('move', 1), 2, 0.09);
    await touches('touchStart', p1, p2);
    await page.waitForFunction(() => app.game.fighters[0].vx > 0 && app.game.fighters[1].vx < 0);
    await touches('touchStart', p1, p2, await point(pad(2), 3), await point(pad(4, 1), 4));
    await page.waitForFunction(() => app.game.fighters[0].vy < 0 && app.game.fighters[1].charge > 0);
    await release();
    await page.waitForFunction(() => !app.input.down.size);
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
      [768, 1024],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await bounds('shared ' + width);
    }
    await tap('pause');
    await tap('home');
    await tap('play');
    await page.locator('[data-field="slot.0.role"]').selectOption('Bot');
    await page.locator('[data-field="slot.1.role"]').selectOption('Human');
    await tap('maps');
    await tap('start');
    assert.equal(await page.locator('.pad').getAttribute('data-player'), '1');
    assert.deepEqual(errors, []);
    console.log(
      'Passed four simultaneous touches, two-player controls, phone and tablet sizing, and human slot reassignment.'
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
