import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-date-range-picker',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="flex flex-wrap items-end gap-2">
      <label class="text-xs">
        Desde
        <input type="date" class="ml-1 rounded border px-2 py-1" [(ngModel)]="from" (ngModelChange)="emitRange()" />
      </label>
      <label class="text-xs">
        Hasta
        <input type="date" class="ml-1 rounded border px-2 py-1" [(ngModel)]="to" (ngModelChange)="emitRange()" />
      </label>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DateRangePickerComponent {
  @Input() from = '';
  @Input() to = '';
  @Output() rangeChange = new EventEmitter<{ from: string; to: string }>();

  emitRange(): void {
    this.rangeChange.emit({ from: this.from, to: this.to });
  }
}
