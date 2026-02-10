import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-production-timeline',
  standalone: true,
  template: `
    <section class="panel">
      <h3 class="mb-3 text-sm font-semibold">Produccion por hora</h3>
      <div class="flex h-24 items-end gap-1">
        @for (point of points; track $index) {
          <div class="w-full rounded-t bg-industrial-500" [style.height.%]="point"></div>
        }
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductionTimelineComponent {
  @Input() points: number[] = [];
}
