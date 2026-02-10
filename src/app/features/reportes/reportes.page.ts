import { Component, OnInit, signal } from '@angular/core';
import { FakeApiService } from '../../data/fake-api.service';
import { MesSeed } from '../../models/mes.models';
import { DateRangePickerComponent } from '../../shared/components/date-range-picker.component';
import { ExportButtonComponent } from '../../shared/components/export-button.component';

@Component({
  standalone: true,
  imports: [DateRangePickerComponent, ExportButtonComponent],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold">Reportes Industriales</h1>

      <section class="panel grid gap-2 md:grid-cols-6">
        <app-date-range-picker [from]="dateFrom()" [to]="dateTo()" (rangeChange)="onRange($event)" />
        <select class="rounded border p-2 text-xs" [value]="plantId()" (change)="plantId.set($any($event.target).value); rebuild()">
          <option value="">Todas plantas</option>
          @for (p of plants(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
        </select>
        <select class="rounded border p-2 text-xs" [value]="lineId()" (change)="lineId.set($any($event.target).value); rebuild()">
          <option value="">Todas lineas</option>
          @for (l of lines(); track l.id) { <option [value]="l.id">{{ l.name }}</option> }
        </select>
        <select class="rounded border p-2 text-xs" [value]="shiftId()" (change)="shiftId.set($any($event.target).value); rebuild()">
          <option value="">Todos turnos</option>
          @for (s of shifts(); track s.id) { <option [value]="s.id">{{ s.name }}</option> }
        </select>
      </section>

      <section class="panel">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-sm font-semibold">1) OEE historico</h3>
          <app-export-button label="OEE" filename="reporte_oee" [rows]="oeeRows()" />
        </div>
        <div class="mb-2 grid gap-2 text-xs md:grid-cols-4">
          <div class="rounded border p-2">Disponibilidad: <b>{{ oeeAvailability() }}%</b></div>
          <div class="rounded border p-2">Rendimiento: <b>{{ oeePerformance() }}%</b></div>
          <div class="rounded border p-2">Calidad: <b>{{ oeeQuality() }}%</b></div>
          <div class="rounded border p-2">OEE: <b>{{ oeeTotal() }}%</b></div>
        </div>
        <div class="flex h-24 items-end gap-2">
          @for (point of oeeTrend(); track $index) {
            <div class="flex flex-1 flex-col items-center">
              <div class="w-full rounded-t bg-industrial-700" [style.height.%]="point"></div>
            </div>
          }
        </div>
      </section>

      <section class="panel">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-sm font-semibold">2) Reporte de Paros (Pareto)</h3>
          <app-export-button label="Paros" filename="reporte_paros" [rows]="paretoRows()" />
        </div>
        @for (item of paretoRows(); track item.causa) {
          <div class="mb-2">
            <div class="mb-1 flex justify-between text-xs"><span>{{ item.causa }}</span><span>{{ item.minutos }} min</span></div>
            <div class="h-2 rounded bg-slate-200 dark:bg-slate-700">
              <div class="h-2 rounded bg-red-600" [style.width.%]="item.pct"></div>
            </div>
          </div>
        }
      </section>

      <section class="panel">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-sm font-semibold">3) Calidad</h3>
          <app-export-button label="Calidad" filename="reporte_calidad" [rows]="qualityRows()" />
        </div>
        <table class="w-full text-sm">
          <thead><tr class="border-b text-left"><th class="py-1">Producto</th><th>Scrap</th><th>NC causa</th><th>Rechazo turno</th></tr></thead>
          <tbody>
            @for (row of qualityRows(); track row.producto + row.turno) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ row.producto }}</td><td>{{ row.scrap }}</td><td>{{ row.ncCausa }}</td><td>{{ row.rechazoTurno }}%</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section class="panel">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-sm font-semibold">4) Inventarios</h3>
          <app-export-button label="Inventarios" filename="reporte_inventarios" [rows]="inventoryRows()" />
        </div>
        <table class="w-full text-sm">
          <thead><tr class="border-b text-left"><th class="py-1">Item</th><th>Almacen</th><th>Stock</th><th>Rotacion simple</th><th>Consumo orden</th></tr></thead>
          <tbody>
            @for (row of inventoryRows(); track row.item + row.almacen) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ row.item }}</td><td>{{ row.almacen }}</td><td>{{ row.stock }}</td><td>{{ row.rotacion }}</td><td>{{ row.consumoOrden }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section class="panel space-y-2">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">5) Trazabilidad</h3>
          <app-export-button label="Trazabilidad" filename="reporte_trazabilidad" [rows]="traceRows()" />
        </div>
        <div class="grid gap-2 md:grid-cols-3">
          <input class="rounded border p-2 text-xs" placeholder="Lote PT" [value]="traceLot()" (input)="traceLot.set($any($event.target).value)" />
          <input class="rounded border p-2 text-xs" placeholder="Orden" [value]="traceOrder()" (input)="traceOrder.set($any($event.target).value)" />
          <button class="rounded border px-3 py-1 text-xs" (click)="buildTrace()">Buscar</button>
        </div>
        <table class="w-full text-sm">
          <thead><tr class="border-b text-left"><th class="py-1">Nodo</th><th>Valor</th></tr></thead>
          <tbody>
            @for (row of traceRows(); track row.nodo + row.valor) {
              <tr class="border-b border-slate-200 dark:border-slate-800"><td class="py-1">{{ row.nodo }}</td><td>{{ row.valor }}</td></tr>
            }
          </tbody>
        </table>
      </section>
    </section>
  `
})
export class ReportesPageComponent implements OnInit {
  private seed: MesSeed | null = null;
  plants = signal<Array<{ id: string; name: string }>>([]);
  lines = signal<Array<{ id: string; name: string; plantId: string }>>([]);
  shifts = signal<Array<{ id: string; name: string }>>([]);
  dateFrom = signal('');
  dateTo = signal('');
  plantId = signal('');
  lineId = signal('');
  shiftId = signal('');

  oeeAvailability = signal(0);
  oeePerformance = signal(0);
  oeeQuality = signal(0);
  oeeTotal = signal(0);
  oeeTrend = signal<number[]>([]);
  paretoRows = signal<Array<{ causa: string; minutos: number; pct: number }>>([]);
  qualityRows = signal<Array<{ producto: string; scrap: number; ncCausa: string; turno: string; rechazoTurno: number }>>([]);
  inventoryRows = signal<Array<{ item: string; almacen: string; stock: number; rotacion: string; consumoOrden: number }>>([]);
  oeeRows = signal<Record<string, unknown>[]>([]);
  traceRows = signal<Array<{ nodo: string; valor: string }>>([]);
  traceLot = signal('');
  traceOrder = signal('');

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.api.getSeed().subscribe((seed) => {
      this.seed = seed;
      this.plants.set(seed.plants.map((p) => ({ id: p.id, name: p.name })));
      this.lines.set(seed.lines.map((l) => ({ id: l.id, name: l.name, plantId: l.plantId })));
      this.shifts.set(seed.shifts.map((s) => ({ id: s.id, name: s.name })));
      this.buildTrace();
      this.rebuild();
    });
  }

  onRange(range: { from: string; to: string }): void {
    this.dateFrom.set(range.from);
    this.dateTo.set(range.to);
    this.rebuild();
  }

  rebuild(): void {
    if (!this.seed) return;
    const orders = this.seed.orders.filter((o) => {
      const byLine = !this.lineId() || o.lineId === this.lineId();
      const byPlant = !this.plantId() || this.lines().find((l) => l.id === o.lineId)?.plantId === this.plantId();
      const byShift = !this.shiftId() || o.shiftId === this.shiftId();
      const byFrom = !this.dateFrom() || o.startAt.slice(0, 10) >= this.dateFrom();
      const byTo = !this.dateTo() || o.startAt.slice(0, 10) <= this.dateTo();
      return byLine && byPlant && byShift && byFrom && byTo;
    });
    const dts = this.seed.downtimes.filter((d) => orders.some((o) => o.id === d.orderId));
    const quality = this.seed.qualityInspections.filter((q) => orders.some((o) => o.id === q.orderId));

    const totalGood = orders.reduce((a, o) => a + o.goodQty, 0);
    const totalActual = orders.reduce((a, o) => a + o.actualQty, 0);
    const dtMin = dts.reduce((a, d) => a + d.minutes, 0);
    const availability = Math.round(Math.max(0.5, 1 - dtMin / Math.max(1, orders.length * 8 * 60)) * 100);
    const performance = Math.round((totalActual / Math.max(1, orders.reduce((a, o) => a + o.targetQty, 0))) * 100);
    const qualityPct = Math.round((totalGood / Math.max(1, totalActual)) * 100);
    const oee = Math.round((availability / 100) * (performance / 100) * (qualityPct / 100) * 100);

    this.oeeAvailability.set(availability);
    this.oeePerformance.set(performance);
    this.oeeQuality.set(qualityPct);
    this.oeeTotal.set(oee);
    this.oeeTrend.set(Array.from({ length: 12 }, (_, i) => Math.max(30, Math.min(100, oee + ((i % 4) - 2) * 4))));
    this.oeeRows.set([{ disponibilidad: availability, rendimiento: performance, calidad: qualityPct, oee }]);

    const totalDowntime = dts.reduce((a: number, d: any) => a + d.minutes, 0) || 1;
    const grouped = dts.reduce((acc: Record<string, number>, dt) => {
      acc[dt.causeGroup] = (acc[dt.causeGroup] ?? 0) + dt.minutes;
      return acc;
    }, {});
    this.paretoRows.set(
      Object.entries(grouped)
        .map(([causa, minutos]) => ({ causa, minutos, pct: Math.round((minutos / totalDowntime) * 100) }))
        .sort((a, b) => b.minutos - a.minutos)
    );

    const rejByShift = quality.reduce((acc: Record<string, { total: number; rejected: number }>, q) => {
      const item = acc[q.shiftId] ?? { total: 0, rejected: 0 };
      item.total += 1;
      if (q.decision === 'Rechazada') item.rejected += 1;
      acc[q.shiftId] = item;
      return acc;
    }, {});
    const ncByCause = this.seed.nonConformities.reduce((acc: Record<string, number>, nc) => {
      acc[nc.cause] = (acc[nc.cause] ?? 0) + 1;
      return acc;
    }, {});
    this.qualityRows.set(
      orders.slice(0, 14).map((o, idx) => ({
        producto: o.productId,
        scrap: o.scrapQty,
        ncCausa: Object.keys(ncByCause)[idx % Math.max(1, Object.keys(ncByCause).length)] ?? '-',
        turno: o.shiftId,
        rechazoTurno: Math.round(((rejByShift[o.shiftId]?.rejected ?? 0) / Math.max(1, rejByShift[o.shiftId]?.total ?? 1)) * 100)
      }))
    );

    const consumptionByOrder = this.seed.orderConsumptions.reduce((acc: Record<string, number>, c) => {
      acc[c.orderId] = (acc[c.orderId] ?? 0) + c.qty;
      return acc;
    }, {});
    this.inventoryRows.set(
      this.seed.inventoryStocks
        .filter((s) => s.stock < s.max)
        .slice(0, 20)
        .map((s) => ({
          item: s.itemId,
          almacen: s.warehouse,
          stock: s.stock,
          rotacion: (s.stock / Math.max(1, s.max)).toFixed(2),
          consumoOrden: Math.round(consumptionByOrder[orders[0]?.id] ?? 0)
        }))
    );
  }

  buildTrace(): void {
    if (!this.seed) return;
    const lot = this.seed.lots.find((l) => (!this.traceLot() || l.id.includes(this.traceLot())) && (!this.traceOrder() || l.orderId.includes(this.traceOrder())));
    if (!lot) {
      this.traceRows.set([]);
      return;
    }
    this.traceRows.set([
      { nodo: 'Lote PT', valor: lot.id },
      { nodo: 'Orden', valor: lot.orderId },
      { nodo: 'Producto', valor: lot.productId },
      { nodo: 'Linea', valor: lot.lineId },
      { nodo: 'Turno', valor: lot.shiftId },
      { nodo: 'Operador', valor: lot.operatorId },
      { nodo: 'Lote MP', valor: lot.materialLotId }
    ]);
  }
}
