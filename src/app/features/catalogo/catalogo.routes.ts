import { Routes } from '@angular/router';

export const CATALOGO_ROUTES: Routes = [
  {
    path: '',
    title: 'Catálogo · Pedidos',
    loadComponent: () => import('./catalogo.page').then((m) => m.CatalogoPage),
  },
];
