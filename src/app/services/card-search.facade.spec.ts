import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CardSearchFacade } from './card-search.facade';
import { CardSearchIndexService, SearchIndexEntry } from './card-search-index.service';
import { CardKnowledgeIndexService } from './card-knowledge-index.service';
import { NativeMetadataService } from './native-metadata.service';
import { CardLegalityFacade } from './card-legality.facade';
import { YgoApiService } from './ygo-api.service';
import { YgoCard } from '../models/ygo-card.model';
import { SearchDictionary } from '../models/search-dictionary.model';
const entries: SearchIndexEntry[] = [
  {
    id: 1,
    name: 'Alpha',
    type: 'Effect Monster',
    race: 'Fiend',
    attribute: 'DARK',
    level: 4,
    atk: 1800,
    def: 500,
    archetype: 'Family',
    desc: 'Send a card to GY.',
    tags: [],
  },
  {
    id: 2,
    name: 'Beta',
    type: 'Fusion Monster',
    race: 'Warrior',
    attribute: 'LIGHT',
    level: 6,
    atk: 2400,
    def: 1500,
    archetype: 'Family',
    desc: 'Draw one.',
    tags: [],
  },
  {
    id: 3,
    name: 'Gamma',
    type: 'Spell Card',
    race: 'Normal',
    attribute: null,
    level: null,
    atk: null,
    def: null,
    archetype: null,
    desc: 'Send to Graveyard.',
    tags: [],
  },
];
const dictionary: SearchDictionary = {
  version: 1,
  source: 'test',
  sets: {},
  italian: { 1: 'Alfa italiana' },
};
const makeCard = (id: number): YgoCard => ({
  id,
  name: entries.find((e) => e.id === id)!.name,
  type: 'Effect Monster',
  desc: 'live',
  card_images: [],
});
describe('CardSearchFacade', () => {
  let facade: CardSearchFacade;
  let api: jasmine.SpyObj<YgoApiService>;
  beforeEach(() => {
    api = jasmine.createSpyObj('YgoApiService', ['getCardsByIds$', 'searchCards$', 'getCardById$']);
    api.getCardsByIds$.and.callFake((ids) => of([...ids].reverse().map(makeCard)));
    api.searchCards$.and.returnValue(of([]));
    api.getCardById$.and.returnValue(of(null));
    const index = {
      loadIndex$: () => of(entries),
      loadDictionary$: () => of(dictionary),
      loadRoster$: () => of({ 1: { tcgDate: '2005-01-01' } }),
      filterIndex: CardSearchIndexService.prototype.filterIndex,
      sortIdsWithin: CardSearchIndexService.prototype.sortIdsWithin,
    };
    TestBed.configureTestingModule({
      providers: [
        CardSearchFacade,
        { provide: CardSearchIndexService, useValue: index },
        { provide: YgoApiService, useValue: api },
        {
          provide: CardKnowledgeIndexService,
          useValue: {
            formatLegality$: of({
              playable: { 1: ['hat'], 2: ['hat'], 3: ['tcg'] },
              maxCopies: { 1: { hat: 3 }, 2: { hat: 3 } },
            }),
          },
        },
        { provide: NativeMetadataService, useValue: { load$: () => of(null) } },
        { provide: CardLegalityFacade, useValue: { evaluateMany$: () => of(new Map()) } },
      ],
    });
    facade = TestBed.inject(CardSearchFacade);
  });
  it('browses complete format and pages in stable order', () => {
    let result: any;
    facade.browseFormat$('hat', 'en', 1, 1).subscribe((p) => (result = p));
    expect(result.cards.map((c: YgoCard) => c.id)).toEqual([2]);
    expect(result.totalRows).toBe(2);
  });
  it('searches Italian aliases and exact IDs without remote name API', () => {
    let result: any;
    facade.searchByName$('Alfa italiana', {}, 'it', 50, 0).subscribe((p) => (result = p));
    expect(result.cards.map((c: YgoCard) => c.id)).toEqual([1]);
    expect(api.searchCards$).not.toHaveBeenCalled();
  });
  it('combines local effect and current format legality', () => {
    let result: any;
    facade
      .searchCombined$('graveyard', { legalOnly: 'yes' }, 'en', 50, 0, 'hat')
      .subscribe((p) => (result = p));
    expect(result.cards.map((c: YgoCard) => c.id)).toEqual([1]);
  });
  it('orders before pagination and restores order after remote hydration', () => {
    let result: any;
    facade
      .searchCombined$('', { archetype: 'Family', sort: 'atk' }, 'en', 50, 0)
      .subscribe((p) => (result = p));
    expect(result.cards.map((c: YgoCard) => c.id)).toEqual([2, 1]);
  });
  it('returns local records for API failure, with verified Italian name and release date', () => {
    api.getCardsByIds$.and.returnValue(of([]));
    let result: any;
    facade.searchCombined$('1', {}, 'it', 50, 0).subscribe((p) => (result = p));
    expect(result.cards[0].name).toBe('Alfa italiana');
    expect(result.cards[0].local_catalog).toBeTrue();
    expect(result.cards[0].misc_info[0].tcg_date).toBe('2005-01-01');
  });
  it('resolves detail from the local catalog when remote data unavailable', () => {
    let result: YgoCard | null = null;
    facade.detail$(1, 'it').subscribe((c) => (result = c));
    expect((result as YgoCard | null)?.name).toBe('Alfa italiana');
  });
});
