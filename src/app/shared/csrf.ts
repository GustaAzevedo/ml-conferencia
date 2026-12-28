import { HttpBackend, HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { DOCUMENT, inject } from '@angular/core';
import { catchError, of, switchMap } from 'rxjs';

const COOKIE = /(?:^|;\s*)XSRF-TOKEN=([^;]+)/;

/**
 * Angular sends the CSRF header only when the cookie already exists. Someone who opens a cancel link
 * or the sign-in page first doesn't have it yet, so this asks the API for one before the first change.
 */
export const csrfReady: HttpInterceptorFn = (request, next) => {
  const document = inject(DOCUMENT);
  const token = () => COOKIE.exec(document.cookie)?.[1];
  if (request.method === 'GET' || token()) return next(request);
  return new HttpClient(inject(HttpBackend)).get('/api/session').pipe(
    catchError(() => of(null)), // 401 is expected here. The cookie comes with it.
    switchMap(() => next(request.clone({ setHeaders: { 'X-XSRF-TOKEN': decodeURIComponent(token() ?? '') } }))),
  );
};
