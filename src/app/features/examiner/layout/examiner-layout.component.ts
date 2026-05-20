import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-examiner-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="examiner-layout">
      <aside class="sidebar glass-card">
        <div class="sidebar-logo">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
               fill="none" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          <span class="logo-text">ProctorAI</span>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/examiner/templates" routerLinkActive="active" class="nav-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/>
              <line x1="9" y1="15" x2="15" y2="15"/>
            </svg>
            <span>Templates</span>
          </a>
          <a routerLink="/examiner/tests" routerLinkActive="active" class="nav-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="7"/>
              <rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/>
            </svg>
            <span>Tests</span>
          </a>
          <a routerLink="/examiner/reports" routerLinkActive="active" class="nav-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"/>
              <line x1="12" y1="20" x2="12" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="14"/>
            </svg>
            <span>Reports</span>
          </a>
        </nav>

        <button class="nav-item logout-btn" (click)="onLogout()">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
               fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span>Sign Out</span>
        </button>
      </aside>

      <main class="main-content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .examiner-layout {
      display: flex;
      min-height: 100vh;
    }
    .sidebar {
      width: 240px;
      padding: 24px 16px;
      display: flex;
      flex-direction: column;
      border-radius: 0;
      border-right: 1px solid var(--glass-border);
      border-left: none;
      border-top: none;
      border-bottom: none;
      position: sticky;
      top: 0;
      height: 100vh;
    }
    .sidebar-logo {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 12px;
      margin-bottom: 32px;
    }
    .logo-text {
      font-size: 1.125rem;
      font-weight: 700;
      color: var(--color-text);
    }
    .sidebar-nav {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
    }
    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      color: var(--color-muted);
      font-size: 0.875rem;
      font-weight: 500;
      transition: var(--transition-default);
      text-decoration: none;
      border: none;
      background: none;
      cursor: pointer;
      width: 100%;
      text-align: left;
    }
    .nav-item:hover {
      color: var(--color-text);
      background: var(--color-surface-hover);
    }
    .nav-item.active {
      color: var(--color-primary);
      background: var(--color-primary-muted);
    }
    .logout-btn {
      margin-top: auto;
      color: var(--color-danger);
    }
    .logout-btn:hover {
      background: rgba(239, 68, 68, 0.1);
    }
    .main-content {
      flex: 1;
      padding: 32px;
      overflow-y: auto;
    }
  `],
})
export class ExaminerLayoutComponent {
  private readonly auth = inject(AuthService);

  onLogout(): void {
    this.auth.logout();
  }
}
