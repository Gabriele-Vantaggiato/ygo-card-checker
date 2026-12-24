import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { LanguageToggleComponent } from '../../components/language-toggle/language-toggle.component';
import { FormatSelectorComponent } from '../../components/format-selector/format-selector.component';
import { DialogHostComponent } from '../../components/dialog-host/dialog-host.component';
import { ToastHostComponent } from '../../components/toast-host/toast-host.component';
import { AuthButtonComponent } from '../../components/auth-button/auth-button.component';
import { I18nService } from '../../services/i18n.service';
import { FormatStore } from '../stores/format.store';
import { SiteThemeService } from './site-theme.service';
import { ReleaseNotesComponent } from './release-notes.component';

import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { BackToTopComponent } from '../../shared/ui/back-to-top/back-to-top.component';
import { NavIconComponent, NavIconName } from '../../shared/ui/nav-icon/nav-icon.component';
import { DuelFieldBackgroundComponent } from '../../shared/ui/duel-field-bg/duel-field-bg.component';

interface ShellNavItem {
  path: string;
  labelKey: string;
  icon: NavIconName;
  exact?: boolean;
  isNew?: boolean;
  isFlagship?: boolean;
}

const SIDEBAR_EXPANDED_KEY = 'ygo.sidebar.expanded';

const SHELL_NAV: readonly ShellNavItem[] = [
  { path: '/adaptive-lab', labelKey: 'Adaptive Lab', icon: 'adaptive', isFlagship: true },
  { path: '/protocollo', labelKey: 'Protocollo', icon: 'protocol', isNew: true },
  { path: '/decklist', labelKey: 'nav.decklist', icon: 'decklist' },
  { path: '/intent', labelKey: 'Intent Lab', icon: 'intent', isNew: true },
  { path: '/search', labelKey: 'nav.search', icon: 'search', exact: true },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    BackToTopComponent,
    RouterLink,
    RouterLinkActive,
    LanguageToggleComponent,
    FormatSelectorComponent,
    DialogHostComponent,
    ToastHostComponent,
    TranslatePipe,
    NavIconComponent,
    DuelFieldBackgroundComponent,
    AuthButtonComponent,
    ReleaseNotesComponent,
  ],
  template: `
    <div
      class="app-shell"
      [class.app-shell-sidebar-expanded]="sidebarExpanded()"
      [class.studio-section]="!!headerSection()"
    >
      <app-duel-field-bg />
      <a href="#main-content" class="skip-link">{{ 'studio.skip' | translate }}</a>

      <div class="app-shell-frame">
        <aside
          class="app-sidebar hidden lg:flex"
          [class.app-sidebar-expanded]="sidebarExpanded()"
          [attr.aria-label]="'nav.main' | translate"
        >
          <div class="app-sidebar-top">
            <a
              routerLink="/"
              class="app-sidebar-brand"
              [attr.aria-label]="'app.title' | translate"
              [attr.title]="'app.title' | translate"
            >
              <span class="brand-seal" aria-hidden="true"
                ><img src="/ygocc-mark.svg" alt="" width="40" height="40"
              /></span>
              @if (sidebarExpanded()) {
                <span class="app-sidebar-brand-text">{{ 'app.titleShort' | translate }}</span>
              }
            </a>
          </div>

          <nav class="app-sidebar-nav">
            @for (item of navItems; track item.path) {
              <a
                [routerLink]="item.path"
                routerLinkActive="app-sidebar-link-active"
                [routerLinkActiveOptions]="item.exact ? { exact: true } : { exact: false }"
                ariaCurrentWhenActive="page"
                class="app-sidebar-link relative"
                [class.app-nav-flagship]="item.isFlagship"
                [attr.title]="
                  sidebarExpanded()
                    ? null
                    : (item.labelKey | translate) +
                      (item.isNew ? (isItalian() ? ' · Novità' : ' · New') : '')
                "
              >
                <span class="app-sidebar-link-icon"><app-nav-icon [name]="item.icon" /></span>
                @if (sidebarExpanded()) {
                  <span class="app-sidebar-link-label">{{ item.labelKey | translate }}</span>
                  @if (item.isFlagship) {
                    <span
                      class="app-nav-flagship-label"
                      [attr.title]="isItalian() ? 'Laboratorio principale' : 'Flagship lab'"
                      >TOP</span
                    >
                  } @else if (item.isNew) {
                    <span
                      class="rounded-full border border-amber-400/50 bg-amber-400/10 px-1.5 text-[9px] font-semibold text-amber-200"
                      >{{ isItalian() ? 'Novità' : 'New' }}</span
                    >
                  }
                } @else if (item.isFlagship) {
                  <span class="app-nav-flagship-dot" aria-hidden="true"></span>
                } @else if (item.isNew) {
                  <span
                    class="absolute end-1 top-1 size-2 rounded-full bg-amber-300"
                    aria-hidden="true"
                  ></span>
                }
              </a>
            }
          </nav>

          <div class="app-sidebar-footer">
            <button
              type="button"
              class="app-sidebar-toggle"
              (click)="toggleSidebar()"
              [attr.aria-expanded]="sidebarExpanded()"
              [attr.aria-label]="
                (sidebarExpanded() ? 'nav.collapseSidebar' : 'nav.expandSidebar') | translate
              "
              [attr.title]="
                (sidebarExpanded() ? 'nav.collapseSidebar' : 'nav.expandSidebar') | translate
              "
            >
              <svg
                class="h-4 w-4 transition-transform duration-200"
                [class.-scale-x-100]="!sidebarExpanded()"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M15 6l-6 6 6 6" />
              </svg>
              @if (sidebarExpanded()) {
                <span>{{ 'nav.collapseSidebar' | translate }}</span>
              }
            </button>
          </div>
        </aside>

        <div class="app-shell-content">
          <header class="navbar studio-navbar" [class.lab-navbar]="!!headerSection()">
            <div class="studio-header-inner">
              <a
                routerLink="/"
                class="studio-mobile-mark lg:hidden"
                [attr.aria-label]="'app.title' | translate"
              >
                <img src="/ygocc-mark.svg" alt="" width="34" height="34" />
              </a>
              @if (headerSection(); as section) {
                <div class="studio-header-title">
                  <app-nav-icon [name]="section.icon" sizeClass="h-6 w-6 hidden sm:block" />
                  <div class="min-w-0">
                    <h1
                      class="font-display font-bold text-base sm:text-xl leading-tight"
                      [attr.title]="section.title"
                    >
                      {{ section.title }}
                    </h1>
                    <span class="lab-navbar-caption hidden xl:block text-xs tracking-wide">{{
                      section.caption
                    }}</span>
                  </div>
                  @if (section.icon === 'adaptive') {
                    <a
                      class="btn btn-xs btn-outline hidden md:inline-flex"
                      routerLink="/decklist"
                      >{{ isItalian() ? 'I miei mazzi' : 'My decks' }}</a
                    >
                  }
                </div>
              } @else {
                <div class="flex-1 min-w-0">
                  <span class="font-display font-bold lg:hidden text-sm">{{
                    'app.titleShort' | translate
                  }}</span>
                </div>
              }
              <div class="hidden sm:block w-36 lg:w-44 shrink-0">
                <app-format-selector
                  [inline]="true"
                  [showLabel]="false"
                  [formats]="formatStore.formats()"
                  [selectedId]="formatStore.formatId()"
                  (selectedChange)="formatStore.setFormatId($event)"
                />
              </div>
              <button
                type="button"
                class="btn btn-ghost btn-circle studio-settings-trigger"
                [attr.aria-label]="isItalian() ? 'Impostazioni' : 'Settings'"
                [attr.title]="isItalian() ? 'Impostazioni' : 'Settings'"
                aria-haspopup="dialog"
                (click)="settingsDialog.showModal()"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                  class="h-5 w-5"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path
                    d="M10 3h4l.6 2.8 2.2 1.3 2.7-.9 2 3.5-2.1 2v2.6l2.1 2-2 3.5-2.7-.9-2.2 1.3L14 23h-4l-.6-2.8-2.2-1.3-2.7.9-2-3.5 2.1-2v-2.6l-2.1-2 2-3.5 2.7.9 2.2-1.3z"
                    transform="translate(0 -.9) scale(1 .93)"
                  />
                </svg>
              </button>
              <div class="flex-none"><app-language-toggle /></div>
              <div class="flex-none"><app-auth-button /></div>
            </div>
          </header>
          <dialog
            #settingsDialog
            class="modal studio-settings"
            aria-labelledby="studio-settings-title"
          >
            <div class="modal-box studio-settings-box">
              <div class="flex justify-between items-center gap-3">
                <div>
                  <p class="text-xs uppercase tracking-widest text-primary">YGO Card Checker</p>
                  <h2 id="studio-settings-title" class="font-display font-bold text-xl">
                    {{ isItalian() ? 'Impostazioni' : 'Settings' }}
                  </h2>
                </div>
                <form method="dialog">
                  <button
                    type="submit"
                    class="btn btn-ghost btn-circle btn-sm"
                    [attr.aria-label]="isItalian() ? 'Chiudi impostazioni' : 'Close settings'"
                  >
                    &#215;
                  </button>
                </form>
              </div>
              <div class="site-theme-picker">
                <label for="site-theme">{{ isItalian() ? 'Tema del sito' : 'Site theme' }}</label>
                <select
                  id="site-theme"
                  class="select"
                  [value]="theme.current()"
                  (change)="theme.select($any($event.target).value)"
                >
                  @for (preset of theme.presets; track preset.id) {
                    <option [value]="preset.id" [selected]="theme.current() === preset.id">
                      {{ preset.label }}
                    </option>
                  }
                </select>
                <p>
                  {{
                    isItalian()
                      ? 'La scelta viene salvata su questo dispositivo.'
                      : 'Your choice is saved on this device.'
                  }}
                </p>
              </div>
              <div class="sm:hidden">
                <app-format-selector
                  [inline]="true"
                  [showLabel]="true"
                  [formats]="formatStore.formats()"
                  [selectedId]="formatStore.formatId()"
                  (selectedChange)="formatStore.setFormatId($event)"
                />
              </div>
              <button
                class="btn btn-outline w-full"
                type="button"
                (click)="settingsDialog.close(); releaseNotes.open()"
              >
                {{ isItalian() ? 'Novità / Changelog' : 'What’s new / Changelog' }}
              </button>
              <form method="dialog" class="modal-action">
                <button class="btn btn-primary" type="submit">
                  {{ isItalian() ? 'Fatto' : 'Done' }}
                </button>
              </form>
            </div>
            <form method="dialog" class="modal-backdrop">
              <button type="submit" [attr.aria-label]="isItalian() ? 'Chiudi' : 'Close'"></button>
            </form>
          </dialog>
          <app-release-notes #releaseNotes />

          <div
            id="main-content"
            tabindex="-1"
            class="flex-1 pb-[max(5.5rem,calc(4.75rem+env(safe-area-inset-bottom)))] lg:pb-0"
          >
            <router-outlet />
            <footer class="studio-footer">
              <span>{{ 'studio.footer' | translate }}</span>
              <span>{{ 'studio.fan' | translate }}</span>
            </footer>
          </div>
        </div>
      </div>

      <nav class="mobile-tab-bar lg:hidden" [attr.aria-label]="'nav.main' | translate">
        @for (item of navItems; track item.path) {
          <a
            [routerLink]="item.path"
            routerLinkActive="mobile-tab-active"
            [routerLinkActiveOptions]="item.exact ? { exact: true } : { exact: false }"
            ariaCurrentWhenActive="page"
            class="mobile-tab"
            [class.app-nav-flagship]="item.isFlagship"
            [attr.aria-label]="item.labelKey | translate"
          >
            <span class="mobile-tab-icon"><app-nav-icon [name]="item.icon" /></span>
            <span class="mobile-tab-label"
              >{{ item.isFlagship ? 'Adaptive' : (item.labelKey | translate) }}
              @if (item.isNew) {
                <span
                  class="inline-block size-1.5 rounded-full bg-amber-300"
                  aria-hidden="true"
                ></span>
              }
            </span>
          </a>
        }
      </nav>

      <app-back-to-top />
      <app-dialog-host />
      <app-toast-host />
    </div>
  `,
})
export class AppShellComponent {
  private readonly router = inject(Router);
  private readonly routePath = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
      startWith(this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: '/' },
  );
  protected readonly i18n = inject(I18nService);
  protected readonly theme = inject(SiteThemeService);
  protected readonly formatStore = inject(FormatStore);
  protected readonly isItalian = () => this.i18n.lang() === 'it';
  protected readonly navItems = SHELL_NAV;
  protected readonly headerSection = computed<{
    title: string;
    caption: string;
    icon: NavIconName;
  } | null>(() => {
    const it = this.isItalian();
    switch (this.routePath()) {
      case '/adaptive-lab':
        return {
          title: 'Adaptive Deck Lab',
          caption: 'HAT 2014 · DETERMINISTIC LAB',
          icon: 'adaptive',
        };
      case '/protocollo':
        return {
          title: 'Protocollo Studio',
          caption: it ? 'ANALISI · ALLENAMENTO · REPLAY' : 'ANALYSIS · TRAINING · REPLAY',
          icon: 'protocol',
        };
      case '/protocollo/replay':
        return {
          title: 'Protocollo · Replay',
          caption: it ? 'ANALISI DEL DUELLO' : 'DUEL ANALYSIS',
          icon: 'replay',
        };
      case '/decklist':
        return {
          title: 'Deck Studio',
          caption: it ? 'I TUOI MAZZI' : 'YOUR DECKS',
          icon: 'decklist',
        };
      case '/intent':
        return { title: 'Intent Lab', caption: 'DETERMINISTIC WORKSPACE', icon: 'intent' };
      case '/search':
        return {
          title: it ? 'Ricerca carte' : 'Card search',
          caption: it ? 'CATALOGO · EFFETTI · SINERGIE' : 'CATALOG · EFFECTS · SYNERGIES',
          icon: 'search',
        };
      default:
        return null;
    }
  });

  protected readonly sidebarExpanded = signal(readSidebarExpanded());

  protected toggleSidebar(): void {
    this.sidebarExpanded.update((open) => {
      const next = !open;
      try {
        localStorage.setItem(SIDEBAR_EXPANDED_KEY, next ? '1' : '0');
      } catch {
        /* ignore quota / private mode */
      }
      return next;
    });
  }
}

function readSidebarExpanded(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_EXPANDED_KEY) === '1';
  } catch {
    return false;
  }
}
