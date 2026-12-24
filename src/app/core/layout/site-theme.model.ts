/** Palette identifiers are safe, fixed CSS selectors, never user-supplied CSS. */
export const SITE_THEMES = [
  { id: 'emerald', label: 'Emerald Lab', chrome: '#0d1b25' },
  { id: 'gold', label: 'Duel Gold', chrome: '#111217' },
  { id: 'arcane', label: 'Arcane Violet', chrome: '#171222' },
] as const;
export type SiteThemeId = (typeof SITE_THEMES)[number]['id'];
export const DEFAULT_SITE_THEME: SiteThemeId = 'emerald';
export const SITE_THEME_KEY = 'ygo.site.theme.v1';

export function isSiteTheme(value: unknown): value is SiteThemeId {
  return SITE_THEMES.some((theme) => theme.id === value);
}
export function normalizeSiteTheme(value: unknown): SiteThemeId {
  return isSiteTheme(value) ? value : DEFAULT_SITE_THEME;
}
export function readSiteTheme(storage?: Pick<Storage, 'getItem'> | null): SiteThemeId {
  try {
    return normalizeSiteTheme(storage?.getItem(SITE_THEME_KEY));
  } catch {
    return DEFAULT_SITE_THEME;
  }
}
export function rememberSiteTheme(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  value: SiteThemeId,
): void {
  try {
    storage?.setItem(SITE_THEME_KEY, value);
  } catch {
    /* Optional, e.g. private browsing. */
  }
}
export function applySiteTheme(
  document: Pick<Document, 'documentElement' | 'querySelector'>,
  id: SiteThemeId,
): void {
  const theme = SITE_THEMES.find((value) => value.id === id);
  if (!theme) return;
  document.documentElement.setAttribute('data-ygo-theme', id);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.chrome);
}
