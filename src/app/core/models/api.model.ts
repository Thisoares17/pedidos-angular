/** Corpo padrão de erro devolvido pela API simulada. */
export interface ApiErro {
  readonly mensagem: string;
}

/** Erro de transporte já normalizado, consumido pela UI. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'ApiError';
  }
}

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  if (erro instanceof Error) return erro.message;
  return 'Não foi possível concluir a operação. Tente novamente.';
}
