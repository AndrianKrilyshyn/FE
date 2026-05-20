import { Component, inject, signal, OnInit, viewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { Menu, MenuModule } from 'primeng/menu';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { TooltipModule } from 'primeng/tooltip';
import { environment } from '../../../../environments/environment';
import { Test, TestTemplate } from '../../../core/models/test.model';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'app-tests-list',
  standalone: true,
  imports: [
    TableModule, ButtonModule, DialogModule, MenuModule, ReactiveFormsModule,
    InputTextModule, InputNumberModule, DatePickerModule, SelectModule, MessageModule, TooltipModule,
  ],
  template: `
    <div class="tests-page">
      <header class="page-header">
        <div>
          <h1>Tests</h1>
          <p class="subtitle">Manage your active assessments</p>
        </div>
        <p-button label="Create Test" icon="pi pi-plus" (onClick)="showCreateDialog = true" />
      </header>

      @if (errorMsg()) {
        <p-message severity="error" [text]="errorMsg()" styleClass="w-full msg" />
      }
      @if (successMsg()) {
        <p-message severity="success" [text]="successMsg()" styleClass="w-full msg" />
      }

      <div class="table-container surface-card">
        <p-table
          [value]="tests()"
          [loading]="loading()"
          [paginator]="true"
          [rows]="10"
          [rowHover]="true"
          styleClass="p-datatable-sm">
          <ng-template #header>
            <tr>
              <th pSortableColumn="title">Title <p-sortIcon field="title" /></th>
              <th>Access Code</th>
              <th pSortableColumn="status">Status <p-sortIcon field="status" /></th>
              <th>Attempts</th>
              <th>Duration</th>
              <th style="width: 60px"></th>
            </tr>
          </ng-template>
          <ng-template #body let-test>
            <tr>
              <td>
                <span class="test-title">{{ test.title }}</span>
              </td>
              <td>
                <button
                  class="code-cell"
                  pTooltip="Click to copy access code"
                  tooltipPosition="top"
                  (click)="copyCode(test)">
                  <code class="access-code">{{ test.accessCode }}</code>
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                       class="copy-icon">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                </button>
              </td>
              <td>
                <span class="badge" [class.badge-success]="test.status === 'ACTIVE'"
                      [class.badge-muted]="test.status === 'CLOSED'">
                  {{ test.status }}
                </span>
              </td>
              <td>
                <span class="attempts-count">{{ test.attemptsCount ?? 0 }}</span>
              </td>
              <td>
                <span class="text-muted">{{ test.durationMinutes }} min</span>
              </td>
              <td>
                <button class="menu-trigger" (click)="openMenu($event, test)">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>
                  </svg>
                </button>
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr>
              <td colspan="6" class="empty-cell">
                <p>No tests created yet. Click "Create Test" to get started.</p>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <p-menu #contextMenu [model]="menuItems()" [popup]="true" />

      <!-- Create Test Dialog -->
      <p-dialog
        header="Create New Test"
        [(visible)]="showCreateDialog"
        [modal]="true"
        [draggable]="false"
        [style]="{ width: '480px' }">
        <form [formGroup]="createForm" class="dialog-form">
          <div class="field">
            <label>Test Title</label>
            <input pInputText formControlName="title" placeholder="e.g. JavaScript Assessment" class="w-full" />
          </div>
          <div class="field">
            <label>Template</label>
            <p-select
              formControlName="templateId"
              [options]="templateOptions()"
              optionLabel="label"
              optionValue="value"
              placeholder="Select a template"
              styleClass="w-full" />
          </div>
          <div class="field">
            <label>Duration (minutes)</label>
            <p-inputnumber
              formControlName="durationMinutes"
              [min]="1"
              [max]="300"
              placeholder="60"
              styleClass="w-full" />
          </div>
        </form>
        <ng-template #footer>
          <p-button label="Cancel" severity="secondary" [outlined]="true" (onClick)="showCreateDialog = false" />
          <p-button
            label="Create"
            [loading]="creating()"
            [disabled]="createForm.invalid || creating()"
            (onClick)="createTest()" />
        </ng-template>
      </p-dialog>

      <!-- Delete Confirmation -->
      <p-dialog
        header="Delete Test"
        [(visible)]="showDeleteConfirm"
        [modal]="true"
        [draggable]="false"
        [style]="{ width: '400px' }">
        <p>Are you sure you want to delete this test? This action cannot be undone.</p>
        <ng-template #footer>
          <p-button label="Cancel" severity="secondary" [outlined]="true" (onClick)="showDeleteConfirm = false" />
          <p-button label="Delete" severity="danger" [loading]="deleting()" (onClick)="confirmDelete()" />
        </ng-template>
      </p-dialog>
    </div>
  `,
  styles: [`
    .tests-page { max-width: 1100px; }
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .page-header h1 { margin: 0; font-size: 1.5rem; font-weight: 700; }
    .subtitle { margin: 4px 0 0; color: var(--color-muted); font-size: 0.875rem; }
    .msg { margin-bottom: 16px; }
    .table-container { padding: 0; overflow: hidden; }
    .test-title { font-weight: 500; }
    .code-cell {
      display: flex;
      align-items: center;
      gap: 8px;
      border: none;
      background: none;
      cursor: pointer;
      padding: 4px;
      border-radius: var(--radius-sm);
      transition: var(--transition-default);
    }
    .code-cell:hover { background: var(--color-surface-hover); }
    .code-cell:hover .copy-icon { color: var(--color-primary); }
    .access-code {
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      font-size: 0.8125rem;
      padding: 4px 10px;
      border-radius: var(--radius-sm);
      background: var(--color-primary-muted);
      color: var(--color-primary);
      font-weight: 600;
      letter-spacing: 0.05em;
      pointer-events: none;
    }
    .copy-icon {
      color: var(--color-muted);
      transition: var(--transition-default);
    }
    .badge-muted {
      background: var(--color-surface-hover);
      color: var(--color-muted);
    }
    .attempts-count {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .text-muted { color: var(--color-muted); font-size: 0.8125rem; }
    .menu-trigger {
      padding: 6px;
      border: none;
      background: none;
      color: var(--color-muted);
      cursor: pointer;
      border-radius: var(--radius-sm);
      transition: var(--transition-default);
    }
    .menu-trigger:hover {
      color: var(--color-text);
      background: var(--color-surface-hover);
    }
    .empty-cell { text-align: center; color: var(--color-muted); padding: 48px 0 !important; }
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 8px 0;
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
    .w-full { width: 100%; }
  `],
})
export class TestsListComponent implements OnInit {
  private readonly contextMenu = viewChild<Menu>('contextMenu');
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly tests = signal<Test[]>([]);
  readonly loading = signal(true);
  readonly creating = signal(false);
  readonly deleting = signal(false);
  readonly errorMsg = signal('');
  readonly successMsg = signal('');
  readonly templateOptions = signal<{ label: string; value: string }[]>([]);
  readonly menuItems = signal<MenuItem[]>([]);

  showCreateDialog = false;
  showDeleteConfirm = false;
  private activeTest: Test | null = null;

  readonly createForm = this.fb.nonNullable.group({
    title: ['', Validators.required],
    templateId: ['', Validators.required],
    durationMinutes: [60, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    this.loadTests();
    this.loadTemplates();
  }

  private loadTests(): void {
    this.http.get<Test[]>(`${environment.apiUrl}/tests`).subscribe({
      next: (data) => {
        this.tests.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private loadTemplates(): void {
    this.http.get<TestTemplate[]>(`${environment.apiUrl}/tests/templates`).subscribe({
      next: (templates) => {
        this.templateOptions.set(
          templates.map(t => ({
            label: t.title || `Template (${t.contentSchema?.questions?.length ?? 0} questions)`,
            value: t.id,
          })),
        );
      },
    });
  }

  openMenu(event: Event, test: Test): void {
    this.activeTest = test;
    this.menuItems.set([
      {
        label: 'View Attempts',
        icon: 'pi pi-chart-bar',
        command: () => this.router.navigate(['/examiner/reports'], { queryParams: { testId: test.id } }),
      },
      {
        label: 'Copy Link',
        icon: 'pi pi-link',
        command: () => this.copyLink(test),
      },
      { separator: true },
      {
        label: test.status === 'ACTIVE' ? 'Close Test' : 'Reopen Test',
        icon: test.status === 'ACTIVE' ? 'pi pi-lock' : 'pi pi-lock-open',
        command: () => this.toggleTestStatus(test),
      },
      {
        label: 'Delete',
        icon: 'pi pi-trash',
        styleClass: 'p-menuitem-danger',
        command: () => {
          this.activeTest = test;
          this.showDeleteConfirm = true;
        },
      },
    ]);

    this.contextMenu()?.toggle(event);
  }

  copyCode(test: Test): void {
    navigator.clipboard.writeText(test.accessCode).then(() => {
      this.successMsg.set(`Access code copied: ${test.accessCode}`);
      setTimeout(() => this.successMsg.set(''), 3000);
    });
  }

  copyLink(test: Test): void {
    const link = `${window.location.origin}/test/${test.accessCode}`;
    navigator.clipboard.writeText(link).then(() => {
      this.successMsg.set(`Link copied: ${link}`);
      setTimeout(() => this.successMsg.set(''), 3000);
    });
  }

  toggleTestStatus(test: Test): void {
    const newStatus = test.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE';
    this.http.patch(`${environment.apiUrl}/tests/${test.id}`, { status: newStatus }).subscribe({
      next: () => this.loadTests(),
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to update test status.'),
    });
  }

  createTest(): void {
    if (this.createForm.invalid) return;
    this.creating.set(true);

    const val = this.createForm.getRawValue();
    this.http.post<Test>(`${environment.apiUrl}/tests`, {
      templateId: val.templateId,
      title: val.title,
      durationMinutes: val.durationMinutes,
    }).subscribe({
      next: (created) => {
        this.creating.set(false);
        this.showCreateDialog = false;
        this.createForm.reset({ durationMinutes: 60 });
        this.successMsg.set(`Test created! Access code: ${created.accessCode}`);
        setTimeout(() => this.successMsg.set(''), 5000);
        this.loadTests();
      },
      error: (err) => {
        this.creating.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to create test.');
      },
    });
  }

  confirmDelete(): void {
    if (!this.activeTest) return;
    this.deleting.set(true);
    this.http.delete(`${environment.apiUrl}/tests/${this.activeTest.id}`).subscribe({
      next: () => {
        this.deleting.set(false);
        this.showDeleteConfirm = false;
        this.activeTest = null;
        this.loadTests();
      },
      error: (err) => {
        this.deleting.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to delete test.');
      },
    });
  }
}
