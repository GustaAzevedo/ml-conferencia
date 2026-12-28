import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { timeout } from 'rxjs';

export type Reason = 'DAMAGED_PRODUCT' | 'RECIPIENT_ABSENT' | 'WRONG_ADDRESS' | 'UNKNOWN';
export const REASONS: Reason[] = ['DAMAGED_PRODUCT', 'RECIPIENT_ABSENT', 'WRONG_ADDRESS', 'UNKNOWN'];

export interface Totals {
  expected: number;
  confirmed: number;
  extras: number;
}

export interface Summary {
  sessionId: string;
  status: 'OPEN' | 'FINALIZED';
  createdAt: string;
  finalizedAt: string | null;
  totals: Totals;
}

export interface Item {
  packageId: string;
  state: 'PENDING' | 'CONFIRMED' | 'MISSING';
  issueCategory: Reason | null;
}

export interface Check {
  sessionId: string;
  status: 'OPEN' | 'FINALIZED';
  createdAt: string;
  finalizedAt: string | null;
  items: Item[];
  extras: string[];
}

export interface Scan {
  packageId: string;
  result: 'CONFIRMED' | 'REPEATED' | 'EXTRA';
  issueCategory: Reason | null;
  totals: Totals;
}

export type Expected = Pick<Item, 'packageId'> & { issueCategory: Reason };

@Injectable({ providedIn: 'root' })
export class Checks {
  private readonly http = inject(HttpClient);

  list() {
    return this.http.get<Summary[]>('/api/sessions');
  }

  get(id: string) {
    return this.http.get<Check>(`/api/sessions/${encodeURIComponent(id)}`);
  }

  create() {
    return this.http.post<Check>('/api/sessions', null);
  }

  import(id: string, packages: Expected[]) {
    return this.http.post<Check>(`/api/sessions/${id}/import`, { packages });
  }

  /** Sending the same code again is safe: the API answers that it is repeated. */
  scan(id: string, packageId: string) {
    return this.http.post<Scan>(`/api/sessions/${encodeURIComponent(id)}/scans`, { packageId }).pipe(timeout(10_000));
  }

  finish(id: string) {
    return this.http.post<Check>(`/api/sessions/${encodeURIComponent(id)}/finalize`, null);
  }
}
