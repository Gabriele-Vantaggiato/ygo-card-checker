const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE,
    headless: true,
  });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  try {
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.setDefaultTimeout(30000);
    const url =
      (process.env.LEARNING_PREVIEW ?? 'http://127.0.0.1:4220') + '/adaptive-lab?seed=69757518';
    const open = async () => {
      await p
        .getByRole('button', { name: /^Protocollo(?: Debolezze| Weaknesses)?/ })
        .first()
        .click();
      const panel = p.locator('[data-testid=evolution-panel]');
      await panel.waitFor();
      assert.equal(await panel.getAttribute('open'), null);
      await panel.locator(':scope > summary').click();
      const learner = panel.locator('[data-testid=learning-feedback]');
      await learner.waitFor();
      return learner;
    };
    await p.goto(url);
    const close = p.getByRole('button', { name: /Inizia a esplorare|Start exploring/i });
    await close.waitFor();
    await close.click();
    await p.locator('app-release-notes dialog[open]').waitFor({ state: 'hidden' });
    await p.waitForTimeout(500);
    const learner = await open();
    const connect = learner.getByRole('button', {
      name: /Collega motore locale|Connect local engine/,
    });
    if (await connect.count()) await connect.click();
    const btn = learner.locator('[data-testid=learn-evolve]');
    await p.waitForFunction(
      () => !document.querySelector('[data-testid=learn-evolve]')?.disabled,
      {},
      { timeout: 30000 },
    );
    const before = await p.evaluate(
      () => JSON.parse(localStorage.getItem('ygocc.duel-learning.v1') || '[]').length,
    );
    assert.equal(before, 0);
    let requests = 0;
    p.on('request', (r) => {
      if (r.url().endsWith('/simulate')) requests++;
    });
    p.on('response', async (r) => {
      if (r.url().endsWith('/simulate')) {
        try {
          const b = await r.json();
          console.log(
            'HTTP',
            r.status(),
            b.status,
            b.error,
            b.results?.length,
            b.results?.[0]?.learning?.version,
          );
        } catch {}
      }
    });
    p.on('requestfailed', (r) => {
      if (r.url().endsWith('/simulate')) console.log('FAILED', r.failure());
    });
    await btn.click();
    await p.waitForFunction(
      () => document.querySelector('[data-testid=learn-evolve]')?.disabled === true,
      {},
      { timeout: 15000 },
    );
    await p.waitForFunction(
      () => document.querySelector('[data-testid=learn-evolve]')?.disabled === false,
      {},
      { timeout: 240000 },
    );
    await p.waitForTimeout(500);
    await p.getByTestId('learning-notice').waitFor({ state: 'visible' });
    const data = await p.evaluate(() => ({
      duels: JSON.parse(localStorage.getItem('ygocc.duel-learning.v1') || '[]'),
      hands: JSON.parse(localStorage.getItem('ygocc.hand-learning.v1') || '[]'),
      body: document.querySelector('[data-testid=learning-feedback]').innerText,
      overflow: document.documentElement.scrollWidth > innerWidth + 2,
    }));
    console.log(
      'RESULT',
      JSON.stringify({
        requests,
        duels: data.duels.length,
        hands: data.hands.length,
        text: data.body,
        errors,
        overflow: data.overflow,
      }),
    );
    assert.ok(data.duels.length >= 8);
    assert.ok(data.hands.length >= 1);
    assert.equal(data.overflow, false);
    assert.equal(errors.length, 0);
    assert.ok(
      data.duels.every(
        (r) => ['win', 'loss', 'draw'].includes(r.result) && r.learning.version === 1,
      ),
    );
    const unique = new Set(
      data.duels.map((r) => JSON.stringify([r.deck, r.opponent, r.seed, r.testedSeat])),
    );
    assert.equal(unique.size, data.duels.length);
    if (process.env.LEARNING_SCREENSHOT)
      await learner.screenshot({ path: process.env.LEARNING_SCREENSHOT });
    await p.reload();
    const afterLearner = await open();
    const after = await p.evaluate(
      () => JSON.parse(localStorage.getItem('ygocc.duel-learning.v1') || '[]').length,
    );
    assert.equal(after, data.duels.length);
    console.log('RELOAD', after, await afterLearner.innerText());
  } finally {
    await ctx.close();
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
