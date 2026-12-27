import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';
import { PackageRequest, SessionResponse } from '../models/session.model';

// Caminho relativo: o nginx (ou o proxy do ng serve) encaminha /api para o backend.
const BASE_URL = '/api/sessions';
// Bipar de novo é seguro: o backend ignora repetidos.
const SCAN_TIMEOUT_MS = 10_000;

@Injectable({ providedIn: 'root' })
export class ConferenceApiService {
  private readonly http = inject(HttpClient);

  create(): Observable<SessionResponse> {
    return this.http.post<SessionResponse>(BASE_URL, null);
  }

  get(sessionId: string): Observable<SessionResponse> {
    return this.http.get<SessionResponse>(`${BASE_URL}/${sessionId}`);
  }

  importPackages(sessionId: string, packages: PackageRequest[]): Observable<SessionResponse> {
    return this.http.post<SessionResponse>(`${BASE_URL}/${sessionId}/import`, { packages });
  }

  scan(sessionId: string, packageId: string): Observable<SessionResponse> {
    return this.http
      .post<SessionResponse>(`${BASE_URL}/${sessionId}/scans`, { packageId })
      .pipe(timeout(SCAN_TIMEOUT_MS));
  }

  finalize(sessionId: string): Observable<SessionResponse> {
    return this.http.post<SessionResponse>(`${BASE_URL}/${sessionId}/finalize`, null);
  }
}
