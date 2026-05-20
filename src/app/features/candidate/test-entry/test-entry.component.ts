import { Component, inject, signal, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { environment } from '../../../../environments/environment';
import { CandidateSessionService } from '../../../core/services/candidate-session.service';
import { CandidateStartResponse } from '../../../core/models/api-responses.model';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner.component';

@Component({
  selector: 'app-test-entry',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, MessageModule, LoadingSpinnerComponent],
  template: `
    <div class="entry-page">
      <div class="entry-card glass-card">
        <div class="entry-header">
          <div class="logo">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24"
                 fill="none" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <h1>ProctorAI</h1>
          <p class="subtitle">Online assessment platform</p>
        </div>

        @if (loading()) {
          <div class="loading-container">
            <app-loading-spinner message="Loading test information..." />
          </div>
        } @else if (error()) {
          <p-message severity="error" styleClass="w-full">
            <span>{{ error() }}</span>
          </p-message>
          <p class="error-hint">Please check the link you received and try again.</p>
        } @else if (testInfo()) {
          <div class="test-info-card surface-card">
            <h2>{{ testInfo()!.testTitle }}</h2>
            <div class="info-row">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                   fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
              <span>Duration: {{ testInfo()!.durationMinutes }} minutes</span>
            </div>
            <div class="info-row">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                   fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="23 7 16 12 23 17 23 7"/>
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
              </svg>
              <span>Camera required — webcam will be recorded</span>
            </div>
          </div>

          <form [formGroup]="form" (ngSubmit)="onContinue()" class="entry-form">
            <div class="field">
              <label for="candidate-name">Full Name</label>
              <input
                pInputText
                id="candidate-name"
                type="text"
                formControlName="candidateName"
                placeholder="Your full name"
                class="w-full" />
            </div>

            <div class="field">
              <label for="candidate-email">Email</label>
              <input
                pInputText
                id="candidate-email"
                type="email"
                formControlName="candidateEmail"
                placeholder="your@email.com"
                class="w-full" />
            </div>

            <p class="consent-text">
              By continuing, you agree to be recorded during the assessment.
            </p>

            <p-button
              type="submit"
              label="Continue to Equipment Check"
              icon="pi pi-arrow-right"
              iconPos="right"
              styleClass="w-full"
              [loading]="starting()"
              [disabled]="form.invalid || starting()" />
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .entry-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background:
        radial-gradient(ellipse at 20% 50%, rgba(108, 99, 255, 0.08) 0%, transparent 50%),
        radial-gradient(ellipse at 80% 20%, rgba(108, 99, 255, 0.05) 0%, transparent 50%),
        var(--color-bg);
      padding: 24px;
    }
    .entry-card {
      width: 100%;
      max-width: 480px;
      padding: 40px 32px;
    }
    .entry-header {
      text-align: center;
      margin-bottom: 28px;
    }
    .logo {
      display: flex;
      justify-content: center;
      margin-bottom: 12px;
    }
    .entry-header h1 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--color-text);
    }
    .subtitle {
      margin: 4px 0 0;
      color: var(--color-muted);
      font-size: 0.875rem;
    }
    .loading-container {
      padding: 24px 0;
    }
    .error-hint {
      text-align: center;
      color: var(--color-muted);
      font-size: 0.8125rem;
      margin-top: 8px;
    }
    .test-info-card {
      padding: 20px;
      margin-bottom: 24px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .test-info-card h2 {
      margin: 0;
      font-size: 1.125rem;
      font-weight: 600;
    }
    .info-row {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--color-muted);
      font-size: 0.8125rem;
    }
    .entry-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .field label {
      font-size: 0.8125rem;
      font-weight: 500;
      color: var(--color-muted);
    }
    .consent-text {
      font-size: 0.75rem;
      color: var(--color-muted);
      text-align: center;
      margin: 0;
    }
    .w-full { width: 100%; }
  `],
})
export class TestEntryComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly candidateSession = inject(CandidateSessionService);

  readonly loading = signal(true);
  readonly starting = signal(false);
  readonly error = signal('');
  readonly testInfo = signal<CandidateStartResponse | null>(null);

  private accessCode = '';

  readonly form = this.fb.nonNullable.group({
    candidateName: ['', [Validators.required]],
    candidateEmail: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    // Check for existing session (F5 recovery)
    if (this.candidateSession.hasSession) {
      const session = this.candidateSession.session()!;
      this.router.navigate(['/test', session.accessCode, 'check']);
      return;
    }

    this.accessCode = this.route.snapshot.paramMap.get('accessCode') || '';
    if (!this.accessCode) {
      this.loading.set(false);
      this.error.set('Invalid test link. No access code provided.');
      return;
    }

    this.loadTestInfo();
  }

  private loadTestInfo(): void {
    // Fetch test info by access code (public endpoint, no JWT)
    this.http.get<CandidateStartResponse>(
      `${environment.apiUrl}/tests/by-code/${this.accessCode}`,
    ).subscribe({
      next: (data) => {
        this.testInfo.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        if (err.status === 404) {
          this.error.set('Test not found. The access code may be invalid or the test has been closed.');
        } else {
          this.error.set('Failed to load test information. Please try again.');
        }
      },
    });
  }

  onContinue(): void {
    if (this.form.invalid || !this.testInfo()) return;
    this.starting.set(true);

    const { candidateName, candidateEmail } = this.form.getRawValue();
    const info = this.testInfo()!;

    // Start the attempt (public endpoint, no JWT)
    this.http.post<CandidateStartResponse>(
      `${environment.apiUrl}/attempts/start`,
      { accessCode: this.accessCode, candidateEmail, candidateName },
    ).subscribe({
      next: (response) => {
        // Store session for F5 recovery
        // contentSchema comes from the GET response (info), POST may not include it
        this.candidateSession.setSession({
          accessCode: this.accessCode,
          candidateEmail,
          candidateName,
          testId: response.testId,
          testTitle: response.testTitle,
          durationMinutes: response.durationMinutes,
          attemptId: response.attemptId,
          contentSchema: response.contentSchema ?? info.contentSchema,
        });

        this.starting.set(false);
        this.router.navigate(['/test', this.accessCode, 'check']);
      },
      error: (err) => {
        this.starting.set(false);
        this.error.set(err?.error?.message || 'Failed to start the test. Please try again.');
      },
    });
  }
}
