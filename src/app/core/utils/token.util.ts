import type { TokenPayload } from '../models/usuario.model';

/**
 * Decodifica o payload do token apenas para fins de UI e expiração.
 * Não há validação criptográfica no cliente: autorização real pertence à API.
 */
export function lerToken(token: string): TokenPayload | null {
  try {
    const payload = token.split('.')[1] ?? token;
    const texto = decodeURIComponent(
      Array.from(atob(payload))
        .map((caractere) => `%${caractere.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    );
    const dados: unknown = JSON.parse(texto);
    if (
      typeof dados === 'object' &&
      dados !== null &&
      'sub' in dados &&
      'papel' in dados &&
      'exp' in dados &&
      typeof dados.sub === 'string' &&
      (dados.papel === 'cliente' || dados.papel === 'admin') &&
      typeof dados.exp === 'number'
    ) {
      return { sub: dados.sub, papel: dados.papel, exp: dados.exp };
    }
    return null;
  } catch {
    return null;
  }
}

export function tokenExpirado(token: string, agora: number = Date.now()): boolean {
  const payload = lerToken(token);
  return payload === null || payload.exp <= agora;
}
