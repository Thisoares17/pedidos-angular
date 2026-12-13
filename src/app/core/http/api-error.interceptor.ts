import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '../models/api.model';

function extrairMensagem(erro: HttpErrorResponse): string {
  const corpo: unknown = erro.error;
  if (
    typeof corpo === 'object' &&
    corpo !== null &&
    'mensagem' in corpo &&
    typeof corpo.mensagem === 'string'
  ) {
    return corpo.mensagem;
  }
  if (erro.status === 0) return 'Falha de conexão. Verifique sua rede.';
  if (erro.status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (erro.status === 403) return 'Você não tem permissão para esta ação.';
  if (erro.status === 404) return 'Recurso não encontrado.';
  return 'Não foi possível concluir a operação. Tente novamente.';
}

/** Normaliza erros HTTP em uma classe única consumida pela UI. */
export const apiErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((erro: unknown) => {
      if (erro instanceof HttpErrorResponse) {
        return throwError(() => new ApiError(erro.status, extrairMensagem(erro)));
      }
      return throwError(() => erro);
    }),
  );
