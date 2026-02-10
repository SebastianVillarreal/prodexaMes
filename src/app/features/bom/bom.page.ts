import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FakeApiService } from '../../data/fake-api.service';
import { BomHeader, BomLine } from '../../models/mes.models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold">BOM / Recetas</h1>

      <section class="panel space-y-2">
        <h3 class="text-sm font-semibold">Lista de BOM por producto</h3>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b text-left"><th class="py-1">Producto</th><th>Version</th><th>Estatus</th><th>Vigencia</th><th>Accion</th></tr>
          </thead>
          <tbody>
            @for (h of headers(); track h.id) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ h.productId }}</td>
                <td>{{ h.version }}</td>
                <td [class.text-emerald-600]="h.status==='Activa'">{{ h.status }}</td>
                <td>{{ h.validFrom.slice(0, 10) }}</td>
                <td>
                  @if (h.status !== 'Activa') {
                    <button class="rounded border px-2 py-1 text-xs" (click)="activate(h.id)">Activar version</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <form class="panel grid gap-2 md:grid-cols-5" [formGroup]="editorForm" (ngSubmit)="addLine()">
        <h3 class="text-sm font-semibold md:col-span-5">Editor de BOM (crea nueva version)</h3>
        <select class="rounded border p-2" formControlName="productId">
          @for (p of products(); track p.id) { <option [value]="p.id">{{ p.code }} - {{ p.name }}</option> }
        </select>
        <select class="rounded border p-2" formControlName="materialId">
          @for (m of materials(); track m.id) { <option [value]="m.id">{{ m.code }} - {{ m.description }}</option> }
        </select>
        <input class="rounded border p-2" type="number" step="0.001" formControlName="qtyPerUnit" placeholder="Qty por unidad" />
        <input class="rounded border p-2" type="number" step="0.1" formControlName="scrapPct" placeholder="Merma %" />
        <button class="rounded border p-2" [disabled]="editorForm.invalid">Agregar componente</button>
      </form>

      <section class="panel">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-sm font-semibold">Lineas nuevas de receta</h3>
          <label class="flex items-center gap-2 text-xs">
            <input type="checkbox" [checked]="activateNew()" (change)="activateNew.set($any($event.target).checked)" />
            Activar al guardar
          </label>
        </div>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b text-left"><th class="py-1">Material</th><th>Qty</th><th>Merma%</th><th></th></tr>
          </thead>
          <tbody>
            @for (line of newLines(); track $index) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ line.materialId }}</td>
                <td>{{ line.qtyPerUnit }}</td>
                <td>{{ line.scrapPct }}</td>
                <td><button class="rounded border px-2 py-1 text-xs" (click)="removeLine($index)">Quitar</button></td>
              </tr>
            }
          </tbody>
        </table>
        <button class="mt-2 rounded bg-industrial-700 px-3 py-2 text-xs text-white" [disabled]="!newLines().length" (click)="saveVersion()">Guardar nueva version</button>
      </section>

      <form class="panel grid gap-2 md:grid-cols-4" [formGroup]="calcForm" (ngSubmit)="calculate()">
        <h3 class="text-sm font-semibold md:col-span-4">Calculo de requerimientos para orden</h3>
        <select class="rounded border p-2" formControlName="productId">
          @for (p of products(); track p.id) { <option [value]="p.id">{{ p.id }}</option> }
        </select>
        <input class="rounded border p-2" type="number" formControlName="targetQty" placeholder="Cantidad objetivo" />
        <select class="rounded border p-2" formControlName="bomHeaderId">
          @for (h of productHeaders(); track h.id) { <option [value]="h.id">{{ h.version }} - {{ h.status }}</option> }
        </select>
        <button class="rounded bg-amber-600 p-2 text-white" [disabled]="calcForm.invalid">Validar disponibilidad</button>
      </form>

      @if (calcRows().length) {
        <section class="panel">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b text-left"><th class="py-1">Material</th><th>Requerido</th><th>Disponible</th><th>Estado</th></tr>
            </thead>
            <tbody>
              @for (row of calcRows(); track row.materialId) {
                <tr class="border-b border-slate-200 dark:border-slate-800">
                  <td class="py-1">{{ row.materialId }}</td>
                  <td>{{ row.required }}</td>
                  <td>{{ row.available }}</td>
                  <td [class.text-emerald-600]="row.ok" [class.text-red-600]="!row.ok">{{ row.ok ? 'OK' : 'Falta' }}</td>
                </tr>
              }
            </tbody>
          </table>
          <p class="mt-2 text-xs" [class.text-emerald-600]="allOk()" [class.text-red-600]="!allOk()">
            {{ allOk() ? 'Orden lista para liberar' : 'Bloqueo de liberacion por falta de material' }}
          </p>
        </section>
      }

      @if (message()) {
        <p class="text-xs" [class.text-emerald-600]="messageType()==='ok'" [class.text-red-600]="messageType()==='error'">{{ message() }}</p>
      }
    </section>
  `
})
export class BomPageComponent implements OnInit {
  private fb = inject(FormBuilder);
  headers = signal<BomHeader[]>([]);
  lines = signal<BomLine[]>([]);
  products = signal<Array<{ id: string; code: string; name: string }>>([]);
  materials = signal<Array<{ id: string; code: string; description: string }>>([]);
  newLines = signal<Array<{ materialId: string; qtyPerUnit: number; scrapPct: number }>>([]);
  activateNew = signal(true);
  calcRows = signal<Array<{ materialId: string; required: number; available: number; ok: boolean }>>([]);
  message = signal('');
  messageType = signal<'ok' | 'error'>('ok');

  editorForm = this.fb.nonNullable.group({
    productId: ['PRD1', Validators.required],
    materialId: ['MAT1', Validators.required],
    qtyPerUnit: [0.5, [Validators.required, Validators.min(0.001)]],
    scrapPct: [2, [Validators.required, Validators.min(0)]]
  });

  calcForm = this.fb.nonNullable.group({
    productId: ['PRD1', Validators.required],
    targetQty: [500, [Validators.required, Validators.min(1)]],
    bomHeaderId: ['', Validators.required]
  });

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.api.getSeed().subscribe((seed) => {
      this.products.set(seed.products.map((p) => ({ id: p.id, code: p.code, name: p.name })));
      this.materials.set(seed.materials.map((m) => ({ id: m.id, code: m.code, description: m.description })));
    });
    this.reload();
  }

  productHeaders(): BomHeader[] {
    return this.headers().filter((h) => h.productId === this.calcForm.getRawValue().productId);
  }

  allOk(): boolean {
    return this.calcRows().every((r) => r.ok);
  }

  addLine(): void {
    if (this.editorForm.invalid) return;
    const data = this.editorForm.getRawValue();
    this.newLines.update((curr) => [...curr, { materialId: data.materialId, qtyPerUnit: data.qtyPerUnit, scrapPct: data.scrapPct }]);
  }

  removeLine(index: number): void {
    this.newLines.update((curr) => curr.filter((_, i) => i !== index));
  }

  saveVersion(): void {
    const data = this.editorForm.getRawValue();
    if (!this.newLines().length) return;
    this.api.createBomVersion({
      productId: data.productId,
      activate: this.activateNew(),
      lines: this.newLines()
    }).subscribe(() => {
      this.messageType.set('ok');
      this.message.set('Nueva version de BOM creada');
      this.newLines.set([]);
      this.reload();
    });
  }

  activate(headerId: string): void {
    this.api.activateBom(headerId).subscribe((res) => {
      if (res.ok) {
        this.messageType.set('ok');
        this.message.set('Version activada');
        this.reload();
      }
    });
  }

  calculate(): void {
    if (this.calcForm.invalid) return;
    const data = this.calcForm.getRawValue();
    this.api.validateOrderAvailability(data.productId, data.targetQty, data.bomHeaderId).subscribe((rows) => {
      this.calcRows.set(rows);
      this.messageType.set(rows.every((r) => r.ok) ? 'ok' : 'error');
      this.message.set(rows.every((r) => r.ok) ? 'Disponibilidad validada' : 'Falta material');
    });
  }

  private reload(): void {
    this.api.listBomHeaders().subscribe((rows) => {
      this.headers.set(rows);
      const firstProductHeaders = rows.filter((h) => h.productId === this.calcForm.getRawValue().productId);
      this.calcForm.patchValue({ bomHeaderId: firstProductHeaders.find((h) => h.status === 'Activa')?.id ?? firstProductHeaders[0]?.id ?? '' });
    });
    this.api.listBomLines().subscribe((rows) => this.lines.set(rows));
  }
}
