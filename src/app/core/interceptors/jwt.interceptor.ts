import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Attaches JWT Bearer token to outgoing requests.
 * Excludes S3 presigned URL uploads (different domain) and auth endpoints.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  // Don't attach token to S3 uploads (presigned URLs are on a different domain)
  // and don't attach to auth endpoints (login/register)
  const isS3 = req.url.includes('amazonaws.com') || req.url.includes('s3.');
  const isAuth = req.url.includes('/auth/');

  if (isS3 || isAuth) {
    return next(req);
  }

  const token = auth.getToken();
  if (token) {
    const cloned = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
    return next(cloned);
  }

  return next(req);
};
