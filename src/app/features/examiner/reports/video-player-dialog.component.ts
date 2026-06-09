import { Component, input, output, signal, computed, effect } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TabsModule } from 'primeng/tabs';
import {
  AttemptDetail,
  ProctoringEvent,
  CategoryBreakdownItem,
  EventCategory,
} from '../../../core/models/api-responses.model';
import { TrustScorePipe } from '../../../shared/pipes/trust-score.pipe';
import { AnswersPayload } from '../../../core/models/api-responses.model';
import { Question } from '../../../core/models/test.model';

const CATEGORY_LABEL: Record<string, string> = {
  LOOK_AWAY: 'Look-away',
  NO_FACE: 'No face',
  MULTIPLE_FACES: 'Multiple faces',
  PHONE: 'Phone',
  AUDIO_ANOMALY: 'Audio anomaly',
  SUSPICIOUS_BEHAVIOR: 'Suspicious behavior',
};

@Component({
  selector: 'app-video-player-dialog',
  standalone: true,
  imports: [DialogModule, ButtonModule, TabsModule, TrustScorePipe],
  template: `
    <p-dialog
      header="Attempt Details"
      [visible]="visible()"
      (visibleChange)="visibleChange.emit($event)"
      [modal]="true"
      [draggable]="false"
      [style]="{ width: '900px', maxHeight: '90vh' }">

      @if (report(); as r) {
        <!-- Candidate info bar -->
        <div class="info-bar glass-card">
          <div class="info-item">
            <span class="info-label">Candidate</span>
            <span class="info-value">{{ r.candidateName }}</span>
            <span class="info-sub">{{ r.candidateEmail }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Test</span>
            <span class="info-value">{{ r.testTitle }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Trust Score</span>
            @if (r.report) {
              @let ts = r.report.trustScore | trustScore;
              <span [class]="'info-value ' + ts.cssClass">
                {{ r.report.trustScore }}% — {{ ts.label }}
              </span>
            } @else {
              <span class="info-value text-muted">—</span>
            }
          </div>
          <div class="info-item">
            <span class="info-label">Violations</span>
            <span class="info-value">{{ r.report?.totalViolations ?? '—' }}</span>
          </div>
        </div>

        <p-tabs value="0">
          <p-tablist>
            <p-tab value="0">Proctoring</p-tab>
            <p-tab value="1">Answers Review</p-tab>
          </p-tablist>

          <p-tabpanels>
            <!-- Proctoring Tab -->
            <p-tabpanel value="0">
              @if (!r.report) {
                <div class="no-clips">
                  <p>Proctoring report is being generated. Check back soon.</p>
                </div>
              } @else if (events().length === 0) {
                <div class="no-clips">
                  <p>No violations detected for this attempt.</p>
                </div>
              } @else {
                <!-- Breakdown chips -->
                <div class="breakdown-row">
                  @for (b of breakdown(); track b.category) {
                    <div class="breakdown-chip">
                      <span class="chip-label">{{ categoryLabel(b.category) }}</span>
                      <span class="chip-count">{{ b.count }}×</span>
                      @if (b.totalDurationSec > 0) {
                        <span class="chip-duration">{{ formatTime(b.totalDurationSec) }}</span>
                      }
                    </div>
                  }
                </div>

                <!-- Video + events list -->
                <div class="clips-layout">
                  <div class="player-area">
                    @if (activeEvent()?.clipUrl) {
                      <video
                        [src]="activeEvent()!.clipUrl"
                        controls
                        autoplay
                        class="video-player">
                      </video>
                    } @else {
                      <div class="video-player no-clip">
                        <p>No clip available for this event.</p>
                      </div>
                    }
                    <div class="clip-reason">
                      <span class="reason-badge" [class]="'severity-' + activeEvent()!.severity.toLowerCase()">
                        {{ activeEvent()!.severity }}
                      </span>
                      <span class="clip-time">
                        {{ formatTime(activeEvent()!.startTimeSec) }} – {{ formatTime(activeEvent()!.endTimeSec) }}
                        · confidence {{ (activeEvent()!.confidence * 100).toFixed(0) }}%
                      </span>
                    </div>
                    <div class="violations-list">
                      @for (v of activeEvent()!.violations; track $index) {
                        <div class="violation-row">
                          <span class="violation-cat">{{ categoryLabel(v.category) }}</span>
                          <span class="violation-time">{{ formatTime(v.startTimeSec) }}–{{ formatTime(v.endTimeSec) }}</span>
                          <span class="severity-dot" [class]="'severity-' + v.severity.toLowerCase()"></span>
                          <span class="violation-conf">{{ (v.confidence * 100).toFixed(0) }}%</span>
                        </div>
                      }
                    </div>
                  </div>
                  <div class="clip-playlist">
                    @for (ev of events(); track $index; let i = $index) {
                      <button
                        class="clip-item"
                        [class.active]="i === activeEventIndex()"
                        (click)="activeEventIndex.set(i)">
                        @if (ev.thumbnailUrl) {
                          <img [src]="ev.thumbnailUrl" class="clip-thumb" alt="" />
                        }
                        <div class="clip-meta">
                          <span class="clip-label">{{ formatTime(ev.startTimeSec) }}</span>
                          <span class="clip-info">{{ eventCategoriesLabel(ev) }}</span>
                          <span class="severity-dot" [class]="'severity-' + ev.severity.toLowerCase()"></span>
                        </div>
                      </button>
                    }
                  </div>
                </div>
              }
            </p-tabpanel>

            <!-- Answers Tab -->
            <p-tabpanel value="1">
              <div class="answers-list">
                @for (q of questions(); track q.id; let i = $index) {
                  <div class="answer-item">
                    <div class="answer-header">
                      <span class="answer-number">Q{{ i + 1 }}</span>
                      <span class="answer-text">{{ q.text }}</span>
                      @if (isCorrect(q)) {
                        <span class="answer-status correct">✓</span>
                      } @else if (q.type === 'text') {
                        <span class="answer-status neutral">—</span>
                      } @else {
                        <span class="answer-status incorrect">✗</span>
                      }
                    </div>
                    <div class="answer-body">
                      <span class="answer-label">Answer:</span>
                      <span class="answer-value">{{ getAnswerDisplay(q) }}</span>
                    </div>
                    @if (q.type !== 'text') {
                      <div class="answer-body">
                        <span class="answer-label">Correct:</span>
                        <span class="answer-value correct-text">{{ getCorrectDisplay(q) }}</span>
                      </div>
                    }
                  </div>
                }
                @if (questions().length === 0) {
                  <div class="no-clips">
                    <p>No answer data available for this attempt.</p>
                  </div>
                }
              </div>
            </p-tabpanel>
          </p-tabpanels>
        </p-tabs>
      }
    </p-dialog>
  `,
  styles: [`
    .info-bar {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 16px;
      padding: 16px 20px;
      margin-bottom: 20px;
    }
    .info-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .info-label {
      font-size: 0.6875rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--color-muted);
    }
    .info-value {
      font-size: 0.875rem;
      font-weight: 600;
    }
    .info-sub {
      font-size: 0.75rem;
      color: var(--color-muted);
    }
    .text-muted { color: var(--color-muted); }

    .breakdown-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 12px 0 16px;
    }
    .breakdown-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
      color: var(--color-text);
      font-size: 0.75rem;
    }
    .chip-label { font-weight: 600; }
    .chip-count { color: var(--color-primary); font-weight: 600; }
    .chip-duration { color: var(--color-muted); font-variant-numeric: tabular-nums; }

    .clips-layout {
      display: grid;
      grid-template-columns: 1fr 240px;
      gap: 16px;
      margin-top: 12px;
    }
    .player-area {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .video-player {
      width: 100%;
      border-radius: var(--radius-md);
      background: #000;
      aspect-ratio: 16 / 9;
    }
    .video-player.no-clip {
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--color-muted);
      font-size: 0.875rem;
    }
    .clip-reason {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .reason-badge {
      padding: 4px 12px;
      font-size: 0.75rem;
      border-radius: var(--radius-sm);
      font-weight: 600;
    }
    .reason-badge.severity-high   { background: rgba(239, 68, 68, 0.15); color: var(--color-danger); }
    .reason-badge.severity-medium { background: rgba(250, 204, 21, 0.15); color: #b08800; }
    .reason-badge.severity-low    { background: rgba(34, 197, 94, 0.15); color: var(--color-success); }

    .clip-time {
      font-size: 0.75rem;
      color: var(--color-muted);
      font-variant-numeric: tabular-nums;
    }
    .violations-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 12px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
    }
    .violation-row {
      display: grid;
      grid-template-columns: 1fr auto auto auto;
      align-items: center;
      gap: 10px;
      font-size: 0.75rem;
    }
    .violation-cat { font-weight: 600; }
    .violation-time {
      color: var(--color-muted);
      font-variant-numeric: tabular-nums;
    }
    .violation-conf {
      color: var(--color-muted);
      font-variant-numeric: tabular-nums;
      min-width: 32px;
      text-align: right;
    }
    .clip-playlist {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 400px;
      overflow-y: auto;
    }
    .clip-item {
      padding: 8px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
      cursor: pointer;
      transition: var(--transition-default);
      display: flex;
      gap: 10px;
      text-align: left;
      align-items: center;
    }
    .clip-item:hover { border-color: var(--color-primary); }
    .clip-item.active {
      border-color: var(--color-primary);
      background: var(--color-primary-muted);
    }
    .clip-thumb {
      width: 64px;
      height: 48px;
      object-fit: cover;
      border-radius: var(--radius-sm);
      background: #000;
      flex-shrink: 0;
    }
    .clip-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex: 1;
      min-width: 0;
    }
    .clip-label {
      font-weight: 600;
      font-size: 0.8125rem;
      font-variant-numeric: tabular-nums;
    }
    .clip-info { font-size: 0.6875rem; color: var(--color-muted); }
    .severity-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      align-self: flex-start;
      margin-top: 4px;
    }
    .severity-dot.severity-high   { background: var(--color-danger); }
    .severity-dot.severity-medium { background: #facc15; }
    .severity-dot.severity-low    { background: var(--color-success); }

    .no-clips {
      text-align: center;
      padding: 32px;
      color: var(--color-muted);
    }
    .answers-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 12px;
      max-height: 450px;
      overflow-y: auto;
    }
    .answer-item {
      padding: 14px 16px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
    }
    .answer-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 8px;
    }
    .answer-number {
      font-weight: 700;
      font-size: 0.75rem;
      color: var(--color-primary);
      background: var(--color-primary-muted);
      padding: 2px 8px;
      border-radius: var(--radius-sm);
    }
    .answer-text {
      flex: 1;
      font-size: 0.875rem;
      font-weight: 500;
    }
    .answer-status {
      font-size: 1rem;
      font-weight: 700;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
    }
    .answer-status.correct { color: var(--color-success); background: rgba(34, 197, 94, 0.15); }
    .answer-status.incorrect { color: var(--color-danger); background: rgba(239, 68, 68, 0.15); }
    .answer-status.neutral { color: var(--color-muted); }
    .answer-body {
      display: flex;
      gap: 8px;
      font-size: 0.8125rem;
      padding-left: 38px;
    }
    .answer-label { color: var(--color-muted); min-width: 60px; }
    .answer-value { color: var(--color-text); }
    .correct-text { color: var(--color-success); }
  `],
})
export class VideoPlayerDialogComponent {
  readonly visible = input(false);
  readonly report = input<AttemptDetail | null>(null);
  readonly visibleChange = output<boolean>();

  readonly activeEventIndex = signal(0);

  constructor() {
    // Reset active clip index whenever a new report is loaded
    effect(() => {
      this.report();
      this.activeEventIndex.set(0);
    });
  }

  readonly events = computed<ProctoringEvent[]>(() =>
    this.report()?.report?.events ?? [],
  );

  readonly activeEvent = computed<ProctoringEvent | undefined>(() =>
    this.events()[this.activeEventIndex()],
  );

  readonly breakdown = computed<CategoryBreakdownItem[]>(() => {
    const map = new Map<EventCategory, { count: number; totalDurationSec: number }>();
    for (const ev of this.events()) {
      for (const v of ev.violations) {
        const cur = map.get(v.category) ?? { count: 0, totalDurationSec: 0 };
        cur.count++;
        cur.totalDurationSec += Math.max(0, v.endTimeSec - v.startTimeSec);
        map.set(v.category, cur);
      }
    }
    return [...map.entries()].map(([category, stats]) => ({
      category,
      count: stats.count,
      totalDurationSec: stats.totalDurationSec,
    }));
  });

  eventCategoriesLabel(ev: ProctoringEvent): string {
    const unique = [...new Set(ev.violations.map(v => v.category))];
    return unique.map(c => CATEGORY_LABEL[c] ?? c).join(', ');
  }

  readonly questions = computed<Question[]>(() =>
    this.report()?.contentSchema?.questions ?? [],
  );

  private parsedAnswers = computed<AnswersPayload>(() => {
    const r = this.report();
    if (!r?.answersJson) return {};
    try {
      return JSON.parse(r.answersJson);
    } catch {
      return {};
    }
  });

  categoryLabel(category: string): string {
    return CATEGORY_LABEL[category] ?? category;
  }

  isCorrect(q: Question): boolean {
    const ans = this.parsedAnswers()[q.id];
    if (!ans) return false;
    if (q.type === 'single_choice') return ans === q.correctOptionId;
    if (q.type === 'multi_choice') {
      const selected = Array.isArray(ans) ? ans : [ans];
      return q.correctOptionIds.length === selected.length &&
        q.correctOptionIds.every(id => selected.includes(id));
    }
    return false;
  }

  getAnswerDisplay(q: Question): string {
    const ans = this.parsedAnswers()[q.id];
    if (!ans) return '— (no answer)';

    if (q.type === 'text') return typeof ans === 'string' ? ans : '';

    if ('options' in q) {
      const ids = Array.isArray(ans) ? ans : [ans];
      return ids
        .map(id => q.options.find(o => o.id === id)?.text ?? id)
        .join(', ');
    }
    return String(ans);
  }

  getCorrectDisplay(q: Question): string {
    if (q.type === 'single_choice') {
      return q.options.find(o => o.id === q.correctOptionId)?.text ?? '';
    }
    if (q.type === 'multi_choice') {
      return q.correctOptionIds
        .map(id => q.options.find(o => o.id === id)?.text ?? id)
        .join(', ');
    }
    return '';
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}
