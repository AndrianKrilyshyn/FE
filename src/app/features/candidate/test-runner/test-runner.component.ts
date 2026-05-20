import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { RadioButtonModule } from 'primeng/radiobutton';
import { CheckboxModule } from 'primeng/checkbox';
import { TextareaModule } from 'primeng/textarea';
import { CandidateSessionService } from '../../../core/services/candidate-session.service';
import { TestStateService } from '../../../core/services/test-state.service';
import { MediaCaptureService } from '../../../core/services/media-capture.service';
import { UploaderService } from '../../../core/services/uploader.service';
import { UploadStateService } from '../../../core/services/upload-state.service';
import { Question, ContentSchema } from '../../../core/models/test.model';
import { TimerComponent } from '../../../shared/components/timer.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner.component';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-test-runner',
  standalone: true,
  imports: [
    FormsModule, ButtonModule, RadioButtonModule, CheckboxModule, TextareaModule,
    TimerComponent, LoadingSpinnerComponent,
  ],
  template: `
    @if (isFinishing()) {
      <app-loading-spinner
        [overlay]="true"
        [message]="finishMessage()" />
    }

    @if (isComplete()) {
      <div class="complete-page">
        <div class="complete-card glass-card">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24"
               fill="none" stroke="var(--color-success)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          <h1>Assessment Complete!</h1>
          <p>Your answers have been submitted successfully. You may now close this window.</p>
        </div>
      </div>
    } @else if (contentSchema()) {
      <div class="test-runner-page">
        <!-- Top bar -->
        <header class="test-header">
          <div class="test-title">
            <h2>{{ testTitle() }}</h2>
            <span class="question-counter">
              Question {{ testState.currentQuestionIndex() + 1 }} of {{ questions().length }}
            </span>
          </div>
          <app-timer [remainingMs]="testState.remainingTimeMs()" />
        </header>

        <!-- Progress bar -->
        <div class="progress-track">
          <div class="progress-fill" [style.width.%]="progressPercent()"></div>
        </div>

        <!-- Question area -->
        @if (currentQuestion(); as q) {
          <div class="question-card glass-card">
            <p class="question-text">{{ q.text }}</p>

            @switch (q.type) {
              @case ('single_choice') {
                <div class="options-list">
                  @for (opt of q.options; track opt.id) {
                    <label class="option-item" [class.selected]="selectedAnswer() === opt.id">
                      <p-radioButton
                        [name]="q.id"
                        [value]="opt.id"
                        [ngModel]="selectedAnswer()"
                        (ngModelChange)="onSingleChoice(q.id, $event)" />
                      <span class="option-text">{{ opt.text }}</span>
                    </label>
                  }
                </div>
              }
              @case ('multi_choice') {
                <div class="options-list">
                  @for (opt of q.options; track opt.id) {
                    <label class="option-item" [class.selected]="isOptionSelected(opt.id)">
                      <p-checkbox
                        [value]="opt.id"
                        [ngModel]="selectedMultiAnswers()"
                        (ngModelChange)="onMultiChoice(q.id, $event)" />
                      <span class="option-text">{{ opt.text }}</span>
                    </label>
                  }
                </div>
              }
              @case ('text') {
                <textarea
                  pTextarea
                  rows="5"
                  placeholder="Type your answer here..."
                  class="text-answer"
                  [ngModel]="textAnswer()"
                  (ngModelChange)="onTextAnswer(q.id, $event)">
                </textarea>
              }
            }
          </div>
        }

        <!-- Navigation -->
        <div class="test-nav">
          <p-button
            label="Previous"
            severity="secondary"
            [outlined]="true"
            [disabled]="testState.currentQuestionIndex() === 0"
            (onClick)="prevQuestion()" />

          @if (isLastQuestion()) {
            <p-button
              label="Finish"
              severity="danger"
              (onClick)="finishExam()" />
          } @else {
            <p-button
              label="Next"
              (onClick)="nextQuestion()" />
          }
        </div>

        <!-- Question dots -->
        <div class="question-dots">
          @for (q of questions(); track q.id; let i = $index) {
            <button
              class="dot"
              [class.active]="i === testState.currentQuestionIndex()"
              [class.answered]="isQuestionAnswered(q.id)"
              (click)="testState.goToQuestion(i)"
              [attr.aria-label]="'Go to question ' + (i + 1)">
              {{ i + 1 }}
            </button>
          }
        </div>
      </div>
    } @else {
      <app-loading-spinner [overlay]="true" message="Loading assessment..." />
    }
  `,
  styles: [`
    .test-runner-page {
      max-width: 800px;
      margin: 0 auto;
      padding: 24px;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .test-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .test-title h2 {
      margin: 0;
      font-size: 1.125rem;
      font-weight: 600;
    }
    .question-counter {
      font-size: 0.8125rem;
      color: var(--color-muted);
    }
    .progress-track {
      width: 100%;
      height: 4px;
      background: var(--color-border);
      border-radius: 2px;
      margin-bottom: 32px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      background: var(--color-primary);
      border-radius: 2px;
      transition: width 300ms ease;
    }
    .question-card {
      padding: 32px;
      margin-bottom: 24px;
      flex: 1;
    }
    .question-text {
      font-size: 1.125rem;
      font-weight: 500;
      margin: 0 0 24px;
      line-height: 1.6;
    }
    .options-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .option-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 18px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-border);
      background: var(--color-surface);
      cursor: pointer;
      transition: var(--transition-default);
    }
    .option-item:hover {
      border-color: var(--color-primary);
      background: var(--color-surface-hover);
    }
    .option-item.selected {
      border-color: var(--color-primary);
      background: var(--color-primary-muted);
    }
    .option-text {
      font-size: 0.9375rem;
    }
    .text-answer {
      width: 100%;
      background: var(--color-surface) !important;
      border: 1px solid var(--color-border) !important;
      color: var(--color-text) !important;
      border-radius: var(--radius-sm) !important;
      font-family: var(--font-sans);
      font-size: 0.9375rem;
      resize: vertical;
    }
    .test-nav {
      display: flex;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .question-dots {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
    }
    .dot {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid var(--color-border);
      background: var(--color-surface);
      color: var(--color-muted);
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      transition: var(--transition-default);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .dot:hover { border-color: var(--color-primary); }
    .dot.active {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: white;
    }
    .dot.answered:not(.active) {
      background: var(--color-primary-muted);
      border-color: var(--color-primary);
      color: var(--color-primary);
    }
    .complete-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .complete-card {
      text-align: center;
      padding: 48px 40px;
      max-width: 450px;
    }
    .complete-card h1 {
      margin: 20px 0 8px;
      font-size: 1.5rem;
    }
    .complete-card p {
      color: var(--color-muted);
      margin-bottom: 0;
    }
  `],
})
export class TestRunnerComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly testState = inject(TestStateService);
  private readonly mediaCapture = inject(MediaCaptureService);
  private readonly uploader = inject(UploaderService);
  private readonly uploadState = inject(UploadStateService);
  private readonly candidateSession = inject(CandidateSessionService);
  private readonly http = inject(HttpClient);

  readonly contentSchema = signal<ContentSchema | null>(null);
  readonly testTitle = signal('');
  readonly isFinishing = signal(false);
  readonly isComplete = signal(false);
  readonly finishMessage = signal('Finalizing your submission...');

  readonly questions = computed<Question[]>(() => this.contentSchema()?.questions ?? []);

  readonly currentQuestion = computed<Question | null>(() => {
    const qs = this.questions();
    const idx = this.testState.currentQuestionIndex();
    return qs[idx] ?? null;
  });

  readonly selectedAnswer = computed<string>(() => {
    const q = this.currentQuestion();
    if (!q) return '';
    const ans = this.testState.answers()[q.id];
    return typeof ans === 'string' ? ans : '';
  });

  readonly selectedMultiAnswers = computed<string[]>(() => {
    const q = this.currentQuestion();
    if (!q) return [];
    const ans = this.testState.answers()[q.id];
    return Array.isArray(ans) ? ans : [];
  });

  readonly textAnswer = computed<string>(() => {
    const q = this.currentQuestion();
    if (!q) return '';
    const ans = this.testState.answers()[q.id];
    return typeof ans === 'string' ? ans : '';
  });

  readonly progressPercent = computed(() => {
    const total = this.questions().length;
    if (total === 0) return 0;
    return ((this.testState.currentQuestionIndex() + 1) / total) * 100;
  });

  readonly isLastQuestion = computed(() => {
    return this.testState.currentQuestionIndex() === this.questions().length - 1;
  });

  private timeUpCheckInterval: ReturnType<typeof setInterval> | null = null;

  async ngOnInit(): Promise<void> {
    const session = this.candidateSession.session();
    const accessCode = this.route.parent?.snapshot.paramMap.get('accessCode') || '';

    if (!session) {
      this.router.navigate(['/test', accessCode]);
      return;
    }

    // Load content schema from session (saved during test-entry step)
    this.testTitle.set(session.testTitle);
    if (session.contentSchema?.questions?.length) {
      this.contentSchema.set(session.contentSchema);
    } else {
      // Fallback: fetch contentSchema from backend if session doesn't have it
      await this.fetchContentSchema(session.testId);
    }

    // Try F5 recovery first
    const restored = this.testState.restoreFromStorage();

    if (restored && this.testState.attemptId()) {
      // Resume recording after F5
      await this.resumeRecording();
    } else {
      // Fresh start — session already has attemptId from TestEntry
      this.testState.initNewTest(session.attemptId, session.testId, session.durationMinutes);

      // Initialize uploader and start recording
      await this.uploader.init(session.attemptId);
      try {
        if (!this.mediaCapture.stream()) {
          await this.mediaCapture.requestCamera();
        }
        this.mediaCapture.startRecording(session.attemptId);
      } catch (err) {
        console.error('[TestRunner] Failed to start camera:', err);
      }
    }

    // Monitor timer for auto-finish
    this.timeUpCheckInterval = setInterval(() => {
      if (this.testState.isTimeUp() && !this.isFinishing() && !this.isComplete()) {
        this.finishExam();
      }
    }, 1000);
  }

  private async resumeRecording(): Promise<void> {
    const attemptId = this.testState.attemptId()!;
    await this.uploader.init(attemptId);
    try {
      await this.mediaCapture.requestCamera();
      this.mediaCapture.startRecording(attemptId);
    } catch (err) {
      console.error('[TestRunner] Failed to resume camera:', err);
    }
  }

  /** Fallback: fetch contentSchema if not available in session */
  private fetchContentSchema(testId: string): Promise<void> {
    return new Promise<void>((resolve) => {
      this.http.get<any>(`${environment.apiUrl}/tests/${testId}`).subscribe({
        next: (test: any) => {
          if (test?.contentSchema) {
            this.contentSchema.set(test.contentSchema);
          }
          resolve();
        },
        error: () => resolve(),
      });
    });
  }

  onSingleChoice(questionId: string, optionId: string): void {
    this.testState.setAnswer(questionId, optionId);
  }

  onMultiChoice(questionId: string, selectedIds: string[]): void {
    this.testState.setAnswer(questionId, selectedIds);
  }

  onTextAnswer(questionId: string, text: string): void {
    this.testState.setAnswer(questionId, text);
  }

  nextQuestion(): void {
    const idx = this.testState.currentQuestionIndex();
    if (idx < this.questions().length - 1) {
      this.testState.goToQuestion(idx + 1);
    }
  }

  prevQuestion(): void {
    const idx = this.testState.currentQuestionIndex();
    if (idx > 0) {
      this.testState.goToQuestion(idx - 1);
    }
  }

  isOptionSelected(optionId: string): boolean {
    return this.selectedMultiAnswers().includes(optionId);
  }

  isQuestionAnswered(questionId: string): boolean {
    const ans = this.testState.answers()[questionId];
    if (ans == null) return false;
    if (typeof ans === 'string') return ans.length > 0;
    if (Array.isArray(ans)) return ans.length > 0;
    return false;
  }

  async finishExam(): Promise<void> {
    if (this.isFinishing() || this.isComplete()) return;
    this.isFinishing.set(true);
    this.finishMessage.set('Stopping recording...');

    await this.mediaCapture.stopRecording();

    const updateMsg = setInterval(() => {
      const pending = this.uploadState.pendingCount();
      const inFlight = this.uploadState.inFlightCount();
      if (pending > 0 || inFlight > 0) {
        this.finishMessage.set(`Uploading video... (${inFlight} in progress)`);
      } else {
        this.finishMessage.set('Submitting answers...');
      }
    }, 500);

    await this.uploader.waitForAllUploads();
    clearInterval(updateMsg);
    this.finishMessage.set('Submitting answers...');

    const attemptId = this.testState.attemptId()!;
    this.testState.finishAttempt(attemptId).subscribe({
      next: () => {
        this.mediaCapture.releaseCamera();
        this.testState.clearStorage();
        this.candidateSession.clearSession();
        this.isFinishing.set(false);
        this.isComplete.set(true);
      },
      error: (err) => {
        console.error('[TEST-RUNNER] Failed to submit attempt', err);
        this.isFinishing.set(false);
        this.isComplete.set(true);
      },
    });
  }

  ngOnDestroy(): void {
    if (this.timeUpCheckInterval) {
      clearInterval(this.timeUpCheckInterval);
    }
  }
}
