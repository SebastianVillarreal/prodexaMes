import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { FakeApiService } from '../../data/fake-api.service';
import { TraceTreeComponent } from '../../shared/components/trace-tree.component';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { MesSeed } from '../../models/mes.models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, TraceTreeComponent, DataTableComponent],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold">Trazabilidad</h1>

      <form class="panel grid gap-2 md:grid-cols-4" [formGroup]="form" (ngSubmit)="search()">
        <input class="rounded border p-2" formControlName="lot" placeholder="Lote" />
        <input class="rounded border p-2" formControlName="product" placeholder="Producto" />
        <input class="rounded border p-2" formControlName="order" placeholder="Orden" />
        <input class="rounded border p-2" formControlName="date" placeholder="Fecha (YYYY-MM-DD)" />
        <button class="rounded bg-industrial-700 p-2 text-white md:col-span-4">Buscar</button>
      </form>

      <app-trace-tree [nodes]="traceNodes()" />
      <app-data-table [rows]="results()" [pageSize]="8" />
    </section>
  `
})
export class TrazabilidadPageComponent implements OnInit {
  private fb = inject(FormBuilder);
  form = this.fb.nonNullable.group({ lot: [''], product: [''], order: [''], date: [''] });
  results = signal<Record<string, string | number>[]>([]);
  traceNodes = signal<Array<{ label: string; value: string }>>([]);
  private dataset: MesSeed | null = null;

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.api.getSeed().subscribe((seed) => {
      this.dataset = seed;
      this.results.set(seed.lots.slice(0, 20).map((l) => ({ lote: l.id, producto: l.productId, orden: l.orderId, linea: l.lineId, turno: l.shiftId, operador: l.operatorId, loteMP: l.materialLotId, fecha: l.createdAt.slice(0, 10) })));
    });
  }

  search(): void {
    if (!this.dataset) return;
    const q = this.form.getRawValue();
    const rows = this.dataset.lots.filter((l) =>
      (!q.lot || l.id.includes(q.lot)) &&
      (!q.product || l.productId.includes(q.product)) &&
      (!q.order || l.orderId.includes(q.order)) &&
      (!q.date || l.createdAt.startsWith(q.date))
    );
    const mapped = rows.map((l) => ({ lote: l.id, producto: l.productId, orden: l.orderId, linea: l.lineId, turno: l.shiftId, operador: l.operatorId, loteMP: l.materialLotId, fecha: l.createdAt.slice(0, 10) }));
    this.results.set(mapped);

    const first = rows[0];
    if (first) {
      this.traceNodes.set([
        { label: 'Producto terminado', value: first.productId },
        { label: 'Orden', value: first.orderId },
        { label: 'Linea', value: first.lineId },
        { label: 'Turno', value: first.shiftId },
        { label: 'Operador', value: first.operatorId },
        { label: 'Lote MP', value: first.materialLotId }
      ]);
    }
  }
}
