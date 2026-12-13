import { AsyncPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, map, shareReplay, startWith } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { resumirCarrinho } from '../../core/domain/carrinho.domain';
import { calcularTotais } from '../../core/domain/pedido.domain';
import { mensagemDeErro } from '../../core/models/api.model';
import type { FormaPagamento, NovoPedido, TotaisPedido } from '../../core/models/pedido.model';
import { NotificationService } from '../../core/services/notification.service';
import { PedidosService } from '../../core/services/pedidos.service';
import { CartStore } from '../../core/state/cart.store';
import { OrdersStore } from '../../core/state/orders.store';
import { telefoneBrasileiro } from '../../core/validators/telefone.validator';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ResumoValoresComponent } from '../../shared/components/resumo-valores/resumo-valores.component';
import { BrlPipe } from '../../shared/pipes/brl.pipe';

interface OpcaoPagamento {
  readonly valor: FormaPagamento;
  readonly rotulo: string;
  readonly detalhe: string;
  readonly icone: string;
}

@Component({
  selector: 'app-checkout-page',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    MatDividerModule,
    PageHeaderComponent,
    ResumoValoresComponent,
    BrlPipe,
  ],
  templateUrl: './checkout.page.html',
  styleUrl: './checkout.page.scss',
})
export class CheckoutPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartStore);
  private readonly pedidos = inject(PedidosService);
  private readonly orders = inject(OrdersStore);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly usuario = this.auth.usuarioAtual();

  protected readonly form = this.fb.nonNullable.group({
    nome: [
      this.usuario?.nome ?? '',
      [Validators.required, Validators.minLength(3), Validators.maxLength(80)],
    ],
    email: [this.usuario?.email ?? '', [Validators.required, Validators.email]],
    telefone: ['', [Validators.required, telefoneBrasileiro]],
    endereco: [
      '',
      [Validators.required, Validators.minLength(10), Validators.maxLength(160)],
    ],
    pagamento: ['pix' as FormaPagamento, [Validators.required]],
    aceite: [false, [Validators.requiredTrue]],
  });

  protected readonly opcoesPagamento: readonly OpcaoPagamento[] = [
    {
      valor: 'pix',
      rotulo: 'Pix',
      detalhe: '5% de desconto · aprovação imediata',
      icone: 'qr_code_2',
    },
    {
      valor: 'cartao',
      rotulo: 'Cartão de crédito',
      detalhe: 'Em até 3x sem juros',
      icone: 'credit_card',
    },
    {
      valor: 'boleto',
      rotulo: 'Boleto',
      detalhe: 'Vence em 2 dias úteis',
      icone: 'receipt_long',
    },
  ];

  protected readonly itens = toSignal(this.cart.itens$, { initialValue: [] });
  protected readonly resumo = toSignal(this.cart.resumo$, {
    initialValue: resumirCarrinho([]),
  });

  private readonly pagamento$ = this.form.controls.pagamento.valueChanges.pipe(
    startWith(this.form.controls.pagamento.value),
    map((pagamento): FormaPagamento => pagamento),
  );

  protected readonly totais$ = combineLatest([this.cart.resumo$, this.pagamento$]).pipe(
    map(([resumo, pagamento]): TotaisPedido =>
      calcularTotais(pagamento, resumo.subtotalCentavos),
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  protected readonly enviando = signal(false);
  protected readonly totalItens = computed(() => this.resumo().quantidadeItens);
  protected readonly pagamentoSelecionado = toSignal(this.pagamento$, {
    initialValue: this.form.controls.pagamento.value,
  });

  protected finalizar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.notificacao.erro('Revise os campos destacados antes de finalizar.');
      document
        .querySelector('.formulario')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (this.itens().length === 0) {
      this.notificacao.erro('Seu carrinho está vazio.');
      void this.router.navigate(['/carrinho']);
      return;
    }

    const valores = this.form.getRawValue();
    const novo: NovoPedido = {
      cliente: {
        nome: valores.nome.trim(),
        email: valores.email.trim(),
        telefone: valores.telefone.trim(),
      },
      endereco: valores.endereco.trim(),
      pagamento: valores.pagamento,
      itens: this.itens().map((item) => ({
        produtoId: item.produto.id,
        quantidade: item.quantidade,
      })),
    };

    this.enviando.set(true);
    this.pedidos
      .criar(novo)
      .pipe(
        finalize(() => this.enviando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (pedido) => {
          this.cart.limpar();
          this.orders.registrar(pedido);
          this.notificacao.sucesso(`Pedido #${pedido.id} criado com sucesso!`);
          void this.router.navigate(['/pedidos', pedido.id]);
        },
        error: (erro: unknown) => {
          this.notificacao.erro(mensagemDeErro(erro));
        },
      });
  }
}
