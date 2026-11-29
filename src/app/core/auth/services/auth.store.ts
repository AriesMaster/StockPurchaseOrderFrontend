import { Injectable, computed, signal } from '@angular/core';
import { AuthResponse } from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly session = signal<AuthResponse | null>(null);
  private readonly demo = signal(false);
  readonly isDemo = computed(() => this.demo());
  readonly demoError = signal('');
  enterDemo(): void { this.session.set(null); this.demo.set(true); this.demoError.set(''); }
  readonly user = computed(() => this.session()?.user ?? null);
  readonly accessToken = computed(() => this.session()?.accessToken ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly role = computed(() => this.demo() ? 'DEMO_VIEWER' as const : this.user()?.role ?? null);

  setSession(response: AuthResponse): void {
    this.demo.set(false);
    this.session.set(response);
  }

  clear(): void {
    this.demo.set(false);
    this.session.set(null);
  }
}
