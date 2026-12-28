import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { csrfReady } from './csrf';

describe('first change of a new visitor', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=; max-age=0';
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([csrfReady])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => (document.cookie = 'XSRF-TOKEN=; max-age=0'));

  it('gets the token first, even though nobody is signed in', () => {
    TestBed.inject(HttpClient).post('/api/appointments/a1/cancellation', {}).subscribe();

    http.expectNone('/api/appointments/a1/cancellation');
    document.cookie = 'XSRF-TOKEN=abc';
    http.expectOne('/api/session').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(http.expectOne('/api/appointments/a1/cancellation').request.headers.get('X-XSRF-TOKEN')).toBe('abc');
  });

  it('goes straight ahead when the token is already there', () => {
    document.cookie = 'XSRF-TOKEN=abc';
    TestBed.inject(HttpClient).post('/api/session', {}).subscribe();

    http.expectOne('/api/session');
    http.verify();
  });
});
