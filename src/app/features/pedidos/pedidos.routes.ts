import { Routes } from '@angular/router';

export const PEDIDOS_ROUTES: Routes = [
  {
    path: '',
    title: 'Meus pedidos · Pedidos',
    loadComponent: () => import('./lista-pedidos.page').then((m) => m.ListaPedidosPage),
  },
  {
    path: ':id',
    title: 'Detalhe do pedido · Pedidos',
    loadComponent: () => import('./detalhe-pedido.page').then((m) => m.DetalhePedidoPage),
  },
];
