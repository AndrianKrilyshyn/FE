import { Component, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ButtonModule } from 'primeng/button';
import { environment } from '../../../../environments/environment';
import { TestTemplate } from '../../../core/models/test.model';

@Component({
  selector: 'app-template-list',
  standalone: true,
  imports: [ButtonModule],
  template: `
    <div class="templates-page">
      <header class="page-header">
        <div>
          <h1>Templates</h1>
          <p class="subtitle">Manage your question templates</p>
        </div>
        <p-button label="Create New Template" (onClick)="createNew()" />
      </header>

      @if (loading()) {
        <div class="loading-grid">
          @for (_ of [1,2,3]; track $index) {
            <div class="skeleton-card surface-card"></div>
          }
        </div>
      } @else if (templates().length === 0) {
        <div class="empty-state glass-card">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"
               fill="none" stroke="var(--color-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
          <h2>No Templates Yet</h2>
          <p>Create your first template to start building tests.</p>
          <p-button label="Create Template" (onClick)="createNew()" />
        </div>
      } @else {
        <div class="templates-grid">
          @for (tpl of templates(); track tpl.id) {
            <div class="template-card glass-card" (click)="editTemplate(tpl)">
              <div class="template-card-header">
                <h3>{{ tpl.title || 'Untitled Template' }}</h3>
                <span class="question-count badge">
                  {{ tpl.contentSchema.questions.length }} questions
                </span>
              </div>
              <div class="template-meta">
                @if (tpl.createdAt) {
                  <span class="meta-item text-muted">
                    Created {{ formatDate(tpl.createdAt) }}
                  </span>
                }
                <span class="meta-item text-muted">
                  {{ getQuestionTypeSummary(tpl) }}
                </span>
              </div>
              <div class="template-action">
                <span class="edit-hint text-muted">Click to edit →</span>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .templates-page { max-width: 1000px; }
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .page-header h1 { margin: 0; font-size: 1.5rem; font-weight: 700; }
    .subtitle { margin: 4px 0 0; color: var(--color-muted); font-size: 0.875rem; }
    .templates-grid, .loading-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 16px;
    }
    .template-card {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      cursor: pointer;
      transition: var(--transition-default);
    }
    .template-card:hover {
      border-color: var(--color-primary);
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(108, 99, 255, 0.12);
    }
    .template-card-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .template-card-header h3 {
      margin: 0;
      font-size: 1.0625rem;
      font-weight: 600;
    }
    .question-count {
      background: var(--color-primary-muted);
      color: var(--color-primary);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .template-meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .meta-item { font-size: 0.8125rem; }
    .text-muted { color: var(--color-muted); }
    .template-action {
      margin-top: auto;
    }
    .edit-hint {
      font-size: 0.75rem;
      opacity: 0;
      transition: var(--transition-default);
    }
    .template-card:hover .edit-hint { opacity: 1; }
    .empty-state {
      text-align: center;
      padding: 64px 32px;
      max-width: 400px;
      margin: 64px auto;
    }
    .empty-state h2 { margin: 16px 0 8px; font-size: 1.25rem; }
    .empty-state p { color: var(--color-muted); font-size: 0.875rem; margin-bottom: 20px; }
    .skeleton-card {
      height: 160px;
      animation: skeleton-pulse 1.5s ease-in-out infinite;
    }
    @keyframes skeleton-pulse {
      0%, 100% { opacity: 0.5; }
      50% { opacity: 0.3; }
    }
  `],
})
export class TemplateListComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly templates = signal<TestTemplate[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.http.get<TestTemplate[]>(`${environment.apiUrl}/tests/templates`).subscribe({
      next: (data) => {
        this.templates.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  createNew(): void {
    this.router.navigate(['/examiner/templates/new/edit']);
  }

  editTemplate(tpl: TestTemplate): void {
    this.router.navigate(['/examiner/templates', tpl.id, 'edit']);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }

  getQuestionTypeSummary(tpl: TestTemplate): string {
    const qs = tpl.contentSchema.questions;
    if (qs.length === 0) return 'Empty template';
    const types = new Set(qs.map(q => q.type));
    const labels: string[] = [];
    if (types.has('single_choice')) labels.push('Single choice');
    if (types.has('multi_choice')) labels.push('Multi choice');
    if (types.has('text')) labels.push('Text');
    return labels.join(', ');
  }
}
