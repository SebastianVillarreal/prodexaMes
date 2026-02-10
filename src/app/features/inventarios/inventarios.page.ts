import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FakeApiService } from '../../data/fake-api.service';
import { InventoryMove, InventoryStock } from '../../models/mes.models';
import { ExportButtonComponent } from '../../shared/components/export-button.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, ExportButtonComponent],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold">Inventarios</h1>

      <section class="panel">
        <h3 class="mb-2 text-sm font-semibold">Catalogo de Materiales y Productos</h3>
        <div class="grid gap-2 text-xs md:grid-cols-2">
          <div>
            <p class="mb-1 font-semibold">Materiales (MP)</p>
            <ul class="max-h-40 space-y-1 overflow-auto rounded border p-2">
              @for (m of materials(); track m.id) { <li>{{ m.code }} - {{ m.description }}</li> }
            </ul>
          </div>
          <div>
            <p class="mb-1 font-semibold">Productos (WIP/PT)</p>
            <ul class="max-h-40 space-y-1 overflow-auto rounded border p-2">
              @for (p of products(); track p.id) { <li>{{ p.code }} - {{ p.name }}</li> }
            </ul>
          </div>
        </div>
      </section>

      <section class="panel space-y-2">
        <div class="flex flex-wrap gap-2">
          <select class="rounded border p-2 text-xs" [value]="warehouseFilter()" (change)="warehouseFilter.set($any($event.target).value)">
            <option value="">Todos almacenes</option>
            @for (w of warehouses(); track w) { <option [value]="w">{{ w }}</option> }
          </select>
          <select class="rounded border p-2 text-xs" [value]="typeFilter()" (change)="typeFilter.set($any($event.target).value)">
            <option value="">Todos tipos</option>
            <option value="MP">MP</option>
            <option value="WIP">WIP</option>
            <option value="PT">PT</option>
          </select>
          <input class="rounded border p-2 text-xs" placeholder="Buscar item" [value]="search()" (input)="search.set($any($event.target).value)" />
        </div>
        <h3 class="text-sm font-semibold">Existencias por almacen</h3>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b text-left"><th class="py-1">Item</th><th>Tipo</th><th>Almacen</th><th>Stock</th><th>Min</th><th>Max</th><th>Estado</th></tr>
          </thead>
          <tbody>
            @for (s of filteredStocks(); track s.id) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ s.itemId }}</td>
                <td>{{ s.itemType }}</td>
                <td>{{ s.warehouse }}</td>
                <td>{{ s.stock }}</td>
                <td>{{ s.min }}</td>
                <td>{{ s.max }}</td>
                <td [class.text-emerald-600]="stateOf(s)==='OK'" [class.text-amber-600]="stateOf(s)==='BAJO'" [class.text-red-600]="stateOf(s)==='SOBRE'">{{ stateOf(s) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <form class="panel grid gap-2 md:grid-cols-5" [formGroup]="moveForm" (ngSubmit)="saveMove()">
        <h3 class="text-sm font-semibold md:col-span-5">Movimientos</h3>
        <select class="rounded border p-2" formControlName="type">
          <option>Entrada</option><option>Salida</option><option>Ajuste</option><option>Transferencia</option>
        </select>
        <select class="rounded border p-2" formControlName="itemType">
          <option>MP</option><option>WIP</option><option>PT</option>
        </select>
        <input class="rounded border p-2" placeholder="Item ID" formControlName="itemId" />
        <input type="number" class="rounded border p-2" formControlName="qty" />
        <input class="rounded border p-2" placeholder="Orden (opcional)" formControlName="orderId" />
        <input class="rounded border p-2" placeholder="Almacen origen" formControlName="warehouseFrom" />
        <input class="rounded border p-2" placeholder="Almacen destino" formControlName="warehouseTo" />
        <input class="rounded border p-2 md:col-span-2" placeholder="Nota" formControlName="note" />
        <button class="rounded bg-industrial-700 p-2 text-white md:col-span-5" [disabled]="moveForm.invalid">Registrar movimiento</button>
      </form>

      <section class="panel">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-sm font-semibold">Historial de movimientos</h3>
          <app-export-button label="Movimientos" filename="inventario_movimientos" [rows]="moveRows()" />
        </div>
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b text-left"><th class="py-1">ID</th><th>Tipo</th><th>Item</th><th>Qty</th><th>Origen</th><th>Destino</th><th>Orden</th><th>Fecha</th></tr>
          </thead>
          <tbody>
            @for (m of moves(); track m.id) {
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <td class="py-1">{{ m.id }}</td>
                <td>{{ m.type }}</td>
                <td>{{ m.itemId }}</td>
                <td>{{ m.qty }}</td>
                <td>{{ m.warehouseFrom ?? '-' }}</td>
                <td>{{ m.warehouseTo }}</td>
                <td>{{ m.orderId ?? '-' }}</td>
                <td>{{ m.createdAt.slice(0, 10) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      @if (lowStockRows().length) {
        <section class="panel">
          <h3 class="mb-2 text-sm font-semibold text-amber-700">Alertas: inventario bajo minimo</h3>
          <ul class="space-y-1 text-xs">
            @for (row of lowStockRows(); track row.id) {
              <li>{{ row.itemId }} / {{ row.warehouse }}: {{ row.stock }} &lt; min {{ row.min }}</li>
            }
          </ul>
        </section>
      }

      @if (message()) {
        <p class="text-xs" [class.text-emerald-600]="messageType()==='ok'" [class.text-red-600]="messageType()==='error'">{{ message() }}</p>
      }
    </section>
  `
})
export class InventariosPageComponent implements OnInit {
  private fb = inject(FormBuilder);
  stocks = signal<InventoryStock[]>([]);
  moves = signal<InventoryMove[]>([]);
  materials = signal<Array<{ id: string; code: string; description: string }>>([]);
  products = signal<Array<{ id: string; code: string; name: string }>>([]);
  warehouses = signal<string[]>([]);
  warehouseFilter = signal('');
  typeFilter = signal('');
  search = signal('');
  message = signal('');
  messageType = signal<'ok' | 'error'>('ok');

  moveForm = this.fb.nonNullable.group({
    type: ['Entrada' as InventoryMove['type'], Validators.required],
    itemType: ['MP' as InventoryMove['itemType'], Validators.required],
    itemId: ['MAT1', Validators.required],
    qty: [10, [Validators.required, Validators.min(0.01)]],
    warehouseFrom: ['MP-01'],
    warehouseTo: ['MP-01', Validators.required],
    orderId: [''],
    note: ['']
  });

  constructor(private api: FakeApiService) {}

  ngOnInit(): void {
    this.load();
    this.api.getSeed().subscribe((seed) => {
      this.materials.set(seed.materials.map((m) => ({ id: m.id, code: m.code, description: m.description })));
      this.products.set(seed.products.map((p) => ({ id: p.id, code: p.code, name: p.name })));
    });
  }

  filteredStocks(): InventoryStock[] {
    return this.stocks().filter((s) => {
      const byWarehouse = !this.warehouseFilter() || s.warehouse === this.warehouseFilter();
      const byType = !this.typeFilter() || s.itemType === this.typeFilter();
      const term = this.search().trim().toLowerCase();
      const bySearch = !term || s.itemId.toLowerCase().includes(term);
      return byWarehouse && byType && bySearch;
    });
  }

  lowStockRows(): InventoryStock[] {
    return this.stocks().filter((s) => s.stock < s.min).slice(0, 12);
  }

  stateOf(stock: InventoryStock): 'OK' | 'BAJO' | 'SOBRE' {
    if (stock.stock < stock.min) return 'BAJO';
    if (stock.stock > stock.max) return 'SOBRE';
    return 'OK';
  }

  saveMove(): void {
    if (this.moveForm.invalid) return;
    const data = this.moveForm.getRawValue();
    this.api.saveInventoryMove({
      type: data.type,
      itemType: data.itemType,
      itemId: data.itemId,
      qty: data.qty,
      warehouseFrom: data.warehouseFrom || undefined,
      warehouseTo: data.warehouseTo,
      orderId: data.orderId || undefined,
      note: data.note || undefined
    }).subscribe((res) => {
      this.messageType.set(res.ok ? 'ok' : 'error');
      this.message.set(res.message);
      if (res.ok) this.load();
    });
  }

  moveRows(): Record<string, unknown>[] {
    return this.moves().map((m) => ({
      id: m.id,
      tipo: m.type,
      item: m.itemId,
      itemTipo: m.itemType,
      cantidad: m.qty,
      origen: m.warehouseFrom ?? '',
      destino: m.warehouseTo,
      orden: m.orderId ?? '',
      fecha: m.createdAt
    }));
  }

  private load(): void {
    this.api.listInventoryStocks().subscribe((stocks) => {
      this.stocks.set(stocks);
      this.warehouses.set(Array.from(new Set(stocks.map((s) => s.warehouse))));
    });
    this.api.listInventoryMoves().subscribe((moves) => this.moves.set(moves.slice(0, 80)));
  }
}
