import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="panel">
      <div class="mb-3 flex items-center justify-between gap-2">
        <input class="rounded border px-2 py-1 text-sm" [(ngModel)]="filter" placeholder="Filtrar" />
        <div class="text-xs">Pagina {{ page + 1 }}/{{ totalPages }}</div>
      </div>
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b text-left">
            @for (c of columns; track c) { <th class="py-1">{{ c }}</th> }
          </tr>
        </thead>
        <tbody>
          @for (row of visibleRows; track $index) {
            <tr class="border-b border-slate-200 dark:border-slate-800">
              @for (c of columns; track c) { <td class="py-1">{{ row[c] }}</td> }
            </tr>
          }
        </tbody>
      </table>
      <div class="mt-2 flex justify-end gap-2">
        <button class="rounded border px-2" [disabled]="page===0" (click)="page=page-1">Prev</button>
        <button class="rounded border px-2" [disabled]="page+1>=totalPages" (click)="page=page+1">Next</button>
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataTableComponent {
  @Input() rows: Record<string, string | number>[] = [];
  @Input() pageSize = 10;
  @Output() rowClicked = new EventEmitter<Record<string, string | number>>();

  filter = '';
  page = 0;

  get columns(): string[] {
    return this.rows.length ? Object.keys(this.rows[0]) : [];
  }

  get filtered(): Record<string, string | number>[] {
    if (!this.filter.trim()) return this.rows;
    const term = this.filter.toLowerCase();
    return this.rows.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(term)));
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filtered.length / this.pageSize));
  }

  get visibleRows(): Record<string, string | number>[] {
    const safePage = Math.min(this.page, this.totalPages - 1);
    const start = safePage * this.pageSize;
    return this.filtered.slice(start, start + this.pageSize);
  }
}
