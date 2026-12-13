import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

type TipoNotificacao = 'sucesso' | 'erro' | 'info';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  sucesso(mensagem: string): void {
    this.abrir(mensagem, 'sucesso');
  }

  erro(mensagem: string): void {
    this.abrir(mensagem, 'erro');
  }

  info(mensagem: string): void {
    this.abrir(mensagem, 'info');
  }

  private abrir(mensagem: string, tipo: TipoNotificacao): void {
    this.snackBar.open(mensagem, 'Fechar', {
      duration: tipo === 'erro' ? 6000 : 3500,
      horizontalPosition: 'right',
      verticalPosition: 'bottom',
      panelClass: [`snack-${tipo}`],
    });
  }
}
