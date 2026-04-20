import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  template: `
    <div class="spinner-overlay" [class.fullscreen]="overlay()">
      <div class="spinner-container">
        <div class="spinner"></div>
        @if (message()) {
          <p class="spinner-message">{{ message() }}</p>
        }
      </div>
    </div>
  `,
  styles: [`
    .spinner-overlay {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px;
    }
    .spinner-overlay.fullscreen {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: rgba(15, 17, 23, 0.85);
      backdrop-filter: blur(4px);
      padding: 0;
    }
    .spinner-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }
    .spinner {
      width: 48px;
      height: 48px;
      border: 3px solid var(--color-border);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    .spinner-message {
      color: var(--color-muted);
      font-size: 0.875rem;
      margin: 0;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `],
})
export class LoadingSpinnerComponent {
  readonly message = input<string>('');
  readonly overlay = input(false);
}
