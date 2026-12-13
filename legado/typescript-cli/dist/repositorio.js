/**
 * Repositório genérico em memória: serve para Produto, Pedido ou qualquer
 * tipo que tenha `id`. Os dados ficam privados e só saem como cópia.
 */
export class Repositorio {
    #itens = new Map(); // campo privado nativo do ECMAScript
    salvar(item) {
        this.#itens.set(item.id, item);
        return item;
    }
    buscar(id) {
        const item = this.#itens.get(id);
        return item ? { ok: true, valor: item } : { ok: false, erro: `Id ${id} não encontrado` };
    }
    listar() {
        return [...this.#itens.values()];
    }
    /** Generic com keyof: o valor buscado precisa ser do mesmo tipo do campo. */
    filtrarPor(campo, valor) {
        return this.listar().filter((item) => item[campo] === valor);
    }
}
//# sourceMappingURL=repositorio.js.map