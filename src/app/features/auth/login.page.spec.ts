import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { FormGroup } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import type { ContaDemo } from '../../core/auth/demo-contas';
import { CONTAS_DEMO } from '../../core/auth/demo-contas';
import { ApiError } from '../../core/models/api.model';
import type { Sessao } from '../../core/models/usuario.model';
import { NotificationService } from '../../core/services/notification.service';
import { LoginPage } from './login.page';

interface PaginaTeste {
  form: FormGroup;
  entrar(): void;
  preencher(conta: ContaDemo): void;
  erro(): string | null;
  enviando(): boolean;
}

const SESSAO: Sessao = {
  token: 'token-de-teste',
  usuario: {
    id: 1,
    nome: 'Ana Administradora',
    email: 'admin@pedidos.dev',
    papel: 'admin',
  },
};

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let pagina: PaginaTeste;
  let router: Router;
  let auth: { login: ReturnType<typeof vi.fn> };
  let notificacao: { sucesso: ReturnType<typeof vi.fn>; erro: ReturnType<typeof vi.fn>; info: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    auth = { login: vi.fn() };
    notificacao = { sucesso: vi.fn(), erro: vi.fn(), info: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { ...auth, usuarioAtual: signal(null) } },
        { provide: NotificationService, useValue: notificacao },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    pagina = fixture.componentInstance as unknown as PaginaTeste;
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('inicia com as credenciais de demonstração preenchidas', () => {
    expect(pagina.form.controls['email']?.value).toBe('admin@pedidos.dev');
    expect(pagina.form.controls['senha']?.value).toBe('admin123');
    expect(pagina.form.valid).toBe(true);
  });

  it('preenche o formulário ao escolher uma conta demo', () => {
    pagina.preencher(CONTAS_DEMO[1]!);

    expect(pagina.form.controls['email']?.value).toBe('cliente@pedidos.dev');
    expect(pagina.form.controls['senha']?.value).toBe('cliente123');
    expect(pagina.erro()).toBeNull();
  });

  it('autentica e navega para o dashboard', () => {
    auth.login.mockReturnValue(of(SESSAO));

    pagina.entrar();

    expect(auth.login).toHaveBeenCalledWith({
      email: 'admin@pedidos.dev',
      senha: 'admin123',
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/dashboard');
    expect(notificacao.sucesso).toHaveBeenCalledWith('Bem-vindo(a), Ana!');
    expect(pagina.enviando()).toBe(false);
  });

  it('não envia o formulário inválido', () => {
    pagina.form.controls['email']?.setValue('email-invalido');

    pagina.entrar();

    expect(pagina.form.invalid).toBe(true);
    expect(auth.login).not.toHaveBeenCalled();
    expect(pagina.form.controls['email']?.touched).toBe(true);
  });

  it('exibe o erro normalizado devolvido pela API', () => {
    auth.login.mockReturnValue(throwError(() => new ApiError(401, 'E-mail ou senha inválidos.')));

    pagina.entrar();

    expect(pagina.erro()).toBe('E-mail ou senha inválidos.');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(notificacao.sucesso).not.toHaveBeenCalled();
  });
});
