import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Papel, Sessao } from '../models/usuario.model';
import { AuthService } from './auth.service';

const CHAVE_SESSAO = 'pedidos-app.sessao.v1';

function token(
  email = 'cliente@pedidos.dev',
  papel: Papel = 'cliente',
  exp = Date.now() + 60 * 60 * 1000,
): string {
  return `demo.${btoa(JSON.stringify({ sub: email, papel, exp }))}.assinatura`;
}

function sessao(papel: Papel = 'cliente'): Sessao {
  return {
    token: token(papel === 'admin' ? 'admin@pedidos.dev' : 'cliente@pedidos.dev', papel),
    usuario: {
      id: papel === 'admin' ? 1 : 2,
      nome: papel === 'admin' ? 'Ana Administradora' : 'Cliente Demonstração',
      email: papel === 'admin' ? 'admin@pedidos.dev' : 'cliente@pedidos.dev',
      papel,
    },
  };
}

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('inicia sem sessão', () => {
    expect(service.estaAutenticado()).toBe(false);
    expect(service.usuarioLogado()).toBeNull();
    expect(service.tokenAtual()).toBeNull();
    expect(service.usuarioAtual()).toBeNull();
    expect(service.ehAdmin()).toBe(false);
  });

  it('autentica, persiste a sessão e atualiza os sinais', () => {
    const resposta = sessao('admin');
    let resultado: Sessao | undefined;

    service.login({ email: 'admin@pedidos.dev', senha: 'admin123' }).subscribe((valor) => {
      resultado = valor;
    });

    const req = http.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'admin@pedidos.dev', senha: 'admin123' });

    req.flush(resposta);

    expect(resultado).toEqual(resposta);
    expect(service.estaAutenticado()).toBe(true);
    expect(service.usuarioLogado()?.email).toBe('admin@pedidos.dev');
    expect(service.tokenAtual()).toBe(resposta.token);
    expect(service.usuarioAtual()?.nome).toBe('Ana Administradora');
    expect(service.ehAdmin()).toBe(true);
    expect(localStorage.getItem(CHAVE_SESSAO)).toContain('admin@pedidos.dev');
  });

  it('reconhece perfil de cliente', () => {
    service.login({ email: 'cliente@pedidos.dev', senha: 'cliente123' }).subscribe();
    http.expectOne('/api/auth/login').flush(sessao('cliente'));

    expect(service.ehAdministrador()).toBe(false);
    expect(service.ehAdmin()).toBe(false);
    expect(service.usuarioAtual()?.papel).toBe('cliente');
  });

  it('restaura uma sessão válida persistida', () => {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao('cliente')));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    const restaurado = TestBed.inject(AuthService);

    expect(restaurado.estaAutenticado()).toBe(true);
    expect(restaurado.usuarioAtual()?.email).toBe('cliente@pedidos.dev');
  });

  it('descarta sessões expiradas e removes o item do armazenamento', () => {
    const expirada: Sessao = {
      ...sessao('cliente'),
      token: token('cliente@pedidos.dev', 'cliente', Date.now() - 1000),
    };
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(expirada));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });

    const restaurado = TestBed.inject(AuthService);

    expect(restaurado.estaAutenticado()).toBe(false);
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
  });

  it('ignora conteúdo inválido no armazenamento', () => {
    localStorage.setItem(CHAVE_SESSAO, '{invalido');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });

    const restaurado = TestBed.inject(AuthService);

    expect(restaurado.estaAutenticado()).toBe(false);
  });

  it('remove a sessão e o armazenamento ao sair', () => {
    service.login({ email: 'cliente@pedidos.dev', senha: 'cliente123' }).subscribe();
    http.expectOne('/api/auth/login').flush(sessao('cliente'));

    service.logout();

    expect(service.estaAutenticado()).toBe(false);
    expect(service.usuarioAtual()).toBeNull();
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
  });

  it('invalida automaticamente um token expirado em memória', () => {
    const expirada = { ...sessao('cliente'), token: 'token-invalido' };
    service.login({ email: 'cliente@pedidos.dev', senha: 'cliente123' }).subscribe();
    http.expectOne('/api/auth/login').flush(expirada);

    expect(service.estaAutenticado()).toBe(false);
    expect(service.tokenAtual()).toBeNull();
    expect(localStorage.getItem(CHAVE_SESSAO)).toBeNull();
  });
});
