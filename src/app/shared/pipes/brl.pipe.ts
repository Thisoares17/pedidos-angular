import { Pipe, PipeTransform } from '@angular/core';

/** Converte centavos inteiros em moeda brasileira. */
@Pipe({ name: 'brl' })
export class BrlPipe implements PipeTransform {
  transform(centavos: number | null | undefined): string {
    return ((centavos ?? 0) / 100).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }
}
