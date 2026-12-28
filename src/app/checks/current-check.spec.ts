import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { language } from '../shared/language';
import { CurrentCheck } from './current-check';

const saved = {
  sessionId: 'c1', status: 'OPEN', createdAt: '2026-12-30T12:00:00Z', finalizedAt: null, extras: [],
  items: [{ packageId: '1001', state: 'PENDING', issueCategory: 'UNKNOWN' }, { packageId: '1002', state: 'PENDING', issueCategory: 'UNKNOWN' }],
};
const tick = () => new Promise((resolve) => setTimeout(resolve));

describe('current check', () => {
  let http: HttpTestingController;
  let current: CurrentCheck;
  const answer = async (result: string, status = 200) => {
    const request = http.expectOne('/api/sessions/c1/scans');
    request.flush(status === 200 ? { packageId: request.request.body.packageId, result, issueCategory: null, totals: {} } : { code: result }, { status, statusText: 'x' });
    await tick();
  };

  beforeEach(async () => {
    language.set('en');
    TestBed.configureTestingModule({ providers: [CurrentCheck, provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    current = TestBed.inject(CurrentCheck);
    const loading = current.load('c1');
    http.expectOne('/api/sessions/c1').flush(saved);
    await loading;
  });

  it('sends one code at a time, in the order they were scanned', async () => {
    void current.scan('1001');
    void current.scan('9999');
    await tick();

    expect(current.totals()).toEqual({ expected: 2, confirmed: 0, extras: 0 });
    await answer('CONFIRMED');
    expect(current.totals().confirmed).toBe(1);
    await answer('EXTRA');
    expect(current.totals()).toEqual({ expected: 2, confirmed: 1, extras: 1 });
    expect(current.entries().map((entry) => [entry.code, entry.result])).toEqual([['9999', 'EXTRA'], ['1001', 'CONFIRMED']]);
  });

  it('does not count a code that was not saved, and lets it be sent again', async () => {
    void current.scan('1001');
    await tick();
    await answer('x', 503);
    const failed = current.entries()[0]!;

    expect([failed.result, failed.problem]).toEqual(['FAILED', 'We could not reach the system. Check that it is running and try again.']);
    expect(current.remaining().length).toBe(2);
    void current.again(failed);
    await tick();
    await answer('CONFIRMED');
    expect(current.remaining().map((item) => item.packageId)).toEqual(['1002']);
  });

  it('a failure does not hold the next codes', async () => {
    void current.scan('1001');
    void current.scan('1002');
    await tick();
    await answer('x', 500);
    await answer('CONFIRMED');

    expect(current.totals().confirmed).toBe(1);
  });
});
