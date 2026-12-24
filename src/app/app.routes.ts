import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { AppShellComponent } from './core/layout/app-shell.component';

export const routes: Routes = [
  {
    path: '',
    component: AppShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [
          (route) =>
            route.queryParamMap.has('cardId')
              ? inject(Router).createUrlTree(['/search'], { queryParams: route.queryParams })
              : true,
        ],
        loadComponent: () =>
          import('./features/landing/pages/landing.page').then((m) => m.LandingPage),
      },
      {
        path: 'search',
        loadComponent: () =>
          import('./features/checker/pages/checker.page').then((m) => m.CheckerPage),
      },
      {
        path: 'combo-sheets',
        redirectTo: 'combo',
        pathMatch: 'full',
      },
      {
        path: 'combo',
        loadComponent: () =>
          import('./features/combo-sheets/combo-sheets.page').then((m) => m.ComboSheetsPage),
      },
      {
        path: 'intent',
        loadComponent: () =>
          import('./features/intent-runtime/intent-workspace.page').then(
            (m) => m.IntentWorkspacePage,
          ),
      },
      {
        path: 'intent-runtime',
        loadComponent: () =>
          import('./features/decklist/pages/intent-decklist.page').then(
            (m) => m.IntentDecklistPage,
          ),
      },
      {
        path: 'adaptive-lab',
        loadComponent: () =>
          import('./features/adaptive-lab/adaptive-lab.page').then((m) => m.AdaptiveLabPage),
      },
      {
        path: 'protocollo',
        loadComponent: () =>
          import('./features/protocollo/protocollo.page').then((m) => m.ProtocolloPage),
      },
      {
        path: 'decklist',
        loadComponent: () =>
          import('./features/decklist/pages/decklist.page').then((m) => m.DecklistPage),
      },
      {
        path: 'overlay',
        loadComponent: () =>
          import('./features/overlay/pages/overlay.page').then((m) => m.OverlayPage),
      },
      {
        path: 'flow',
        loadComponent: () =>
          import('./features/ygo-flow/pages/ygo-flow.page').then((m) => m.YgoFlowPage),
      },
      {
        path: 'replay',
        redirectTo: 'protocollo/replay',
        pathMatch: 'full',
      },
      {
        path: 'protocollo/replay',
        loadComponent: () =>
          import('./features/replay/pages/replay.page').then((m) => m.ReplayPage),
      },
      {
        path: 'd/:slug',
        loadComponent: () =>
          import('./features/share/pages/share-deck.page').then((m) => m.ShareDeckPage),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/pages/profile.page').then((m) => m.ProfilePage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
