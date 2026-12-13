import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { apenasDigitos } from '../utils/formatadores.util';

/**
 * Valida telefone brasileiro com DDD: 10 dígitos (fixo) ou 11 (celular).
 * O formulário aceita máscara livre; a validação olha apenas os dígitos.
 */
export const telefoneBrasileiro: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const valor = typeof control.value === 'string' ? control.value : '';
  if (valor.trim().length === 0) return null; // required é responsabilidade do Validators.required
  const digitos = apenasDigitos(valor);
  return /^[1-9]{2}9?\d{8}$/.test(digitos) ? null : { telefoneInvalido: true };
};
