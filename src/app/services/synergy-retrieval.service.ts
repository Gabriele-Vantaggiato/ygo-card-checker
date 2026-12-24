import { EffectScriptService } from './effect-script.service';
import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, map, of } from 'rxjs';
import { effectPartnersCompatible } from '../utils/effect-partner-compatibility';
import { catchError } from 'rxjs/operators';
import { CardKnowledgeIndex, CardKnowledgeRelated } from '../models/card-knowledge.model';
import { CompletionScoringProfile } from '../utils/completion-prompt.utils';
import { DatasetSynergyOptions, retrieveDatasetSynergies } from '../utils/synergy-retrieval.utils';
import { mergeRelatedById } from '../utils/mechanic-synergy.utils';
import { CardKnowledgeIndexService } from './card-knowledge-index.service';
import { CompletionRagService } from './completion-rag.service';

@Injectable({ providedIn: 'root' })
export class SynergyRetrievalService {
  private readonly scripts = inject(EffectScriptService);
  private readonly indexService = inject(CardKnowledgeIndexService);
  private readonly completionRag = inject(CompletionRagService);

  retrieve$(
    sourceId: number,
    profile: CompletionScoringProfile,
    excludeIds: ReadonlySet<number>,
    options?: DatasetSynergyOptions,
  ): Observable<CardKnowledgeRelated[]> {
    return combineLatest([this.indexService.related$, this.scripts.ensureStudyLoaded$()]).pipe(
      map(([index, scripts]) => {
        if (!index) {
          return [];
        }
        const sourceEntry = index.entries[String(sourceId)];
        if (!sourceEntry) {
          return [];
        }

        const accepts = (id: number) =>
          !excludeIds.has(id) &&
          id !== sourceId &&
          (!options?.acceptCandidate || options.acceptCandidate(id)) &&
          effectPartnersCompatible(
            sourceEntry,
            index.entries[String(id)],
            scripts.scripts[String(sourceId)],
            scripts.scripts[String(id)],
          );
        const roster = this.indexService.rosterFor(index);
        const tagDf = this.indexService.tagDfFor(index);
        const tagIndex = this.indexService.tagIndexFor(index);
        const dataset = retrieveDatasetSynergies(
          sourceId,
          sourceEntry,
          index,
          profile,
          excludeIds,
          roster,
          {
            ...options,
            acceptCandidate: accepts,
            minScore: options?.minScore ?? 0.48,
            tagDf,
            tagIndex,
          },
        );

        const matchup = this.completionRag
          .toMatchupSuggestions(index, profile, excludeIds)
          .map((item) => ({
            id: item.cardId,
            name: item.name,
            relation: 'matchup',
            score: item.score * (profile.cardIdBoosts[item.cardId] ?? 1.2),
            archetype: item.archetype,
            tcgDate: null,
            banTcg: null,
            imageSmall: item.imageSmall,
          }));

        const engine = this.indexService.engineFor(index);
        const structured: CardKnowledgeRelated[] = engine
          .candidates(sourceId, scripts.scripts[String(sourceId)])
          .filter((hit) => !excludeIds.has(hit.targetId))
          .map((hit) => ({
            ...engine.catalog.get(hit.targetId)!,
            relation: 'search_target',
            score: hit.score + 1,
          }));
        const families: CardKnowledgeRelated[] = engine
          .familyPartners(sourceId)
          .filter((id) => !excludeIds.has(id))
          .map((id) => ({ ...engine.catalog.get(id)!, relation: 'archetype', score: 1.05 }));
        const precomputed = (sourceEntry.related ?? []).map((item) => ({
          ...item,
          // Keep curated GY/engine partners competitive vs noisy full-dataset hits.
          score:
            item.score *
            (item.relation === 'gy_synergy' ? 2.4 : item.relation === 'engine' ? 1.15 : 1.05),
        }));

        return mergeRelatedById(dataset, [...precomputed, ...matchup, ...families, ...structured])
          .filter(
            (item) =>
              !excludeIds.has(item.id) &&
              (options?.isPlayable?.(item.id) ?? true) &&
              accepts(item.id),
          )
          .sort((a, b) => b.score - a.score || a.id - b.id)
          .slice(0, options?.limit ?? 64);
      }),
      catchError(() => of([])),
    );
  }
}
