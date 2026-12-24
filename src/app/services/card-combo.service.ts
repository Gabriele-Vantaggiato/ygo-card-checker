import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import {
  ComboEntry,
  ComboLine,
  ComboPartner,
  ComboPartnerRecord,
  ComboResult,
  ComboScriptInfo,
} from '../models/card-combo.model';
import {
  CardKnowledgeEntry,
  CardKnowledgeIndex,
  CardKnowledgeRelated,
} from '../models/card-knowledge.model';
import { EffectScript } from '../models/effect-script.model';
import { YgoCard } from '../models/ygo-card.model';
import { BanlistStatus, YgoFormat } from '../models/ygo-format.model';
import { scoreForCompletion } from '../utils/completion-prompt.utils';
import { CardLegalityFacade } from './card-legality.facade';
import { SynergyRetrievalService } from './synergy-retrieval.service';
import { DeckStrategyStore } from '../features/decklist/stores/deck-strategy.store';
import { toDisplayTags } from '../utils/knowledge-display.utils';
import { SYNERGY_REASON_KEYS } from '../utils/knowledge-constants';
import { CardKnowledgeIndexService } from './card-knowledge-index.service';
import { EffectScriptService } from './effect-script.service';

const MAX_STRATEGY_SYNERGIES = 48;

const PARTNER_REASON_KEYS: Record<ComboPartnerRecord['role'], string> = {
  satisfies_requirement: 'combo.reason.satisfiesRequirement',
  puts_on_field: 'combo.reason.putsOnField',
  summon_target: 'combo.reason.summonTarget',
  tribute_fodder: 'combo.reason.tributeFodder',
  summon_support: 'combo.reason.summonSupport',
  enabled_card: 'combo.reason.enabledCard',
};

@Injectable({ providedIn: 'root' })
export class CardComboService {
  private readonly indexService = inject(CardKnowledgeIndexService);
  private readonly cardLegality = inject(CardLegalityFacade);
  private readonly synergyRetrieval = inject(SynergyRetrievalService);
  private readonly strategy = inject(DeckStrategyStore);
  private readonly effectScripts = inject(EffectScriptService);

  findCombos$(card: YgoCard, format: YgoFormat): Observable<ComboResult> {
    return combineLatest([
      this.indexService.combos$,
      this.strategy.ragResult$,
      this.indexService.related$,
      this.effectScripts.ensureLoaded$(),
    ]).pipe(
      switchMap(([index, rag, knowledgeIndex]) => {
        if (!index && !knowledgeIndex) {
          return of(this.attachScript(card, this.emptyResult()));
        }
        const comboEntry = index?.entries[String(card.id)];
        const knowledgeEntry = knowledgeIndex?.entries[String(card.id)];
        if (!comboEntry && !knowledgeEntry) {
          return of(this.attachScript(card, { ...this.emptyResult(), available: true }));
        }
        return this.filterEntry$(
          card,
          comboEntry ?? this.emptyComboEntry(),
          knowledgeIndex,
          format,
          rag.profile,
        ).pipe(map((result) => this.attachScript(card, result)));
      }),
    );
  }

  private filterEntry$(
    card: YgoCard,
    entry: ComboEntry,
    knowledgeIndex: CardKnowledgeIndex | null,
    format: YgoFormat,
    profile: Parameters<typeof scoreForCompletion>[2],
  ): Observable<ComboResult> {
    const entries = knowledgeIndex?.entries ?? {};
    const engine = knowledgeIndex ? this.indexService.engineFor(knowledgeIndex) : null;
    const script = this.effectScripts.getScript(card.id);
    const candidates = engine?.candidates(card.id, script) ?? [];
    const scriptLines: ComboLine[] = candidates
      .filter((hit) => (hit.action.qty ?? 1) === 1)
      .map((hit) => {
        const target = engine!.catalog.get(hit.targetId)!;
        return {
          status: 'candidate',
          id: `script:${card.id}:${hit.stepId}:${hit.action.op}:${hit.targetId}`,
          steps: [
            {
              role: 'source',
              cardId: card.id,
              name: card.name,
              reasonKey: 'combo.step.source',
              imageSmall: card.card_images?.[0]?.image_url_small ?? '',
            },
            {
              role: 'target',
              cardId: target.id,
              name: target.name,
              reasonKey: 'combo.reason.scriptTarget',
              reasonParams: { name: target.name, when: hit.stepId },
              imageSmall: target.imageSmall,
            },
          ],
        };
      });
    const partners = [...entry.enablers, ...entry.targets];
    const comboIds = new Set(partners.map((partner) => partner.id));
    const excludeIds = new Set<number>([card.id, ...comboIds]);

    return this.synergyRetrieval.retrieve$(card.id, profile, excludeIds, { limit: 96 }).pipe(
      switchMap((synergyCandidates) => {
        const allStubs = [
          card,
          ...candidates.map((hit) =>
            this.relatedToYgoCard({
              ...engine!.catalog.get(hit.targetId)!,
              relation: 'search_target',
              score: hit.score,
            }),
          ),
          ...entry.lines
            .flatMap((line) => line.steps)
            .map((step) => {
              const member = engine?.catalog.get(step.cardId);
              return this.toYgoCard({
                id: step.cardId,
                name: step.name,
                imageSmall: step.imageSmall,
                role: 'summon_target',
                score: 1,
                tcgDate: member?.tcgDate,
                banTcg: member?.banTcg,
              });
            }),
          ...partners.map((partner) => this.toYgoCard(partner)),
          ...synergyCandidates.map((related) => this.relatedToYgoCard(related)),
        ];

        if (allStubs.length === 0) {
          return of(this.toResult(entry, [], [], [], []));
        }

        return this.cardLegality.evaluateMany$(allStubs, format).pipe(
          map((legality) => {
            const playable = new Set(
              [...legality.entries()]
                .filter(
                  ([, verdict]) => verdict.verdict === 'legal' || verdict.verdict === 'restricted',
                )
                .map(([id]) => id),
            );

            const enablers = entry.enablers
              .filter((item) => playable.has(item.id))
              .map((item) => this.toPartner(item, entries, profile))
              .sort((a, b) => b.score - a.score);
            const targets = entry.targets
              .filter((item) => playable.has(item.id))
              .map((item) => this.toPartner(item, entries, profile))
              .sort((a, b) => b.score - a.score);
            const playableIds = new Set([...enablers, ...targets].map((item) => item.id));

            const synergies = synergyCandidates
              .filter((item) => playable.has(item.id) && !playableIds.has(item.id))
              .map((item) => this.toSynergyPartner(item, card.name, entries, profile))
              .sort((a, b) => b.score - a.score)
              .slice(0, MAX_STRATEGY_SYNERGIES);

            // Validate the complete line. Never remove a required step to make it look playable.
            const lines = [...entry.lines, ...scriptLines]
              .filter(
                (line) =>
                  line.steps.length > 1 && line.steps.every((step) => playable.has(step.cardId)),
              )
              .filter((line) => line.steps.some((step) => step.role === 'target'))
              .sort(
                (a, b) => this.lineScore(b, profile, entries) - this.lineScore(a, profile, entries),
              );

            const uniqueLines = [
              ...new Map(
                lines.map((line) => [
                  line.steps.map((step) => `${step.role}:${step.cardId}`).join('|'),
                  line,
                ]),
              ).values(),
            ];
            const result = this.toResult(
              entry,
              enablers,
              targets,
              synergies,
              uniqueLines.slice(0, 8).map((line) => ({ ...line, status: 'candidate' })),
            );
            return result;
          }),
        );
      }),
    );
  }

  private attachScript(card: YgoCard, result: ComboResult): ComboResult {
    const script = this.effectScripts.getScript(card.id);
    if (!script) {
      return result;
    }

    const scriptInfo = this.toScriptInfo(script);

    const roleEffects = script.roles.map((role) => ({
      kind: `script_role:${role}`,
      payload: { role },
    }));

    return {
      ...result,
      available: true,
      effects: [...roleEffects, ...result.effects],
      lines: result.lines,
      script: scriptInfo,
    };
  }

  private toScriptInfo(script: EffectScript): ComboScriptInfo {
    return {
      cardId: script.cardId,
      name: script.name,
      roles: [...script.roles],
      source: script.source,
      confidence: script.confidence,
      luaSource: script.luaSource,
      steps: script.steps.map((step) => ({
        id: step.id,
        when: step.when,
        summary: step.actions
          .map((action) => [action.op, action.filter, action.note].filter(Boolean).join(' · '))
          .join('; '),
      })),
    };
  }

  private toSynergyPartner(
    related: CardKnowledgeRelated,
    sourceName: string,
    entries: Record<string, CardKnowledgeEntry>,
    profile: Parameters<typeof scoreForCompletion>[2],
  ): ComboPartner {
    const reasonKey =
      related.relation === 'mechanic_synergy'
        ? SYNERGY_REASON_KEYS['mechanic_synergy']
        : (SYNERGY_REASON_KEYS[related.relation] ?? 'knowledge.reason.related');

    const suggestion = {
      cardId: related.id,
      name: related.name,
      relation: related.relation,
      score: related.score,
      archetype: related.archetype,
      imageSmall: related.imageSmall,
      reasonKey,
    };
    const strategyScore = scoreForCompletion(
      suggestion,
      entries[String(related.id)],
      profile,
      'main',
    );

    return {
      id: related.id,
      name: related.name,
      role: 'summon_support',
      score: strategyScore,
      tcgDate: related.tcgDate,
      banTcg: related.banTcg,
      imageSmall: related.imageSmall,
      reasonKey,
      reasonParams: this.synergyReasonParams(related, sourceName),
    };
  }

  private synergyReasonParams(
    related: CardKnowledgeRelated,
    sourceName: string,
  ): Record<string, string> {
    if (related.relation === 'series' && related.archetype) {
      return { series: related.archetype };
    }
    if (related.relation === 'mentions_card') {
      return { name: sourceName };
    }
    if (related.relation === 'mechanic_synergy' && related.mechanicTrigger) {
      return { trigger: related.mechanicTrigger.replace(/_/g, ' ') };
    }
    if (related.relation === 'matchup') {
      return { matchup: 'meta' };
    }
    return { name: related.name };
  }

  private relatedToYgoCard(related: CardKnowledgeRelated): YgoCard {
    const banTcg = related.banTcg as BanlistStatus | null | undefined;
    return {
      id: related.id,
      name: related.name,
      type: 'Monster',
      desc: '',
      card_images: [
        {
          id: related.id,
          image_url: related.imageSmall.replace('cards_small', 'cards'),
          image_url_small: related.imageSmall,
        },
      ],
      banlist_info: banTcg ? { ban_tcg: banTcg } : undefined,
      misc_info: related.tcgDate ? [{ tcg_date: related.tcgDate }] : undefined,
    };
  }

  private emptyComboEntry(): ComboEntry {
    return {
      requirements: [],
      payoffs: [],
      enablers: [],
      targets: [],
      lines: [],
    };
  }

  private lineScore(
    line: ComboResult['lines'][number],
    profile: Parameters<typeof scoreForCompletion>[2],
    entries: Record<string, import('../models/card-knowledge.model').CardKnowledgeEntry>,
  ): number {
    return line.steps.reduce((sum, step) => {
      if (step.role === 'source') {
        return sum;
      }
      const suggestion = {
        cardId: step.cardId,
        name: step.name,
        relation: 'engine',
        score: 1,
        archetype: null,
        imageSmall: step.imageSmall,
        reasonKey: 'combo.reason.summonTarget',
      };
      return sum + scoreForCompletion(suggestion, entries[String(step.cardId)], profile, 'main');
    }, 0);
  }

  private toResult(
    entry: ComboEntry,
    enablers: ComboPartner[],
    targets: ComboPartner[],
    synergies: ComboPartner[],
    lines: ComboResult['lines'],
  ): ComboResult {
    const tags = entry.tags ?? [];
    const effects = (entry.effects ?? []) as ComboResult['effects'];
    return {
      tags,
      displayTags: toDisplayTags(tags),
      effects,
      requirements: entry.requirements,
      payoffs: entry.payoffs,
      enablers,
      targets,
      synergies,
      lines,
      available: true,
    };
  }

  private toPartner(
    partner: ComboPartnerRecord,
    entries: Record<string, import('../models/card-knowledge.model').CardKnowledgeEntry>,
    profile: Parameters<typeof scoreForCompletion>[2],
  ): ComboPartner {
    const suggestion = {
      cardId: partner.id,
      name: partner.name,
      relation: 'engine',
      score: partner.score,
      archetype: null,
      imageSmall: partner.imageSmall,
      reasonKey: PARTNER_REASON_KEYS[partner.role],
    };
    const strategyScore = scoreForCompletion(
      suggestion,
      entries[String(partner.id)],
      profile,
      'main',
    );

    return {
      id: partner.id,
      name: partner.name,
      role: partner.role,
      score: strategyScore,
      tcgDate: partner.tcgDate,
      banTcg: partner.banTcg,
      imageSmall: partner.imageSmall,
      reasonKey: PARTNER_REASON_KEYS[partner.role],
      reasonParams: { name: partner.name },
    };
  }

  private toYgoCard(partner: ComboPartnerRecord): YgoCard {
    const banTcg = partner.banTcg as BanlistStatus | null | undefined;
    return {
      id: partner.id,
      name: partner.name,
      type: 'Monster',
      desc: '',
      card_images: [
        {
          id: partner.id,
          image_url: partner.imageSmall.replace('cards_small', 'cards'),
          image_url_small: partner.imageSmall,
        },
      ],
      banlist_info: banTcg ? { ban_tcg: banTcg } : undefined,
      misc_info: partner.tcgDate ? [{ tcg_date: partner.tcgDate }] : undefined,
    };
  }

  private emptyResult(): ComboResult {
    return {
      tags: [],
      displayTags: [],
      effects: [],
      requirements: [],
      payoffs: [],
      enablers: [],
      targets: [],
      synergies: [],
      lines: [],
      available: false,
    };
  }
}
