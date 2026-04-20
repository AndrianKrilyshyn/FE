import { Component, inject, signal, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MenuModule } from 'primeng/menu';
import { ToastModule } from 'primeng/toast';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { MessageService, MenuItem } from 'primeng/api';
import { environment } from '../../../../environments/environment';
import { Test, TestTemplate } from '../../../core/models/test.model';

@Component({
  selector: 'app-tests-list',
  standalone: true,
  imports: [
    TableModule, ButtonModule, DialogModule, MenuModule, ToastModule,
    ReactiveFormsModule, InputTextModule, InputNumberModule, DatePickerModule,
    SelectModule, MessageModule,
  ],
  providers: [MessageService],
  template: `
    <p-toast />
    <div class="tests-page">
      <header class="page-header">
        <div>
          <h1>Tests</h1>
          <p class="subtitle">Manage your active and closed tests</p>
        </div>
        <p-button label="Create Test" (onClick)="showCreateDialog = true" />
      </header>

      @if (errorMsg()) {
        <p-message severity="error" [text]="errorMsg()" styleClass="w-full msg" />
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
              <th style="width: 80px">Actions</th>
            </tr>
          </ng-template>
          <ng-template #body let-test>
            <tr>
              <td>
                <span class="test-title">{{ test.title }}</span>
              </td>
              <td>
                <code class="access-code" (click)="copyCode(test)">{{ test.accessCode }}</code>
              </td>
              <td>
                <span class="badge"
                      [class.badge-success]="test.status === 'ACTIVE'"
                      [class.badge-warning]="test.status === 'CLOSED'">
                  {{ test.status }}
                </span>
              </td>
              <td>
                <span class="text-muted">{{ test.attemptsCount ?? 0 }}</span>
              </td>
              <td>
                <span class="badge">{{ test.durationMinutes }} min</span>
              </td>
              <td>
                <p-button
                  icon="pi pi-ellipsis-v"
                  [rounded]="true"
                  [text]="true"
                  severity="secondary"
                  (onClick)="openMenu($event, test)" />
                <p-menu
                  #menu
                  [model]="menuItems()"
                  [popup]="true"
                  appendTo="body" />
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
            <input pInputText formControlName="title" placeholder="e.g. Midterm Assessment" class="w-full" />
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
            <label>Start Time</label>
            <p-datepicker
              formControlName="startTime"
              [showTime]="true"
              [showIcon]="true"
              dateFormat="yy-mm-dd"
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

      <!-- Access Code Created Dialog -->
      <p-dialog
        header="Test Created!"
        [(visible)]="showAccessCodeDialog"
        [modal]="true"
        [draggable]="false"
        [style]="{ width: '420px' }">
        <div class="access-code-dialog">
          <p class="text-muted">Share this link or code with your candidates:</p>
          <div class="code-display glass-card">
            <code class="code-large">{{ createdAccessCode() }}</code>
          </div>
          <div class="link-display">
            <input pInputText [value]="createdLink()" readonly class="w-full" />
            <p-button icon="pi pi-copy" severity="secondary" [outlined]="true" (onClick)="copyCreatedLink()" />
          </div>
        </div>
        <ng-template #footer>
          <p-button label="Done" (onClick)="showAccessCodeDialog = false" />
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
    .access-code {
      font-family: monospace;
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--color-primary);
      background: var(--color-primary-muted);
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      transition: var(--transition-default);
    }
    .access-code:hover { opacity: 0.8; }
    .text-muted { color: var(--color-muted); font-size: 0.8125rem; }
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
    .access-code-dialog {
      display: flex;
      flex-direction: column;
      gap: 16px;
      text-align: center;
    }
    .code-display {
      padding: 24px;
      text-align: center;
    }
    .code-large {
      font-family: monospace;
      font-size: 2rem;
      font-weight: 700;
      color: var(--color-primary);
      letter-spacing: 4px;
    }
    .link-display {
      display: flex;
      gap: 8px;
    }
    .w-full { width: 100%; }
  `],
})
export class TestsListComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  readonly tests = signal<Test[]>([]);
  readonly loading = signal(true);
  readonly creating = signal(false);
  readonly errorMsg = signal('');
  readonly templateOptions = signal<{ label: string; value: string }[]>([]);
  readonly menuItems = signal<MenuItem[]>([]);
  readonly createdAccessCode = signal('');
  readonly createdLink = signal('');

  showCreateDialog = false;
  showAccessCodeDialog = false;
  private selectedTest: Test | null = null;

  readonly createForm = this.fb.nonNullable.group({
    title: ['', Validators.required],
    templateId: ['', Validators.required],
    startTime: [new Date(), Validators.required],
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
    this.selectedTest = test;
    this.menuItems.set([
      {
        label: 'View Attempts',
        icon: 'pi pi-chart-bar',
        command: () => this.router.navigate(['/examiner/reports'], { queryParams: { testId: test.id } }),
      },
      {
        label: 'Copy Link',
        icon: 'pi pi-link',
        command: () => this.copyTestLink(test),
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
        styleClass: 'text-danger',
        command: () => this.deleteTest(test),
      },
    ]);

    // Programmatically trigger the PrimeNG menu
    const menuEl = (event.target as HTMLElement).closest('td')?.querySelector('p-menu') as any;
    if (menuEl?.toggle) {
      menuEl.toggle(event);
    }
  }

  copyCode(test: Test): void {
    navigator.clipboard.writeText(test.accessCode).then(() => {
      this.messageService.add({ severity: 'success', summary: 'Copied!', detail: `Access code: ${test.accessCode}`, life: 2000 });
    });
  }

  private copyTestLink(test: Test): void {
    const link = `${window.location.origin}/test/${test.accessCode}`;
    navigator.clipboard.writeText(link).then(() => {
      this.messageService.add({ severity: 'success', summary: 'Link copied!', detail: link, life: 3000 });
    });
  }

  private toggleTestStatus(test: Test): void {
    const newStatus = test.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE';
    this.http.patch(`${environment.apiUrl}/tests/${test.id}`, { status: newStatus }).subscribe({
      next: () => this.loadTests(),
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to update test.'),
    });
  }

  private deleteTest(test: Test): void {
    if (!confirm(`Delete test "${test.title}"? This cannot be undone.`)) return;
    this.http.delete(`${environment.apiUrl}/tests/${test.id}`).subscribe({
      next: () => this.loadTests(),
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to delete test.'),
    });
  }

  createTest(): void {
    if (this.createForm.invalid) return;
    this.creating.set(true);

    const val = this.createForm.getRawValue();
    this.http.post<Test>(`${environment.apiUrl}/tests`, {
      templateId: val.templateId,
      title: val.title,
      startTime: val.startTime instanceof Date ? val.startTime.toISOString() : val.startTime,
      durationMinutes: val.durationMinutes,
    }).subscribe({
      next: (createdTest) => {
        this.creating.set(false);
        this.showCreateDialog = false;
        this.createForm.reset({ durationMinutes: 60, startTime: new Date() });

        // Show access code dialog
        this.createdAccessCode.set(createdTest.accessCode || 'N/A');
        this.createdLink.set(`${window.location.origin}/test/${createdTest.accessCode}`);
        this.showAccessCodeDialog = true;

        this.loadTests();
      },
      error: (err) => {
        this.creating.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to create test.');
      },
    });
  }

  copyCreatedLink(): void {
    navigator.clipboard.writeText(this.createdLink()).then(() => {
      this.messageService.add({ severity: 'success', summary: 'Link copied!', life: 2000 });
    });
  }
}
