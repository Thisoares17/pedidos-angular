import { Routes } from '@angular/router';
import { adminGuard, authGuard, carrinhoGuard } from './core/guards/app.guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
  {
    path: 'catalogo',
    loadChildren: () =>
      import('./features/catalogo/catalogo.routes').then((m) => m.CATALOGO_ROUTES),
  },
  {
    path: 'carrinho',
    loadChildren: () =>
      import('./features/carrinho/carrinho.routes').then((m) => m.CARRINHO_ROUTES),
  },
  {
    path: 'checkout',
    canActivate: [authGuard, carrinhoGuard],
    loadChildren: () =>
      import('./features/checkout/checkout.routes').then((m) => m.CHECKOUT_ROUTES),
  },
  {
    path: 'pedidos',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/pedidos/pedidos.routes').then((m) => m.PEDIDOS_ROUTES),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadChildren: () =>
      import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: 'login',
    title: 'Entrar · Pedidos',
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: '**',
    title: 'Página não encontrada · Pedidos',
    loadComponent: () =>
      import('./features/nao-encontrado/nao-encontrado.page').then(
        (m) => m.NaoEncontradoPage,
      ),
  },
];
