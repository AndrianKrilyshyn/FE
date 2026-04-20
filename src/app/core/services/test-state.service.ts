import { Injectable, signal, computed, inject, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AnswersPayload } from '../models/api-responses.model';
import { Attempt } from '../models/attempt.model';

interface PersistedTestState {
  attemptId: string;
  testId: string;
  currentQuestionIndex: number;
  answers: AnswersPayload;
  remainingTimeMs: number;
  savedAt: number; // timestamp when state was saved
}

const STORAGE_KEY = 'test-state';

@Injectable({ providedIn: 'root' })
export class TestStateService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private timerInterval: ReturnType<typeof setInterval> | null = null;

  readonly attemptId = signal<string | null>(null);
  readonly testId = signal<string | null>(null);
  readonly currentQuestionIndex = signal(0);
  readonly answers = signal<AnswersPayload>({});
  readonly remainingTimeMs = signal(0);
  readonly isTimerRunning = signal(false);

  /** True when time has expired */
  readonly isTimeUp = computed(() => this.remainingTimeMs() <= 0 && this.isTimerRunning());

  /** Formatted MM:SS */
  readonly formattedTime = computed(() => {
    const ms = Math.max(0, this.remainingTimeMs());
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  });

  /** Whether timer is in danger zone (< 60s) */
  readonly isDangerZone = computed(() => this.remainingTimeMs() > 0 && this.remainingTimeMs() < 60_000);

  /** Start a new test attempt via backend */
  startAttempt(testId: string) {
    return this.http.post<Attempt>(`${environment.apiUrl}/attempts/start`, { testId });
  }

  /** Finish the attempt — sends answers to backend */
  finishAttempt(attemptId: string) {
    return this.http.post(
      `${environment.apiUrl}/attempts/${attemptId}/finish`,
      { answersJson: JSON.stringify(this.answers()) },
    );
  }

  /** Initialize state for a new test */
  initNewTest(attemptId: string, testId: string, durationMinutes: number): void {
    this.attemptId.set(attemptId);
    this.testId.set(testId);
    this.currentQuestionIndex.set(0);
    this.answers.set({});
    this.remainingTimeMs.set(durationMinutes * 60_000);
    this.saveToStorage();
    this.startTimer();
  }

  /** Try to restore state from localStorage (F5 recovery) */
  restoreFromStorage(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;

      const state: PersistedTestState = JSON.parse(raw);

      // Adjust remaining time by how long the page was closed
      const elapsed = Date.now() - state.savedAt;
      const adjustedTime = state.remainingTimeMs - elapsed;

      if (adjustedTime <= 0) {
        // Time expired while page was closed — no point restoring
        this.clearStorage();
        return false;
      }

      this.attemptId.set(state.attemptId);
      this.testId.set(state.testId);
      this.currentQuestionIndex.set(state.currentQuestionIndex);
      this.answers.set(state.answers);
      this.remainingTimeMs.set(adjustedTime);
      this.startTimer();
      return true;
    } catch {
      this.clearStorage();
      return false;
    }
  }

  /** Update answer for a specific question */
  setAnswer(questionId: string, value: string | string[]): void {
    this.answers.update(prev => ({ ...prev, [questionId]: value }));
    this.saveToStorage();
  }

  /** Navigate to question */
  goToQuestion(index: number): void {
    this.currentQuestionIndex.set(index);
    this.saveToStorage();
  }

  /** Persist current state to localStorage */
  saveToStorage(): void {
    const state: PersistedTestState = {
      attemptId: this.attemptId()!,
      testId: this.testId()!,
      currentQuestionIndex: this.currentQuestionIndex(),
      answers: this.answers(),
      remainingTimeMs: this.remainingTimeMs(),
      savedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  /** Clear persisted state */
  clearStorage(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.stopTimer();
    this.attemptId.set(null);
    this.testId.set(null);
    this.currentQuestionIndex.set(0);
    this.answers.set({});
    this.remainingTimeMs.set(0);
    this.isTimerRunning.set(false);
  }

  private startTimer(): void {
    this.stopTimer();
    this.isTimerRunning.set(true);

    this.timerInterval = setInterval(() => {
      this.remainingTimeMs.update(ms => {
        const next = ms - 1000;
        if (next <= 0) {
          this.stopTimer();
          return 0;
        }
        return next;
      });
      // Save periodically (every tick) so F5 recovery is accurate
      this.saveToStorage();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }
}
