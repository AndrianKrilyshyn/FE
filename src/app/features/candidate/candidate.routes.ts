import { Routes } from '@angular/router';

export const CANDIDATE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./test-entry/test-entry.component').then(m => m.TestEntryComponent),
  },
  {
    path: 'check',
    loadComponent: () => import('./equipment-check/equipment-check.component').then(m => m.EquipmentCheckComponent),
  },
  {
    path: 'run',
    loadComponent: () => import('./test-runner/test-runner.component').then(m => m.TestRunnerComponent),
  },
];
