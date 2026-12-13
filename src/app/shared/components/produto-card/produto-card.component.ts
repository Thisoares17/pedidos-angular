import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import type { Categoria, NivelEstoque, Produto } from '../../../core/models/produto.model';
import { nivelEstoque } from '../../../core/models/produto.model';
import { BrlPipe } from '../../pipes/brl.pipe';

const CLASSE_CATEGORIA: Record<Categoria, string> = {
  Eletrônicos: 'cat-eletronicos',
  Livros: 'cat-livros',
  Casa: 'cat-casa',
  Games: 'cat-games',
};

@Component({
  selector: 'app-produto-card',
  imports: [BrlPipe, MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <article class="produto-card" [class.esgotado]="produto().estoque === 0">
      <div class="topo" [class]="'topo ' + categoriaClasse()">
        <span class="icone" aria-hidden="true">{{ produto().icone }}</span>
        @if (produto().destaque) {
          <span class="destaque">
            <span class="material-symbols-outlined">auto_awesome</span>
            Destaque
          </span>
        }
        @if (quantidadeNoCarrinho() > 0) {
          <span class="no-carrinho" [matTooltip]="quantidadeNoCarrinho() + ' no carrinho'">
            <span class="material-symbols-outlined">shopping_bag</span>
            {{ quantidadeNoCarrinho() }}
          </span>
        }
      </div>

      <div class="conteudo">
        <span class="categoria">{{ produto().categoria }}</span>
        <h3>{{ produto().nome }}</h3>
        <p>{{ produto().descricao }}</p>

        <div class="estoque" [class]="'estoque ' + nivel()">
          <span class="ponto"></span>
          @switch (nivel()) {
            @case ('esgotado') {
              Esgotado
            }
            @case ('baixo') {
              Últimas {{ produto().estoque }} unidades
            }
            @case ('medio') {
              {{ produto().estoque }} em estoque
            }
            @default {
              Disponível em estoque
            }
          }
        </div>
      </div>

      <div class="rodape">
        <div class="preco">
          <small>à vista</small>
          <strong>{{ produto().precoCentavos | brl }}</strong>
        </div>
        <button
          mat-flat-button
          type="button"
          [disabled]="produto().estoque === 0"
          (click)="adicionar.emit(produto())"
        >
          <mat-icon>{{ produto().estoque === 0 ? 'block' : 'add_shopping_cart' }}</mat-icon>
          {{ produto().estoque === 0 ? 'Esgotado' : 'Adicionar' }}
        </button>
      </div>
    </article>
  `,
  styleUrl: './produto-card.component.scss',
})
export class ProdutoCardComponent {
  readonly produto = input.required<Produto>();
  readonly quantidadeNoCarrinho = input(0);
  readonly adicionar = output<Produto>();

  protected readonly nivel = computed<NivelEstoque>(() => nivelEstoque(this.produto().estoque));
  protected readonly categoriaClasse = computed(
    () => CLASSE_CATEGORIA[this.produto().categoria],
  );
}
