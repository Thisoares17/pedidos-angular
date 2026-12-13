import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { calcularMetricas } from '../../core/domain/dashboard.domain';
import { calcularTotaisDoPedido, STATUS_META } from '../../core/domain/pedido.domain';
import type { Periodo } from '../../core/models/dashboard.model';
import type { Pedido } from '../../core/models/pedido.model';
import type { Produto } from '../../core/models/produto.model';
import { AuthService } from '../../core/auth/auth.service';
import { ProdutosService } from '../../core/services/produtos.service';
import { OrdersStore } from '../../core/state/orders.store';
import { formatarData } from '../../core/utils/formatadores.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { BrlPipe } from '../../shared/pipes/brl.pipe';

@Component({
  selector: 'app-dashboard-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    BrlPipe,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage {
  private readonly store = inject(OrdersStore);
  private readonly produtosService = inject(ProdutosService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  protected readonly periodo = signal<Periodo>('30d');
  protected readonly periodos: ReadonlyArray<{ valor: Periodo; rotulo: string }> = [
    { valor: '30d', rotulo: '30 dias' },
    { valor: '90d', rotulo: '90 dias' },
    { valor: 'todos', rotulo: 'Tudo' },
  ];

  protected readonly pedidos = toSignal(this.store.pedidos$, { initialValue: [] });
  protected readonly carregando = toSignal(this.store.carregando$, { initialValue: false });
  protected readonly erro = toSignal(this.store.erro$, { initialValue: null });
  protected readonly produtos = signal<readonly Produto[]>([]);
  protected readonly carregandoProdutos = signal(false);

  protected readonly metricas = computed(() => calcularMetricas(this.pedidos(), this.periodo()));
  protected readonly recentes = computed(() => this.pedidos().slice(0, 5));
  protected readonly baixoEstoque = computed(() =>
    [...this.produtos()]
      .filter((produto) => produto.estoque <= 3)
      .sort((a, b) => a.estoque - b.estoque)
      .slice(0, 5),
  );
  protected readonly meta = STATUS_META;
  protected readonly formatarData = formatarData;

  constructor() {
    this.store.carregar();
    this.carregarProdutos();
  }

  protected selecionarPeriodo(periodo: Periodo): void {
    this.periodo.set(periodo);
  }

  protected total(pedido: Pedido): number {
    return calcularTotaisDoPedido(pedido).totalCentavos;
  }

  protected largura(percentual: number): string {
    return `${percentual}%`;
  }

  protected recarregar(): void {
    this.store.recarregar();
    this.carregarProdutos();
  }

  private carregarProdutos(): void {
    this.carregandoProdutos.set(true);
    this.produtosService
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (produtos) => {
          this.produtos.set(produtos);
          this.carregandoProdutos.set(false);
        },
        error: () => this.carregandoProdutos.set(false),
      });
  }
}
