import { describe, expect, it } from 'vitest';
import { gerarCNPJExemplo, gerarCPFExemplo, validarCNPJ, validarCPF, validarEmail } from './documentos';
import { mascaraCEP, mascaraCNPJ, mascaraCPF, mascaraTelefone } from './mascaras';
import { formatarData } from './datas';

describe('documentos', () => {
  it('CPF', () => {
    expect(validarCPF('529.982.247-25')).toBe(true);
    expect(validarCPF('529.982.247-24')).toBe(false);
    expect(validarCPF('111.111.111-11')).toBe(false);
    expect(validarCPF(gerarCPFExemplo())).toBe(true);
  });
  it('CNPJ', () => {
    expect(validarCNPJ('11.222.333/0001-81')).toBe(true);
    expect(validarCNPJ('11.222.333/0001-80')).toBe(false);
    expect(validarCNPJ(gerarCNPJExemplo())).toBe(true);
  });
  it('e-mail', () => {
    expect(validarEmail('fulano@exemplo.com.br')).toBe(true);
    expect(validarEmail('fulano@exemplo')).toBe(false);
  });
});

describe('máscaras e datas', () => {
  it('formata enquanto digita', () => {
    expect(mascaraCPF('52998224725')).toBe('529.982.247-25');
    expect(mascaraCNPJ('11222333000181')).toBe('11.222.333/0001-81');
    expect(mascaraCEP('01310100')).toBe('01310-100');
    expect(mascaraTelefone('11987654321')).toBe('(11) 98765-4321');
    expect(mascaraTelefone('1133334444')).toBe('(11) 3333-4444');
  });
  it('data dd/mm/aaaa sem erro de fuso', () => {
    expect(formatarData('2026-01-01')).toBe('01/01/2026');
  });
});
