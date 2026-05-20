import { Injectable, signal } from '@angular/core';

const SESSION_KEY = 'candidate-session';

export interface CandidateSessionData {
  accessCode: string;
  candidateEmail: string;
  candidateName: string;
  testId: string;
  testTitle: string;
  durationMinutes: number;
  attemptId: string;
  contentSchema: import('../../core/models/test.model').ContentSchema;
}

/**
 * Holds candidate identity and test info between components.
 * Persists to sessionStorage for F5 recovery.
 * No JWT involved — candidates are identified by email + attemptId.
 */
@Injectable({ providedIn: 'root' })
export class CandidateSessionService {
  readonly session = signal<CandidateSessionData | null>(this.restoreFromStorage());

  /** Whether a valid session exists */
  get hasSession(): boolean {
    return !!this.session();
  }

  /** Store session data from the test entry flow */
  setSession(data: CandidateSessionData): void {
    this.session.set(data);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  }

  /** Update attemptId after POST /attempts/start */
  setAttemptId(attemptId: string): void {
    const current = this.session();
    if (current) {
      const updated = { ...current, attemptId };
      this.session.set(updated);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(updated));
    }
  }

  /** Clear session on test completion */
  clearSession(): void {
    this.session.set(null);
    sessionStorage.removeItem(SESSION_KEY);
  }

  private restoreFromStorage(): CandidateSessionData | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
