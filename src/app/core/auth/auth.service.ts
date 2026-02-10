import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { User, UserRole } from '../../models/mes.models';

interface LoginPayload {
  username: string;
  password: string;
  role: UserRole;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageKey = 'mes.auth.user';
  private readonly _user = signal<User | null>(this.readStoredUser());
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => !!this._user()?.token);

  constructor(private router: Router) {}

  login(payload: LoginPayload): boolean {
    if (!payload.username || payload.password.length < 4) return false;
    const user: User = {
      id: crypto.randomUUID(),
      name: payload.username,
      role: payload.role,
      token: `token_${Date.now()}`,
      context: {
        shiftId: 'S1',
        lineId: 'L1',
        station: 'ST-01'
      }
    };
    this._user.set(user);
    localStorage.setItem(this.storageKey, JSON.stringify(user));
    return true;
  }

  logout(): void {
    this._user.set(null);
    localStorage.removeItem(this.storageKey);
    this.router.navigate(['/login']);
  }

  getToken(): string | undefined {
    return this._user()?.token;
  }

  private readStoredUser(): User | null {
    const raw = localStorage.getItem(this.storageKey);
    return raw ? (JSON.parse(raw) as User) : null;
  }
}
