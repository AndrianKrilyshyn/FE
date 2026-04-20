import { Component, input, output, signal, computed } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { TabsModule } from 'primeng/tabs';
import { ButtonModule } from 'primeng/button';
import { AttemptDetail, SuspiciousClip } from '../../../core/models/api-responses.model';
import { Question } from '../../../core/models/test.model';
import { TrustScorePipe } from '../../../shared/pipes/trust-score.pipe';

@Component({
  selector: 'app-attempt-detail-dialog',
  standalone: true,
  imports: [DialogModule, TabsModule, ButtonModule, TrustScorePipe],
  template: `
    <p-dialog
      header="Attempt Details"
      [visible]="visible()"
      (visibleChange)="visibleChange.emit($event)"
      [modal]="true"
      [draggable]="false"
      [style]="{ width: '720px', maxHeight: '85vh' }">
      @if (detail(); as d) {
        <!-- Metadata bar -->
        <div class="meta-bar">
          <div class="meta-item">
            <span class="meta-label">Candidate</span>
            <span class="meta-value">{{ d.candidateName || d.candidateEmail }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Test</span>
            <span class="meta-value">{{ d.testTitle }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Trust Score</span>
            @let ts = d.trustScore | trustScore;
            <span [class]="ts.cssClass" class="meta-value">{{ d.trustScore }}% — {{ ts.label }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Violations</span>
            <span class="meta-value">{{ d.totalViolations }}</span>
          </div>
        </div>

        <p-tabs value="0">
          <p-tablist>
            <p-tab value="0">Answers</p-tab>
            <p-tab value="1">Proctoring Evidence</p-tab>
          </p-tablist>

          <p-tabpanels>
            <!-- Answers Tab -->
            <p-tabpanel value="0">
              <div class="answers-section">
                @if (questions().length > 0) {
                  @for (q of questions(); track q.id; let i = $index) {
                    <div class="answer-block">
                      <div class="answer-header">
                        <span class="answer-number">Q{{ i + 1 }}</span>
                        <span class="answer-text">{{ q.text }}</span>
                        @if (isCorrect(q)) {
                          <span class="answer-badge correct">✓ Correct</span>
                        } @else if (hasAnswer(q.id)) {
                          <span class="answer-badge incorrect">✗ Wrong</span>
                        } @else {
                          <span class="answer-badge skipped">— Skipped</span>
                        }
                      </div>
                      @if (q.type !== 'text' && 'options' in q) {
                        <div class="answer-options">
                          @for (opt of q.options; track opt.id) {
                            <div class="answer-option"
                                 [class.selected]="isSelected(q.id, opt.id)"
                                 [class.correct-option]="isCorrectOption(q, opt.id)"
                                 [class.wrong-option]="isSelected(q.id, opt.id) && !isCorrectOption(q, opt.id)">
                              <span class="option-marker">
                                @if (isSelected(q.id, opt.id)) { ● } @else { ○ }
                              </span>
                              {{ opt.text }}
                            </div>
                          }
                        </div>
                      } @else {
                        <div class="text-answer-display">
                          {{ getAnswer(q.id) || '(no answer)' }}
                        </div>
                      }
                    </div>
                  }
                } @else {
                  <p class="text-muted">Answer data not available for this attempt.</p>
                }
              </div>
            </p-tabpanel>

            <!-- Evidence Tab -->
            <p-tabpanel value="1">
              <div class="evidence-section">
                @if (clips().length > 0) {
                  <div class="clips-list">
                    @for (clip of clips(); track $index; let i = $index) {
                      <div class="clip-item glass-card" [class.active]="activeClipIndex() === i" (click)="playClip(i)">
                        <div class="clip-info">
                          <span class="clip-reason">{{ clip.reason }}</span>
                          <span class="clip-time text-muted">
                            {{ formatTime(clip.startTime) }} — {{ formatTime(clip.endTime) }}
                          </span>
                        </div>
                      </div>
                    }
                  </div>

                  @if (activeClipUrl()) {
                    <div class="video-container">
                      <video [src]="activeClipUrl()" controls autoplay class="clip-player"></video>
                    </div>
                  }
                } @else {
                  <p class="text-muted no-clips">No suspicious clips found. The AI did not flag any issues.</p>
                }
              </div>
            </p-tabpanel>
          </p-tabpanels>
        </p-tabs>
      }
    </p-dialog>
  `,
  styles: [`
    .meta-bar {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 16px;
      padding: 16px;
      background: var(--color-surface);
      border-radius: var(--radius-sm);
      margin-bottom: 16px;
    }
    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .meta-label {
      font-size: 0.6875rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--color-muted);
    }
    .meta-value {
      font-size: 0.875rem;
      font-weight: 500;
    }
    .answers-section {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 8px 0;
      max-height: 50vh;
      overflow-y: auto;
    }
    .answer-block {
      padding: 16px;
      background: var(--color-surface);
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-border);
    }
    .answer-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
    }
    .answer-number {
      font-weight: 700;
      font-size: 0.75rem;
      color: var(--color-primary);
      background: var(--color-primary-muted);
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      flex-shrink: 0;
    }
    .answer-text {
      font-size: 0.875rem;
      font-weight: 500;
      flex: 1;
    }
    .answer-badge {
      font-size: 0.6875rem;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      flex-shrink: 0;
    }
    .answer-badge.correct { color: var(--color-success); background: rgba(34, 197, 94, 0.1); }
    .answer-badge.incorrect { color: var(--color-danger); background: rgba(239, 68, 68, 0.1); }
    .answer-badge.skipped { color: var(--color-muted); background: var(--color-surface-hover); }
    .answer-options {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .answer-option {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: var(--radius-sm);
      font-size: 0.8125rem;
      border: 1px solid transparent;
    }
    .answer-option.correct-option {
      border-color: var(--color-success);
      background: rgba(34, 197, 94, 0.05);
    }
    .answer-option.wrong-option {
      border-color: var(--color-danger);
      background: rgba(239, 68, 68, 0.05);
    }
    .option-marker {
      font-size: 0.75rem;
      color: var(--color-muted);
    }
    .answer-option.selected .option-marker { color: var(--color-text); }
    .text-answer-display {
      padding: 12px;
      background: var(--color-surface-hover);
      border-radius: var(--radius-sm);
      font-size: 0.875rem;
      font-style: italic;
      color: var(--color-muted);
    }
    .evidence-section {
      padding: 8px 0;
    }
    .clips-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 16px;
      max-height: 200px;
      overflow-y: auto;
    }
    .clip-item {
      padding: 12px 16px;
      cursor: pointer;
      transition: var(--transition-default);
    }
    .clip-item:hover, .clip-item.active {
      border-color: var(--color-primary);
    }
    .clip-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .clip-reason { font-size: 0.875rem; font-weight: 500; }
    .clip-time { font-size: 0.75rem; }
    .video-container { margin-top: 16px; }
    .clip-player {
      width: 100%;
      border-radius: var(--radius-sm);
      background: #000;
    }
    .text-muted { color: var(--color-muted); }
    .no-clips { text-align: center; padding: 32px 0; }
  `],
})
export class AttemptDetailDialogComponent {
  readonly visible = input<boolean>(false);
  readonly detail = input<AttemptDetail | null>(null);
  readonly visibleChange = output<boolean>();

  readonly activeClipIndex = signal(0);

  readonly questions = computed(() => {
    const d = this.detail();
    return d?.contentSchema?.questions ?? [];
  });

  readonly answers = computed<Record<string, string | string[]>>(() => {
    const d = this.detail();
    if (!d?.answersJson) return {};
    try {
      return JSON.parse(d.answersJson);
    } catch {
      return {};
    }
  });

  readonly clips = computed<SuspiciousClip[]>(() => {
    return this.detail()?.reportMetadata?.clips ?? [];
  });

  readonly activeClipUrl = computed(() => {
    const c = this.clips();
    const idx = this.activeClipIndex();
    return c[idx]?.url ?? '';
  });

  hasAnswer(questionId: string): boolean {
    const ans = this.answers()[questionId];
    if (!ans) return false;
    if (typeof ans === 'string') return ans.length > 0;
    return ans.length > 0;
  }

  getAnswer(questionId: string): string {
    const ans = this.answers()[questionId];
    if (typeof ans === 'string') return ans;
    if (Array.isArray(ans)) return ans.join(', ');
    return '';
  }

  isSelected(questionId: string, optionId: string): boolean {
    const ans = this.answers()[questionId];
    if (typeof ans === 'string') return ans === optionId;
    if (Array.isArray(ans)) return ans.includes(optionId);
    return false;
  }

  isCorrectOption(q: Question, optionId: string): boolean {
    if (q.type === 'single_choice') return q.correctOptionId === optionId;
    if (q.type === 'multi_choice') return q.correctOptionIds.includes(optionId);
    return false;
  }

  isCorrect(q: Question): boolean {
    const ans = this.answers()[q.id];
    if (!ans) return false;
    if (q.type === 'single_choice') return ans === q.correctOptionId;
    if (q.type === 'multi_choice' && Array.isArray(ans)) {
      return ans.length === q.correctOptionIds.length && ans.every(a => q.correctOptionIds.includes(a));
    }
    return false; // text questions can't be auto-graded
  }

  playClip(index: number): void {
    this.activeClipIndex.set(index);
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}
