import { BrlPipe } from './brl.pipe';

describe('BrlPipe', () => {
  const pipe = new BrlPipe();

  it('converte centavos em moeda brasileira', () => {
    const valor = pipe.transform(19990);

    expect(valor.startsWith('R$')).toBe(true);
    expect(valor).toContain('199,90');
  });

  it('trata zero, null e undefined como zero', () => {
    expect(pipe.transform(0)).toContain('0,00');
    expect(pipe.transform(null)).toContain('0,00');
    expect(pipe.transform(undefined)).toContain('0,00');
  });

  it('formata valores grandes com separador de milhar', () => {
    const valor = pipe.transform(1899900);

    expect(valor).toContain('18.999,00');
  });
});
