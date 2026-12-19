import { Routes } from '@angular/router';
import { adminGuard, kitchenGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/menu/menu-page.component').then((m) => m.MenuPageComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'hub',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-hub-page.component').then((m) => m.AdminHubPageComponent),
  },
  {
    path: 'kitchen',
    canActivate: [kitchenGuard],
    loadComponent: () =>
      import('./features/kitchen/kitchen-page.component').then((m) => m.KitchenPageComponent),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-page.component').then((m) => m.AdminPageComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
