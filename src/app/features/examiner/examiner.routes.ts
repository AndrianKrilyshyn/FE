import { Routes } from '@angular/router';
import { ExaminerLayoutComponent } from './layout/examiner-layout.component';

export const EXAMINER_ROUTES: Routes = [
  {
    path: '',
    component: ExaminerLayoutComponent,
    children: [
      { path: '', redirectTo: 'tests', pathMatch: 'full' },
      {
        path: 'templates',
        loadComponent: () => import('./templates/template-list.component').then(m => m.TemplateListComponent),
      },
      {
        path: 'templates/:id/edit',
        loadComponent: () => import('./templates/template-editor.component').then(m => m.TemplateEditorComponent),
      },
      {
        path: 'tests',
        loadComponent: () => import('./tests/tests-list.component').then(m => m.TestsListComponent),
      },
      {
        path: 'reports',
        loadComponent: () => import('./reports/reports.component').then(m => m.ReportsComponent),
      },
    ],
  },
];
