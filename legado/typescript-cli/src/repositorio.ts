import type { Entidade, Resultado } from "./tipos.js";

/**
 * Repositório genérico em memória: serve para Produto, Pedido ou qualquer
 * tipo que tenha `id`. Os dados ficam privados e só saem como cópia.
 */
export class Repositorio<T extends Entidade> {
  #itens = new Map<number, T>(); // campo privado nativo do ECMAScript

  salvar(item: T): T {
    this.#itens.set(item.id, item);
    return item;
  }

  buscar(id: number): Resultado<T> {
    const item = this.#itens.get(id);
    return item ? { ok: true, valor: item } : { ok: false, erro: `Id ${id} não encontrado` };
  }

  listar(): T[] {
    return [...this.#itens.values()];
  }

  /** Generic com keyof: o valor buscado precisa ser do mesmo tipo do campo. */
  filtrarPor<K extends keyof T>(campo: K, valor: T[K]): T[] {
    return this.listar().filter((item) => item[campo] === valor);
  }
}
