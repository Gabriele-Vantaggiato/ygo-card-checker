import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type NavIconName =
  | 'search'
  | 'combo'
  | 'decklist'
  | 'overlay'
  | 'flow'
  | 'replay'
  | 'adaptive'
  | 'protocol'
  | 'intent';

@Component({
  selector: 'app-nav-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      class="nav-icon"
      [class]="sizeClass()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (name()) {
        @case ('search') {
          <circle cx="10.5" cy="10.5" r="6.4" />
          <path d="m15.4 15.4 5 5M8 10.5h5m-2.5-2.5v5" />
        }
        @case ('adaptive') {
          <path d="M5 8 12 3l7 5v8l-7 5-7-5z" opacity=".55" />
          <path
            d="m12 6 1.5 4.5L18 12l-4.5 1.5L12 18l-1.5-4.5L6 12l4.5-1.5z"
            fill="currentColor"
            stroke="none"
          />
          <circle cx="19" cy="8" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="5" cy="16" r="1.7" fill="currentColor" stroke="none" />
        }
        @case ('protocol') {
          <path d="M12 3 20 6v6c0 4.1-3.4 7.5-8 9-4.6-1.5-8-4.9-8-9V6z" />
          <path d="m8.2 12 2.5 2.5 5-5M9 7.5h6" />
        }
        @case ('intent') {
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.3" />
          <path d="M3.5 9h17M9.5 9v10.5M13 13h4m-2-2v4" />
          <circle cx="6.4" cy="6.8" r=".65" fill="currentColor" stroke="none" />
          <circle cx="8.5" cy="6.8" r=".65" fill="currentColor" stroke="none" />
        }
        @case ('combo') {
          <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
        }
        @case ('decklist') {
          <path
            d="M6 17 2.8 7.1a1.6 1.6 0 0 1 1-2l8.4-2.7M17.5 5l2.2.7a1.6 1.6 0 0 1 1 2l-3.2 10"
            opacity=".6"
          />
          <rect x="6.8" y="4.5" width="10.4" height="15.5" rx="1.7" />
          <path d="m12 8.3 2.6 2.7-2.6 2.7-2.6-2.7zM10 16.4h4" />
        }
        @case ('overlay') {
          <rect x="3" y="4" width="18" height="14" rx="2" />
          <path d="M8 9h8M8 13h5" />
          <circle cx="17" cy="17" r="3.5" />
          <path d="M19.2 19.2L21 21" />
        }
        @case ('flow') {
          <circle cx="5" cy="6" r="2.25" />
          <circle cx="5" cy="18" r="2.25" />
          <circle cx="19" cy="12" r="2.25" />
          <path d="M7 6h6a4 4 0 0 1 4 4v0" />
          <path d="M7 18h6a4 4 0 0 0 4-4v0" />
        }
        @case ('replay') {
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v5l3 2" />
          <path d="M16.5 6.5l2-2M19 9h-2.5" />
        }
      }
    </svg>
  `,
})
export class NavIconComponent {
  readonly name = input.required<NavIconName>();
  readonly sizeClass = input('h-5 w-5');
}
