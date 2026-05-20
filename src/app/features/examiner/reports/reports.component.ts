import { Component, inject, signal, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { environment } from '../../../../environments/environment';
import { AttemptSummary } from '../../../core/models/attempt.model';
import { AttemptDetail } from '../../../core/models/api-responses.model';
import { TrustScorePipe } from '../../../shared/pipes/trust-score.pipe';
import { VideoPlayerDialogComponent } from './video-player-dialog.component';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [TableModule, ButtonModule, InputTextModule, TrustScorePipe, VideoPlayerDialogComponent],
  template: `
    <div class="reports-page">
      <header class="page-header">
        <div>
          <h1>Reports</h1>
          <p class="subtitle">
            @if (filteredTestId) {
              Attempts for selected test
            } @else {
              All candidate attempts across your tests
            }
          </p>
        </div>
        @if (filteredTestId) {
          <p-button
            label="Show All"
            severity="secondary"
            [outlined]="true"
            icon="pi pi-times"
            (onClick)="clearFilter()" />
        }
      </header>

      <div class="table-container surface-card">
        <p-table
          [value]="attempts()"
          [loading]="loading()"
          [paginator]="true"
          [rows]="15"
          [rowHover]="true"
          [sortField]="'trustScore'"
          [sortOrder]="1"
          [globalFilterFields]="['candidateEmail', 'candidateName', 'testName']"
          styleClass="p-datatable-sm">
          <ng-template #caption>
            <div class="table-toolbar">
              <span class="p-input-icon-left">
                <input
                  pInputText
                  type="text"
                  placeholder="Search by email or test..."
                  (input)="onGlobalFilter($event)" />
              </span>
            </div>
          </ng-template>
          <ng-template #header>
            <tr>
              <th pSortableColumn="candidateEmail">Candidate <p-sortIcon field="candidateEmail" /></th>
              @if (!filteredTestId) {
                <th pSortableColumn="testName">Test <p-sortIcon field="testName" /></th>
              }
              <th pSortableColumn="score">Score <p-sortIcon field="score" /></th>
              <th pSortableColumn="trustScore">Trust Score <p-sortIcon field="trustScore" /></th>
              <th pSortableColumn="status">Status <p-sortIcon field="status" /></th>
              <th>Actions</th>
            </tr>
          </ng-template>
          <ng-template #body let-attempt>
            <tr>
              <td>
                <div class="candidate-cell">
                  <span class="candidate-name">{{ attempt.candidateName }}</span>
                  <span class="candidate-email">{{ attempt.candidateEmail }}</span>
                </div>
              </td>
              @if (!filteredTestId) {
                <td>
                  <span class="test-name">{{ attempt.testName }}</span>
                </td>
              }
              <td>
                @if (attempt.score != null) {
                  <span class="score">{{ attempt.score }}%</span>
                } @else {
                  <span class="text-muted">—</span>
                }
              </td>
              <td>
                @if (attempt.trustScore != null) {
                  @let ts = attempt.trustScore | trustScore;
                  <span [class]="ts.cssClass">
                    {{ attempt.trustScore }}% — {{ ts.label }}
                  </span>
                } @else {
                  <span class="badge">Pending</span>
                }
              </td>
              <td>
                <span class="badge" [class.badge-success]="attempt.status === 'COMPLETED'"
                      [class.badge-warning]="attempt.status === 'IN_PROGRESS'">
                  {{ attempt.status }}
                </span>
              </td>
              <td>
                @if (attempt.status === 'COMPLETED') {
                  <p-button
                    label="Details"
                    severity="secondary"
                    [outlined]="true"
                    size="small"
                    (onClick)="viewDetails(attempt)" />
                }
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr>
              <td [attr.colspan]="filteredTestId ? 5 : 6" class="empty-cell">
                <p>No attempts found.</p>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <app-video-player-dialog
        [visible]="dialogVisible()"
        [report]="selectedReport()"
        (visibleChange)="dialogVisible.set($event)" />
    </div>
  `,
  styles: [`
    .reports-page { max-width: 1200px; }
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .page-header h1 { margin: 0; font-size: 1.5rem; font-weight: 700; }
    .subtitle { margin: 4px 0 0; color: var(--color-muted); font-size: 0.875rem; }
    .table-container { padding: 0; overflow: hidden; }
    .table-toolbar {
      display: flex;
      justify-content: flex-end;
      padding: 8px 0;
    }
    .candidate-cell {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .candidate-name { font-weight: 500; font-size: 0.875rem; }
    .candidate-email { color: var(--color-muted); font-size: 0.75rem; }
    .test-name { font-weight: 500; font-size: 0.875rem; }
    .score { font-weight: 600; font-variant-numeric: tabular-nums; }
    .text-muted { color: var(--color-muted); }
    .empty-cell { text-align: center; color: var(--color-muted); padding: 48px 0 !important; }
  `],
})
export class ReportsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);

  readonly attempts = signal<AttemptSummary[]>([]);
  readonly loading = signal(true);
  readonly dialogVisible = signal(false);
  readonly selectedReport = signal<AttemptDetail | null>(null);

  filteredTestId = '';

  ngOnInit(): void {
    this.filteredTestId = this.route.snapshot.queryParams['testId'] || '';
    this.loadAttempts();
  }

  private loadAttempts(): void {
    this.loading.set(true);

    const url = this.filteredTestId
      ? `${environment.apiUrl}/reports/tests/${this.filteredTestId}`
      : `${environment.apiUrl}/reports/attempts`;

    this.http.get<AttemptSummary[]>(url).subscribe({
      next: (data) => {
        this.attempts.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  clearFilter(): void {
    this.filteredTestId = '';
    this.loadAttempts();
  }

  onGlobalFilter(event: Event): void {
    const value = (event.target as HTMLInputElement).value.toLowerCase();
    if (!value) {
      this.loadAttempts();
      return;
    }
    // Client-side filter on current data
    this.attempts.update(all =>
      all.filter(a =>
        a.candidateEmail?.toLowerCase().includes(value) ||
        a.candidateName?.toLowerCase().includes(value) ||
        a.testName?.toLowerCase().includes(value)
      )
    );
  }

  viewDetails(attempt: AttemptSummary): void {
    this.http.get<AttemptDetail>(`${environment.apiUrl}/reports/attempt/${attempt.attemptId}/detail`).subscribe({
      next: (report) => {
        this.selectedReport.set(report);
        this.dialogVisible.set(true);
      },
    });
  }
}
