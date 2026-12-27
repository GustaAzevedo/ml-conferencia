import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SessionResponse } from '../models/session.model';
import { ConferenceStore } from '../state/conference.store';
import { ConferenceSessionService, describeError } from './conference-session.service';

const KEY = 'mlconf.sessionId';
const tick = () => new Promise<void>((resolve) => setTimeout(resolve));

function session(changes: Partial<SessionResponse> = {}): SessionResponse {
  return {
    sessionId: 's1',
    status: 'OPEN',
    createdAt: '2026-01-18T10:00:00Z',
    finalizedAt: null,
    items: [
      { packageId: '1', state: 'PENDING', issueCategory: 'DAMAGED_PRODUCT' },
      { packageId: '2', state: 'PENDING', issueCategory: null }
    ],
    extras: [],
    ...changes
  };
}

describe('ConferenceSessionService', () => {
  let service: ConferenceSessionService;
  let store: ConferenceStore;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem(KEY);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ConferenceSessionService);
    store = TestBed.inject(ConferenceStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem(KEY);
  });

  it('cria a conferência, envia a lista sem repetidos e guarda o id', async () => {
    const started = service.start([
      { id: '1', issue: 'produto-danificado' },
      { id: '2', issue: 'nao-classificado' },
      { id: '1', issue: 'endereco-incorreto' }
    ]);
    http.expectOne('/api/sessions').flush(session({ items: [] }));
    await tick();
    const request = http.expectOne('/api/sessions/s1/import');
    expect(request.request.body).toEqual({
      packages: [
        { packageId: '1', issueCategory: 'DAMAGED_PRODUCT' },
        { packageId: '2', issueCategory: 'UNKNOWN' }
      ]
    });
    request.flush(session());

    expect(await started).toBe(1);
    expect(localStorage.getItem(KEY)).toBe('s1');
    expect(store.issueTotals()['produto-danificado']).toBe(1);
    expect(store.isOpen()).toBeTrue();
  });

  it('envia leituras rápidas em ordem, uma por vez, e reconhece repetidas', async () => {
    store.applySession(session());
    const outcomes = Promise.all([service.scan('2'), service.scan('9'), service.scan('2')]);
    await tick();
    http.expectOne('/api/sessions/s1/scans').flush(
      session({ items: [session().items[0], { packageId: '2', state: 'CONFIRMED', issueCategory: null }] })
    );
    await tick();
    http.expectOne('/api/sessions/s1/scans').flush(
      session({ items: [session().items[0], { packageId: '2', state: 'CONFIRMED', issueCategory: null }], extras: ['9'] })
    );

    expect(await outcomes).toEqual(['confirmed', 'extra', 'duplicate']);
    expect(store.totals()).toEqual({ ok: 1, missing: 1, extra: 1 });
    expect(store.scannedRows().map((row) => row.id)).toEqual(['2', '9']);
  });

  it('continua bipando depois de uma falha, sem contar o código perdido', async () => {
    store.applySession(session());
    const failed = service.scan('1');
    await tick();
    http.expectOne('/api/sessions/s1/scans').error(new ProgressEvent('error'));
    await expectAsync(failed).toBeRejected();
    expect(store.scannedRows()).toEqual([]);

    const retried = service.scan('1');
    await tick();
    http.expectOne('/api/sessions/s1/scans').flush(
      session({ items: [{ packageId: '1', state: 'CONFIRMED', issueCategory: null }] })
    );
    expect(await retried).toBe('confirmed');
  });

  it('desiste de uma leitura sem resposta e libera a próxima', async () => {
    jasmine.clock().install();
    try {
      store.applySession(session());
      const stuck = service.scan('1').catch(describeError);
      await Promise.resolve();
      const request = http.expectOne('/api/sessions/s1/scans');
      jasmine.clock().tick(10_001);
      expect(await stuck).toContain('o servidor não respondeu');
      expect(request.cancelled).toBeTrue();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('recupera a conferência ao recarregar a página', async () => {
    localStorage.setItem(KEY, 's1');
    const restored = service.restore();
    http.expectOne('/api/sessions/s1').flush(session({ status: 'FINALIZED', finalizedAt: '2026-01-18T11:00:00Z' }));
    await restored;

    expect(store.officialRows().length).toBe(2);
    expect(store.isOpen()).toBeFalse();
  });

  it('esquece uma conferência que não existe mais, mas não por falha de conexão', async () => {
    localStorage.setItem(KEY, 's1');
    let restored = service.restore();
    http.expectOne('/api/sessions/s1').error(new ProgressEvent('error'));
    await restored;
    expect(localStorage.getItem(KEY)).toBe('s1');
    expect(service.restoreError()).toContain('o servidor não respondeu');

    restored = service.restore();
    http.expectOne('/api/sessions/s1').flush(null, { status: 404, statusText: 'Not Found' });
    await restored;
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(service.restoreError()).toBeNull();
  });
});
