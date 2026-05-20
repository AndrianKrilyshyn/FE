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
    <div class="template-list-page">
      <header class="page-header">
        <div>
          <h1>Templates</h1>
          <p class="subtitle">Manage your question templates</p>
        </div>
        <p-button label="Create New Template" icon="pi pi-plus" (onClick)="createNew()" />
      </header>

      @if (loading()) {
        <div class="templates-grid">
          @for (_ of [1,2,3]; track $index) {
            <div class="skeleton-card surface-card"></div>
          }
        </div>
      } @else if (templates().length === 0) {
        <div class="empty-state glass-card">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"
               fill="none" stroke="var(--color-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
          <h2>No Templates Yet</h2>
          <p>Create your first question template to get started.</p>
          <p-button
            label="Create Template"
            icon="pi pi-plus"
            (onClick)="createNew()" />
        </div>
      } @else {
        <div class="templates-grid">
          @for (tmpl of templates(); track tmpl.id) {
            <div class="template-card glass-card" (click)="editTemplate(tmpl)">
              <div class="template-card-header">
                <h3>{{ tmpl.title || 'Untitled Template' }}</h3>
                <span class="question-count badge">
                  {{ tmpl.contentSchema?.questions?.length ?? 0 }} questions
                </span>
              </div>
              <div class="template-meta">
                @if (tmpl.createdAt) {
                  <span class="meta-item">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                         fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                      <line x1="16" y1="2" x2="16" y2="6"/>
                      <line x1="8" y1="2" x2="8" y2="6"/>
                      <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                    {{ formatDate(tmpl.createdAt) }}
                  </span>
                }
              </div>
              <div class="template-preview">
                @for (q of getPreviewQuestions(tmpl); track $index) {
                  <span class="preview-tag">{{ q }}</span>
                }
                @if ((tmpl.contentSchema?.questions?.length ?? 0) > 3) {
                  <span class="preview-more">+{{ (tmpl.contentSchema?.questions?.length ?? 0) - 3 }} more</span>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .template-list-page { max-width: 1000px; }
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .page-header h1 { margin: 0; font-size: 1.5rem; font-weight: 700; }
    .subtitle { margin: 4px 0 0; color: var(--color-muted); font-size: 0.875rem; }
    .templates-grid {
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
      font-size: 1rem;
      font-weight: 600;
    }
    .question-count {
      background: var(--color-primary-muted);
      color: var(--color-primary);
      white-space: nowrap;
    }
    .template-meta {
      display: flex;
      gap: 16px;
    }
    .meta-item {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--color-muted);
      font-size: 0.75rem;
    }
    .template-preview {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .preview-tag {
      font-size: 0.6875rem;
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      background: var(--color-surface-hover);
      color: var(--color-muted);
      max-width: 200px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .preview-more {
      font-size: 0.6875rem;
      color: var(--color-muted);
      padding: 3px 0;
    }
    .empty-state {
      text-align: center;
      padding: 64px 32px;
      max-width: 400px;
      margin: 64px auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .empty-state h2 { margin: 8px 0 0; font-size: 1.25rem; color: var(--color-text); }
    .empty-state p { color: var(--color-muted); font-size: 0.875rem; margin-bottom: 12px; }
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
    this.router.navigate(['/examiner/templates', 'new', 'edit']);
  }

  editTemplate(tmpl: TestTemplate): void {
    this.router.navigate(['/examiner/templates', tmpl.id, 'edit']);
  }

  getPreviewQuestions(tmpl: TestTemplate): string[] {
    return (tmpl.contentSchema?.questions ?? [])
      .slice(0, 3)
      .map(q => q.text.length > 40 ? q.text.substring(0, 40) + '...' : q.text);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }
}
