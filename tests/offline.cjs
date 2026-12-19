const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');

async function run() {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  });
  try {
    const page = await b.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(-180)));
    page.on('request', (req) => {
      if (!req.url().startsWith('data:')) errors.push(req.url());
    });
    await page.context().setOffline(true);
    await page.setContent(readFileSync('dist/Project-Stickfight.html', 'utf8'));
    await page.click('[data-go=training]', { timeout: 3500 });
    await page.keyboard.press('KeyW');
    await page.waitForTimeout(250);
    const [font, y] = await page.evaluate(async () => [
      document.fonts.check('800 28px Barlow'),
      (await import('stickfight/main.js')).app.game.fighters[0].y,
    ]);
    assert.ok(font && y < 595);
    const phone = await b.newPage({ isMobile: true, hasTouch: true, viewport: { width: 375, height: 667 } });
    phone.on('pageerror', (e) => errors.push(e.message.slice(-180)));
    phone.on('request', (req) => {
      if (!req.url().startsWith('data:')) errors.push(req.url());
    });
    await phone.context().setOffline(true);
    await phone.setContent(readFileSync('dist/Project-Stickfight.html', 'utf8'));
    await phone.locator('[data-go=training]').tap({ timeout: 3500 });
    await phone.getByRole('button', { name: 'P1 Jump' }).tap({ timeout: 3500 });
    await phone.waitForFunction(
      async () => (await import('stickfight/main.js')).app.game.fighters[0].y < 595,
      null,
      { timeout: 2000 }
    );
    assert.deepEqual(errors, []);
    console.log('Offline desktop and touch controls passed with zero network requests.');
  } finally {
    await b.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
