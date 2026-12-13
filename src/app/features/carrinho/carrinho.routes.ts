import { Routes } from '@angular/router';

export const CARRINHO_ROUTES: Routes = [
  {
    path: '',
    title: 'Carrinho · Pedidos',
    loadComponent: () => import('./carrinho.page').then((m) => m.CarrinhoPage),
  },
];
