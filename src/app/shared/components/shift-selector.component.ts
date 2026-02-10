import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Shift } from '../../models/mes.models';

@Component({
  selector: 'app-shift-selector',
  standalone: true,
  template: `
    <select class="rounded border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" [value]="selected" (change)="onChange($event)">
      @for (s of shifts; track s.id) {
        <option [value]="s.id">{{ s.name }}</option>
      }
    </select>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShiftSelectorComponent {
  @Input() shifts: Shift[] = [];
  @Input() selected = '';
  @Output() selectedChange = new EventEmitter<string>();

  onChange(event: Event): void {
    this.selectedChange.emit((event.target as HTMLSelectElement).value);
  }
}
