import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormArray, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { environment } from '../../../../environments/environment';
import { ContentSchema, Question, TestTemplate } from '../../../core/models/test.model';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner.component';

type QuestionType = 'single_choice' | 'multi_choice' | 'text';

@Component({
  selector: 'app-template-editor',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, SelectModule, MessageModule, LoadingSpinnerComponent],
  template: `
    @if (loadingTemplate()) {
      <app-loading-spinner message="Loading template..." />
    } @else {
      <div class="builder-page">
        <header class="page-header">
          <div>
            <h1>{{ isNew() ? 'New Template' : 'Edit Template' }}</h1>
            <p class="subtitle">{{ isNew() ? 'Create a new question template' : 'Modify your question template' }}</p>
          </div>
          <p-button
            label="Back to Templates"
            severity="secondary"
            [outlined]="true"
            icon="pi pi-arrow-left"
            (onClick)="goBack()" />
        </header>

        @if (successMsg()) {
          <p-message severity="success" [text]="successMsg()" styleClass="w-full msg" />
        }
        @if (errorMsg()) {
          <p-message severity="error" [text]="errorMsg()" styleClass="w-full msg" />
        }

        <form [formGroup]="form">
          <div class="field title-field">
            <label>Template Title</label>
            <input
              pInputText
              formControlName="title"
              placeholder="e.g. JavaScript Fundamentals"
              class="w-full" />
          </div>

          <div formArrayName="questions" class="questions-list">
            @for (q of questionsArray.controls; track $index; let i = $index) {
              <div [formGroupName]="i" class="question-block glass-card" [@.disabled]="false">
                <div class="question-header">
                  <span class="question-number">Q{{ i + 1 }}</span>
                  <p-select
                    formControlName="type"
                    [options]="questionTypeOptions"
                    optionLabel="label"
                    optionValue="value"
                    placeholder="Question type"
                    (onChange)="onTypeChange(i)" />
                  <button
                    type="button"
                    class="remove-btn"
                    (click)="removeQuestion(i)"
                    aria-label="Remove question">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                         fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </div>

                <div class="field">
                  <label>Question Text</label>
                  <input
                    pInputText
                    formControlName="text"
                    placeholder="Enter your question..."
                    class="w-full" />
                </div>

                @if (getQuestionType(i) !== 'text') {
                  <div class="options-section">
                    <label class="options-label">Answer Options</label>
                    <div formArrayName="options" class="options-builder">
                      @for (opt of getOptions(i).controls; track $index; let j = $index) {
                        <div [formGroupName]="j" class="option-row">
                          <input
                            pInputText
                            formControlName="text"
                            [placeholder]="'Option ' + (j + 1)"
                            class="option-input" />
                          <button
                            type="button"
                            class="remove-option-btn"
                            (click)="removeOption(i, j)"
                            [disabled]="getOptions(i).length <= 2">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                                 fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <line x1="5" y1="12" x2="19" y2="12"/>
                            </svg>
                          </button>
                        </div>
                      }
                    </div>
                    <p-button
                      type="button"
                      label="Add Option"
                      severity="secondary"
                      [outlined]="true"
                      size="small"
                      (onClick)="addOption(i)" />
                  </div>

                  @if (getQuestionType(i) === 'single_choice') {
                    <div class="field">
                      <label>Correct Answer</label>
                      <p-select
                        formControlName="correctOptionId"
                        [options]="getOptionChoices(i)"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Select correct option" />
                    </div>
                  }
                }
              </div>
            }
          </div>

          <div class="builder-actions">
            <p-button
              type="button"
              label="Add Question"
              severity="secondary"
              [outlined]="true"
              icon="pi pi-plus"
              (onClick)="addQuestion()" />
            <p-button
              type="button"
              [label]="isNew() ? 'Save Template' : 'Update Template'"
              [loading]="saving()"
              [disabled]="form.invalid || saving() || questionsArray.length === 0"
              (onClick)="saveTemplate()" />
          </div>
        </form>
      </div>
    }
  `,
  styles: [`
    .builder-page { max-width: 800px; }
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .page-header h1 { margin: 0; font-size: 1.5rem; font-weight: 700; }
    .subtitle { margin: 4px 0 0; color: var(--color-muted); font-size: 0.875rem; }
    .msg { margin-bottom: 16px; }
    .title-field { margin-bottom: 20px; }
    .questions-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 24px;
    }
    .question-block {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      transition: var(--transition-default);
    }
    .question-header {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .question-number {
      font-weight: 700;
      font-size: 0.875rem;
      color: var(--color-primary);
      background: var(--color-primary-muted);
      padding: 4px 10px;
      border-radius: var(--radius-sm);
    }
    .remove-btn {
      margin-left: auto;
      padding: 6px;
      border: none;
      background: none;
      color: var(--color-muted);
      cursor: pointer;
      border-radius: var(--radius-sm);
      transition: var(--transition-default);
    }
    .remove-btn:hover {
      color: var(--color-danger);
      background: rgba(239, 68, 68, 0.1);
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .field label, .options-label {
      font-size: 0.8125rem;
      font-weight: 500;
      color: var(--color-muted);
    }
    .options-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .options-builder {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .option-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .option-input { flex: 1; }
    .remove-option-btn {
      padding: 8px;
      border: 1px solid var(--color-border);
      background: var(--color-surface);
      color: var(--color-muted);
      border-radius: var(--radius-sm);
      cursor: pointer;
      transition: var(--transition-default);
    }
    .remove-option-btn:hover:not(:disabled) {
      color: var(--color-danger);
      border-color: var(--color-danger);
    }
    .remove-option-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    .builder-actions {
      display: flex;
      gap: 12px;
      justify-content: flex-end;
    }
    .w-full { width: 100%; }
  `],
})
export class TemplateEditorComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly saving = signal(false);
  readonly loadingTemplate = signal(false);
  readonly successMsg = signal('');
  readonly errorMsg = signal('');
  readonly isNew = signal(true);

  private templateId = '';

  readonly questionTypeOptions = [
    { label: 'Single Choice', value: 'single_choice' },
    { label: 'Multiple Choice', value: 'multi_choice' },
    { label: 'Text Answer', value: 'text' },
  ];

  readonly form = this.fb.group({
    title: ['', Validators.required],
    questions: this.fb.array([]),
  });

  get questionsArray(): FormArray {
    return this.form.get('questions') as FormArray;
  }

  ngOnInit(): void {
    this.templateId = this.route.snapshot.paramMap.get('id') || 'new';
    this.isNew.set(this.templateId === 'new');

    if (!this.isNew()) {
      this.loadingTemplate.set(true);
      this.http.get<TestTemplate>(`${environment.apiUrl}/tests/templates/${this.templateId}`).subscribe({
        next: (tmpl) => {
          this.form.get('title')?.setValue(tmpl.title || '');
          if (tmpl.contentSchema?.questions) {
            for (const q of tmpl.contentSchema.questions) {
              this.addQuestionFromData(q);
            }
          }
          this.loadingTemplate.set(false);
        },
        error: () => {
          this.errorMsg.set('Failed to load template.');
          this.loadingTemplate.set(false);
        },
      });
    }
  }

  addQuestion(): void {
    const q = this.fb.group({
      type: ['single_choice', Validators.required],
      text: ['', Validators.required],
      options: this.fb.array([this.createOption(), this.createOption()]),
      correctOptionId: [''],
    });
    this.questionsArray.push(q);
  }

  private addQuestionFromData(question: Question): void {
    const options = 'options' in question
      ? question.options.map(o => this.fb.group({ id: [o.id], text: [o.text, Validators.required] }))
      : [];

    const q = this.fb.group({
      type: [question.type, Validators.required],
      text: [question.text, Validators.required],
      options: this.fb.array(options.length > 0 ? options : []),
      correctOptionId: ['correctOptionId' in question ? question.correctOptionId : ''],
    });
    this.questionsArray.push(q);
  }

  removeQuestion(index: number): void {
    this.questionsArray.removeAt(index);
  }

  getQuestionType(index: number): QuestionType {
    return this.questionsArray.at(index).get('type')?.value ?? 'single_choice';
  }

  getOptions(index: number): FormArray {
    return this.questionsArray.at(index).get('options') as FormArray;
  }

  createOption(): FormGroup {
    return this.fb.group({
      id: [crypto.randomUUID().slice(0, 8)],
      text: ['', Validators.required],
    });
  }

  addOption(questionIndex: number): void {
    this.getOptions(questionIndex).push(this.createOption());
  }

  removeOption(questionIndex: number, optionIndex: number): void {
    this.getOptions(questionIndex).removeAt(optionIndex);
  }

  getOptionChoices(questionIndex: number): { label: string; value: string }[] {
    const opts = this.getOptions(questionIndex);
    return opts.controls.map((c, i) => ({
      label: c.get('text')?.value || `Option ${i + 1}`,
      value: c.get('id')?.value,
    }));
  }

  onTypeChange(index: number): void {
    const type = this.getQuestionType(index);
    const group = this.questionsArray.at(index) as FormGroup;
    if (type === 'text') {
      (group.get('options') as FormArray).clear();
      group.get('correctOptionId')?.setValue('');
    } else if ((group.get('options') as FormArray).length === 0) {
      (group.get('options') as FormArray).push(this.createOption());
      (group.get('options') as FormArray).push(this.createOption());
    }
  }

  saveTemplate(): void {
    if (this.form.invalid || this.questionsArray.length === 0) return;
    this.saving.set(true);
    this.successMsg.set('');
    this.errorMsg.set('');

    const schema = this.buildContentSchema();
    const title = this.form.get('title')?.value || '';
    const body = { title, contentSchema: schema };

    const request$ = this.isNew()
      ? this.http.post(`${environment.apiUrl}/tests/templates`, body)
      : this.http.put(`${environment.apiUrl}/tests/templates/${this.templateId}`, body);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.successMsg.set(this.isNew() ? 'Template created!' : 'Template updated!');
        setTimeout(() => this.router.navigate(['/examiner/templates']), 1000);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to save template.');
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/examiner/templates']);
  }

  private buildContentSchema(): ContentSchema {
    const questions: Question[] = this.questionsArray.controls.map((ctrl, i) => {
      const type = ctrl.get('type')?.value as QuestionType;
      const text = ctrl.get('text')?.value;
      const id = `q${i + 1}`;
      const options = (ctrl.get('options') as FormArray)?.controls.map(optCtrl => ({
        id: optCtrl.get('id')?.value,
        text: optCtrl.get('text')?.value,
      })) ?? [];

      if (type === 'single_choice') {
        return {
          id, type, text, options,
          correctOptionId: ctrl.get('correctOptionId')?.value || options[0]?.id || '',
        };
      }
      if (type === 'multi_choice') {
        return {
          id, type, text, options,
          correctOptionIds: [] as string[],
        };
      }
      return { id, type: 'text' as const, text };
    });

    return { questions };
  }
}
