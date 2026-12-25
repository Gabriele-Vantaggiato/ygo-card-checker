import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../services/i18n.service';

// Change the release ID when shipping a new set of notes, not on ordinary hot reloads.
const RELEASE_ID = '2026.12.25.2';
const SEEN_KEY = 'ygo.release-notes.seen';
const sections = [
  {
    title: 'Adaptive / Learning Lab',
    route: '/adaptive-lab',
    image: null,
    it: 'Le simulazioni alimentano una memoria locale di mani e duelli. Adaptive propone cambi motivati dai dati, li confronta a parità di seed e posto contro tre avversari e verifica le ipotesi migliori su altri tre. Nessuna sostituzione automatica del mazzo originale. Popup di fine test con carte da cambiare, report del boss e importazione di osservazioni precedenti.',
    en: 'Simulations feed a local memory of hands and duels. Adaptive proposes evidence-led swaps, compares them on matched seeds and seats against three opponents and checks promising hypotheses against three others. The original deck is never overwritten. End-of-test notification with proposed cards, observed boss outcomes and import of previous reports.',
  },
  {
    title: 'Adaptive / Cyclic construction',
    route: '/adaptive-lab',
    image: null,
    it: 'Nuove varianti di costruzione: partner dagli effetti, pacchetti del pool, riferimenti e recupero delle risorse, con confronto contro il prototipo originale. Le proposte sono sperimentali, non un aumento di win rate dimostrato. Scegli fra le varianti con tre carte chiave; dettagli e pannelli si aprono solo quando servono.',
    en: 'New construction variants: effect partners, full-pool packages, references and resource recovery, with comparison against the original prototype. Experimental proposals, not a proven win-rate increase. Compare variants with three key cards; expand details and workspace panels only when needed.',
  },
  {
    title: 'Filtri multipli / Multi-select filters',
    route: '/search',
    image: null,
    it: 'Combina piu attributi, tipi, livelli e ranghi nella stessa ricerca. In Adaptive seleziona anche piu ruoli e tipi mostro, senza confondere Main ed Extra. Le famiglie native e le carte correlate del catalogo sono distinte; le carte al limite restano visibili. Stelle originali dal bridge YGORD.',
    en: 'Combine multiple attributes, types, levels and ranks. Adaptive also supports multiple roles and monster types, keeping Main and Extra separate. Native families and editorial catalogue groups are distinct; cards at the limit stay visible. Original level stars from the YGORD bridge.',
  },
  {
    title: 'YGORD Training 0.2.68',
    route: '/protocollo',
    image: null,
    it: 'Forest Mage, Knights of Jackal, Ocean Mage e Sebek sono avversari di allenamento validati HAT. Restano separati dalle liste torneo e dai suggerimenti del motore. Training a mano fissa verificato sulla 0.2.68.',
    en: 'Forest Mage, Knights of Jackal, Ocean Mage and Sebek are validated HAT training opponents. They remain separate from tournament references and recommendations. Fixed-hand training verified on 0.2.68.',
  },
  {
    title: 'HAT Tactical v2 (replay)',
    route: '/adaptive-lab',
    image: null,
    it: 'Profilo sperimentale aggiuntivo: evita alcuni costi inutili secondo condizioni conservative. Richiede il bridge aggiornato; non sostituisce il profilo attuale e non promette piu vittorie.',
    en: 'Additional experimental policy avoids some unnecessary costs under conservative conditions. Requires the updated bridge; keeps the original default and makes no win-rate promise.',
  },
  {
    title: 'Deck Helper · Adaptive',
    route: '/adaptive-lab',
    image: null,
    it: 'Analizza il mazzo intero: risorse, partner compatibili, dipendenze, marker e scambi motivati. Applica uno scambio solo se lo scegli; lista originale intatta. I suggerimenti misurano il fit, non promettono vittorie.',
    en: 'Review the whole deck: resources, compatible partners, dependencies, markers and explained swaps. Apply individual swaps only by choice; the original list is preserved. Fit is not a win prediction.',
  },
  {
    title: 'HAT Tactical · CPU sperimentale / Experimental CPU',
    route: '/protocollo',
    image: null,
    it: 'Nuovo profilo CPU deterministico opzionale: ragiona sulle risorse, i materiali e i bersagli consentiti. Il motore resta autorevole; la modalità originale resta predefinita. Serve il bridge aggiornato.',
    en: 'New optional deterministic CPU profile: considers resources, materials and legal targets. The core stays authoritative; the original profile remains default. Requires the updated bridge.',
  },
  {
    title: 'Protocollo · Catene e selezioni / Chains and prompts',
    route: '/protocollo',
    image: null,
    it: 'Catene numerate e stato di risoluzione osservato, origine ed effetto della richiesta di selezione quando disponibili. Consulta le zone pubbliche durante le richieste senza perdere la selezione.',
    en: 'Numbered chains and observed resolution state, with prompt source and effect where available. Inspect public zones without losing the current selection.',
  },
  {
    title: 'Evidenze e scenari / Evidence and scenarios',
    route: '/search',
    image: null,
    it: 'Confronta MDPro4, YGORD e le evidenze Lua separatamente; filtra costo/effetto e cicli di risorse. Esporta evidenze della carta oppure uno scenario CPU dal Replay per ripetere la prova con lo stesso motore.',
    en: 'Compare MDPro4, YGORD and Lua evidence separately; filter cost/effect and resource cycles. Export card evidence or a CPU scenario from Replay to reproduce the test with the same engine.',
  },

  {
    title: 'Ricerca avanzata / Advanced Search',
    route: '/search',
    image: 'search.jpg',
    it: 'Novità: 662 etichette del catalogo e 614 famiglie/setcode, inclusi i codici senza etichetta. Cerca anche con i nomi italiani o il passcode; combina famiglia, tipo, categoria effetto, scale, statistiche e legalità HAT. Sfoglia tutti i risultati a pagine e apri le famiglie cliccabili dal dettaglio. Conteggi per formato, ricerca trasversale e filtri con icone dal bridge locale. Il catalogo resta consultabile senza API esterna.',
    en: 'New: 662 catalog labels and 614 families/setcodes, including codes without a label. Search using Italian or English names and passcodes; combine family, type, effect category, scales, stats and HAT legality. Browse all result pages and open clickable families from details. Format-aware counts, cross-family name discovery and icons via the local bridge; browsing works without the external API.',
  },
  {
    title: 'Adaptive: ogni carta / Any-card Adaptive',
    route: '/adaptive-lab',
    image: 'adaptive-mago.jpg',
    it: 'Il planner analizza tutte le 6.083 carte HAT: 5.888 prototipi legali, ricette specializzate, liste di riferimento, varianti motivate e ipotesi esplorative; 195 casi ancora da approfondire. Prova Mago Nero: cerca, avvia e confronta le mani. Il motore dichiara i casi senza una base affidabile, invece di inventare una combo.',
    en: 'The planner evaluates all 6,083 HAT cards: 5,888 legal drafts covering specialized recipes, reference lists, evidence-based variants and exploratory hypotheses; 195 cases need further work. Try Dark Magician and compare openings. The engine reports cases without a reliable base instead of inventing combos.',
  },
  {
    title: 'Adaptive Deck Lab',
    route: '/adaptive-lab',
    image: 'adaptive.jpg',
    it: 'Parti da una carta chiave (es. C5) o da una lista. Esplora le vie di evocazione, le tech compatibili, costruisci una variante e confronta le mani con lo stesso seed. Copia YDKE o salva una nuova lista senza sovrascrivere l’originale.',
    en: 'Start from a key card (e.g. C5) or an existing list. Explore summoning routes and compatible techs, build a variant and compare hands with the same seed. Copy YDKE or save a separate list.',
  },
  {
    title: 'Intent Lab',
    route: '/intent',
    image: 'intent.jpg',
    it: 'Scrivi un obiettivo oppure prova Adaptive · C5. Intent genera una scrivania deterministica, con simulazioni, frequenze, dipendenze e analisi. Le superfici rimangono salvate sul dispositivo.',
    en: 'Describe a goal or try Adaptive · C5. Intent builds a deterministic workspace with samples, frequencies, dependencies and analysis. Workspaces stay on your device.',
  },
  {
    title: 'Protocollo Studio',
    route: '/protocollo',
    image: 'protocol.jpg',
    it: 'Trasferisci il mazzo da Adaptive o Intent. Studia le mani critiche, i marker, il recupero alla pescata e le linee compatibili. Il bridge locale abilita anche i duelli CPU EDOPro sperimentali.',
    en: 'Transfer your deck from Adaptive or Intent. Study critical hands, markers, next-draw recovery and compatible lines. The local bridge also enables experimental EDOPro CPU duels.',
  },
  {
    title: 'Replay CPU',
    route: '/protocollo/replay?cpu=1',
    image: null,
    it: 'Dai risultati dei duelli CPU, apri un singolo replay per verificare seed, esito e timeline osservata. L’analisi mostra solo informazioni visibili; non ricostruisce tutte le chain e non rivela la mano opposta.',
    en: 'Open a single CPU replay from the duel results to verify the seed, outcome and observed timeline. It shows visible information only, not every chain or the opponent’s hidden hand.',
  },
  {
    title: 'Catalogo & interfaccia / Catalog & interface',
    route: '/search',
    image: null,
    it: 'Ricerca con metadati MDPro4/YGORD, 32 categorie e 25 tipi e sottotipi. Nuovo logo, icone, header uniformi e temi nelle Impostazioni.',
    en: 'Search using MDPro4/YGORD metadata, 32 categories and 25 types and subtypes. New logo, icons, shared headers and themes in Settings.',
  },
] as const;

@Component({
  selector: 'app-release-notes',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog
    #modal
    class="modal release-modal"
    aria-labelledby="release-title"
    (close)="seen()"
  >
    <div class="modal-box release-box">
      <header class="release-head">
        <img src="/ygocc-mark.svg" alt="" width="48" height="48" />
        <div class="min-w-0 flex-1">
          <p class="release-kicker">YGO CARD CHECKER · {{ version }}</p>
          <h2 id="release-title">{{ it() ? 'Novità di questa versione' : 'What’s new' }}</h2>
        </div>
        <form method="dialog">
          <button
            type="submit"
            (click)="seen()"
            class="btn btn-ghost btn-circle btn-sm"
            [attr.aria-label]="it() ? 'Chiudi changelog' : 'Close changelog'"
          >
            &#215;
          </button>
        </form>
      </header>
      <div class="release-scroll">
        <p class="release-lead">
          {{
            it()
              ? 'Una nuova esperienza di deckbuilding: dalla carta chiave all’analisi e al replay, in un unico flusso.'
              : 'A new deckbuilding experience: from a key card to analysis and replay in one connected workflow.'
          }}
        </p>
        <div class="release-callout">
          <strong>{{
            it() ? 'Prova il flusso C5 in 3 passi' : 'Try the C5 workflow in 3 steps'
          }}</strong>
          <p>
            {{
              it()
                ? '1. Intent → Adaptive · C5. 2. Continua in Adaptive e apri Protocollo. 3. Con il bridge locale avvia un batch CPU e scegli un replay.'
                : '1. Intent → Adaptive · C5. 2. Continue in Adaptive and open Protocollo. 3. With the local bridge, run a CPU batch and choose a replay.'
            }}
          </p>
        </div>
        @for (section of notes; track section.title; let index = $index) {
          <article class="release-card">
            <div class="release-card-top">
              <span class="release-number">0{{ index + 1 }}</span>
              <h3>{{ section.title }}</h3>
            </div>
            <p>{{ it() ? section.it : section.en }}</p>
            @if (section.image) {
              <figure>
                <img
                  [src]="'/assets/changelog/' + section.image"
                  [alt]="(it() ? 'Anteprima: ' : 'Preview: ') + section.title"
                  loading="lazy"
                />
                <figcaption>
                  {{
                    section.image === 'adaptive-mago.jpg'
                      ? it()
                        ? 'Schermata reale · Mago Nero'
                        : 'Actual screenshot · Dark Magician'
                      : section.image === 'search.jpg'
                        ? it()
                          ? 'Schermata reale · famiglie Eyes nel formato HAT'
                          : 'Actual screenshot · Eyes families in HAT'
                        : it()
                          ? 'Schermata reale · esempio C5, seed 64'
                          : 'Actual screenshot · C5 example, seed 64'
                  }}
                </figcaption>
              </figure>
            }
            @if (section.route !== '/protocollo/replay?cpu=1') {
              <a
                [routerLink]="section.route"
                [queryParams]="section.image === 'adaptive-mago.jpg' ? { seed: 46986414 } : {}"
                (click)="close()"
                class="btn btn-xs btn-outline"
                >{{ it() ? 'Apri sezione' : 'Open section' }} &#8594;</a
              >
            }
          </article>
        }
        <p class="release-footnote">
          {{
            it()
              ? 'Le percentuali modellate non sono win rate da torneo. La CPU è sperimentale; senza bridge, le simulazioni di mano e il deckbuilding restano disponibili. Arena interattiva in evoluzione.'
              : 'Modeled percentages are not tournament win rates. CPU is experimental; opening simulations and deckbuilding work without the bridge. Interactive Arena is evolving.'
          }}
        </p>
      </div>
      <footer class="release-bottom">
        <span>{{
          it()
            ? 'Rileggi sempre da Impostazioni → Novità.'
            : 'Read again any time from Settings → What’s new.'
        }}</span>
        <form method="dialog">
          <button class="btn btn-primary" type="submit" (click)="seen()">
            {{ it() ? 'Inizia a esplorare' : 'Start exploring' }}
          </button>
        </form>
      </footer>
    </div>
  </dialog>`,
  styles: [
    `
      .release-box {
        width: min(740px, calc(100vw - 24px));
        max-width: none;
        max-height: calc(100dvh - 28px);
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 20px;
        overflow: hidden;
        background: var(--ygo-surface);
        border: 1px solid var(--ygo-edge);
        border-radius: 18px;
      }
      .release-head,
      .release-bottom,
      .release-card-top {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .release-head {
        padding-bottom: 12px;
        border-bottom: 1px solid var(--ygo-edge);
      }
      .release-kicker {
        font-size: 0.68rem;
        letter-spacing: 0.13em;
        color: var(--color-primary);
        font-weight: 750;
      }
      .release-head h2 {
        font-size: clamp(1.05rem, 3vw, 1.6rem);
        font-weight: 750;
        margin: 2px 0;
      }
      .release-head img {
        flex: none;
      }
      .release-scroll {
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        display: grid;
        gap: 12px;
        padding-right: 4px;
      }
      .release-lead,
      .release-card p,
      .release-callout p {
        font-size: 0.88rem;
        line-height: 1.55;
      }
      .release-callout,
      .release-card {
        background: var(--ygo-surface-strong);
        border: 1px solid var(--ygo-edge);
        border-radius: 12px;
        padding: 14px;
        display: grid;
        gap: 8px;
      }
      .release-callout {
        border-color: var(--ygo-selected-edge);
      }
      .release-card h3 {
        font-size: 1rem;
        font-weight: 750;
      }
      .release-number {
        color: var(--color-primary);
        font-weight: 800;
        font-size: 0.75rem;
      }
      .release-card figure {
        margin: 0;
      }
      .release-card img {
        width: 100%;
        height: auto;
        max-height: 280px;
        object-fit: contain;
        display: block;
        border: 1px solid var(--ygo-edge);
        border-radius: 8px;
        background: var(--ygo-surface);
      }
      figcaption,
      .release-footnote,
      .release-bottom span {
        font-size: 0.75rem;
        color: var(--ygo-muted);
        line-height: 1.45;
      }
      figcaption {
        margin-top: 5px;
      }
      .release-card a {
        justify-self: start;
      }
      .release-bottom {
        justify-content: space-between;
        border-top: 1px solid var(--ygo-edge);
        padding-top: 12px;
        flex-shrink: 0;
      }
      .release-bottom form {
        flex-shrink: 0;
      }
      @media (max-width: 500px) {
        .release-box {
          padding: 12px;
          gap: 10px;
        }
        .release-head {
          gap: 8px;
        }
        .release-head img {
          width: 36px;
          height: 36px;
        }
        .release-card,
        .release-callout {
          padding: 10px;
        }
        .release-bottom {
          align-items: flex-start;
          flex-direction: column;
          gap: 8px;
        }
        .release-bottom form,
        .release-bottom button {
          width: 100%;
        }
      }
    `,
  ],
})
export class ReleaseNotesComponent {
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(I18nService);
  private readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  protected readonly notes = sections;
  protected readonly version = RELEASE_ID;
  protected readonly it = () => this.i18n.lang() === 'it';
  constructor() {
    afterNextRender(() => {
      try {
        if (this.document.defaultView?.localStorage.getItem(SEEN_KEY) === RELEASE_ID) return;
      } catch {}
      this.open();
    });
  }
  open(): void {
    const dialog = this.modal().nativeElement;
    if (!dialog.open) dialog.showModal();
  }
  close(): void {
    const dialog = this.modal().nativeElement;
    if (dialog.open) {
      this.seen();
      dialog.close();
    }
  }
  protected seen(): void {
    try {
      this.document.defaultView?.localStorage.setItem(SEEN_KEY, RELEASE_ID);
    } catch {
      /* private mode */
    }
  }
}
