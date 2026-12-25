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
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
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
    assert.equal(await whatsNew.locator('img[src*="/assets/changelog/"]').count(), 5);
    for (const img of await whatsNew.locator('img[src*="/assets/changelog/"]').all()) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((e) => {
        e.loading = 'eager';
      });
      await img
        .evaluate((e) => e.decode())
        .catch(async (err) => {
          console.log('IMAGE DEBUG', await img.getAttribute('src'));
          throw err;
        });
      assert.ok(await img.evaluate((e) => e.naturalWidth > 0));
    }
    await whatsNew.getByRole('button', { name: 'Inizia a esplorare' }).click();
    await whatsNew.waitFor({ state: 'hidden' });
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
    assert.match(await p.locator('main').innerText(), /experimental/i);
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
    const generated = p.getByTestId('cycle-construction');
    await generated.waitFor();
    assert.match(await generated.innerText(), /Heraldic Beast Leo/);
    assert.ok((await generated.getByTestId('cycle-variant').count()) >= 2);
    const rows = generated.getByTestId('cycle-variant');
    for (const row of await rows.all()) {
      assert.ok((await row.getByTestId('cycle-keycards').locator('button').count()) <= 3);
      assert.equal(await row.getByTestId('cycle-variant-details').evaluate((e) => e.open), false);
    }
    const detail = rows.filter({ hasText: 'Nuovo pacchetto' }).getByTestId('cycle-variant-details');
    await detail.locator('summary').click();
    assert.match(await detail.innerText(), /61.9%|61,9%/);
    await detail.locator('summary').click();
    for (const id of ['synergy-panel', 'deck-panel', 'deck-fit-helper', 'lab-goal-details'])
      assert.equal(
        await p.getByTestId(id).evaluate((e) => e.open),
        false,
        id + ' initially collapsed',
      );
    await generated.getByRole('button', { name: 'Usa riferimento originale' }).click();
    const pool = p.getByTestId('synergy-panel');
    await pool.locator(':scope > summary').click();

    await p.getByTestId('lab-level-4').click();
    await p.getByTestId('lab-level-6').click();
    await p.locator('[data-testid="lab-level-4"][aria-pressed="true"]').waitFor();
    await p.locator('[data-testid="lab-level-6"][aria-pressed="true"]').waitFor();
    await p.getByTestId('lab-level-4').click();
    await p.getByTestId('lab-level-6').click();
    const helper = p.getByTestId('deck-fit-helper');
    await helper.locator(':scope > summary').click();
    await helper.getByTestId('deck-fit-run').click();
    await helper.getByText('Scambi da provare', { exact: true }).waitFor();
    assert.match(await helper.innerText(), /non brick rate/);
    await p.getByText('Controlli HAT OK', { exact: true }).waitFor();

    if (!mobile && process.env.CAPTURE_RELEASE_PREVIEWS) {
      await p.getByTestId('lab-goal-details').locator(':scope > summary').click();
      await p
        .locator('.lab-path')
        .first()
        .screenshot({
          path: path.join(process.env.CAPTURE_RELEASE_PREVIEWS, 'adaptive.jpg'),
          type: 'jpeg',
          quality: 90,
        });
    }
    await p.getByRole('button', { name: /^Protocollo(?: Debolezze)?/ }).click();
    for (const id of ['study-panel', 'evolution-panel', 'scenario-panel', 'effect-panel'])
      assert.equal(
        await p.getByTestId(id).evaluate((e) => e.open),
        false,
        id + ' initially collapsed',
      );
    await p.getByTestId('study-panel').locator(':scope > summary').click();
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
    const results = p.locator('app-card-search');
    await results.getByText('1–50 / 6083 carte', { exact: true }).waitFor();
    await results.getByRole('button', { name: 'Pagina successiva' }).click();
    await results.getByText('51–100 / 6083 carte', { exact: true }).waitFor();
    await results.getByRole('button', { name: 'Pagina precedente' }).click();
    await results.getByText('1–50 / 6083 carte', { exact: true }).waitFor();
    await p.getByTestId('filters-toggle-button').filter({ visible: true }).click();
    const filters = p.locator('app-card-search-filters-panel');
    await filters.getByText('Etichetta catalogo · 662', { exact: true }).waitFor();
    await filters.getByText('Famiglia / setcode MDPro4 · 614', { exact: true }).waitFor();
    await filters.getByTestId('legal-only-filter').check();
    await filters.getByLabel('Cerca famiglia', { exact: true }).fill('HERO');
    await filters.locator('#search-setcode').selectOption('8');
    await filters.getByTestId('native-type-chip-64').click();
    await filters.getByTestId('native-type-chip-8192').click();
    await p.locator('[data-testid="native-type-chip-64"][aria-pressed="true"]').waitFor();
    await p.locator('[data-testid="native-type-chip-8192"][aria-pressed="true"]').waitFor();
    await filters.getByTestId('native-type-chip-8192').click();
    await p.locator('[data-testid="native-type-chip-8192"][aria-pressed="false"]').waitFor();
    await filters.getByTestId('exact-level-4').click();
    await filters.getByTestId('exact-level-6').click();
    await p.locator('[data-testid="exact-level-4"][aria-pressed="true"]').waitFor();
    await p.locator('[data-testid="exact-level-6"][aria-pressed="true"]').waitFor();
    await filters.getByTestId('exact-level-4').click();
    await filters.getByTestId('exact-level-6').click();

    await filters.getByTestId('sort-filter').selectOption('atk');
    await results.getByText('1–48 / 48 carte', { exact: true }).waitFor();
    if (!mobile && process.env.CAPTURE_SEARCH_PREVIEW) {
      await filters
        .getByTestId('filters-drawer')
        .screenshot({ path: process.env.CAPTURE_SEARCH_PREVIEW, type: 'jpeg', quality: 90 });
    }
    await filters.getByTestId('filters-close-button').click();
    await filters.getByTestId('filters-drawer').waitFor({ state: 'hidden' });
    const first = results.locator('app-card-search-result-row').first();
    assert.match(await first.innerText(), /ATK 3500/);
    await first.getByRole('button').first().click();
    await p.getByRole('heading', { name: 'Dati e proprietà del motore', exact: true }).waitFor();
    await p.getByText('Archetipi e famiglie del motore', { exact: true }).waitFor();
    assert.match(await p.locator('#checker-detail').innerText(), /0x8/);
    await p.getByTestId('filters-toggle-button').filter({ visible: true }).click();
    await p
      .locator('app-card-search-filters-panel')
      .getByRole('button', { name: /Azzera|Reset|Ripristina/ })
      .click();
    await p.locator('app-card-search-filters-panel').getByTestId('filters-close-button').click();
    await filters.getByTestId('filters-drawer').waitFor({ state: 'hidden' });
    await results.getByText('1–50 / 6083 carte', { exact: true }).waitFor();
    const input = p.locator('input.checker-search-input').filter({ visible: true });
    await input.click();
    await input.pressSequentially('69757518');
    await input.press('Enter');
    await results
      .getByText('1–1 / 1 carte', { exact: true })
      .waitFor()
      .catch(async (e) => {
        console.log(
          'SEARCH DEBUG',
          p.url(),
          await input.inputValue(),
          (await results.innerText()).slice(0, 1200),
        );
        throw e;
      });
    await results.locator('app-card-search-result-row').first().getByRole('button').first().click();
    await p.getByRole('heading', { name: /Numero C5|Number C5/ }).waitFor();
    assert.match(await p.locator('#checker-detail').innerText(), /69757518/);
    const crosswalk = p.getByTestId('public-card-crosswalk');
    await crosswalk
      .getByRole('button', { name: 'Confronto fonti ed evidenze degli effetti' })
      .click();
    await crosswalk.getByText('Attacca materiale Xyz', { exact: true }).first().waitFor();
    assert.match(
      await crosswalk.innerText(),
      /Nessuna sovrascrittura automatica|maschere originali/,
    );
    let evidence;
    if (mobile) {
      const copyEvidence = crosswalk.getByRole('button', { name: 'Mostra JSON da copiare' });
      await copyEvidence.evaluate((el) =>
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }),
      );
      await copyEvidence.tap();
      evidence = JSON.parse(
        await crosswalk.getByRole('textbox', { name: 'Evidenze JSON da copiare' }).inputValue(),
      );
    } else {
      const [evidenceFile] = await Promise.all([
        p.waitForEvent('download'),
        crosswalk.getByRole('button', { name: 'Esporta evidenze JSON' }).click(),
      ]);
      assert.equal(evidenceFile.suggestedFilename(), 'ygocc-card-69757518-evidence.json');
      evidence = JSON.parse(fs.readFileSync(await evidenceFile.path(), 'utf8'));
    }
    assert.equal(evidence.cardId, 69757518);
    assert.ok(evidence.tags.lua.includes('attach-material'));

    await p.goto(base + '/adaptive-lab?seed=923596');
    await p.getByTestId('synergy-panel').locator(':scope > summary').click();
    await p.getByTestId('lab-family-select').waitFor();
    await p
      .locator('[data-testid="lab-family-select"] option[value="set:114"]')
      .waitFor({ state: 'attached' });
    await p.getByTestId('lab-family-chip-set:114').click();
    await p.locator('[data-testid="lab-family-chip-set:114"][aria-pressed="true"]').waitFor();
    await p
      .getByTestId('lab-family-summary')
      .getByText('Geargia: 6 Main / 0 Extra.', { exact: false })
      .waitFor();
    await p
      .getByTestId('lab-pool-count')
      .filter({ hasText: /^6 carte$/ })
      .waitFor();
    const geargiaTiles = p.locator('.lab-results-head + .lab-card-grid .lab-tile-name');
    assert.deepEqual(
      (await geargiaTiles.allTextContents()).map((s) => s.trim()).sort(),
      [
        'Geargiaccelerator',
        'Geargiagear',
        'Geargiarmor',
        'Geargiano',
        'Geargiano Mk-II',
        'Geargiarsenal',
      ].sort(),
    );
    await p.getByTestId('lab-family-select').selectOption('set:4210');
    await p
      .getByTestId('lab-pool-count')
      .filter({ hasText: /^2 carte$/ })
      .waitFor();
    await p.goto(base + '/adaptive-lab?seed=46986414');
    await p
      .locator('.lab-goal')
      .getByRole('heading', { name: 'Dark Magician', exact: true })
      .waitFor();
    await p.getByTestId('anchor-plan-kind').waitFor();
    assert.match(await p.getByTestId('anchor-plan-kind').innerText(), /40 carte/);
    await p.getByTestId('lab-goal-details').locator(':scope > summary').click();
    assert.match(await p.getByTestId('anchor-plan-notes').innerText(), /Ancient Rules/);
    if (!mobile && process.env.CAPTURE_RELEASE_PREVIEWS) {
      await p.getByTestId('anchor-plan-notes').screenshot({
        path: path.join(process.env.CAPTURE_RELEASE_PREVIEWS, 'adaptive-mago.jpg'),
        type: 'jpeg',
        quality: 90,
      });
    }
    assert.match(await p.getByTestId('anchor-plan-notes').innerText(), /Summoner[’']s Art/);
    await p.locator('#lab-anchor').fill('Mago Nero');
    await p
      .locator('.lab-search-card')
      .filter({ hasText: 'Dark Magician' })
      .first()
      .getByRole('button', { name: 'Parti da qui' })
      .click();
    await p.getByTestId('anchor-plan-kind').waitFor();
    assert.match(await p.getByTestId('anchor-plan-kind').innerText(), /40 carte/);
    await p.goto(base + '/intent');
    await p.getByRole('button', { name: 'Adaptive · Mago Nero', exact: true }).click();
    await p.getByRole('button', { name: 'Esegui richiesta', exact: true }).click();
    await p.getByRole('heading', { name: 'Dark Magician', exact: true }).waitFor();
    assert.ok((await p.locator('main').innerText()).includes('40 Main / 7 Extra'));
    assert.ok((await p.locator('main').innerText()).includes('Curtain / Ancient Rules'));
    await p.goto(base + '/protocollo/replay?cpu=1');
    const references = JSON.parse(
      fs.readFileSync(
        path.resolve(__dirname, '../../src/assets/data/deck-roulette/hat.json'),
        'utf8',
      ),
    ).decks;
    const legalDeck = (id) => {
      const d = references.find((x) => x.id === 'formatlibrary-' + id);
      return { main: d.main, extra: d.extra, side: d.side };
    };
    const setup = {
      schema: 'ygocc.cpu-scenario.v1',
      format: 'HAT',
      selection: {
        index: 0,
        series: {
          source: 'adaptive',
          label: 'Scenario test',
          deck: legalDeck('86929'),
          opponent: legalDeck('81727'),
          opponentName: 'CPU test',
          cpuProfile: 'rogue-goat',
          opponentCpuProfile: 'rogue-goat',
          goalId: null,
          goalPolicy: false,
          engineVersion: '0.2.67',
          simulationSignature: 'a'.repeat(64),
          maxTurns: 50,
          maxDecisions: 1500,
          rows: [
            {
              seed: 64,
              testedSeat: 0,
              result: 'win',
              turns: 6,
              decisions: 90,
              lp: [8000, 0],
              decisionTranscriptHash: 'b'.repeat(64),
            },
          ],
        },
      },
    };
    await p.locator('app-cpu-replay-viewer input[type=file]').setInputFiles({
      name: 'scenario.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(setup)),
    });
    await p.getByText('Scenario test vs CPU test', { exact: false }).waitFor();
    if (mobile) {
      await p.getByRole('button', { name: 'Mostra scenario da copiare' }).tap();
      assert.deepEqual(
        JSON.parse(
          await p.getByRole('textbox', { name: 'Scenario CPU JSON da copiare' }).inputValue(),
        ),
        setup,
      );
    } else {
      const [scenarioFile] = await Promise.all([
        p.waitForEvent('download'),
        p.getByRole('button', { name: 'Esporta scenario CPU' }).click(),
      ]);
      assert.equal(scenarioFile.suggestedFilename(), 'ygocc-cpu-scenario-64.json');
      assert.deepEqual(JSON.parse(fs.readFileSync(await scenarioFile.path(), 'utf8')), setup);
    }
    await p.goto(base + '/search?q=&nameTerms=Eyes%20Dragon&legalOnly=yes');
    await results.getByText('1–20 / 20 carte', { exact: true }).waitFor();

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
    if (!process.env.MOBILE_ONLY) await scenario(browser, base, false);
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
