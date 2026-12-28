import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { problemText } from '../shared/problem';
import { Check, Checks, Reason, Totals } from './checks';

export interface Entry {
  id: number;
  code: string;
  result: 'SENDING' | 'CONFIRMED' | 'REPEATED' | 'EXTRA' | 'FAILED';
  reason: Reason | null;
  problem: string;
}

/**
 * The check on screen. Codes go to the API one at a time, in the order they were scanned,
 * and the screen only calls a package checked after the API saved it.
 */
@Injectable()
export class CurrentCheck {
  private readonly api = inject(Checks);
  private readonly saved = signal<Check | null>(null);
  private queue: Promise<unknown> = Promise.resolve();
  private count = 0;

  /** Newest first. */
  readonly entries = signal<Entry[]>([]);
  readonly check = this.saved.asReadonly();
  readonly remaining = computed(() => this.saved()?.items.filter((item) => item.state !== 'CONFIRMED') ?? []);
  readonly totals = computed<Totals>(() => {
    const check = this.saved();
    return { expected: check?.items.length ?? 0, confirmed: (check?.items.length ?? 0) - this.remaining().length, extras: check?.extras.length ?? 0 };
  });

  async load(id: string) {
    this.saved.set(await firstValueFrom(this.api.get(id)));
  }

  /** Ends when the API has answered. Never fails: the entry says what happened. */
  scan(code: string): Promise<Entry> {
    const id = ++this.count;
    this.entries.update((entries) => [{ id, code, result: 'SENDING' as const, reason: null, problem: '' }, ...entries].slice(0, 200));
    return this.send(id, code);
  }

  again(entry: Entry): Promise<Entry> {
    this.change(entry.id, { result: 'SENDING', problem: '' });
    return this.send(entry.id, entry.code);
  }

  async finish() {
    await this.queue;
    this.saved.set(await firstValueFrom(this.api.finish(this.saved()!.sessionId)));
  }

  private send(id: number, code: string): Promise<Entry> {
    const sent = this.queue.then(async () => {
      try {
        const { result, issueCategory } = await firstValueFrom(this.api.scan(this.saved()!.sessionId, code));
        this.saved.update((check) => check && ({
          ...check,
          items: result === 'EXTRA' ? check.items : check.items.map((item) => (item.packageId === code ? { ...item, state: 'CONFIRMED' as const } : item)),
          extras: result === 'EXTRA' && !check.extras.includes(code) ? [...check.extras, code] : check.extras,
        }));
        return this.change(id, { result, reason: issueCategory });
      } catch (error) {
        return this.change(id, { result: 'FAILED', problem: problemText(error) });
      }
    });
    this.queue = sent;
    return sent;
  }

  private change(id: number, change: Partial<Entry>): Entry {
    this.entries.update((entries) => entries.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)));
    return this.entries().find((entry) => entry.id === id)!;
  }
}
