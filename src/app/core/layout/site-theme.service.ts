import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import {
  applySiteTheme,
  isSiteTheme,
  readSiteTheme,
  rememberSiteTheme,
  SITE_THEMES,
} from './site-theme.model';

@Injectable({ providedIn: 'root' })
export class SiteThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly state = signal(readSiteTheme(this.storage()));
  readonly current = this.state.asReadonly();
  readonly presets = SITE_THEMES;

  constructor() {
    applySiteTheme(this.document, this.current());
  }
  select(value: string): void {
    if (!isSiteTheme(value)) return;
    this.state.set(value);
    applySiteTheme(this.document, value);
    rememberSiteTheme(this.storage(), value);
  }

  private storage(): Storage | undefined {
    try {
      return this.document.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }
}
