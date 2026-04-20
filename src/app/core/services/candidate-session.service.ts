import { Injectable, signal } from '@angular/core';

/**
 * Holds candidate session data (email, name, test info) across
 * the entry → equipment check → test runner flow.
 * Persists to sessionStorage for F5 recovery.
 */

const SESSION_KEY = 'candidate-session';

export interface CandidateSessionData {
  accessCode: string;
  candidateEmail: string;
  candidateName: string;
  testId: string;
  testTitle: string;
  durationMinutes: number;
  attemptId: string | null;
}

@Injectable({ providedIn: 'root' })
export class CandidateSessionService {
  private readonly _data = signal<CandidateSessionData | null>(this.loadFromStorage());

  readonly data = this._data.asReadonly();

  /** Initialize session after candidate enters email on entry page */
  init(data: Omit<CandidateSessionData, 'attemptId'>): void {
    const session: CandidateSessionData = { ...data, attemptId: null };
    this._data.set(session);
    this.persist();
  }

  /** Set attemptId after POST /attempts/start */
  setAttemptId(attemptId: string): void {
    const current = this._data();
    if (!current) return;
    this._data.set({ ...current, attemptId });
    this.persist();
  }

  /** Get current session or throw */
  get(): CandidateSessionData {
    const d = this._data();
    if (!d) throw new Error('No candidate session. Navigate to /test/:accessCode first.');
    return d;
  }

  /** Check if a session exists (for F5 recovery) */
  hasSession(): boolean {
    return this._data() !== null;
  }

  /** Clear session after test completion */
  clear(): void {
    this._data.set(null);
    sessionStorage.removeItem(SESSION_KEY);
  }

  private persist(): void {
    const d = this._data();
    if (d) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(d));
    }
  }

  private loadFromStorage(): CandidateSessionData | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
