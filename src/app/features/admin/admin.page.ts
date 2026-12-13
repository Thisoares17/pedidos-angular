import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/models/api.model';
import type { Categoria, Produto } from '../../core/models/produto.model';
import { CATEGORIAS, nivelEstoque } from '../../core/models/produto.model';
import { NotificationService } from '../../core/services/notification.service';
import { PedidosService } from '../../core/services/pedidos.service';
import { ProdutosService } from '../../core/services/produtos.service';
import { OrdersStore } from '../../core/state/orders.store';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { BrlPipe } from '../../shared/pipes/brl.pipe';

@Component({
  selector: 'app-admin-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    PageHeaderComponent,
    EmptyStateComponent,
    BrlPipe,
  ],
  templateUrl: './admin.page.html',
  styleUrl: './admin.page.scss',
})
export class AdminPage {
  private readonly fb = inject(FormBuilder);
  private readonly produtosService = inject(ProdutosService);
  private readonly pedidosService = inject(PedidosService);
  private readonly orders = inject(OrdersStore);
  private readonly notificacao = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categorias = CATEGORIAS;
  protected readonly produtos = signal<readonly Produto[]>([]);
  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly ajustandoId = signal<number | null>(null);
  protected readonly restaurando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly totalEstoque = computed(() =>
    this.produtos().reduce((total, produto) => total + produto.estoque, 0),
  );
  protected readonly esgotados = computed(
    () => this.produtos().filter((produto) => produto.estoque === 0).length,
  );
  protected readonly criticos = computed(
    () => this.produtos().filter((produto) => nivelEstoque(produto.estoque) === 'baixo').length,
  );

  protected readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    descricao: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(160)]],
    categoria: ['Eletrônicos' as Categoria, [Validators.required]],
    preco: [0, [Validators.required, Validators.min(0.01)]],
    estoque: [0, [Validators.required, Validators.min(0)]],
    icone: ['📦', [Validators.required, Validators.maxLength(8)]],
  });

  constructor() {
    this.carregar();
  }

  protected salvar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.notificacao.erro('Revise os campos do produto.');
      return;
    }

    const valores = this.form.getRawValue();
    this.salvando.set(true);
    this.produtosService
      .criar({
        nome: valores.nome.trim(),
        descricao: valores.descricao.trim(),
        categoria: valores.categoria,
        precoCentavos: Math.round(valores.preco * 100),
        estoque: Math.round(valores.estoque),
        icone: valores.icone.trim() || '📦',
        destaque: false,
      })
      .pipe(
        finalize(() => this.salvando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (produto) => {
          this.produtos.update((lista) => [produto, ...lista]);
          this.form.reset({
            nome: '',
            descricao: '',
            categoria: 'Eletrônicos',
            preco: 0,
            estoque: 0,
            icone: '📦',
          });
          this.notificacao.sucesso(`${produto.nome} cadastrado.`);
        },
        error: (erro: unknown) => this.notificacao.erro(mensagemDeErro(erro)),
      });
  }

  protected ajustarEstoque(produto: Produto, delta: number): void {
    const estoque = Math.max(0, produto.estoque + delta);
    if (estoque === produto.estoque || this.ajustandoId() !== null) return;

    this.ajustandoId.set(produto.id);
    this.produtosService
      .atualizar(produto.id, { estoque })
      .pipe(
        finalize(() => this.ajustandoId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (atualizado) => {
          this.produtos.update((lista) =>
            lista.map((item) => (item.id === atualizado.id ? atualizado : item)),
          );
        },
        error: (erro: unknown) => this.notificacao.erro(mensagemDeErro(erro)),
      });
  }

  protected restaurarDemo(): void {
    this.restaurando.set(true);
    this.pedidosService
      .restaurarDemo()
      .pipe(
        finalize(() => this.restaurando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ mensagem }) => {
          this.orders.limpar();
          this.carregar();
          this.notificacao.sucesso(mensagem);
        },
        error: (erro: unknown) => this.notificacao.erro(mensagemDeErro(erro)),
      });
  }

  protected recarregar(): void {
    this.carregar();
  }

  private carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.produtosService
      .listar()
      .pipe(
        finalize(() => this.carregando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (produtos) => this.produtos.set(produtos),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }
}
