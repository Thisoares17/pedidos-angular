import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  AtualizacaoProduto,
  FiltrosProduto,
  NovoProduto,
  Produto,
} from '../models/produto.model';

@Injectable({ providedIn: 'root' })
export class ProdutosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/produtos`;

  listar(filtros: FiltrosProduto = {}): Observable<Produto[]> {
    let params = new HttpParams();
    if (filtros.busca?.trim()) params = params.set('busca', filtros.busca.trim());
    if (filtros.categoria && filtros.categoria !== 'todas') {
      params = params.set('categoria', filtros.categoria);
    }
    return this.http.get<Produto[]>(this.baseUrl, { params });
  }

  obter(id: number): Observable<Produto> {
    return this.http.get<Produto>(`${this.baseUrl}/${id}`);
  }

  criar(produto: NovoProduto): Observable<Produto> {
    return this.http.post<Produto>(this.baseUrl, produto);
  }

  atualizar(id: number, mudancas: AtualizacaoProduto): Observable<Produto> {
    return this.http.patch<Produto>(`${this.baseUrl}/${id}`, mudancas);
  }
}
