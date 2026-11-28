import { StreamableFile } from '@nestjs/common';
import { percorrer } from '../interceptors/mascara-cpf.interceptor';
import { cpfValido, formatarCpf, mascararCpf, normalizarCpf } from './cpf';

/** CT-U01 — CPF (RF-002, RN-008, RNF-006) */
describe('CPF', () => {
  it('valida dígitos verificadores', () => {
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('52998224725')).toBe(true);
    expect(cpfValido('529.982.247-26')).toBe(false);
    expect(cpfValido('111.111.111-11')).toBe(false);
    expect(cpfValido('123')).toBe(false);
  });

  it('normaliza, formata e mascara', () => {
    expect(normalizarCpf('529.982.247-25')).toBe('52998224725');
    expect(formatarCpf('52998224725')).toBe('529.982.247-25');
    expect(mascararCpf('52998224725')).toBe('***.982.247-**');
  });

  it('mascara todo campo cpf em respostas aninhadas, exceto para a Secretaria', () => {
    const resposta = { docente: { nome: 'Ana', cpf: '52998224725' }, lista: [{ cpf: '52998224725' }] };
    expect(percorrer(resposta, false)).toEqual({ docente: { nome: 'Ana', cpf: '***.982.247-**' }, lista: [{ cpf: '***.982.247-**' }] });
    expect(percorrer(resposta, true)).toEqual({ docente: { nome: 'Ana', cpf: '529.982.247-25' }, lista: [{ cpf: '529.982.247-25' }] });
  });

  it('regressão DEF-03: arquivos exportados passam sem alteração', () => {
    const arquivo = new StreamableFile(Buffer.from('a;b'));
    expect(percorrer(arquivo, false)).toBe(arquivo);
  });
});
