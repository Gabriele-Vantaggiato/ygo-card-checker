// Isolated browser QA. No user login, no external traffic, no real deck writes.
// Run against the local unified preview, with the local EDOPro bridge running.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
const BASE = process.env.YGOCC_PREVIEW || 'http://127.0.0.1:4220';
const BRIDGE = process.env.YGOCC_BRIDGE || 'http://127.0.0.1:4221';
const TEST_BRIDGE = process.env.YGOCC_TEST_BRIDGE || BRIDGE;
const opening = [
  'Mathematician',
  'Obedience Schooled',
  'Book of Moon',
  'Nimble Momonga',
  'Soul Charge',
  'United We Stand',
];

async function setup(ctx) {
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin === BRIDGE && TEST_BRIDGE !== BRIDGE)
      return route.continue({ url: TEST_BRIDGE + u.pathname + u.search });
    return u.origin === BASE || u.origin === BRIDGE ? route.continue() : route.abort();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(BASE + '/protocollo?tab=arena');
  await p.getByRole('heading', { name: 'EDOPro Arena' }).waitFor({ timeout: 40000 });
  for (const name of opening)
    await p.getByRole('button', { name: new RegExp(name + ' 0/') }).press('Enter');
  await p.waitForFunction(
    () => document.querySelector('.hand-example')?.querySelectorAll('img').length === 6,
  );
  await p.getByRole('button', { name: /Inizia duello|Start duel/ }).click({ force: true });
  try {
    await p.getByRole('heading', { name: /Prossima mossa|Next move/ }).waitFor({ timeout: 12000 });
  } catch (e) {
    console.error((await p.locator('main').innerText()).slice(0, 2000));
    throw e;
  }
  return { p, errors };
}
async function advance(p, button) {
  const before = await p.locator('.arena .badge').first().innerText();
  await button.click({ force: true });
  await p.waitForFunction(
    (previous) => document.querySelector('.arena .badge')?.textContent?.trim() !== previous.trim(),
    before,
  );
}
async function drag(p, c, target, mobile = false) {
  await p
    .locator('.arena-hand')
    .getByRole('button', { name: c, exact: true })
    .scrollIntoViewIfNeeded();
  const from = await p
    .locator('.arena-hand')
    .getByRole('button', { name: c, exact: true })
    .boundingBox();
  const to = await p.locator('[data-arena-drop="' + target + '"]').boundingBox();
  assert.ok(from && to);
  const a = { x: Math.round(from.x + from.width / 2), y: Math.round(from.y + from.height / 2) };
  const b = { x: Math.round(to.x + to.width / 2), y: Math.round(to.y + to.height / 2) };
  if (mobile) {
    const session = await p.context().newCDPSession(p);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    console.log(
      'touch geometry',
      await p.evaluate(
        ({ a, b }) => ({
          viewport: [innerWidth, innerHeight],
          from: document.elementFromPoint(a.x, a.y)?.closest('button')?.getAttribute('aria-label'),
          to: document
            .elementFromPoint(b.x, b.y)
            ?.closest('button')
            ?.getAttribute('data-arena-drop'),
          a,
          b,
        }),
        { a, b },
      ),
    );
    for (let i = 1; i <= 12; i++)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [
          {
            x: Math.round(a.x + ((b.x - a.x) * i) / 12),
            y: Math.round(a.y + ((b.y - a.y) * i) / 12),
          },
        ],
      });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  } else {
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(b.x, b.y, { steps: 10 });
    await p.mouse.up();
  }
  await p
    .locator('[data-arena-drop="' + target + '"][aria-label="' + c + '"]')
    .waitFor({ timeout: 15000 });
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE,
    headless: true,
    args: ['--disable-gpu'],
  });
  try {
    if (!process.env.MOBILE_ONLY) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const { p, errors } = await setup(ctx);
      assert.equal(await p.locator('.app-sidebar-nav a').count(), 5);
      await drag(p, 'Book of Moon', '0:SZONE:1');
      assert.equal(
        await p
          .locator('.arena-hand')
          .getByRole('button', { name: 'Book of Moon', exact: true })
          .count(),
        0,
      );
      await p.keyboard.press('Escape');
      await p
        .locator('.arena-hand')
        .getByRole('button', { name: 'Obedience Schooled', exact: true })
        .click();
      await p
        .getByRole('button', { name: /Attiva · Obedience Schooled|Activate · Obedience Schooled/ })
        .press('Enter');
      await p.locator('[data-arena-drop="0:SZONE:3"].zone-target').waitFor();
      await p.locator('[data-arena-drop="0:SZONE:3"]').press('Enter');
      for (const name of ['Baby Raccoon Ponpoko', 'The Fabled Cerburrel', 'Nimble Momonga']) {
        const option = p
          .locator('.decision .option')
          .filter({ hasText: new RegExp('(Seleziona|Select) · ' + name) })
          .first();
        await option.waitFor();
        await advance(p, option);
      }
      console.log(
        'PASS three legal material choices in UI; full resolution independently tested by arena-combo-test',
      );
      await p
        .locator('summary')
        .filter({ hasText: /Time Lab/ })
        .click();
      await p.getByLabel(/Decisioni da riprodurre|Decisions to replay/).fill('2');
      await p
        .getByRole('button', { name: /Crea ramo verificato|Fork verified branch/ })
        .press('Enter');
      await p
        .locator('summary')
        .filter({ hasText: /Time Lab · (Variante|Branch)/ })
        .waitFor({ timeout: 20000 });
      assert.equal(
        await p.locator('[data-arena-drop="0:SZONE:1"]').getAttribute('aria-label'),
        'Book of Moon',
      );
      assert.equal(
        await p
          .locator('.arena-hand')
          .getByRole('button', { name: 'Obedience Schooled', exact: true })
          .count(),
        1,
      );
      await p.getByRole('button', { name: /Cambia ramo|Switch branch/ }).press('Enter');
      await p
        .locator('summary')
        .filter({ hasText: /Time Lab · (Originale|Original)/ })
        .waitFor();
      await p.getByRole('button', { name: /Termina|End duel/, exact: true }).press('Enter');
      await p.getByRole('button', { name: /03 · Accademia|03 · Academy/ }).press('Enter');
      await p
        .getByRole('button', { name: /Mostra scelta archiviata|Reveal recorded choice/ })
        .press('Enter');
      await p.getByText(/P64 ·/).first().waitFor();
      await p.getByRole('button', { name: /Apri intero duello|Open full duel/ }).press('Enter');
      await p.getByRole('button', { name: '→', exact: true }).waitFor();
      await p.getByRole('link', { name: '04 · Replay' }).click();
      await p.waitForURL('**/protocollo/replay');
      assert.deepEqual(errors, []);
      console.log(
        'PASS desktop exact drag, contextual activation, materials, Time Lab, Academy and replay route',
      );
      await ctx.close();
    }
    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    const m = await setup(mobile);
    await drag(m.p, 'Book of Moon', '0:SZONE:1', true);
    assert.ok(
      await m.p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2),
      'mobile horizontal overflow',
    );
    await m.p.getByRole('button', { name: /Termina|End duel/, exact: true }).press('Enter');
    assert.deepEqual(m.errors, []);
    console.log('PASS mobile touch drag and viewport');
    await mobile.close();
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
