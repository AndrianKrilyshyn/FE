import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES),
  },
  {
    path: 'test/:accessCode',
    loadChildren: () => import('./features/candidate/candidate.routes').then(m => m.CANDIDATE_ROUTES),
  },
  {
    path: 'examiner',
    loadChildren: () => import('./features/examiner/examiner.routes').then(m => m.EXAMINER_ROUTES),
    canActivate: [authGuard, roleGuard],
    data: { role: 'EXAMINER' },
  },
  { path: '**', redirectTo: 'auth/login' },
];
