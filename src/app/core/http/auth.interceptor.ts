import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

/** Anexa o token às chamadas para a API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).tokenAtual();
  if (!token) return next(req);

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
