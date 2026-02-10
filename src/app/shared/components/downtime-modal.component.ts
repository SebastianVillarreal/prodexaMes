import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

@Component({
  selector: 'app-downtime-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    @if (open) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div class="w-full max-w-md rounded-lg bg-white p-4 dark:bg-slate-900">
          <h3 class="text-lg font-semibold">Registrar paro</h3>
          <form class="mt-3 space-y-2" [formGroup]="form" (ngSubmit)="submit()">
            <input class="w-full rounded border p-2" formControlName="orderId" placeholder="Orden" />
            <select class="w-full rounded border p-2" formControlName="causeGroup">
              <option>Mecanico</option><option>Electrico</option><option>Material</option><option>Calidad</option>
              <option>Operador</option><option>Logistica</option><option>Setup</option>
            </select>
            <input type="number" class="w-full rounded border p-2" formControlName="minutes" placeholder="Minutos" />
            <div class="flex justify-end gap-2">
              <button type="button" class="rounded border px-3 py-1" (click)="closed.emit()">Cancelar</button>
              <button class="rounded bg-industrial-700 px-3 py-1 text-white" [disabled]="form.invalid">Guardar</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DowntimeModalComponent {
  @Input() open = false;
  @Output() saved = new EventEmitter<{ orderId: string; causeGroup: string; minutes: number }>();
  @Output() closed = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  form = this.fb.nonNullable.group({
    orderId: ['', Validators.required],
    causeGroup: ['Mecanico', Validators.required],
    minutes: [10, [Validators.required, Validators.min(1)]]
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saved.emit(this.form.getRawValue());
    this.closed.emit();
  }
}
