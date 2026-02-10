import { Component, OnInit, signal } from '@angular/core';
import { FakeApiService } from '../../data/fake-api.service';
import { KpiCardComponent } from '../../shared/components/kpi-card.component';
import { ProductionTimelineComponent } from '../../shared/components/production-timeline.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { formatPct } from '../../shared/utils/format.util';

@Component({
  standalone: true,
  imports: [KpiCardComponent, ProductionTimelineComponent, StatusBadgeComponent],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold">Dashboard Operativo MES</h1>

      <div class="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        <app-kpi-card title="OEE Global" [value]="pct(kpis().oee)" [trend]="2" />
        <app-kpi-card title="Disponibilidad" [value]="pct(kpis().availability)" [trend]="1" />
        <app-kpi-card title="Rendimiento" [value]="pct(kpis().performance)" [trend]="-1" />
        <app-kpi-card title="Calidad" [value]="pct(kpis().quality)" [trend]="1" />
        <app-kpi-card title="Piezas Buenas" [value]="kpis().goodPieces.toLocaleString()" [trend]="3" />
      </div>
      <div class="grid gap-3 md:grid-cols-3">
        <section class="panel">
          <h3 class="mb-2 text-sm font-semibold">Inventario bajo minimo</h3>
          <p class="text-lg font-bold text-amber-700">{{ kpis().lowInventory }}</p>
          <p class="text-xs text-slate-500">Items en riesgo operativo</p>
        </section>
        <section class="panel md:col-span-2">
          <h3 class="mb-2 text-sm font-semibold">Top alertas inventario</h3>
          <ul class="space-y-1 text-xs">
            @for (item of lowInventoryRows; track item.itemId + item.warehouse) {
              <li>{{ item.itemId }} ({{ item.warehouse }}): {{ item.stock }} / min {{ item.min }}</li>
            }
          </ul>
        </section>
      </div>

      <div class="grid gap-3 xl:grid-cols-3">
        <app-production-timeline [points]="hourlyProduction" />
        <section class="panel">
          <h3 class="mb-3 text-sm font-semibold">Paros por causa</h3>
          @for (item of topDowntimeCauses; track item.cause) {
            <div class="mb-2 flex items-center justify-between text-sm">
              <span>{{ item.cause }}</span>
              <span class="font-semibold">{{ item.minutes }} min</span>
            </div>
          }
        </section>
        <section class="panel">
          <h3 class="mb-3 text-sm font-semibold">MTTR / MTBF</h3>
          <p class="text-sm">MTTR: <b>{{ mttr }} min</b></p>
          <p class="text-sm">MTBF: <b>{{ mtbf }} min</b></p>
          <p class="mt-2 text-xs text-slate-500">Horas perdidas: {{ kpis().lostHours }}</p>
          <p class="text-xs text-slate-500">Ordenes activas: {{ kpis().activeOrders }} | Backlog: {{ kpis().backlog }}</p>
        </section>
      </div>

      <section class="panel">
        <h3 class="mb-3 text-sm font-semibold">Estado en Vivo</h3>
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          @for (line of liveLines; track line.id) {
            <article class="rounded border border-slate-200 p-3 dark:border-slate-800">
              <div class="flex items-center justify-between">
                <h4 class="font-semibold">{{ line.name }}</h4>
                <app-status-badge [status]="line.status" />
              </div>
              <p class="mt-2 text-xs">Orden: {{ line.orderId }}</p>
              <p class="text-xs">Tiempo actual: {{ line.runtimeMin }} min</p>
              <div class="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700">
                <div class="h-2 rounded-full" [class.bg-emerald-500]="line.status==='RUN'" [class.bg-amber-500]="line.status==='SETUP'" [class.bg-red-500]="line.status==='DOWN'" [class.bg-slate-500]="line.status==='IDLE'" [style.width.%]="line.semaphore"></div>
              </div>
            </article>
          }
        </div>
      </section>
    </section>
  `
})
export class DashboardPageComponent implements OnInit {
  kpis = signal({ oee: 0, availability: 0, performance: 0, quality: 0, goodPieces: 0, scrap: 0, lostHours: 0, activeOrders: 0, backlog: 0, lowInventory: 0 });
  hourlyProduction = [32, 46, 55, 70, 68, 72, 74, 85, 80, 66, 62, 58];
  topDowntimeCauses: { cause: string; minutes: number }[] = [];
  lowInventoryRows: Array<{ itemId: string; warehouse: string; stock: number; min: number }> = [];
  mttr = 0;
  mtbf = 0;
  liveLines: Array<{ id: string; name: string; status: 'RUN' | 'IDLE' | 'DOWN' | 'SETUP'; orderId: string; runtimeMin: number; semaphore: number; }> = [];

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.api.getDashboardKpis().subscribe((v) => this.kpis.set(v));
    this.api.getSeed().subscribe((seed) => {
      const byCause = seed.downtimes.reduce<Record<string, number>>((acc, d) => {
        acc[d.causeGroup] = (acc[d.causeGroup] ?? 0) + d.minutes;
        return acc;
      }, {});
      this.topDowntimeCauses = Object.entries(byCause).map(([cause, minutes]) => ({ cause, minutes })).sort((a, b) => b.minutes - a.minutes).slice(0, 5);
      this.mttr = Math.round(seed.downtimes.reduce((a, d) => a + d.minutes, 0) / seed.downtimes.length);
      this.mtbf = Math.round((seed.orders.length * 8 * 60) / seed.downtimes.length);
      this.lowInventoryRows = seed.inventoryStocks.filter((s) => s.stock < s.min).slice(0, 5).map((s) => ({
        itemId: s.itemId,
        warehouse: s.warehouse,
        stock: s.stock,
        min: s.min
      }));
      this.liveLines = seed.lines.map((line, idx) => ({
        id: line.id,
        name: line.name,
        status: line.status,
        orderId: seed.orders.find((o) => o.lineId === line.id)?.id ?? 'N/A',
        runtimeMin: 15 + idx * 7,
        semaphore: line.status === 'RUN' ? 95 : line.status === 'SETUP' ? 65 : line.status === 'DOWN' ? 15 : 40
      }));
    });
  }

  pct(v: number): string {
    return formatPct(v);
  }
}
