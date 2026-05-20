import { CanActivateFn, ActivatedRouteSnapshot, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const requiredRole = route.data['role'] as string | undefined;

  if (!requiredRole) {
    return true;
  }

  if (auth.role() === requiredRole) {
    return true;
  }

  // Redirect to login — only EXAMINER role uses protected routes
  router.navigate(['/auth/login']);
  return false;
};
