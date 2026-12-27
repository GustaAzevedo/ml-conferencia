import { DEFAULT_ISSUE_REASON, IssueReason } from './official-entry.model';

export type IssueCategory = 'DAMAGED_PRODUCT' | 'RECIPIENT_ABSENT' | 'WRONG_ADDRESS' | 'UNKNOWN';

// Resposta do backend: a fonte de verdade de uma conferência.
export interface SessionResponse {
  sessionId: string;
  status: 'OPEN' | 'FINALIZED';
  createdAt: string;
  finalizedAt: string | null;
  items: Array<{
    packageId: string;
    state: 'PENDING' | 'CONFIRMED' | 'MISSING';
    issueCategory: IssueCategory | null;
  }>;
  extras: string[];
}

export interface PackageRequest {
  packageId: string;
  issueCategory: IssueCategory;
}

const CATEGORY_BY_REASON: Record<IssueReason, IssueCategory> = {
  'produto-danificado': 'DAMAGED_PRODUCT',
  'destinatario-ausente': 'RECIPIENT_ABSENT',
  'endereco-incorreto': 'WRONG_ADDRESS',
  'nao-classificado': 'UNKNOWN'
};

export function toIssueCategory(reason: IssueReason): IssueCategory {
  return CATEGORY_BY_REASON[reason];
}

export function toIssueReason(category: IssueCategory | null): IssueReason {
  const found = Object.entries(CATEGORY_BY_REASON).find(([, value]) => value === category);
  return found ? (found[0] as IssueReason) : DEFAULT_ISSUE_REASON;
}
