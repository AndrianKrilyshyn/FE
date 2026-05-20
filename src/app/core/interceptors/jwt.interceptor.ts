import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Attaches JWT Bearer token to outgoing requests.
 * Skips:
 * - S3 presigned URL uploads (different domain)
 * - Auth endpoints (login/register)
 * - Candidate endpoints (attempts/start, tests/by-code, video-upload-urls)
 *   Candidates authenticate via attemptId, not JWT.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  // Don't attach token to S3 uploads (presigned URLs are on a different domain)
  const isS3 = req.url.includes('amazonaws.com') || req.url.includes('s3.');
  // Don't attach to auth endpoints
  const isAuth = req.url.includes('/auth/');
  // Don't attach to candidate-facing public endpoints
  const isCandidateEndpoint =
    req.url.includes('/tests/by-code/') ||
    req.url.includes('/video-upload-urls');

  if (isS3 || isAuth || isCandidateEndpoint) {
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
