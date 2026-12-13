import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { resumirCarrinho } from '../../core/domain/carrinho.domain';
import { DESCONTO_PIX } from '../../core/domain/pedido.domain';
import type { ItemCarrinho } from '../../core/models/carrinho.model';
import { NotificationService } from '../../core/services/notification.service';
import { CartStore } from '../../core/state/cart.store';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ResumoValoresComponent } from '../../shared/components/resumo-valores/resumo-valores.component';
import { BrlPipe } from '../../shared/pipes/brl.pipe';

@Component({
  selector: 'app-carrinho-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatProgressBarModule,
    PageHeaderComponent,
    EmptyStateComponent,
    ResumoValoresComponent,
    BrlPipe,
  ],
  templateUrl: './carrinho.page.html',
  styleUrl: './carrinho.page.scss',
})
export class CarrinhoPage {
  private readonly cart = inject(CartStore);
  private readonly notificacao = inject(NotificationService);

  protected readonly itens = toSignal(this.cart.itens$, { initialValue: [] });
  protected readonly resumo = toSignal(this.cart.resumo$, {
    initialValue: resumirCarrinho([]),
  });

  protected readonly descontoPix = computed(() =>
    Math.round(this.resumo().subtotalCentavos * DESCONTO_PIX),
  );
  protected readonly totalComPix = computed(
    () => this.resumo().totalCentavos - this.descontoPix(),
  );
  protected readonly economiaPercentual = Math.round(DESCONTO_PIX * 100);

  protected alterar(item: ItemCarrinho, delta: number): void {
    this.cart.alterarQuantidade(item.produto.id, item.quantidade + delta);
  }

  protected remover(item: ItemCarrinho): void {
    this.cart.remover(item.produto.id);
    this.notificacao.info(`${item.produto.nome} removido do carrinho.`);
  }

  protected limpar(): void {
    if (this.itens().length === 0) return;
    this.cart.limpar();
    this.notificacao.info('Carrinho esvaziado.');
  }
}
