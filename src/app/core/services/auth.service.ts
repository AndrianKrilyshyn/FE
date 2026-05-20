import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, JwtPayload, Role } from '../models/user.model';
import { LoginRequest, RegisterRequest, AuthResponse } from '../models/api-responses.model';

const TOKEN_KEY = 'auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(this.storedToken());
  private readonly _user = signal<User | null>(this.decodeUser(this.storedToken()));

  readonly currentUser = this._user.asReadonly();
  readonly isAuthenticated = computed(() => !!this._user() && !this.isTokenExpired());
  readonly role = computed<Role | null>(() => this._user()?.role ?? null);

  login(request: LoginRequest) {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, request).pipe(
      tap(res => this.setSession(res.token)),
    );
  }

  register(request: RegisterRequest) {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, request).pipe(
      tap(res => this.setSession(res.token)),
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this._token();
  }

  /** Navigate to the examiner dashboard (only role with full auth) */
  navigateToDashboard(): void {
    const r = this.role();
    if (r === 'EXAMINER') {
      this.router.navigate(['/examiner']);
    } else {
      // Candidates don't use JWT auth — redirect to login
      this.router.navigate(['/auth/login']);
    }
  }

  private setSession(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    this._token.set(token);
    this._user.set(this.decodeUser(token));
  }

  private storedToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private isTokenExpired(): boolean {
    const token = this._token();
    if (!token) return true;
    const payload = this.parseJwt(token);
    if (!payload) return true;
    return Date.now() >= payload.exp * 1000;
  }

  private decodeUser(token: string | null): User | null {
    if (!token) return null;
    const payload = this.parseJwt(token);
    if (!payload) return null;
    return {
      id: payload.sub,
      email: payload.email,
      fullName: '',
      role: payload.role,
    };
  }

  private parseJwt(token: string): JwtPayload | null {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }
}
