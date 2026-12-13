import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { CartStore } from '../../core/state/cart.store';
import { OrdersStore } from '../../core/state/orders.store';
import { LoadingService } from '../../core/state/loading.service';
import { iniciais } from '../../core/utils/formatadores.util';

interface ItemNavegacao {
  readonly rotulo: string;
  readonly icone: string;
  readonly rota: string;
  readonly admin?: boolean;
  readonly autenticado?: boolean;
  readonly badge?: boolean;
}

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatBadgeModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
    MatProgressBarModule,
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartStore);
  private readonly orders = inject(OrdersStore);
  private readonly notificacao = inject(NotificationService);
  private readonly loading = inject(LoadingService);

  private readonly mobile = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 959px)')
      .pipe(
        map((resultado) => resultado.matches),
        distinctUntilChanged(),
      ),
    { initialValue: false },
  );

  protected readonly isMobile = this.mobile;
  protected readonly menuAberto = signal(false);
  protected readonly usuario = this.auth.usuarioAtual;
  protected readonly ehAdmin = this.auth.ehAdmin;
  protected readonly quantidadeItens = this.cart.quantidadeItens;
  protected readonly carregando = toSignal(this.loading.carregando$, { initialValue: false });
  protected readonly iniciais = computed(() => {
    const usuario = this.usuario();
    return usuario ? iniciais(usuario.nome) : '';
  });

  protected readonly navegacao = computed<readonly ItemNavegacao[]>(() => {
    const itens: ItemNavegacao[] = [
      { rotulo: 'Catálogo', icone: 'storefront', rota: '/catalogo' },
      { rotulo: 'Carrinho', icone: 'shopping_cart', rota: '/carrinho', badge: true },
    ];
    if (this.usuario()) {
      itens.push(
        { rotulo: 'Meus pedidos', icone: 'receipt_long', rota: '/pedidos', autenticado: true },
        { rotulo: 'Dashboard', icone: 'monitoring', rota: '/dashboard', autenticado: true },
      );
    }
    if (this.ehAdmin()) {
      itens.push({ rotulo: 'Administração', icone: 'admin_panel_settings', rota: '/admin', admin: true });
    }
    return itens;
  });

  constructor() {
    effect(() => {
      if (!this.mobile()) this.menuAberto.set(false);
    });
  }

  protected alternarMenu(): void {
    this.menuAberto.update((aberto) => !aberto);
  }

  protected fecharMenu(): void {
    if (this.isMobile()) this.menuAberto.set(false);
  }

  protected sair(): void {
    this.auth.logout();
    this.orders.limpar();
    this.cart.limpar();
    this.fecharMenu();
    this.notificacao.info('Você saiu da sua conta.');
    void this.router.navigate(['/catalogo']);
  }
}
