import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from '../services/notification.service';
import { CartStore } from '../state/cart.store';

export const authGuard: CanActivateFn = (_route, estado) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.estaAutenticado()) return true;

  inject(NotificationService).info('Entre na sua conta para continuar.');
  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: estado.url },
  });
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.estaAutenticado()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: '/admin' } });
  }
  if (!auth.ehAdministrador()) {
    inject(NotificationService).erro('Acesso restrito a administradores.');
    return router.createUrlTree(['/dashboard']);
  }
  return true;
};

export const carrinhoGuard: CanActivateFn = () => {
  const cart = inject(CartStore);
  const router = inject(Router);

  if (cart.temItens()) return true;

  inject(NotificationService).info('Seu carrinho está vazio. Escolha um produto primeiro.');
  return router.createUrlTree(['/catalogo']);
};
