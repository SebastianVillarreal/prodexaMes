import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { LineStatus } from '../../models/mes.models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="rounded-full px-2 py-1 text-xs font-semibold text-white"
      [class.bg-emerald-600]="status === 'RUN'"
      [class.bg-slate-500]="status === 'IDLE'"
      [class.bg-red-600]="status === 'DOWN'"
      [class.bg-amber-600]="status === 'SETUP'">
      {{ status }}
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: LineStatus;
}
