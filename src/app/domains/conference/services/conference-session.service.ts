import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { TimeoutError, firstValueFrom } from 'rxjs';
import { OfficialEntry } from '../models/official-entry.model';
import { toIssueCategory } from '../models/session.model';
import { ConferenceStore } from '../state/conference.store';
import { ConferenceApiService } from './conference-api.service';

export type ScanOutcome = 'confirmed' | 'extra' | 'duplicate';

const STORAGE_KEY = 'mlconf.sessionId';

/** Mantém o store igual ao que está salvo no backend. */
@Injectable({ providedIn: 'root' })
export class ConferenceSessionService {
  private readonly api = inject(ConferenceApiService);
  private readonly store = inject(ConferenceStore);
  // As leituras são enviadas uma por vez, na ordem em que foram bipadas.
  private queue: Promise<unknown> = Promise.resolve();

  readonly restoreError = signal<string | null>(null);

  /** Reabre a última conferência deste navegador. */
  async restore(): Promise<void> {
    const sessionId = localStorage.getItem(STORAGE_KEY);
    if (!sessionId) {
      return;
    }

    this.restoreError.set(null);
    try {
      this.store.applySession(await firstValueFrom(this.api.get(sessionId)));
    } catch (error) {
      if (error instanceof HttpErrorResponse && (error.status === 404 || error.status === 400)) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      this.restoreError.set(`Não foi possível carregar a conferência salva: ${describeError(error)}`);
    }
  }

  /** Inicia uma conferência com a lista. Retorna quantos IDs repetidos foram ignorados. */
  async start(entries: OfficialEntry[]): Promise<number> {
    const seen = new Set<string>();
    const unique = entries.filter(({ id }) => !seen.has(id) && seen.add(id));
    const { sessionId } = await firstValueFrom(this.api.create());
    const session = await firstValueFrom(
      this.api.importPackages(
        sessionId,
        unique.map(({ id, issue }) => ({ packageId: id, issueCategory: toIssueCategory(issue) }))
      )
    );

    this.store.reset();
    this.store.applySession(session);
    this.restoreError.set(null);
    localStorage.setItem(STORAGE_KEY, sessionId);
    return entries.length - unique.length;
  }

  scan(code: string): Promise<ScanOutcome> {
    return this.enqueue(async () => {
      if (this.store.state().scannedList.includes(code)) {
        return 'duplicate';
      }
      const session = await firstValueFrom(this.api.scan(this.requireSessionId(), code));
      this.store.applySession(session);
      return session.extras.includes(code) ? 'extra' : 'confirmed';
    });
  }

  finalize(): Promise<void> {
    return this.enqueue(async () => {
      this.store.applySession(await firstValueFrom(this.api.finalize(this.requireSessionId())));
    });
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = this.queue.then(task);
    this.queue = result.catch(() => undefined);
    return result;
  }

  private requireSessionId(): string {
    const sessionId = this.store.state().sessionId;
    if (!sessionId) {
      throw new Error('Importe a lista oficial antes de bipar.');
    }
    return sessionId;
  }
}

const NO_RESPONSE = 'o servidor não respondeu. Confira se o sistema está ligado e tente de novo.';

/** Traduz a falha para uma frase que o operador entende. */
export function describeError(error: unknown): string {
  if (error instanceof TimeoutError) {
    return NO_RESPONSE;
  }
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : 'erro inesperado.';
  }
  switch (error.status) {
    case 0:
    case 502:
    case 503:
    case 504:
      return NO_RESPONSE;
    case 400:
    case 413:
      return 'os dados não foram aceitos. A lista pode ter até 10.000 pacotes, com códigos de até 80 caracteres.';
    case 404:
      return 'esta conferência não existe mais. Importe a lista de novo.';
    case 409:
      return 'esta conferência já foi finalizada ou mudou em outra aba. Atualize a página.';
    default:
      return 'erro no servidor. Tente de novo.';
  }
}
