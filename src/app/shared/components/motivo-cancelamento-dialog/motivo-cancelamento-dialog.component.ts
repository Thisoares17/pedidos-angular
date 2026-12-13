import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface CancelamentoDialogData {
  readonly pedidoId: number;
}

@Component({
  selector: 'app-motivo-cancelamento-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Cancelar pedido #{{ data.pedidoId }}</h2>
    <mat-dialog-content>
      <p class="aviso">
        O cancelamento devolve os itens ao estoque e não pode ser desfeito.
      </p>
      <mat-form-field appearance="outline" class="campo">
        <mat-label>Motivo do cancelamento</mat-label>
        <textarea
          matInput
          rows="3"
          [formControl]="motivo"
          maxlength="200"
          placeholder="Ex.: desisti da compra"
        ></textarea>
        <mat-hint align="end">{{ motivo.value.length }}/200</mat-hint>
        @if (motivo.touched && motivo.hasError('required')) {
          <mat-error>Informe o motivo.</mat-error>
        }
        @if (motivo.touched && motivo.hasError('minlength')) {
          <mat-error>Use pelo menos 3 caracteres.</mat-error>
        }
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="fechar()">Voltar</button>
      <button mat-flat-button color="warn" type="button" (click)="confirmar()">
        Confirmar cancelamento
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .aviso {
      margin: 0 0 1rem;
      color: var(--app-text-muted);
      font-size: 0.88rem;
    }
    .campo {
      width: 100%;
    }
  `,
})
export class MotivoCancelamentoDialogComponent {
  protected readonly data = inject<CancelamentoDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<MotivoCancelamentoDialogComponent, string>);

  protected readonly motivo = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(3), Validators.maxLength(200)],
  });

  protected confirmar(): void {
    this.motivo.markAsTouched();
    if (this.motivo.invalid) return;
    this.dialogRef.close(this.motivo.value.trim());
  }

  protected fechar(): void {
    this.dialogRef.close();
  }
}
