// UI acceptance: real ArenaSessions behind intercepted loopback requests, mocked card detail API only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = path.resolve(
  process.env.ARENA_BROWSER_DIST || path.join(__dirname, '../../dist/ygo-card-checker/browser'),
);
const mime = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    if (path.extname(url.pathname)) return res.writeHead(404).end();
    file = path.join(root, 'index.html');
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
function ydke(deck) {
  return (
    'ydke://' +
    ['main', 'extra', 'side']
      .map((k) => Buffer.from(Uint32Array.from(deck[k] || []).buffer).toString('base64'))
      .join('!') +
    '!'
  );
}
(async () => {
  const { ArenaSessions } = await import('../rogue-duel/arena-sessions.mjs');
  const { read, asset, defaultEngine } = await import('../rogue-duel/common.mjs');
  const decks = read(asset('deck-roulette/hat.json')).decks;
  const deck = decks.find((d) => d.id === 'formatlibrary-86929');
  const opponent = decks.find((d) => d.id === 'formatlibrary-81727');
  const arena = new ArenaSessions(process.env.ROGUE_DUEL_ENGINE || defaultEngine());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE || undefined,
    headless: true,
    args: ['--disable-gpu'],
  });
  try {
    for (const mobile of [false, true]) {
      let id,
        state,
        commands = 0;
      const ctx = await browser.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: 1,
      });
      try {
        await ctx.route('**/*', async (route) => {
          const url = new URL(route.request().url());
          if (url.origin === origin) return route.continue();
          const ok = (data) =>
            route.fulfill({ json: data, headers: { 'Access-Control-Allow-Origin': '*' } });
          if (url.hostname === '127.0.0.1' && url.port === '4219') {
            if (route.request().method() === 'OPTIONS')
              return route.fulfill({
                status: 204,
                headers: {
                  'Access-Control-Allow-Origin': '*',
                  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
                  'Access-Control-Allow-Headers': 'content-type',
                },
              });
            if (url.pathname === '/health')
              return ok({
                ok: true,
                arenaSupported: true,
                archiveSupported: false,
                engineVersion: 'authorized-runtime',
              });
            const body = route.request().postDataJSON();
            if (url.pathname === '/arena/start') {
              const result = await arena.start(body);
              id = result.id;
              state = result.state;
              return ok(result);
            }
            if (url.pathname === '/arena/command') {
              commands++;
              const result = await arena.command(body.id, body.command);
              if (result.state) state = result.state;
              return ok(result);
            }
            if (url.pathname === '/arena/close') return ok(arena.close(body.id));
          }
          if (url.hostname === 'db.ygoprodeck.com') return ok({ data: [] });
          return route.abort();
        });
        const p = await ctx.newPage();
        const errors = [];
        p.on('pageerror', (e) => errors.push(String(e)));
        p.setDefaultTimeout(15000);
        await p.goto(
          origin +
            '/protocollo?' +
            new URLSearchParams({ ydke: ydke(deck), name: 'Arena smoke', tab: 'arena' }),
        );
        const whatsNew = p.getByRole('dialog', { name: 'Novità di questa versione' });
        await whatsNew.waitFor();
        await whatsNew.getByRole('button', { name: 'Inizia a esplorare' }).click();
        await whatsNew.waitFor({ state: 'hidden' });
        await p.getByRole('button', { name: 'Inizia duello' }).waitFor();
        await p.getByText('Motore connesso', { exact: true }).waitFor();
        await p
          .locator('select')
          .filter({ has: p.locator(`option[value="${opponent.id}"]`) })
          .selectOption(opponent.id);
        await p.getByRole('button', { name: 'Condividi scenario iniziale' }).click();
        const scenario = await p.locator('.scenario-share input').inputValue();
        assert.equal(new URL(scenario).search, '');
        const fragment = new URLSearchParams(decodeURIComponent(new URL(scenario).hash.slice(1)));
        assert.equal(fragment.get('opponent'), opponent.id);
        assert.equal(fragment.get('seed'), '64');
        assert.equal(id, undefined);
        await p.goto(scenario);
        await p.getByText('Motore connesso', { exact: true }).waitFor();
        assert.equal(
          await p
            .locator('select')
            .filter({ has: p.locator(`option[value="${opponent.id}"]`) })
            .inputValue(),
          opponent.id,
        );
        assert.equal(id, undefined, 'Opening a scenario may not start a match');
        await p.getByRole('button', { name: 'Inizia duello' }).click();
        await p.locator('.arena .decision').waitFor();
        let inspected = false,
          chain = false,
          source = false;
        for (let i = 0; i < 60 && state.prompt && !state.finished && !state.capped; i++) {
          if (state.chain.links.length && !chain) {
            await p.locator('.chain-tracker').waitFor();
            chain = true;
          }
          if (state.prompt.source && !source) {
            await p.getByTestId('arena-prompt-source').waitFor();
            source = true;
          }
          if (!inspected && state.prompt.source && state.own.extra.length) {
            const prior = state.prompt.serial,
              previousCommands = commands;
            const before = await p.locator('.decision .option').allTextContents();
            await p.locator('.reserve-inspector summary').click();
            const card = p.locator('.reserve-inspector .reserve-card').first();
            await card.click();
            await p.getByTestId('arena-inspection').waitFor();
            assert.equal(commands, previousCommands);
            assert.equal(state.prompt.serial, prior);
            assert.deepEqual(await p.locator('.decision .option').allTextContents(), before);
            await p.getByTestId('arena-inspection').getByRole('button', { name: 'Chiudi' }).click();
            await p.getByTestId('arena-inspection').waitFor({ state: 'hidden' });
            assert.equal(commands, previousCommands);
            inspected = true;
          }
          if (chain && source && inspected) break;
          const serial = state.prompt.serial;
          await p.getByRole('button', { name: 'Suggerimento', exact: false }).click();
          const apply = p.getByRole('button', { name: 'Applica suggerimento', exact: true });
          await apply.click();
          await apply.waitFor({ state: 'hidden' });
          assert.ok(!state.prompt || state.prompt.serial !== serial);
        }
        assert.ok(chain && source && inspected, JSON.stringify({ chain, source, inspected }));
        const overflow = await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 2,
        );
        assert.equal(overflow, false);
        assert.deepEqual(errors, []);
        console.log(
          'PASS',
          mobile ? 'mobile viewport' : 'desktop viewport',
          'real chain and exact source; read-only reserve inspection left prompt and options intact',
        );
      } finally {
        if (id) arena.close(id);
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    clearInterval(arena.cleanup);
    server.close();
  }
})().catch((e) => {
  console.error(e);
  server.close();
  process.exitCode = 1;
});
