import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  BehaviorSubject,
  catchError,
  distinctUntilChanged,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { mensagemDeErro } from '../models/api.model';
import type { FiltrosPedido, Pedido } from '../models/pedido.model';
import { PedidosService } from '../services/pedidos.service';

@Injectable({ providedIn: 'root' })
export class OrdersStore {
  private readonly service = inject(PedidosService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly pedidosSubject = new BehaviorSubject<readonly Pedido[]>([]);
  private readonly carregandoSubject = new BehaviorSubject<boolean>(false);
  private readonly erroSubject = new BehaviorSubject<string | null>(null);
  private readonly requisicoes = new Subject<FiltrosPedido>();

  private ultimosFiltros: FiltrosPedido = {};

  readonly pedidos$: Observable<readonly Pedido[]> = this.pedidosSubject.pipe(
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly carregando$: Observable<boolean> = this.carregandoSubject.pipe(
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly erro$: Observable<string | null> = this.erroSubject.pipe(
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly total$: Observable<number> = this.pedidos$.pipe(
    map((pedidos) => pedidos.length),
    distinctUntilChanged(),
  );

  constructor() {
    this.requisicoes
      .pipe(
        tap(() => {
          this.carregandoSubject.next(true);
          this.erroSubject.next(null);
        }),
        switchMap((filtros) =>
          this.service.listar(filtros).pipe(
            catchError((erro: unknown) => {
              this.erroSubject.next(mensagemDeErro(erro));
              return of(null);
            }),
            finalize(() => this.carregandoSubject.next(false)),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((pedidos) => {
        if (pedidos) this.pedidosSubject.next(pedidos);
      });
  }

  carregar(filtros: FiltrosPedido = {}): void {
    this.ultimosFiltros = filtros;
    this.requisicoes.next(filtros);
  }

  recarregar(): void {
    this.requisicoes.next(this.ultimosFiltros);
  }

  registrar(pedido: Pedido): void {
    this.pedidosSubject.next([
      pedido,
      ...this.pedidosSubject.value.filter((existente) => existente.id !== pedido.id),
    ]);
  }

  atualizar(pedido: Pedido): void {
    this.pedidosSubject.next(
      this.pedidosSubject.value.map((existente) =>
        existente.id === pedido.id ? pedido : existente,
      ),
    );
  }

  limpar(): void {
    this.pedidosSubject.next([]);
    this.erroSubject.next(null);
    this.carregandoSubject.next(false);
  }

  snapshot(): readonly Pedido[] {
    return this.pedidosSubject.value;
  }
}
