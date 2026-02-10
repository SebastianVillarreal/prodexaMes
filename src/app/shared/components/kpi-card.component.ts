import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  template: `
    <article class="panel">
      <p class="text-xs uppercase tracking-wide text-slate-500">{{ title }}</p>
      <p class="mt-2 text-2xl font-bold">{{ value }}</p>
      <p class="mt-1 text-xs" [class.text-emerald-500]="trend >= 0" [class.text-red-500]="trend < 0">
        {{ trend >= 0 ? '+' : '' }}{{ trend }}% vs ayer
      </p>
    </article>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KpiCardComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) value = '';
  @Input() trend = 0;
}
