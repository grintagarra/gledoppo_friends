import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Pagina /admin: solo amministratori. Senza accesso → finestra del PIN; altri → il proprio reparto. */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.user();
  if (!user) return router.createUrlTree(['/accesso'], { queryParams: { r: 'admin' } });
  return user.admin ? true : router.createUrlTree(['/' + user.dept]);
};
