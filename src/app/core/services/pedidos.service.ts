import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  FiltrosPedido,
  MudancaStatus,
  NovoPedido,
  Pedido,
} from '../models/pedido.model';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/pedidos`;

  listar(filtros: FiltrosPedido = {}): Observable<Pedido[]> {
    let params = new HttpParams();
    if (filtros.status && filtros.status !== 'todos') {
      params = params.set('status', filtros.status);
    }
    if (filtros.busca?.trim()) params = params.set('busca', filtros.busca.trim());
    return this.http.get<Pedido[]>(this.baseUrl, { params });
  }

  obter(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.baseUrl}/${id}`);
  }

  criar(novo: NovoPedido): Observable<Pedido> {
    return this.http.post<Pedido>(this.baseUrl, novo);
  }

  mudarStatus(id: number, mudanca: MudancaStatus): Observable<Pedido> {
    return this.http.patch<Pedido>(`${this.baseUrl}/${id}/status`, mudanca);
  }

  restaurarDemo(): Observable<{ mensagem: string }> {
    return this.http.post<{ mensagem: string }>(`${environment.apiBaseUrl}/demo/reset`, {});
  }
}
