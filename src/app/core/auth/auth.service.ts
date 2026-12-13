import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, distinctUntilChanged, map, Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { Sessao, Usuario } from '../models/usuario.model';
import { tokenExpirado } from '../utils/token.util';

const SESSAO_STORAGE_KEY = 'pedidos-app.sessao.v1';

function sessaoValida(valor: unknown): valor is Sessao {
  if (typeof valor !== 'object' || valor === null) return false;
  if (!('token' in valor) || typeof valor.token !== 'string') return false;
  if (!('usuario' in valor) || typeof valor.usuario !== 'object' || valor.usuario === null) return false;
  const usuario = valor.usuario as Partial<Usuario>;
  return (
    typeof usuario.id === 'number' &&
    typeof usuario.nome === 'string' &&
    typeof usuario.email === 'string' &&
    (usuario.papel === 'cliente' || usuario.papel === 'admin')
  );
}

function lerSessaoPersistida(): Sessao | null {
  try {
    const bruto = localStorage.getItem(SESSAO_STORAGE_KEY);
    if (!bruto) return null;
    const dados: unknown = JSON.parse(bruto);
    if (!sessaoValida(dados) || tokenExpirado(dados.token)) {
      localStorage.removeItem(SESSAO_STORAGE_KEY);
      return null;
    }
    return dados;
  } catch {
    return null;
  }
}

function persistir(sessao: Sessao | null): void {
  try {
    if (sessao) localStorage.setItem(SESSAO_STORAGE_KEY, JSON.stringify(sessao));
    else localStorage.removeItem(SESSAO_STORAGE_KEY);
  } catch {
    // Modo privado/armazenamento bloqueado: a sessão continua apenas em memória.
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessaoSubject = new BehaviorSubject<Sessao | null>(lerSessaoPersistida());

  readonly sessao$: Observable<Sessao | null> = this.sessaoSubject.pipe(
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly usuario$: Observable<Usuario | null> = this.sessao$.pipe(
    map((sessao) => sessao?.usuario ?? null),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly autenticado$: Observable<boolean> = this.usuario$.pipe(
    map((usuario) => usuario !== null),
    distinctUntilChanged(),
  );

  readonly isAdmin$: Observable<boolean> = this.usuario$.pipe(
    map((usuario) => usuario?.papel === 'admin'),
    distinctUntilChanged(),
  );

  /** Sinais derivados para uso em templates com change detection zoneless. */
  readonly usuarioAtual = signal<Usuario | null>(this.sessaoSubject.value?.usuario ?? null);
  readonly ehAdmin = computed(() => this.usuarioAtual()?.papel === 'admin');

  constructor() {
    this.sessao$.pipe(takeUntilDestroyed()).subscribe((sessao) => {
      this.usuarioAtual.set(sessao?.usuario ?? null);
    });
  }

  login(credenciais: { email: string; senha: string }): Observable<Sessao> {
    return this.http
      .post<Sessao>(`${environment.apiBaseUrl}/auth/login`, credenciais)
      .pipe(tap((sessao) => this.definirSessao(sessao)));
  }

  logout(): void {
    this.sessaoSubject.next(null);
    this.usuarioAtual.set(null);
    persistir(null);
  }

  estaAutenticado(): boolean {
    const sessao = this.sessaoSubject.value;
    if (!sessao) return false;
    if (tokenExpirado(sessao.token)) {
      this.logout();
      return false;
    }
    return true;
  }

  tokenAtual(): string | null {
    if (!this.estaAutenticado()) return null;
    return this.sessaoSubject.value?.token ?? null;
  }

  usuarioLogado(): Usuario | null {
    return this.estaAutenticado() ? (this.sessaoSubject.value?.usuario ?? null) : null;
  }

  ehAdministrador(): boolean {
    return this.usuarioLogado()?.papel === 'admin';
  }

  private definirSessao(sessao: Sessao): void {
    this.sessaoSubject.next(sessao);
    this.usuarioAtual.set(sessao.usuario);
    persistir(sessao);
  }
}
