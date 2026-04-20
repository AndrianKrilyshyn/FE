import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { environment } from '../../../../environments/environment';
import { Test } from '../../../core/models/test.model';
import { CandidateSessionService } from '../../../core/services/candidate-session.service';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner.component';

@Component({
  selector: 'app-test-entry',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, MessageModule, LoadingSpinnerComponent],
  template: `
    @if (loadingTest()) {
      <app-loading-spinner [overlay]="true" message="Looking up your test..." />
    } @else if (testNotFound()) {
      <div class="entry-page">
        <div class="entry-card glass-card">
          <div class="entry-header">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"
                 fill="none" stroke="var(--color-danger)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="15" y1="9" x2="9" y2="15"/>
              <line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            <h1>Test Not Found</h1>
            <p class="subtitle">
              The access code <strong>{{ accessCode }}</strong> doesn't match any active test.
              Please check the link or code you received.
            </p>
          </div>
        </div>
      </div>
    } @else {
      <div class="entry-page">
        <div class="entry-card glass-card">
          <div class="entry-header">
            <div class="logo">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24"
                   fill="none" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <h1>{{ test()?.title }}</h1>
            <div class="test-info">
              <span class="info-badge badge">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                     fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                {{ test()?.durationMinutes }} minutes
              </span>
            </div>
            <p class="subtitle">Enter your details to begin the proctored assessment</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="entry-form">
            @if (errorMsg()) {
              <p-message severity="error" [text]="errorMsg()" styleClass="w-full" />
            }

            <div class="field">
              <label for="candidate-name">Full Name</label>
              <input
                pInputText
                id="candidate-name"
                type="text"
                formControlName="name"
                placeholder="John Doe"
                class="w-full" />
            </div>

            <div class="field">
              <label for="candidate-email">Email</label>
              <input
                pInputText
                id="candidate-email"
                type="email"
                formControlName="email"
                placeholder="your@email.com"
                class="w-full" />
              <span class="field-hint">Used to identify your results. No registration required.</span>
            </div>

            <p-button
              type="submit"
              label="Continue to Equipment Check"
              icon="pi pi-arrow-right"
              iconPos="right"
              styleClass="w-full"
              [loading]="loading()"
              [disabled]="form.invalid || loading()" />
          </form>

          <p class="entry-footer">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            Your session will be proctored via webcam
          </p>
        </div>
      </div>
    }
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
      max-width: 460px;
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
      margin: 0 0 12px;
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--color-text);
    }
    .test-info {
      display: flex;
      justify-content: center;
      margin-bottom: 12px;
    }
    .info-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--color-primary-muted);
      color: var(--color-primary);
    }
    .subtitle {
      margin: 0;
      color: var(--color-muted);
      font-size: 0.875rem;
    }
    .entry-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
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
    .field-hint {
      font-size: 0.75rem;
      color: var(--color-muted);
      opacity: 0.7;
    }
    .entry-footer {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 24px;
      font-size: 0.75rem;
      color: var(--color-muted);
    }
    .w-full { width: 100%; }
  `],
})
export class TestEntryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly session = inject(CandidateSessionService);

  readonly test = signal<Test | null>(null);
  readonly loadingTest = signal(true);
  readonly testNotFound = signal(false);
  readonly loading = signal(false);
  readonly errorMsg = signal('');

  accessCode = '';

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.accessCode = this.route.parent?.snapshot.params['accessCode'] || this.route.snapshot.params['accessCode'] || '';

    if (!this.accessCode) {
      this.loadingTest.set(false);
      this.testNotFound.set(true);
      return;
    }

    // Fetch test info by access code
    this.http.get<Test>(`${environment.apiUrl}/tests/by-code/${this.accessCode}`).subscribe({
      next: (test) => {
        this.test.set(test);
        this.loadingTest.set(false);
      },
      error: () => {
        this.loadingTest.set(false);
        this.testNotFound.set(true);
      },
    });
  }

  onSubmit(): void {
    if (this.form.invalid || !this.test()) return;
    this.loading.set(true);
    this.errorMsg.set('');

    const { name, email } = this.form.getRawValue();
    const t = this.test()!;

    // Save to session for next steps
    this.session.init({
      accessCode: this.accessCode,
      candidateEmail: email,
      candidateName: name,
      testId: t.id,
      testTitle: t.title,
      durationMinutes: t.durationMinutes,
    });

    this.loading.set(false);
    this.router.navigate(['check'], { relativeTo: this.route.parent ?? this.route });
  }
}
