import { Injectable, computed, signal } from '@angular/core';
import { LoginResponse, UserProfile } from '../models/api.models';

export const AUTH_TOKEN_STORAGE_KEY = 'lira_auth_token';
export const AUTH_USER_STORAGE_KEY = 'lira_auth_user';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly tokenSignal = signal<string | null>(this.loadInitialToken());
  private readonly userSignal = signal<UserProfile | null>(this.loadInitialUser());

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();

  readonly isAuthenticated = computed(() => Boolean(this.tokenSignal() && this.userSignal()));
  readonly isAdmin = computed(() => this.userSignal()?.role === 'ADMIN');
  readonly canAccessKitchen = computed(() => {
    const role = this.userSignal()?.role;
    return role === 'ADMIN' || role === 'KITCHEN';
  });

  setSession(response: LoginResponse): void {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, response.accessToken);
    localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(response.user));
    this.tokenSignal.set(response.accessToken);
    this.userSignal.set(response.user);
  }

  logout(): void {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    this.tokenSignal.set(null);
    this.userSignal.set(null);
  }

  private loadInitialToken(): string | null {
    return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  }

  private loadInitialUser(): UserProfile | null {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  }
}
