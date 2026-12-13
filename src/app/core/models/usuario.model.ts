export type Papel = 'cliente' | 'admin';

export interface Usuario {
  readonly id: number;
  readonly nome: string;
  readonly email: string;
  readonly papel: Papel;
}

export interface Credenciais {
  readonly email: string;
  readonly senha: string;
}

export interface Sessao {
  readonly token: string;
  readonly usuario: Usuario;
}

export interface TokenPayload {
  readonly sub: string;
  readonly papel: Papel;
  readonly exp: number;
}
