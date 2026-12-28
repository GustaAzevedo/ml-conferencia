import { HttpErrorResponse } from '@angular/common/http';
import { t } from './language';
import { Problem } from './texts';

export function problemCode(error: unknown): string {
  return error instanceof HttpErrorResponse ? (error.error?.code ?? '') : '';
}

export function problemText(error: unknown): string {
  const { problems, failures } = t();
  const known = problems[problemCode(error) as Problem];
  if (known) return known;
  if (error instanceof HttpErrorResponse) {
    if (error.status === 429) return failures.wait;
    if (error.status === 0 || error.status >= 502) return failures.offline;
    if (error.status === 401) return failures.session;
  }
  return failures.ours;
}
