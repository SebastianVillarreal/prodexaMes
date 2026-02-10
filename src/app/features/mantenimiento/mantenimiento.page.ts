import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FakeApiService } from '../../data/fake-api.service';
import { WorkOrder } from '../../models/mes.models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold">Mantenimiento</h1>

      <section class="panel">
        <h3 class="mb-2 text-sm font-semibold">Activos por linea</h3>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b text-left"><th class="py-1">Equipo</th><th>Linea</th><th>Criticidad</th><th>Estado</th><th>Ultima intervencion</th></tr>
          </thead>
          <tbody>
            @for (asset of assets(); track asset.id) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ asset.name }}</td>
                <td>{{ asset.lineId }}</td>
                <td>{{ asset.criticality }}</td>
                <td>{{ asset.status }}</td>
                <td>{{ asset.lastInterventionAt?.slice(0, 10) ?? '-' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <form class="panel grid gap-2 md:grid-cols-5" [formGroup]="createForm" (ngSubmit)="createWo()">
        <h3 class="text-sm font-semibold md:col-span-5">Crear Orden de Trabajo</h3>
        <select class="rounded border p-2" formControlName="type">
          <option>Preventivo</option><option>Correctivo</option>
        </select>
        <select class="rounded border p-2" formControlName="priority">
          <option>Baja</option><option>Media</option><option>Alta</option><option>Critica</option>
        </select>
        <select class="rounded border p-2" formControlName="assetId">
          @for (asset of assets(); track asset.id) { <option [value]="asset.id">{{ asset.name }}</option> }
        </select>
        <input class="rounded border p-2 md:col-span-2" formControlName="description" placeholder="Descripcion de OT" />
        <select class="rounded border p-2" formControlName="assignedToId">
          @for (tec of technicians(); track tec.id) { <option [value]="tec.id">{{ tec.name }}</option> }
        </select>
        <button class="rounded bg-industrial-700 p-2 text-white md:col-span-4" [disabled]="createForm.invalid">Crear OT</button>
      </form>

      <section class="panel">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-sm font-semibold">Plan preventivo</h3>
          <button class="rounded border px-3 py-1 text-xs" (click)="generatePreventive()">Generar OT automaticas</button>
        </div>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b text-left"><th class="py-1">Activo</th><th>Frecuencia</th><th>Proxima</th><th>Tarea</th></tr>
          </thead>
          <tbody>
            @for (plan of preventivePlan(); track plan.id) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ plan.assetId }}</td>
                <td>{{ plan.frequency }}</td>
                <td>{{ plan.nextDate.slice(0, 10) }}</td>
                <td>{{ plan.taskTemplate }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <section class="panel">
        <h3 class="mb-2 text-sm font-semibold">Relacion con paros</h3>
        <div class="grid gap-2 md:grid-cols-4">
          <select class="rounded border p-2 text-xs" [value]="selectedDowntimeId()" (change)="selectedDowntimeId.set($any($event.target).value)">
            @for (dt of downtimeMechanical(); track dt.id) { <option [value]="dt.id">{{ dt.id }} - {{ dt.causeGroup }} - {{ dt.assetId }}</option> }
          </select>
          <button class="rounded border px-2 py-1 text-xs" (click)="generateWoFromDowntime()">Generar OT desde paro</button>
          <div class="rounded border px-2 py-1 text-xs">MTTR: <b>{{ mttr() }} min</b></div>
          <div class="rounded border px-2 py-1 text-xs">MTBF: <b>{{ mtbf() }} min</b></div>
        </div>
      </section>

      <section class="panel">
        <h3 class="mb-2 text-sm font-semibold">Backlog y OTs</h3>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b text-left"><th class="py-1">OT</th><th>Tipo</th><th>Prioridad</th><th>Equipo</th><th>Estado</th><th>Accion</th></tr>
          </thead>
          <tbody>
            @for (wo of workOrders(); track wo.id) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ wo.id }}</td>
                <td>{{ wo.type }}</td>
                <td>{{ wo.priority }}</td>
                <td>{{ wo.assetId }}</td>
                <td>{{ wo.status }}</td>
                <td>
                  @if (wo.status !== 'Cerrada') {
                    <button class="rounded border px-2 py-1 text-xs" (click)="openCloseWo(wo)">Cerrar OT</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      @if (closingWo()) {
        <section class="panel grid gap-2 md:grid-cols-4">
          <h3 class="text-sm font-semibold md:col-span-4">Cerrar OT {{ closingWo()?.id }}</h3>
          <input class="rounded border p-2" placeholder="Causa raiz" [value]="closeRootCause()" (input)="closeRootCause.set($any($event.target).value)" />
          <input class="rounded border p-2" placeholder="Acciones" [value]="closeActions()" (input)="closeActions.set($any($event.target).value)" />
          <input type="number" class="rounded border p-2" placeholder="Tiempo invertido (min)" [value]="closeMinutes()" (input)="closeMinutes.set(+$any($event.target).value)" />
          <input class="rounded border p-2" placeholder="Refacciones (opcional)" [value]="closeParts()" (input)="closeParts.set($any($event.target).value)" />
          <button class="rounded bg-emerald-700 p-2 text-white md:col-span-4" (click)="closeWo()">Confirmar cierre</button>
        </section>
      }

      @if (message()) {
        <p class="text-xs" [class.text-emerald-600]="messageType()==='ok'" [class.text-red-600]="messageType()==='error'">{{ message() }}</p>
      }
    </section>
  `
})
export class MantenimientoPageComponent implements OnInit {
  private fb = inject(FormBuilder);
  assets = signal<Array<{ id: string; name: string; lineId: string; criticality: string; status: string; lastInterventionAt?: string }>>([]);
  workOrders = signal<WorkOrder[]>([]);
  technicians = signal<Array<{ id: string; name: string }>>([]);
  preventivePlan = signal<Array<{ id: string; assetId: string; frequency: string; nextDate: string; taskTemplate: string }>>([]);
  downtimeMechanical = signal<Array<{ id: string; causeGroup: string; assetId?: string; minutes: number }>>([]);
  selectedDowntimeId = signal('');
  mttr = signal(0);
  mtbf = signal(0);
  closingWo = signal<WorkOrder | null>(null);
  closeRootCause = signal('');
  closeActions = signal('');
  closeMinutes = signal(30);
  closeParts = signal('');
  message = signal('');
  messageType = signal<'ok' | 'error'>('ok');

  createForm = this.fb.nonNullable.group({
    type: ['Preventivo' as WorkOrder['type'], Validators.required],
    priority: ['Media' as WorkOrder['priority'], Validators.required],
    assetId: ['', Validators.required],
    description: ['', Validators.required],
    assignedToId: ['']
  });

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.load();
  }

  createWo(): void {
    if (this.createForm.invalid) return;
    const data = this.createForm.getRawValue();
    this.api.createWorkOrder({
      assetId: data.assetId,
      type: data.type,
      priority: data.priority,
      status: 'Abierta',
      description: data.description,
      assignedToId: data.assignedToId || undefined
    }).subscribe(() => {
      this.messageType.set('ok');
      this.message.set('OT creada');
      this.load();
    });
  }

  generatePreventive(): void {
    this.api.runPreventivePlanGeneration().subscribe((count) => {
      this.messageType.set('ok');
      this.message.set(`OTs preventivas generadas: ${count}`);
      this.load();
    });
  }

  generateWoFromDowntime(): void {
    if (!this.selectedDowntimeId()) return;
    this.api.generateWorkOrderFromDowntime(this.selectedDowntimeId()).subscribe((wo) => {
      if (wo) {
        this.messageType.set('ok');
        this.message.set(`OT ${wo.id} generada desde paro`);
      } else {
        this.messageType.set('error');
        this.message.set('No se pudo generar OT (paro sin equipo asociado)');
      }
      this.load();
    });
  }

  openCloseWo(wo: WorkOrder): void {
    this.closingWo.set(wo);
    this.closeRootCause.set('');
    this.closeActions.set('');
    this.closeMinutes.set(45);
    this.closeParts.set('');
  }

  closeWo(): void {
    if (!this.closingWo() || !this.closeRootCause().trim() || !this.closeActions().trim() || this.closeMinutes() <= 0) return;
    this.api.closeWorkOrder({
      id: this.closingWo()!.id,
      rootCause: this.closeRootCause(),
      actions: this.closeActions(),
      spentMinutes: this.closeMinutes(),
      spareParts: this.closeParts() || undefined
    }).subscribe((res) => {
      if (res.ok) {
        this.messageType.set('ok');
        this.message.set('OT cerrada');
        this.closingWo.set(null);
        this.load();
      }
    });
  }

  private load(): void {
    this.api.getSeed().subscribe((seed) => {
      this.technicians.set(seed.technicians.map((t) => ({ id: t.id, name: t.name })));
      this.preventivePlan.set(seed.preventivePlan.map((p) => ({ id: p.id, assetId: p.assetId, frequency: p.frequency, nextDate: p.nextDate, taskTemplate: p.taskTemplate })));
      this.downtimeMechanical.set(seed.downtimes.filter((d) => d.causeGroup === 'Mecanico' || d.causeGroup === 'Electrico').slice(0, 20).map((d) => ({
        id: d.id,
        causeGroup: d.causeGroup,
        assetId: d.assetId,
        minutes: d.minutes
      })));
      this.selectedDowntimeId.set(this.downtimeMechanical()[0]?.id ?? '');

      const closedRepair = seed.workOrders.filter((wo) => wo.status === 'Cerrada' && wo.spentMinutes);
      this.mttr.set(closedRepair.length ? Math.round(closedRepair.reduce((acc, wo) => acc + (wo.spentMinutes ?? 0), 0) / closedRepair.length) : 0);
      const failureEvents = seed.downtimes.filter((d) => d.causeGroup === 'Mecanico' || d.causeGroup === 'Electrico');
      this.mtbf.set(failureEvents.length ? Math.round((seed.orders.length * 8 * 60) / failureEvents.length) : 0);

      this.assets.set(seed.assets.map((a) => ({
        id: a.id,
        name: a.name,
        lineId: a.lineId,
        criticality: a.criticality,
        status: a.status,
        lastInterventionAt: a.lastInterventionAt
      })));

      if (!this.createForm.getRawValue().assetId) {
        this.createForm.patchValue({
          assetId: seed.assets[0]?.id ?? '',
          assignedToId: seed.technicians[0]?.id ?? ''
        });
      }
    });
    this.api.listWorkOrders().subscribe((rows) => this.workOrders.set(rows));
  }
}
