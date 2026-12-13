import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from '../services/notification.service';
import { CartStore } from '../state/cart.store';
import { adminGuard, authGuard, carrinhoGuard } from './app.guards';

interface Cenario {
  autenticado?: boolean;
  admin?: boolean;
  carrinho?: boolean;
}

function configurar(cenario: Cenario) {
  const router = {
    createUrlTree: vi.fn(
      (commands: readonly string[], extras?: { queryParams?: Record<string, string> }) =>
        ({ commands, extras }) as unknown as UrlTree,
    ),
  };
  const notificacao = { info: vi.fn(), erro: vi.fn(), sucesso: vi.fn() };

  TestBed.configureTestingModule({
    providers: [
      {
        provide: AuthService,
        useValue: {
          estaAutenticado: () => cenario.autenticado === true,
          ehAdministrador: () => cenario.admin === true,
        },
      },
      { provide: Router, useValue: router },
      { provide: NotificationService, useValue: notificacao },
      { provide: CartStore, useValue: { temItens: () => cenario.carrinho === true } },
    ],
  });

  return { router, notificacao };
}

const rota = {} as ActivatedRouteSnapshot;
const estado = (url: string) => ({ url }) as RouterStateSnapshot;

describe('authGuard', () => {
  it('libera rotas para usuários autenticados', () => {
    configurar({ autenticado: true });

    const resultado = TestBed.runInInjectionContext(() => authGuard(rota, estado('/pedidos')));

    expect(resultado).toBe(true);
  });

  it('redireciona visitantes para o login preservando a rota de retorno', () => {
    const { router, notificacao } = configurar({ autenticado: false });

    const resultado = TestBed.runInInjectionContext(() => authGuard(rota, estado('/pedidos?status=pago')));

    expect(router.createUrlTree).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/pedidos?status=pago' },
    });
    expect(resultado).toEqual({
      commands: ['/login'],
      extras: { queryParams: { returnUrl: '/pedidos?status=pago' } },
    });
    expect(notificacao.info).toHaveBeenCalled();
  });
});

describe('adminGuard', () => {
  it('libera acesso para administradores autenticados', () => {
    configurar({ autenticado: true, admin: true });

    expect(TestBed.runInInjectionContext(() => adminGuard(rota, estado('/admin')))).toBe(true);
  });

  it('redireciona visitantes para o login', () => {
    const { router } = configurar({ autenticado: false });

    const resultado = TestBed.runInInjectionContext(() => adminGuard(rota, estado('/admin')));

    expect(router.createUrlTree).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/admin' },
    });
    expect(resultado).toEqual({
      commands: ['/login'],
      extras: { queryParams: { returnUrl: '/admin' } },
    });
  });

  it('bloqueia clientes autenticados e envia para o dashboard', () => {
    const { router, notificacao } = configurar({ autenticado: true, admin: false });

    const resultado = TestBed.runInInjectionContext(() => adminGuard(rota, estado('/admin')));

    expect(router.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
    expect(resultado).toEqual({ commands: ['/dashboard'], extras: undefined });
    expect(notificacao.erro).toHaveBeenCalledWith('Acesso restrito a administradores.');
  });
});

describe('carrinhoGuard', () => {
  it('libera o checkout quando há itens', () => {
    configurar({ carrinho: true });

    expect(TestBed.runInInjectionContext(() => carrinhoGuard(rota, estado('/checkout')))).toBe(true);
  });

  it('redireciona para o catálogo quando o carrinho está vazio', () => {
    const { router, notificacao } = configurar({ carrinho: false });

    const resultado = TestBed.runInInjectionContext(() => carrinhoGuard(rota, estado('/checkout')));

    expect(router.createUrlTree).toHaveBeenCalledWith(['/catalogo']);
    expect(resultado).toEqual({ commands: ['/catalogo'], extras: undefined });
    expect(notificacao.info).toHaveBeenCalled();
  });
});
