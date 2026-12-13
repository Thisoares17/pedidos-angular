import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import type { ContaDemo } from '../../core/auth/demo-contas';
import { CONTAS_DEMO } from '../../core/auth/demo-contas';
import { mensagemDeErro } from '../../core/models/api.model';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notificacao = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly contasDemo: readonly ContaDemo[] = environment.useMockApi
    ? CONTAS_DEMO
    : [];
  protected readonly mostrarSenha = signal(false);
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['admin@pedidos.dev', [Validators.required, Validators.email]],
    senha: ['admin123', [Validators.required, Validators.minLength(6)]],
  });

  protected entrar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.enviando()) return;

    this.erro.set(null);
    this.enviando.set(true);
    this.auth
      .login(this.form.getRawValue())
      .pipe(
        finalize(() => this.enviando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (sessao) => {
          this.notificacao.sucesso(`Bem-vindo(a), ${sessao.usuario.nome.split(' ')[0]}!`);
          void this.router.navigateByUrl(this.destinoSeguro());
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected preencher(conta: ContaDemo): void {
    this.form.setValue({ email: conta.email, senha: conta.senha });
    this.erro.set(null);
  }

  private destinoSeguro(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (!returnUrl || !returnUrl.startsWith('/') || returnUrl.startsWith('//')) {
      return '/dashboard';
    }
    return returnUrl;
  }
}
