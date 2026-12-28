import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, tap } from 'rxjs';

export type Role = 'MANAGER' | 'OPERATOR';

export interface Member {
  id: string;
  username: string;
  role: Role;
}

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);
  readonly me = signal<Member | null>(null);

  load() {
    return this.http.get<Member>('/api/me').pipe(tap((me) => this.me.set(me)));
  }

  signIn(username: string, password: string) {
    return this.http.post<Member>('/api/login', { username, password }).pipe(tap((me) => this.me.set(me)));
  }

  signOut() {
    return this.http.post('/api/logout', {}).pipe(tap(() => this.me.set(null)));
  }
}

/** The screens only hide what a role can't do. The API is what refuses it. */
export function only(...roles: Role[]): CanActivateFn {
  return () => {
    const router = inject(Router);
    return inject(Session).load().pipe(
      map((me) => roles.includes(me.role) || router.createUrlTree(['/'])),
      catchError((error: HttpErrorResponse) => of(router.createUrlTree(['/sign-in'], error.status === 401 ? {} : { queryParams: { offline: true } }))),
    );
  };
}
