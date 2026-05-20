import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ButtonModule, InputTextModule, PasswordModule, MessageModule],
  template: `
    <div class="auth-page">
      <div class="auth-card glass-card">
        <div class="auth-header">
          <div class="logo">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24"
                 fill="none" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <h1>Create Account</h1>
          <p class="subtitle">Set up your examiner account</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
          @if (errorMsg()) {
            <p-message severity="error" [text]="errorMsg()" styleClass="w-full" />
          }

          <div class="field">
            <label for="reg-name">Full Name</label>
            <input
              pInputText
              id="reg-name"
              type="text"
              formControlName="fullName"
              placeholder="John Doe"
              class="w-full" />
          </div>

          <div class="field">
            <label for="reg-email">Email</label>
            <input
              pInputText
              id="reg-email"
              type="email"
              formControlName="email"
              placeholder="your@email.com"
              class="w-full" />
          </div>

          <div class="field">
            <label for="reg-password">Password</label>
            <p-password
              id="reg-password"
              formControlName="password"
              placeholder="Minimum 6 characters"
              [toggleMask]="true"
              [feedback]="true"
              styleClass="w-full"
              inputStyleClass="w-full" />
          </div>

          <p-button
            type="submit"
            label="Create Account"
            styleClass="w-full"
            [loading]="loading()"
            [disabled]="form.invalid || loading()" />
        </form>

        <p class="auth-footer">
          Already have an account?
          <a routerLink="/auth/login">Sign in</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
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
    .auth-card {
      width: 100%;
      max-width: 420px;
      padding: 40px 32px;
    }
    .auth-header {
      text-align: center;
      margin-bottom: 32px;
    }
    .logo {
      display: flex;
      justify-content: center;
      margin-bottom: 12px;
    }
    .auth-header h1 {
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
    .auth-form {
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
    .auth-footer {
      text-align: center;
      margin-top: 24px;
      font-size: 0.8125rem;
      color: var(--color-muted);
    }
    .w-full { width: 100%; }
  `],
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(false);
  readonly errorMsg = signal('');

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMsg.set('');

    const val = this.form.getRawValue();
    this.auth.register({
      fullName: val.fullName,
      email: val.email,
      password: val.password,
      role: 'EXAMINER',  // Only examiners register
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.auth.navigateToDashboard();
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.message || 'Registration failed. Try again.');
      },
    });
  }
}
