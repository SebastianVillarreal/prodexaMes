import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FakeApiService } from '../../data/fake-api.service';
import { NonConformity, QualityInspection } from '../../models/mes.models';
import { DateRangePickerComponent } from '../../shared/components/date-range-picker.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DateRangePickerComponent],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold">Calidad</h1>

      <div class="flex flex-wrap gap-2 text-xs">
        <button class="rounded border px-3 py-1" [class.bg-industrial-700]="tab()==='inspecciones'" [class.text-white]="tab()==='inspecciones'" (click)="tab.set('inspecciones')">Bandeja de inspecciones</button>
        <button class="rounded border px-3 py-1" [class.bg-industrial-700]="tab()==='registrar'" [class.text-white]="tab()==='registrar'" (click)="tab.set('registrar')">Registrar inspeccion</button>
        <button class="rounded border px-3 py-1" [class.bg-industrial-700]="tab()==='nc'" [class.text-white]="tab()==='nc'" (click)="tab.set('nc')">No conformidades</button>
      </div>

      @if (tab()==='inspecciones') {
        <section class="panel space-y-3">
          <div class="grid gap-2 md:grid-cols-6">
            <app-date-range-picker [from]="dateFrom()" [to]="dateTo()" (rangeChange)="onRange($event)" />
            <select class="rounded border p-2 text-xs" [value]="lineFilter()" (change)="lineFilter.set($any($event.target).value); loadInspections()">
              <option value="">Todas lineas</option>
              @for (line of lines(); track line.id) { <option [value]="line.id">{{ line.name }}</option> }
            </select>
            <input class="rounded border p-2 text-xs" placeholder="Orden" [value]="orderFilter()" (input)="orderFilter.set($any($event.target).value); loadInspections()" />
            <select class="rounded border p-2 text-xs" [value]="productFilter()" (change)="productFilter.set($any($event.target).value); loadInspections()">
              <option value="">Todos productos</option>
              @for (prod of products(); track prod.id) { <option [value]="prod.id">{{ prod.id }}</option> }
            </select>
            <select class="rounded border p-2 text-xs" [value]="shiftFilter()" (change)="shiftFilter.set($any($event.target).value); loadInspections()">
              <option value="">Todos turnos</option>
              @for (shift of shifts(); track shift.id) { <option [value]="shift.id">{{ shift.name }}</option> }
            </select>
            <select class="rounded border p-2 text-xs" [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value); loadInspections()">
              <option value="Todas">Todas</option>
              <option value="Pendiente">Pendiente</option>
              <option value="Aprobada">Aprobada</option>
              <option value="Rechazada">Rechazada</option>
            </select>
          </div>
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b text-left"><th class="py-1">ID</th><th>Fecha</th><th>Linea</th><th>Orden</th><th>Producto</th><th>Turno</th><th>Estatus</th><th>Accion</th></tr>
            </thead>
            <tbody>
              @for (row of inspections(); track row.id) {
                <tr class="border-b border-slate-200 dark:border-slate-800">
                  <td class="py-1">{{ row.id }}</td>
                  <td>{{ row.createdAt.slice(0, 10) }}</td>
                  <td>{{ row.lineId }}</td>
                  <td>{{ row.orderId }}</td>
                  <td>{{ row.productId }}</td>
                  <td>{{ row.shiftId }}</td>
                  <td [class.text-emerald-600]="row.decision==='Aprobada'" [class.text-red-600]="row.decision==='Rechazada'">{{ row.decision }}</td>
                  <td><button class="rounded border px-2 py-1 text-xs" (click)="selectInspection(row)">Ver detalle</button></td>
                </tr>
              }
            </tbody>
          </table>
        </section>
      }

      @if (tab()==='registrar') {
        <form class="panel grid gap-2 md:grid-cols-4" [formGroup]="form" (ngSubmit)="saveInspection()">
          <select class="rounded border p-2" formControlName="orderId" (change)="onOrderChange()">
            @for (o of orders(); track o.id) { <option [value]="o.id">{{ o.id }}</option> }
          </select>
          <input class="rounded border p-2" placeholder="Linea" formControlName="lineId" />
          <input class="rounded border p-2" placeholder="Producto" formControlName="productId" />
          <select class="rounded border p-2" formControlName="shiftId" (change)="onShiftChange()">
            @for (s of shifts(); track s.id) { <option [value]="s.id">{{ s.name }}</option> }
          </select>
          <select class="rounded border p-2" formControlName="operatorId">
            @for (op of operatorOptions(); track op.id) { <option [value]="op.id">{{ op.name }}</option> }
          </select>
          <input class="rounded border p-2" type="number" formControlName="sampledQty" placeholder="Muestreo" />
          <input class="rounded border p-2" type="number" formControlName="checkedQty" placeholder="Piezas revisadas" />
          <input class="rounded border p-2" type="number" formControlName="defectsFound" placeholder="Defectos" />
          <select class="rounded border p-2" formControlName="decision">
            <option value="Aprobada">Aprobada</option>
            <option value="Rechazada">Rechazada</option>
          </select>
          <label class="flex items-center gap-2 text-xs"><input type="checkbox" formControlName="medidas" />Medidas</label>
          <label class="flex items-center gap-2 text-xs"><input type="checkbox" formControlName="etiqueta" />Etiqueta</label>
          <label class="flex items-center gap-2 text-xs"><input type="checkbox" formControlName="sellado" />Sellado</label>
          <label class="flex items-center gap-2 text-xs"><input type="checkbox" formControlName="peso" />Peso</label>
          <label class="flex items-center gap-2 text-xs"><input type="checkbox" formControlName="apariencia" />Apariencia</label>
          <input class="rounded border p-2 md:col-span-2" formControlName="ncCause" placeholder="Causa NC (si rechazada)" />
          <select class="rounded border p-2" formControlName="ncSeverity">
            <option>Baja</option><option>Media</option><option>Alta</option><option>Critica</option>
          </select>
          <select class="rounded border p-2" formControlName="suggestedAction">
            <option>Retrabajo</option><option>Scrap</option>
          </select>
          <button class="rounded bg-industrial-700 p-2 text-white md:col-span-4" [disabled]="form.invalid">Registrar inspeccion</button>
        </form>
      }

      @if (tab()==='nc') {
        <section class="panel space-y-2">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b text-left"><th class="py-1">NC</th><th>Orden</th><th>Causa</th><th>Severidad</th><th>Estado</th><th>Accion</th></tr>
            </thead>
            <tbody>
              @for (nc of nonConformities(); track nc.id) {
                <tr class="border-b border-slate-200 dark:border-slate-800">
                  <td class="py-1">{{ nc.id }}</td>
                  <td>{{ nc.orderId }}</td>
                  <td>{{ nc.cause }}</td>
                  <td>{{ nc.severity }}</td>
                  <td>{{ nc.status }}</td>
                  <td>
                    @if (nc.status !== 'Cerrada') {
                      <button class="rounded border px-2 py-1 text-xs" (click)="startCloseNc(nc)">Cerrar NC</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
          @if (editingNc()) {
            <div class="grid gap-2 rounded border border-slate-200 p-2 text-xs dark:border-slate-800 md:grid-cols-3">
              <input class="rounded border p-2" placeholder="Accion correctiva" [value]="closeAction()" (input)="closeAction.set($any($event.target).value)" />
              <select class="rounded border p-2" [value]="closeResponsible()" (change)="closeResponsible.set($any($event.target).value)">
                @for (op of operators(); track op.id) { <option [value]="op.id">{{ op.name }}</option> }
              </select>
              <button class="rounded bg-emerald-700 px-2 py-1 text-white" (click)="closeNc()">Confirmar cierre</button>
            </div>
          }
        </section>
      }

      @if (detailInspection()) {
        <section class="panel text-xs">
          <h3 class="mb-2 text-sm font-semibold">Detalle de inspeccion</h3>
          <p>ID: {{ detailInspection()?.id }}</p>
          <p>Orden: {{ detailInspection()?.orderId }} | Lote: {{ detailInspection()?.lotId }}</p>
          <p>Decision: {{ detailInspection()?.decision }}</p>
        </section>
      }

      @if (message()) {
        <p class="text-xs" [class.text-emerald-600]="messageType()==='ok'" [class.text-red-600]="messageType()==='error'">{{ message() }}</p>
      }
    </section>
  `
})
export class CalidadPageComponent implements OnInit {
  private fb = inject(FormBuilder);
  tab = signal<'inspecciones' | 'registrar' | 'nc'>('inspecciones');
  inspections = signal<QualityInspection[]>([]);
  nonConformities = signal<NonConformity[]>([]);
  orders = signal<Array<{ id: string; lineId: string; productId: string; shiftId: string; lotId?: string }>>([]);
  lines = signal<Array<{ id: string; name: string }>>([]);
  products = signal<Array<{ id: string }>>([]);
  shifts = signal<Array<{ id: string; name: string }>>([]);
  operators = signal<Array<{ id: string; name: string; shiftId: string; lineId: string }>>([]);
  operatorOptions = signal<Array<{ id: string; name: string }>>([]);
  detailInspection = signal<QualityInspection | null>(null);
  editingNc = signal<NonConformity | null>(null);
  closeAction = signal('');
  closeResponsible = signal('');
  message = signal('');
  messageType = signal<'ok' | 'error'>('ok');

  dateFrom = signal('');
  dateTo = signal('');
  lineFilter = signal('');
  orderFilter = signal('');
  productFilter = signal('');
  shiftFilter = signal('');
  statusFilter = signal<'Todas' | 'Pendiente' | 'Aprobada' | 'Rechazada'>('Todas');

  form = this.fb.nonNullable.group({
    orderId: ['', Validators.required],
    lotId: ['', Validators.required],
    lineId: ['', Validators.required],
    productId: ['', Validators.required],
    shiftId: ['', Validators.required],
    operatorId: ['', Validators.required],
    sampledQty: [30, [Validators.required, Validators.min(1)]],
    checkedQty: [30, [Validators.required, Validators.min(1)]],
    defectsFound: [0, [Validators.required, Validators.min(0)]],
    decision: ['Aprobada' as QualityInspection['decision'], Validators.required],
    medidas: [true],
    etiqueta: [true],
    sellado: [true],
    peso: [true],
    apariencia: [true],
    ncCause: [''],
    ncSeverity: ['Media' as NonConformity['severity']],
    suggestedAction: ['Retrabajo' as 'Retrabajo' | 'Scrap']
  });

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.api.getSeed().subscribe((seed) => {
      this.orders.set(seed.orders.map((o) => ({ id: o.id, lineId: o.lineId, productId: o.productId, shiftId: o.shiftId, lotId: o.lotId })));
      this.lines.set(seed.lines.map((l) => ({ id: l.id, name: l.name })));
      this.products.set(seed.products.map((p) => ({ id: p.id })));
      this.shifts.set(seed.shifts.map((s) => ({ id: s.id, name: s.name })));
      this.operators.set(seed.operators.map((o) => ({ id: o.id, name: o.name, shiftId: o.shiftId, lineId: o.lineId })));
      this.form.patchValue({
        orderId: seed.orders[0]?.id ?? '',
        lotId: seed.orders[0]?.lotId ?? '',
        lineId: seed.orders[0]?.lineId ?? '',
        productId: seed.orders[0]?.productId ?? '',
        shiftId: seed.orders[0]?.shiftId ?? ''
      });
      this.onShiftChange();
      this.loadInspections();
      this.loadNc();
    });
  }

  onRange(range: { from: string; to: string }): void {
    this.dateFrom.set(range.from);
    this.dateTo.set(range.to);
    this.loadInspections();
  }

  onOrderChange(): void {
    const selected = this.orders().find((o) => o.id === this.form.getRawValue().orderId);
    if (!selected) return;
    this.form.patchValue({
      lotId: selected.lotId ?? '',
      lineId: selected.lineId,
      productId: selected.productId,
      shiftId: selected.shiftId
    });
    this.onShiftChange();
  }

  onShiftChange(): void {
    const shift = this.form.getRawValue().shiftId;
    const line = this.form.getRawValue().lineId;
    const options = this.operators().filter((op) => op.shiftId === shift && op.lineId === line).map((op) => ({ id: op.id, name: op.name }));
    this.operatorOptions.set(options);
    this.form.patchValue({ operatorId: options[0]?.id ?? this.operators()[0]?.id ?? '' });
  }

  saveInspection(): void {
    if (this.form.invalid) return;
    const data = this.form.getRawValue();
    this.api.registerInspection({
      orderId: data.orderId,
      lotId: data.lotId,
      lineId: data.lineId,
      productId: data.productId,
      shiftId: data.shiftId,
      operatorId: data.operatorId,
      sampledQty: data.sampledQty,
      checkedQty: data.checkedQty,
      defectsFound: data.defectsFound,
      checklist: {
        medidas: data.medidas,
        etiqueta: data.etiqueta,
        sellado: data.sellado,
        peso: data.peso,
        apariencia: data.apariencia
      },
      decision: data.decision,
      ncCause: data.ncCause,
      ncSeverity: data.ncSeverity,
      suggestedAction: data.suggestedAction
    }).subscribe(() => {
      this.messageType.set('ok');
      this.message.set('Inspeccion registrada');
      this.tab.set('inspecciones');
      this.loadInspections();
      this.loadNc();
    });
  }

  selectInspection(item: QualityInspection): void {
    this.detailInspection.set(item);
  }

  startCloseNc(nc: NonConformity): void {
    this.editingNc.set(nc);
    this.closeAction.set('');
    this.closeResponsible.set(this.operators()[0]?.id ?? '');
  }

  closeNc(): void {
    if (!this.editingNc() || !this.closeAction().trim() || !this.closeResponsible()) return;
    this.api.closeNonConformity(this.editingNc()!.id, this.closeAction(), this.closeResponsible()).subscribe((res) => {
      if (res.ok) {
        this.messageType.set('ok');
        this.message.set('NC cerrada');
        this.editingNc.set(null);
        this.loadNc();
      }
    });
  }

  loadInspections(): void {
    this.api.listQualityInspections({
      dateFrom: this.dateFrom(),
      dateTo: this.dateTo(),
      lineId: this.lineFilter(),
      orderId: this.orderFilter(),
      productId: this.productFilter(),
      shiftId: this.shiftFilter(),
      status: this.statusFilter()
    }).subscribe((rows) => this.inspections.set(rows));
  }

  loadNc(): void {
    this.api.listNonConformities().subscribe((rows) => this.nonConformities.set(rows));
  }
}
