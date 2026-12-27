import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { CategoryService } from '../services/category.service';
import {
  ISSUE_REASON_LABELS,
  IssueReason,
  OfficialEntry
} from '../models/official-entry.model';
import { SessionResponse, toIssueReason } from '../models/session.model';

export interface ConferenceState {
  officialList: OfficialEntry[];
  scannedList: string[];
  sessionId: string | null;
  finalizedAt: string | null;
}

const EMPTY_STATE: ConferenceState = { officialList: [], scannedList: [], sessionId: null, finalizedAt: null };

@Injectable({ providedIn: 'root' })
export class ConferenceStore {
  private readonly categoryService = inject(CategoryService);
  private readonly _state = signal<ConferenceState>(EMPTY_STATE);
  readonly state: Signal<ConferenceState> = this._state;

  // Derived totals help dashboards and cards consume aggregate information without repeating logic.
  readonly totals = computed(() => {
    const { officialList, scannedList } = this._state();
    const officialSet = new Set(officialList.map((entry) => entry.id));
    const scannedSet = new Set(scannedList);

    let ok = 0;
    let missing = 0;
    let extra = 0;

    // Official IDs that were scanned are OK, otherwise missing.
    officialList.forEach((entry) => {
      const id = entry.id;
      const isScanned = scannedSet.has(id);
      const category = this.categoryService.classify(isScanned, true);
      if (category === 'OK') ok += 1;
      if (category === 'MISSING') missing += 1;
    });

    // Anything scanned that was not expected is treated as extra.
    scannedSet.forEach((id) => {
      if (!officialSet.has(id)) {
        extra += 1;
      }
    });

    return { ok, missing, extra };
  });

  // Tabular projection of the official list is used by the import preview table.
  readonly officialRows = computed(() => {
    const scannedSet = new Set(this._state().scannedList);
    return this._state().officialList.map((entry, index) => ({
      ordem: index + 1,
      id: entry.id,
      motivo: ISSUE_REASON_LABELS[entry.issue],
      estado: scannedSet.has(entry.id) ? 'OK' : 'MISSING'
    }));
  });

  // Tabular projection of scanned data supports diagnostics in the scanner view.
  readonly scannedRows = computed(() =>
    this._state().scannedList.map((id, index) => ({ ordem: index + 1, id }))
  );

  constructor() {}

  readonly issueTotals = computed(() => {
    const totals: Record<IssueReason, number> = {
      'produto-danificado': 0,
      'destinatario-ausente': 0,
      'endereco-incorreto': 0,
      'nao-classificado': 0
    };
    this._state().officialList.forEach((entry) => {
      totals[entry.issue] += 1;
    });
    return totals;
  });

  readonly isOpen = computed(() => this._state().sessionId !== null && this._state().finalizedAt === null);

  // Substitui o estado pelo que o backend salvou, mantendo a ordem em que os códigos foram bipados.
  applySession(session: SessionResponse) {
    const saved = [
      ...session.items.filter((item) => item.state === 'CONFIRMED').map((item) => item.packageId),
      ...session.extras
    ];
    const savedSet = new Set(saved);
    const known = this._state().scannedList.filter((id) => savedSet.has(id));
    const knownSet = new Set(known);

    this._state.set({
      sessionId: session.sessionId,
      finalizedAt: session.finalizedAt,
      officialList: session.items.map((item) => ({ id: item.packageId, issue: toIssueReason(item.issueCategory) })),
      scannedList: [...known, ...saved.filter((id) => !knownSet.has(id))]
    });
  }

  // Sobrescreve a lista oficial com os IDs importados.
  setOfficial(list: OfficialEntry[]) {
    this._state.set({ ...this._state(), officialList: list });
  }

  // Adiciona um novo ID escaneado quando ainda não existe.
  addScanned(id: string): boolean {
    const current = this._state().scannedList;
    if (current.includes(id)) {
      return false;
    }

    this._state.set({ ...this._state(), scannedList: [...current, id] });
    return true;
  }

  // Utilitário para testes e UI limparem as listas ao reiniciar a conferência.
  reset() {
    this._state.set(EMPTY_STATE);
  }
}
