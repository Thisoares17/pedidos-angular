import { AsyncPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { debounceTime, startWith } from 'rxjs';
import { calcularMetricas } from '../../core/domain/dashboard.domain';
import { calcularTotaisDoPedido, STATUS_META } from '../../core/domain/pedido.domain';
import type { FiltrosPedido, Pedido, StatusPedido } from '../../core/models/pedido.model';
import { STATUS_PEDIDO } from '../../core/models/pedido.model';
import { OrdersStore } from '../../core/state/orders.store';
import { formatarData } from '../../core/utils/formatadores.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { BrlPipe } from '../../shared/pipes/brl.pipe';

@Component({
  selector: 'app-lista-pedidos-page',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    BrlPipe,
  ],
  templateUrl: './lista-pedidos.page.html',
  styleUrl: './lista-pedidos.page.scss',
})
export class ListaPedidosPage {
  private readonly fb = inject(FormBuilder);
  private readonly store = inject(OrdersStore);

  protected readonly statusOpcoes = STATUS_PEDIDO;
  protected readonly meta = STATUS_META;
  protected readonly filtros = this.fb.nonNullable.group({
    status: ['todos' as StatusPedido | 'todos'],
    busca: [''],
  });

  protected readonly pedidos$ = this.store.pedidos$;
  protected readonly carregando$ = this.store.carregando$;
  protected readonly erro$ = this.store.erro$;
  protected readonly pedidos = toSignal(this.store.pedidos$, { initialValue: [] });
  protected readonly metricas = computed(() => calcularMetricas(this.pedidos(), 'todos'));
  protected readonly formatarData = formatarData;

  constructor() {
    this.filtros.valueChanges
      .pipe(startWith(this.filtros.getRawValue()), debounceTime(320), takeUntilDestroyed())
      .subscribe((valores) => {
        const filtro: FiltrosPedido = {
          status: valores.status,
          busca: (valores.busca ?? '').trim(),
        };
        this.store.carregar(filtro);
      });
  }

  protected total(pedido: Pedido): number {
    return calcularTotaisDoPedido(pedido).totalCentavos;
  }

  protected resumoItens(pedido: Pedido): string {
    const nomes = pedido.itens.slice(0, 2).map((item) => item.nome);
    const restantes = pedido.itens.length - nomes.length;
    return restantes > 0 ? `${nomes.join(', ')} +${restantes}` : nomes.join(', ');
  }

  protected limpar(): void {
    this.filtros.reset({ status: 'todos', busca: '' });
  }

  protected recarregar(): void {
    this.store.recarregar();
  }
}
