import { Component, OnInit, signal } from '@angular/core';
import { DowntimeModalComponent } from '../../shared/components/downtime-modal.component';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { FakeApiService } from '../../data/fake-api.service';
import { Downtime } from '../../models/mes.models';

@Component({
  standalone: true,
  imports: [DowntimeModalComponent, DataTableComponent],
  template: `
    <section class="space-y-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-bold">Control de Paros</h1>
        <button class="rounded bg-red-600 px-3 py-2 text-white" (click)="modalOpen.set(true)">Registrar paro</button>
      </div>

      <section class="panel">
        <h3 class="mb-2 text-sm font-semibold">Pareto de paros</h3>
        @for (item of pareto; track item.cause) {
          <div class="mb-2">
            <div class="mb-1 flex justify-between text-xs">
              <span>{{ item.cause }}</span><span>{{ item.minutes }} min</span>
            </div>
            <div class="h-2 rounded bg-slate-200 dark:bg-slate-700">
              <div class="h-2 rounded bg-red-500" [style.width.%]="item.pct"></div>
            </div>
          </div>
        }
      </section>

      <section class="panel">
        <h3 class="mb-2 text-sm font-semibold">Paros mecanicos/electricos para OT</h3>
        <div class="space-y-1 text-xs">
          @for (item of actionableDowntimes(); track item.id) {
            <div class="flex items-center justify-between rounded border border-slate-200 p-2 dark:border-slate-800">
              <span>{{ item.id }} | {{ item.causeGroup }} | {{ item.assetId ?? 'Sin equipo' }} | {{ item.minutes }} min</span>
              <button class="rounded border px-2 py-1" (click)="generateWorkOrder(item.id)" [disabled]="!item.assetId">Generar OT</button>
            </div>
          }
        </div>
      </section>

      <app-data-table [rows]="rows()" [pageSize]="15" />
      <app-downtime-modal [open]="modalOpen()" (closed)="modalOpen.set(false)" (saved)="saveDowntime($event)" />
    </section>
  `
})
export class ParosPageComponent implements OnInit {
  modalOpen = signal(false);
  downtimes = signal<Downtime[]>([]);
  pareto: Array<{ cause: string; minutes: number; pct: number }> = [];

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.load();
  }

  rows(): Record<string, string | number>[] {
    return this.downtimes().map((d) => ({
      id: d.id,
      linea: d.lineId,
      orden: d.orderId,
      equipo: d.assetId ?? '-',
      causa: d.causeGroup,
      detalle: d.causeDetail,
      minutos: d.minutes,
      impacto: d.economicImpact,
      accion: (d.causeGroup === 'Mecanico' || d.causeGroup === 'Electrico') ? 'Generar OT' : '-'
    }));
  }

  actionableDowntimes(): Downtime[] {
    return this.downtimes().filter((d) => d.causeGroup === 'Mecanico' || d.causeGroup === 'Electrico').slice(0, 8);
  }

  generateWorkOrder(downtimeId: string): void {
    this.api.generateWorkOrderFromDowntime(downtimeId).subscribe(() => this.load());
  }

  saveDowntime(payload: { orderId: string; causeGroup: string; minutes: number }): void {
    this.api.addDowntime({
      orderId: payload.orderId,
      causeGroup: payload.causeGroup as Downtime['causeGroup'],
      minutes: payload.minutes
    }).subscribe(() => this.load());
  }

  private load(): void {
    this.api.listDowntimes().subscribe((dts) => {
      this.downtimes.set(dts);
      const total = dts.reduce((a, d) => a + d.minutes, 0) || 1;
      const grouped = dts.reduce<Record<string, number>>((acc, d) => {
        acc[d.causeGroup] = (acc[d.causeGroup] ?? 0) + d.minutes;
        return acc;
      }, {});
      this.pareto = Object.entries(grouped)
        .map(([cause, minutes]) => ({ cause, minutes, pct: (minutes / total) * 100 }))
        .sort((a, b) => b.minutes - a.minutes);
    });
  }
}
