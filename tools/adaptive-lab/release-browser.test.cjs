// Acceptance smoke on the exact built SPA. No Arena, login, external requests or real deck writes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = path.resolve(__dirname, '../../dist/ygo-card-checker/browser');
const contentTypes = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  let file = path.resolve(root, '.' + decodeURIComponent(u.pathname));
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    if (path.extname(u.pathname)) {
      res.writeHead(404).end();
      return;
    }
    file = path.join(root, 'index.html');
  }
  res.writeHead(200, {
    'Content-Type': contentTypes[path.extname(file)] || 'application/octet-stream',
  });
  fs.createReadStream(file).pipe(res);
});
async function scenario(browser, base, mobile) {
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
  });
  const errors = [];
  try {
    await ctx.route('**/*', (r) =>
      new URL(r.request().url()).origin === base ? r.continue() : r.abort(),
    );
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.setDefaultTimeout(15000);
    async function layout(title) {
      await p.locator('.studio-header-title h1').filter({ hasText: title }).waitFor();
      const a = await p.evaluate(() => {
        const h = document.querySelector('.studio-header-inner'),
          m = document.querySelector('#main-content main');
        return {
          width: innerWidth,
          scroll: document.documentElement.scrollWidth,
          header: h.getBoundingClientRect().left + parseFloat(getComputedStyle(h).paddingLeft),
          main: m.getBoundingClientRect().left + parseFloat(getComputedStyle(m).paddingLeft),
        };
      });
      assert.ok(Math.abs(a.header - a.main) < 3, JSON.stringify({ title, a }));
      assert.ok(a.scroll <= a.width + 2, JSON.stringify({ title, a }));
    }
    await p.goto(base + '/intent');
    const whatsNew = p.getByRole('dialog', { name: 'Novità di questa versione' });
    await whatsNew.waitFor();
    assert.equal(await whatsNew.locator('img[src*="/assets/changelog/"]').count(), 3);
    for (const img of await whatsNew.locator('img[src*="/assets/changelog/"]').all()) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((e) => e.decode());
      assert.ok(await img.evaluate((e) => e.naturalWidth > 0));
    }
    await whatsNew.getByRole('button', { name: 'Inizia a esplorare' }).click();
    await p.reload();
    await layout('Intent Lab');
    assert.equal(await whatsNew.isVisible(), false);
    await p.getByRole('button', { name: 'Impostazioni', exact: true }).click();
    await p.getByRole('button', { name: 'Novità / Changelog', exact: true }).click();
    await whatsNew.waitFor();
    await whatsNew.getByRole('button', { name: 'Inizia a esplorare' }).click();
    assert.equal(await p.locator('.studio-navbar #site-theme').count(), 0);
    const icons = await p
      .locator(mobile ? '.mobile-tab-bar a svg' : '.app-sidebar-nav a svg')
      .evaluateAll((nodes) => nodes.map((n) => n.innerHTML));
    assert.equal(icons.length, 5);
    assert.equal(new Set(icons).size, 5);
    await p.getByRole('button', { name: 'Impostazioni', exact: true }).click();
    await p.getByRole('dialog', { name: 'Impostazioni' }).waitFor();
    await p.getByLabel('Tema del sito', { exact: true }).selectOption('arcane');
    assert.equal(await p.locator('html').getAttribute('data-ygo-theme'), 'arcane');
    await p.getByRole('button', { name: 'Fatto', exact: true }).click();
    await p.reload();
    await p.getByRole('button', { name: 'Impostazioni', exact: true }).click();
    assert.equal(await p.locator('#site-theme').inputValue(), 'arcane');
    await p.getByLabel('Tema del sito', { exact: true }).selectOption('emerald');
    await p.getByRole('button', { name: 'Fatto', exact: true }).click();
    await p.getByRole('button', { name: 'Adaptive · C5', exact: true }).click();
    await p.getByRole('button', { name: 'Esegui richiesta', exact: true }).click();
    await p
      .getByRole('heading', { name: 'Number C5: Chaos Chimera Dragon', exact: true })
      .waitFor();
    assert.ok((await p.locator('main').innerText()).includes('40 Main / 15 Extra / 0 Side'));
    assert.match(await p.locator('main').innerText(), /33,07%/);
    await p.getByRole('alert').filter({ hasText: 'Bridge locale non disponibile' }).waitFor();
    if (!mobile && process.env.CAPTURE_RELEASE_PREVIEWS)
      await p
        .locator('.protocol-metrics')
        .first()
        .screenshot({
          path: path.join(process.env.CAPTURE_RELEASE_PREVIEWS, 'intent.jpg'),
          type: 'jpeg',
          quality: 90,
        });
    await p.getByRole('button', { name: /Continua in Adaptive/ }).click();
    await layout('Adaptive Deck Lab');
    await p.getByText('Controlli HAT OK', { exact: true }).waitFor();
    if (!mobile && process.env.CAPTURE_RELEASE_PREVIEWS)
      await p
        .locator('.lab-path')
        .first()
        .screenshot({
          path: path.join(process.env.CAPTURE_RELEASE_PREVIEWS, 'adaptive.jpg'),
          type: 'jpeg',
          quality: 90,
        });
    await p.getByRole('button', { name: /^Protocollo(?: Debolezze)?/ }).click();
    await p.getByText(/43 mani senza starter/).waitFor();
    await p.getByRole('button', { name: /Protocollo Studio/ }).click();
    await layout('Protocollo Studio');
    await p.getByRole('heading', { name: /Number C5: Chaos Chimera Dragon/ }).waitFor();
    assert.match(await p.locator('main').innerText(), /33.1%/);
    if (!mobile && process.env.CAPTURE_RELEASE_PREVIEWS)
      await p
        .locator('.protocollo .metrics')
        .first()
        .screenshot({
          path: path.join(process.env.CAPTURE_RELEASE_PREVIEWS, 'protocol.jpg'),
          type: 'jpeg',
          quality: 90,
        });
    await p.goto(base + '/decklist');
    await layout('Deck Studio');
    await p.goto(base + '/search');
    await layout('Ricerca carte');
    assert.deepEqual(errors, []);
    console.log(
      'PASS ' +
        (mobile ? 'mobile 390x844' : 'desktop 1440x900') +
        ': 5 distinct icons, aligned header, persisted theme, C5 40/15, offline fallback, Adaptive and Protocollo transfer',
    );
  } finally {
    await ctx.close();
  }
}
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE,
    headless: true,
    args: ['--disable-gpu'],
  });
  try {
    await scenario(browser, base, false);
    await scenario(browser, base, true);
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  server.close();
  process.exitCode = 1;
});
