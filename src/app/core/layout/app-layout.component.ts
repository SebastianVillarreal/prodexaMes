import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Component({
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-50" [class.dark]="darkMode()">
      <div class="flex">
        <aside class="min-h-screen w-64 bg-industrial-900 p-4 text-white">
          <h2 class="mb-6 text-lg font-bold">Prodexa MES</h2>
          <nav class="space-y-1 text-sm">
            @for (item of menu; track item.path) {
              <a [routerLink]="item.path" routerLinkActive="bg-industrial-700" class="block rounded px-3 py-2 hover:bg-industrial-700">{{ item.label }}</a>
            }
          </nav>
        </aside>

        <main class="flex-1">
          <header class="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <div class="flex items-center gap-2 text-xs">
              <span class="rounded bg-slate-200 px-2 py-1 dark:bg-slate-700">Usuario: {{ auth.user()?.name }}</span>
              <span class="rounded bg-slate-200 px-2 py-1 dark:bg-slate-700">Turno: {{ auth.user()?.context?.shiftId }}</span>
              <span class="rounded bg-slate-200 px-2 py-1 dark:bg-slate-700">Linea: {{ auth.user()?.context?.lineId }}</span>
            </div>
            <div class="flex items-center gap-2">
              <button class="rounded border px-2 py-1 text-xs" (click)="darkMode.set(!darkMode())">Dark/Light</button>
              <button class="rounded border px-2 py-1 text-xs" routerLink="/app/paros">Registrar paro</button>
              <button class="rounded border px-2 py-1 text-xs" routerLink="/app/ordenes">Finalizar orden</button>
              <button class="rounded bg-red-600 px-2 py-1 text-xs text-white" (click)="auth.logout()">Salir</button>
            </div>
          </header>

          <div class="p-4">
            <router-outlet />
          </div>
        </main>
      </div>
    </div>
  `
})
export class AppLayoutComponent {
  darkMode = signal(false);
  menu = [
    { path: '/app/dashboard', label: 'Dashboard' },
    { path: '/app/ordenes', label: 'Ordenes' },
    { path: '/app/paros', label: 'Paros' },
    { path: '/app/turnos', label: 'Turnos' },
    { path: '/app/calidad', label: 'Calidad' },
    { path: '/app/trazabilidad', label: 'Trazabilidad' },
    { path: '/app/inventarios', label: 'Inventarios' },
    { path: '/app/bom', label: 'BOM' },
    { path: '/app/mantenimiento', label: 'Mantenimiento' },
    { path: '/app/reportes', label: 'Reportes' },
    { path: '/app/admin', label: 'Admin' }
  ];

  constructor(public auth: AuthService) {}
}
