import { DestroyRef, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  catchError,
  distinctUntilChanged,
  filter,
  finalize,
  map,
  of,
  switchMap,
} from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  calcularTotaisDoPedido,
  podeTransicionar,
  proximosStatus,
  PAGAMENTO_META,
  STATUS_META,
} from '../../core/domain/pedido.domain';
import { mensagemDeErro } from '../../core/models/api.model';
import type { Pedido, StatusPedido } from '../../core/models/pedido.model';
import { NotificationService } from '../../core/services/notification.service';
import { PedidosService } from '../../core/services/pedidos.service';
import { OrdersStore } from '../../core/state/orders.store';
import { formatarDataHora } from '../../core/utils/formatadores.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import type { CancelamentoDialogData } from '../../shared/components/motivo-cancelamento-dialog/motivo-cancelamento-dialog.component';
import { MotivoCancelamentoDialogComponent } from '../../shared/components/motivo-cancelamento-dialog/motivo-cancelamento-dialog.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ResumoValoresComponent } from '../../shared/components/resumo-valores/resumo-valores.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { BrlPipe } from '../../shared/pipes/brl.pipe';

interface EtapaFluxo {
  readonly status: StatusPedido;
  readonly rotulo: string;
  readonly concluida: boolean;
  readonly atual: boolean;
}

@Component({
  selector: 'app-detalhe-pedido-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatTooltipModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    ResumoValoresComponent,
    EmptyStateComponent,
    BrlPipe,
  ],
  templateUrl: './detalhe-pedido.page.html',
  styleUrl: './detalhe-pedido.page.scss',
})
export class DetalhePedidoPage {
  private readonly route = inject(ActivatedRoute);
  private readonly pedidosService = inject(PedidosService);
  private readonly orders = inject(OrdersStore);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly meta = STATUS_META;
  protected readonly pagamentoMeta = PAGAMENTO_META;
  protected readonly formatarDataHora = formatarDataHora;
  protected readonly ehAdmin = this.auth.ehAdmin;

  protected readonly pedido = signal<Pedido | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly atualizando = signal(false);

  protected readonly totais = computed(() => {
    const pedido = this.pedido();
    return pedido ? calcularTotaisDoPedido(pedido) : null;
  });

  protected readonly proximos = computed<readonly StatusPedido[]>(() => {
    const pedido = this.pedido();
    if (!pedido) return [];
    return proximosStatus(pedido.status).filter((status) => status !== 'cancelado');
  });

  protected readonly podeCancelar = computed(() => {
    const pedido = this.pedido();
    return pedido ? podeTransicionar(pedido.status, 'cancelado') : false;
  });

  protected readonly etapas = computed<readonly EtapaFluxo[]>(() => {
    const pedido = this.pedido();
    const fluxo: readonly StatusPedido[] = ['pendente', 'pago', 'enviado', 'entregue'];
    const indiceAtual = pedido ? fluxo.indexOf(pedido.status) : -1;
    return fluxo.map((status, indice) => ({
      status,
      rotulo: STATUS_META[status].rotulo,
      concluida: indiceAtual >= indice,
      atual: indiceAtual === indice,
    }));
  });

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        distinctUntilChanged(),
        switchMap((id) => {
          if (!Number.isInteger(id) || id <= 0) {
            this.carregando.set(false);
            this.erro.set('Pedido inválido.');
            return of(null);
          }
          this.carregando.set(true);
          this.erro.set(null);
          this.pedido.set(null);
          return this.pedidosService.obter(id).pipe(
            catchError((erro: unknown) => {
              this.erro.set(mensagemDeErro(erro));
              return of(null);
            }),
            finalize(() => this.carregando.set(false)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((pedido) => {
        if (pedido) this.pedido.set(pedido);
      });
  }

  protected recarregar(): void {
    const pedido = this.pedido();
    if (pedido) {
      this.carregando.set(true);
      this.pedidosService
        .obter(pedido.id)
        .pipe(
          finalize(() => this.carregando.set(false)),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe({
          next: (atualizado) => this.pedido.set(atualizado),
          error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
        });
    } else {
      this.erro.set(null);
      this.carregando.set(true);
      this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
        const id = Number(params.get('id'));
        this.pedidosService
          .obter(id)
          .pipe(
            finalize(() => this.carregando.set(false)),
            takeUntilDestroyed(this.destroyRef),
          )
          .subscribe({
            next: (atualizado) => this.pedido.set(atualizado),
            error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
          });
      });
    }
  }

  protected avancar(para: StatusPedido, motivo?: string): void {
    const pedido = this.pedido();
    if (!pedido || this.atualizando()) return;

    this.atualizando.set(true);
    this.pedidosService
      .mudarStatus(pedido.id, { para, motivo })
      .pipe(
        finalize(() => this.atualizando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (atualizado) => {
          this.pedido.set(atualizado);
          this.orders.atualizar(atualizado);
          this.notificacao.sucesso(
            para === 'cancelado'
              ? `Pedido #${atualizado.id} cancelado.`
              : `Pedido #${atualizado.id}: ${STATUS_META[para].rotulo.toLowerCase()}.`,
          );
        },
        error: (erro: unknown) => this.notificacao.erro(mensagemDeErro(erro)),
      });
  }

  protected abrirCancelamento(): void {
    const pedido = this.pedido();
    if (!pedido) return;

    this.dialog
      .open<MotivoCancelamentoDialogComponent, CancelamentoDialogData, string>(
        MotivoCancelamentoDialogComponent,
        {
          data: { pedidoId: pedido.id },
          width: '440px',
          maxWidth: '92vw',
          autoFocus: 'first-tabbable',
        },
      )
      .afterClosed()
      .pipe(
        filter((motivo): motivo is string => typeof motivo === 'string' && motivo.length >= 3),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((motivo) => this.avancar('cancelado', motivo));
  }
}
