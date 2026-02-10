import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <main class="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
      <section class="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900">
        <h1 class="text-2xl font-bold">Prodexa MES</h1>
        <p class="mt-1 text-sm text-slate-500">Control de ejecucion y planta</p>

        <form class="mt-4 space-y-3" [formGroup]="form" (ngSubmit)="submit()">
          <input class="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800" placeholder="Usuario" formControlName="username" />
          <input class="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800" type="password" placeholder="Password" formControlName="password" />
          <select class="w-full rounded border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800" formControlName="role">
            <option>Operador</option><option>Supervisor</option><option>Calidad</option><option>Mantenimiento</option><option>Gerencia</option>
          </select>
          <button class="w-full rounded bg-industrial-700 py-2 font-semibold text-white" [disabled]="form.invalid">Ingresar</button>
        </form>
      </section>
    </main>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  form = this.fb.nonNullable.group({
    username: ['operador1', Validators.required],
    password: ['1234', [Validators.required, Validators.minLength(4)]],
    role: ['Supervisor' as const, Validators.required]
  });

  constructor(private auth: AuthService, private router: Router) {}

  submit(): void {
    if (!this.auth.login(this.form.getRawValue())) return;
    this.router.navigate(['/app/dashboard']);
  }
}
