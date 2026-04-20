import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-timer',
  standalone: true,
  template: `
    <div
      class="timer-display"
      [class.danger]="isDanger()"
      [attr.aria-label]="'Time remaining: ' + formattedTime()">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
           fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
      </svg>
      <span class="time">{{ formattedTime() }}</span>
    </div>
  `,
  styles: [`
    .timer-display {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      border-radius: var(--radius-md);
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      font-size: 1.125rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--color-text);
      transition: var(--transition-default);
    }
    .timer-display.danger {
      color: var(--color-danger);
      border-color: var(--color-danger);
      background: rgba(239, 68, 68, 0.1);
      animation: pulse-danger 1s ease-in-out infinite;
    }
    .time {
      min-width: 52px;
      text-align: center;
    }
  `],
})
export class TimerComponent {
  readonly remainingMs = input.required<number>();

  readonly isDanger = computed(() => {
    const ms = this.remainingMs();
    return ms > 0 && ms < 60_000;
  });

  readonly formattedTime = computed(() => {
    const ms = Math.max(0, this.remainingMs());
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  });
}
