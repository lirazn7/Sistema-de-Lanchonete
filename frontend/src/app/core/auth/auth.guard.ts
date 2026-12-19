import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { toast } from 'ngx-sonner';
import { AuthStore } from './auth.store';

export const kitchenGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  if (auth.canAccessKitchen()) {
    return true;
  }

  toast.error('Faça login como Cozinha ou Administrador para acessar a fila.');
  return router.createUrlTree(['/login']);
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  if (auth.isAdmin()) {
    return true;
  }

  toast.error('Acesso restrito a usuários com perfil Administrador.');
  return router.createUrlTree(['/login']);
};
