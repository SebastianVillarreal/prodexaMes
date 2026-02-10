import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-export-button',
  standalone: true,
  template: `
    <button class="rounded bg-slate-800 px-3 py-2 text-xs text-white disabled:cursor-not-allowed disabled:opacity-50" [disabled]="!rows.length" (click)="download()">
      Exportar CSV {{ label }}
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExportButtonComponent {
  @Input() label = '';
  @Input() rows: Record<string, unknown>[] = [];
  @Input() filename = 'reporte';

  download(): void {
    if (!this.rows.length) return;
    const headers = Object.keys(this.rows[0]);
    const csv = [headers.join(','), ...this.rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${this.filename}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
}
