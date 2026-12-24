import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay, timeout } from 'rxjs';
import {
  NativeMetadataIndex,
  LocalEffectLabels,
  isLocalEffectLabels,
} from '../models/native-metadata.model';
import { duelBridgeUrl } from '../core/duel-lab/bridge-endpoint';
@Injectable({ providedIn: 'root' })
export class NativeMetadataService {
  private http = inject(HttpClient);
  private load: Observable<NativeMetadataIndex | null> | null = null;
  load$(): Observable<NativeMetadataIndex | null> {
    this.load ??= this.http
      .get<NativeMetadataIndex>('/assets/data/card-knowledge/native-metadata.json')
      .pipe(
        map((x) => (x.version === 1 && x.entries && x.dictionary ? x : null)),
        catchError(() => of(null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.load;
  }
  labels$(id: number, lang: 'it' | 'en'): Observable<LocalEffectLabels | null> {
    if (!Number.isSafeInteger(id) || id <= 0) return of(null);
    return this.http
      .get<unknown>(duelBridgeUrl() + '/card-metadata', { params: { id: String(id), lang } })
      .pipe(
        timeout(2500),
        map((x) => (isLocalEffectLabels(x, id) ? x : null)),
        catchError(() => of(null)),
      );
  }
}
