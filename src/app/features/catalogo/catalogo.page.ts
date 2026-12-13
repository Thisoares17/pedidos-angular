import { AsyncPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  of,
  shareReplay,
  startWith,
  switchMap,
} from 'rxjs';
import { mensagemDeErro } from '../../core/models/api.model';
import type { Categoria, OrdenacaoProduto, Produto } from '../../core/models/produto.model';
import { CATEGORIAS } from '../../core/models/produto.model';
import { NotificationService } from '../../core/services/notification.service';
import { ProdutosService } from '../../core/services/produtos.service';
import { CartStore } from '../../core/state/cart.store';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ProdutoCardComponent } from '../../shared/components/produto-card/produto-card.component';
import { BrlPipe } from '../../shared/pipes/brl.pipe';

interface CatalogoVm {
  readonly produtos: readonly Produto[];
  readonly carregando: boolean;
  readonly erro: string | null;
}

function ordenar(produtos: readonly Produto[], ordenacao: OrdenacaoProduto): readonly Produto[] {
  const copia = [...produtos];
  switch (ordenacao) {
    case 'menor-preco':
      return copia.sort((a, b) => a.precoCentavos - b.precoCentavos);
    case 'maior-preco':
      return copia.sort((a, b) => b.precoCentavos - a.precoCentavos);
    case 'estoque':
      return copia.sort((a, b) => b.estoque - a.estoque);
    case 'nome':
      return copia.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }
}

@Component({
  selector: 'app-catalogo-page',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    PageHeaderComponent,
    ProdutoCardComponent,
    EmptyStateComponent,
    BrlPipe,
  ],
  templateUrl: './catalogo.page.html',
  styleUrl: './catalogo.page.scss',
})
export class CatalogoPage {
  private readonly produtosService = inject(ProdutosService);
  private readonly cart = inject(CartStore);
  private readonly notificacao = inject(NotificationService);

  protected readonly categorias = CATEGORIAS;
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly categoria = new FormControl<Categoria | 'todas'>('todas', {
    nonNullable: true,
  });
  protected readonly ordenacao = new FormControl<OrdenacaoProduto>('nome', { nonNullable: true });
  protected readonly somenteDisponiveis = new FormControl(false, { nonNullable: true });
  private readonly recarregar = new BehaviorSubject<number>(0);

  protected readonly itensCarrinho = toSignal(this.cart.itens$, { initialValue: [] });
  protected readonly quantidadeCarrinho = this.cart.quantidadeItens;
  protected readonly totalCarrinho = this.cart.totalCentavos;
  protected readonly filtroAtivo = signal(false);

  protected readonly vm$: Observable<CatalogoVm> = combineLatest([
    this.busca.valueChanges.pipe(startWith(''), debounceTime(320), distinctUntilChanged()),
    this.categoria.valueChanges.pipe(startWith<Categoria | 'todas'>('todas'), distinctUntilChanged()),
    this.ordenacao.valueChanges.pipe(startWith<OrdenacaoProduto>('nome'), distinctUntilChanged()),
    this.somenteDisponiveis.valueChanges.pipe(startWith(false), distinctUntilChanged()),
    this.recarregar.asObservable(),
  ]).pipe(
    switchMap(([busca, categoria, ordenacao, somenteDisponiveis]) =>
      this.produtosService.listar({ busca, categoria }).pipe(
        map((produtos) =>
          ordenar(
            somenteDisponiveis
              ? produtos.filter((produto) => produto.estoque > 0)
              : produtos,
            ordenacao,
          ),
        ),
        map<readonly Produto[], CatalogoVm>((produtos) => ({
          produtos,
          carregando: false,
          erro: null,
        })),
        startWith<CatalogoVm>({ produtos: [], carregando: true, erro: null }),
        catchError((erro: unknown) =>
          of<CatalogoVm>({ produtos: [], carregando: false, erro: mensagemDeErro(erro) }),
        ),
      ),
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor() {
    combineLatest([this.busca.valueChanges, this.categoria.valueChanges])
      .pipe(takeUntilDestroyed())
      .subscribe(([busca, categoria]) => {
        this.filtroAtivo.set(busca.trim().length > 0 || categoria !== 'todas');
      });
  }

  protected quantidadeDe(produtoId: number): number {
    return this.itensCarrinho().find((item) => item.produto.id === produtoId)?.quantidade ?? 0;
  }

  protected adicionar(produto: Produto): void {
    const adicionado = this.cart.adicionar(produto);
    if (adicionado) {
      this.notificacao.sucesso(`${produto.nome} adicionado ao carrinho.`);
    } else {
      this.notificacao.erro(`Estoque máximo de ${produto.nome} atingido.`);
    }
  }

  protected recarregarProdutos(): void {
    this.recarregar.next(this.recarregar.value + 1);
  }

  protected limparFiltros(): void {
    this.busca.setValue('');
    this.categoria.setValue('todas');
    this.somenteDisponiveis.setValue(false);
  }
}
