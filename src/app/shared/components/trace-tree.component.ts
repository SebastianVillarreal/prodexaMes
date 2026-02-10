import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

interface TraceNode {
  label: string;
  value: string;
}

@Component({
  selector: 'app-trace-tree',
  standalone: true,
  template: `
    <section class="panel">
      <h3 class="mb-3 text-sm font-semibold">Arbol de trazabilidad</h3>
      <ul class="space-y-1 text-sm">
        @for (node of nodes; track node.label) {
          <li><span class="font-semibold">{{ node.label }}:</span> {{ node.value }}</li>
        }
      </ul>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TraceTreeComponent {
  @Input() nodes: TraceNode[] = [];
}
