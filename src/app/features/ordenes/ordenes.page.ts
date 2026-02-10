import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FakeApiService } from '../../data/fake-api.service';
import { BomHeader, ProductionOrder } from '../../models/mes.models';
import { DataTableComponent } from '../../shared/components/data-table.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DataTableComponent],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold">Gestion de Ordenes</h1>

      <form class="panel grid gap-2 md:grid-cols-6" [formGroup]="orderForm" (ngSubmit)="saveOrder()">
        <input class="rounded border p-2" placeholder="Orden ID" formControlName="id" />
        <select class="rounded border p-2" formControlName="productId" (change)="onProductChange()">
          @for (p of products(); track p.id) { <option [value]="p.id">{{ p.code }} - {{ p.name }}</option> }
        </select>
        <select class="rounded border p-2" formControlName="lineId">
          @for (line of lines(); track line.id) { <option [value]="line.id">{{ line.name }}</option> }
        </select>
        <select class="rounded border p-2" formControlName="shiftId">
          @for (shift of shifts(); track shift.id) { <option [value]="shift.id">{{ shift.name }}</option> }
        </select>
        <input type="number" class="rounded border p-2" placeholder="Objetivo" formControlName="targetQty" (change)="calculateRequirements()" />
        <select class="rounded border p-2" formControlName="status">
          <option>Planificada</option><option>En Proceso</option><option>Pausada</option><option>Terminada</option><option>Cancelada</option>
        </select>

        <select class="rounded border p-2 md:col-span-2" formControlName="bomHeaderId" (change)="calculateRequirements()">
          @for (bom of bomOptions(); track bom.id) {
            <option [value]="bom.id">{{ bom.version }} - {{ bom.status }}</option>
          }
        </select>
        <button type="button" class="rounded border p-2" (click)="validateAvailability()">Validar disponibilidad</button>
        <label class="flex items-center gap-2 text-xs">
          <input type="checkbox" formControlName="allowReleaseWithWarning" />
          Permitir liberar con warning
        </label>
        <button class="rounded bg-industrial-700 p-2 text-white md:col-span-2" [disabled]="orderForm.invalid || (availabilityValidated() && !availabilityOk() && !orderForm.getRawValue().allowReleaseWithWarning)">
          Guardar orden
        </button>
      </form>

      <section class="panel">
        <h3 class="mb-2 text-sm font-semibold">Requerimientos por BOM</h3>
        @if (!requirements().length) {
          <p class="text-xs text-slate-500">Selecciona producto/BOM para calcular requerimientos.</p>
        } @else {
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b text-left"><th class="py-1">Material</th><th>Requerido</th><th>Disponible</th><th>Estado</th></tr>
            </thead>
            <tbody>
              @for (row of requirements(); track row.materialId) {
                <tr class="border-b border-slate-200 dark:border-slate-800">
                  <td class="py-1">{{ row.materialId }}</td>
                  <td>{{ row.required }}</td>
                  <td>{{ row.available }}</td>
                  <td [class.text-emerald-600]="row.ok" [class.text-red-600]="!row.ok">{{ row.ok ? 'OK' : 'Falta' }}</td>
                </tr>
              }
            </tbody>
          </table>
          <p class="mt-2 text-xs" [class.text-emerald-600]="availabilityOk()" [class.text-red-600]="!availabilityOk()">
            {{ availabilityValidated() ? (availabilityOk() ? 'Material completo para liberar orden.' : 'Falta material para liberar orden.') : 'Pendiente validacion' }}
          </p>
        }
      </section>

      <section class="panel grid gap-2 md:grid-cols-5">
        <select class="rounded border p-2 md:col-span-2" [value]="selectedOrderId()" (change)="onSelectOrder($any($event.target).value)">
          @for (o of orders(); track o.id) { <option [value]="o.id">{{ o.id }} - {{ o.status }}</option> }
        </select>
        <select class="rounded border p-2" [value]="consumeMaterialId()" (change)="consumeMaterialId.set($any($event.target).value)">
          @for (m of orderMaterials(); track m.materialId) { <option [value]="m.materialId">{{ m.materialId }}</option> }
        </select>
        <input type="number" class="rounded border p-2" [value]="consumeQty()" (input)="consumeQty.set(+$any($event.target).value)" />
        <button class="rounded bg-amber-600 p-2 text-white" (click)="consumeMaterial()">Consumir</button>
      </section>

      <section class="panel">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-sm font-semibold">Consumo por Orden (Requerido vs Consumido)</h3>
          <button class="rounded bg-emerald-700 px-3 py-1 text-xs text-white" (click)="releaseLot()">Liberar lote</button>
        </div>
        <p class="mb-2 text-xs">Estatus de lote: <b>{{ selectedOrder()?.lotReleaseStatus ?? 'Retenido' }}</b></p>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b text-left"><th class="py-1">Material</th><th>Requerido</th><th>Consumido</th><th>Disponible</th></tr>
          </thead>
          <tbody>
            @for (mat of orderMaterials(); track mat.materialId) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ mat.materialId }}</td>
                <td>{{ mat.required }}</td>
                <td>{{ mat.consumed }}</td>
                <td [class.text-red-600]="!mat.canConsume">{{ mat.available }}</td>
              </tr>
            }
          </tbody>
        </table>
        @if (message()) {
          <p class="mt-2 text-xs" [class.text-emerald-600]="messageType()==='ok'" [class.text-red-600]="messageType()==='error'">{{ message() }}</p>
        }
      </section>

      <app-data-table [rows]="tableRows()" [pageSize]="12" />
    </section>
  `
})
export class OrdenesPageComponent implements OnInit {
  private fb = inject(FormBuilder);
  orders = signal<ProductionOrder[]>([]);
  products = signal<Array<{ id: string; code: string; name: string }>>([]);
  lines = signal<Array<{ id: string; name: string }>>([]);
  shifts = signal<Array<{ id: string; name: string }>>([]);
  allBomHeaders = signal<BomHeader[]>([]);
  bomOptions = signal<BomHeader[]>([]);
  requirements = signal<Array<{ materialId: string; required: number; available: number; ok: boolean }>>([]);
  availabilityValidated = signal(false);
  selectedOrderId = signal('');
  orderMaterials = signal<Array<{ materialId: string; required: number; consumed: number; available: number; canConsume: boolean }>>([]);
  consumeMaterialId = signal('');
  consumeQty = signal(10);
  message = signal('');
  messageType = signal<'ok' | 'error'>('ok');

  selectedOrder = computed(() => this.orders().find((o) => o.id === this.selectedOrderId()));
  availabilityOk = computed(() => this.requirements().every((r) => r.ok));

  orderForm = this.fb.nonNullable.group({
    id: ['ORD9999', Validators.required],
    productId: ['PRD1', Validators.required],
    lineId: ['L1', Validators.required],
    shiftId: ['S1', Validators.required],
    status: ['Planificada' as ProductionOrder['status'], Validators.required],
    targetQty: [800, [Validators.required, Validators.min(1)]],
    bomHeaderId: ['', Validators.required],
    allowReleaseWithWarning: [false]
  });

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.api.getSeed().subscribe((seed) => {
      this.products.set(seed.products.map((p) => ({ id: p.id, code: p.code, name: p.name })));
      this.lines.set(seed.lines.map((line) => ({ id: line.id, name: line.name })));
      this.shifts.set(seed.shifts.map((shift) => ({ id: shift.id, name: shift.name })));
      this.allBomHeaders.set(seed.bomHeaders);
      this.loadOrders();
      this.onProductChange();
    });
  }

  tableRows(): Record<string, string | number>[] {
    return this.orders().map((o) => ({
      id: o.id,
      producto: o.productId,
      linea: o.lineId,
      turno: o.shiftId,
      bom: o.bomVersion ?? '-',
      estado: o.status,
      objetivo: o.targetQty,
      real: o.actualQty,
      scrap: o.scrapQty,
      lote: o.lotId ?? '-',
      calidad: o.lotReleaseStatus ?? 'Retenido'
    }));
  }

  onProductChange(): void {
    const productId = this.orderForm.getRawValue().productId;
    const list = this.allBomHeaders().filter((h) => h.productId === productId);
    this.bomOptions.set(list);
    const active = list.find((h) => h.status === 'Activa') ?? list[0];
    if (active) this.orderForm.patchValue({ bomHeaderId: active.id });
    this.calculateRequirements();
  }

  calculateRequirements(): void {
    const form = this.orderForm.getRawValue();
    this.api.validateOrderAvailability(form.productId, form.targetQty, form.bomHeaderId).subscribe((rows) => {
      this.requirements.set(rows);
      this.availabilityValidated.set(false);
    });
  }

  validateAvailability(): void {
    this.availabilityValidated.set(true);
    this.calculateRequirements();
  }

  saveOrder(): void {
    if (this.orderForm.invalid) return;
    const data = this.orderForm.getRawValue();
    const bom = this.allBomHeaders().find((h) => h.id === data.bomHeaderId);
    if (this.availabilityValidated() && !this.availabilityOk() && !data.allowReleaseWithWarning) {
      this.messageType.set('error');
      this.message.set('No se puede liberar orden: falta material.');
      return;
    }
    const order: ProductionOrder = {
      id: data.id,
      productId: data.productId,
      lineId: data.lineId,
      shiftId: data.shiftId,
      status: data.status,
      targetQty: data.targetQty,
      actualQty: 0,
      goodQty: 0,
      scrapQty: 0,
      startAt: new Date().toISOString(),
      endAt: data.status === 'Terminada' ? new Date().toISOString() : undefined,
      materialLots: ['ML-NEW-1'],
      lotId: `LOT${data.id.replace('ORD', '')}`,
      bomHeaderId: data.bomHeaderId,
      bomVersion: bom?.version,
      lotReleaseStatus: 'Retenido'
    };
    this.api.saveOrder(order).subscribe(() => {
      this.messageType.set('ok');
      this.message.set('Orden guardada');
      this.loadOrders();
    });
  }

  onSelectOrder(orderId: string): void {
    this.selectedOrderId.set(orderId);
    this.api.getOrderMaterialRequirement(orderId).subscribe((rows) => {
      this.orderMaterials.set(rows);
      this.consumeMaterialId.set(rows[0]?.materialId ?? '');
    });
  }

  consumeMaterial(): void {
    if (!this.selectedOrderId() || !this.consumeMaterialId() || this.consumeQty() <= 0) return;
    this.api.consumeMaterialForOrder({
      orderId: this.selectedOrderId(),
      materialId: this.consumeMaterialId(),
      qty: this.consumeQty(),
      warehouseFrom: 'MP-01',
      toWip: true
    }).subscribe((result) => {
      this.messageType.set(result.ok ? 'ok' : 'error');
      this.message.set(result.message);
      this.onSelectOrder(this.selectedOrderId());
    });
  }

  releaseLot(): void {
    if (!this.selectedOrderId()) return;
    this.api.releaseLot(this.selectedOrderId()).subscribe((res) => {
      this.messageType.set(res.ok ? 'ok' : 'error');
      this.message.set(res.message);
      this.loadOrders();
    });
  }

  private loadOrders(): void {
    this.api.listOrders().subscribe((orders) => {
      this.orders.set(orders);
      const selected = this.selectedOrderId() || orders[0]?.id || '';
      this.selectedOrderId.set(selected);
      if (selected) this.onSelectOrder(selected);
    });
  }
}
