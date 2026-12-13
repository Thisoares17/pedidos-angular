import { Component, computed, input } from '@angular/core';
import { STATUS_META } from '../../../core/domain/pedido.domain';
import type { StatusPedido } from '../../../core/models/pedido.model';

@Component({
  selector: 'app-status-badge',
  template: `
    <span class="badge" [class]="meta().classe">
      <span class="material-symbols-outlined">{{ meta().icone }}</span>
      {{ meta().rotulo }}
    </span>
  `,
  styleUrl: './status-badge.component.scss',
})
export class StatusBadgeComponent {
  readonly status = input.required<StatusPedido>();
  protected readonly meta = computed(() => STATUS_META[this.status()]);
}
