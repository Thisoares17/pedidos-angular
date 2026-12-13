import {
  apenasDigitos,
  clamp,
  formatarData,
  formatarDataHora,
  iniciais,
  normalizarTexto,
} from './formatadores.util';

describe('formatadores', () => {
  it('gera iniciais para nomes com uma ou mais palavras', () => {
    expect(iniciais('Ana Administradora')).toBe('AA');
    expect(iniciais('Thiago')).toBe('TH');
    expect(iniciais('  Thiago   Soares  ')).toBe('TS');
    expect(iniciais('')).toBe('?');
  });

  it('normaliza texto para busca sem acentos e caixa', () => {
    expect(normalizarTexto('  Arquitetura Limpa ')).toBe('arquitetura limpa');
    expect(normalizarTexto('Eletrônicos')).toBe('eletronicos');
  });

  it('limita valores dentro de um intervalo', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(42, 0, 10)).toBe(10);
  });

  it('mantém apenas dígitos', () => {
    expect(apenasDigitos('(11) 99999-0000')).toBe('11999990000');
  });

  it('formata datas em pt-BR', () => {
    const iso = '2026-06-15T12:30:00.000Z';

    expect(formatarData(iso)).toMatch(/\d{2} de [a-zç]{3,4}\. de 2026/i);
    expect(formatarDataHora(iso)).toContain('2026');
  });
});
