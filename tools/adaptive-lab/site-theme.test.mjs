import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {
  SITE_THEMES,
  DEFAULT_SITE_THEME,
  SITE_THEME_KEY,
  normalizeSiteTheme,
  readSiteTheme,
  rememberSiteTheme,
  applySiteTheme,
} from '../../src/app/core/layout/site-theme.model.ts';

test('only approved palettes and stable default', () => {
  assert.equal(SITE_THEMES.length, 3);
  assert.equal(normalizeSiteTheme('arcane'), 'arcane');
  assert.equal(normalizeSiteTheme('risky; --color-primary:red'), DEFAULT_SITE_THEME);
  assert.equal(normalizeSiteTheme(null), DEFAULT_SITE_THEME);
});
test('persist and restore palette, resilient to storage failure', () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  rememberSiteTheme(storage, 'gold');
  assert.equal(data.get(SITE_THEME_KEY), 'gold');
  assert.equal(readSiteTheme(storage), 'gold');
  assert.equal(
    readSiteTheme({
      getItem: () => {
        throw Error('private');
      },
    }),
    DEFAULT_SITE_THEME,
  );
  assert.doesNotThrow(() =>
    rememberSiteTheme(
      {
        setItem: () => {
          throw Error('quota');
        },
      },
      'arcane',
    ),
  );
});
test('theme changes root and browser chrome, without arbitrary style input', () => {
  const root = new Map(),
    meta = new Map();
  const document = {
    documentElement: { setAttribute: (k, v) => root.set(k, v) },
    querySelector: (key) =>
      key === 'meta[name="theme-color"]' ? { setAttribute: (k, v) => meta.set(k, v) } : null,
  };
  for (const theme of SITE_THEMES) {
    applySiteTheme(document, theme.id);
    assert.equal(root.get('data-ygo-theme'), theme.id);
    assert.equal(meta.get('content'), theme.chrome);
  }
  applySiteTheme(document, 'unknown');
  assert.equal(root.get('data-ygo-theme'), 'arcane');
});
test('all palettes expose semantic primary/surface and leave status colors to DaisyUI', () => {
  const css = fs.readFileSync(new URL('../../src/styles/site-theme.css', import.meta.url), 'utf8');
  for (const theme of SITE_THEMES) {
    const body = css
      .replaceAll("'", '"')
      .split('html[data-ygo-theme="' + theme.id + '"] {')[1]
      ?.split('}')[0];
    assert.ok(body);
    for (const token of [
      '--color-base-100',
      '--color-base-200',
      '--color-base-300',
      '--color-base-content',
      '--color-primary',
      '--color-primary-content',
    ])
      assert.ok(body.includes(token + ':'));
    assert.ok(!body.includes('--color-error:'));
  }
  assert.match(css, /--ygo-surface:/);
  assert.match(css, /\.intent-surface:not\(\.intent-midnight\):not\(\.intent-parchment\)/);
});

test('primary button and base content meet WCAG AA text contrast for all palettes', () => {
  const css = fs.readFileSync(new URL('../../src/styles/site-theme.css', import.meta.url), 'utf8');
  const lum = (hex) => {
    const channels = hex
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const theme of SITE_THEMES) {
    const body = css
      .replaceAll("'", '"')
      .split('html[data-ygo-theme="' + theme.id + '"] {')[1]
      .split('}')[0];
    const value = (name) => body.match(new RegExp(name + ':\\s*(#[0-9a-f]{6});', 'i'))[1];
    assert.ok(
      contrast(value('--color-primary'), value('--color-primary-content')) >= 4.5,
      theme.id + ' primary button',
    );
    for (const surface of ['--color-base-100', '--color-base-200', '--color-base-300'])
      assert.ok(
        contrast(value(surface), value('--color-base-content')) >= 4.5,
        theme.id + ' base text',
      );
  }
});
