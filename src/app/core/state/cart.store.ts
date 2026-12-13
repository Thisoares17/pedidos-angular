import { computed, Injectable, signal } from '@angular/core';
import { BehaviorSubject, distinctUntilChanged, map, Observable, shareReplay } from 'rxjs';
import { resumirCarrinho } from '../domain/carrinho.domain';
import type { ItemCarrinho, ResumoCarrinho } from '../models/carrinho.model';
import type { Produto } from '../models/produto.model';
import { clamp } from '../utils/formatadores.util';

/**
 * Estado do carrinho baseado em RxJS.
 * A fonte de verdade é um BehaviorSubject; a UI consome apenas streams
 * derivados (nunca o subject diretamente).
 */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly itensSubject = new BehaviorSubject<readonly ItemCarrinho[]>([]);

  readonly itens$: Observable<readonly ItemCarrinho[]> = this.itensSubject.pipe(
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly resumo$: Observable<ResumoCarrinho> = this.itensSubject.pipe(
    map((itens) => resumirCarrinho(itens)),
    distinctUntilChanged(
      (a, b) =>
        a.quantidadeItens === b.quantidadeItens &&
        a.subtotalCentavos === b.subtotalCentavos &&
        a.totalCentavos === b.totalCentavos,
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly quantidadeItens$: Observable<number> = this.resumo$.pipe(
    map((resumo) => resumo.quantidadeItens),
    distinctUntilChanged(),
  );

  readonly quantidadeItens = signal(0);
  readonly totalCentavos = signal(0);
  readonly vazio = computed(() => this.quantidadeItens() === 0);

  constructor() {
    this.resumo$.subscribe((resumo) => {
      this.quantidadeItens.set(resumo.quantidadeItens);
      this.totalCentavos.set(resumo.totalCentavos);
    });
  }

  adicionar(produto: Produto, quantidade = 1): boolean {
    if (produto.estoque <= 0 || quantidade <= 0) return false;

    const itens = this.itensSubject.value;
    const existente = itens.find((item) => item.produto.id === produto.id);
    if (existente) {
      const novaQuantidade = clamp(existente.quantidade + quantidade, 0, produto.estoque);
      this.itensSubject.next(
        itens.map((item) =>
          item.produto.id === produto.id ? { ...item, quantidade: novaQuantidade } : item,
        ),
      );
      return true;
    }

    this.itensSubject.next([
      ...itens,
      { produto, quantidade: clamp(quantidade, 1, produto.estoque) },
    ]);
    return true;
  }

  alterarQuantidade(produtoId: number, quantidade: number): void {
    if (quantidade <= 0) {
      this.remover(produtoId);
      return;
    }

    this.itensSubject.next(
      this.itensSubject.value.map((item) =>
        item.produto.id === produtoId
          ? { produto: item.produto, quantidade: clamp(quantidade, 1, item.produto.estoque) }
          : item,
      ),
    );
  }

  remover(produtoId: number): void {
    this.itensSubject.next(
      this.itensSubject.value.filter((item) => item.produto.id !== produtoId),
    );
  }

  limpar(): void {
    this.itensSubject.next([]);
  }

  temItens(): boolean {
    return this.itensSubject.value.length > 0;
  }

  quantidadeDe(produtoId: number): number {
    return this.itensSubject.value.find((item) => item.produto.id === produtoId)?.quantidade ?? 0;
  }

  itensSnapshot(): readonly ItemCarrinho[] {
    return this.itensSubject.value;
  }
}
