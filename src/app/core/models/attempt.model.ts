export type AttemptStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface Attempt {
  id: string;
  testId: string;
  candidateId: string;
  status: AttemptStatus;
  startedAt: string;  // ISO 8601
}

export interface AttemptSummary {
  attemptId: string;
  candidateId: string;
  candidateEmail: string;
  candidateName: string;
  testName: string;
  score: number | null;
  trustScore: number | null;
  status: AttemptStatus;
}
