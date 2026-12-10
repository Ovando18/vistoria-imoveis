import { describe, expect, it } from 'vitest';
import type { Ambiente, Item } from '../modelos/tipos';
import {
  calcularResumo, listarPendencias, montarEstruturaSaida, novasNaoConformidades,
  podeIniciarEntrada, podeIniciarSaida, progresso, statusDoContrato,
} from './regras';

const base = { criadoEm: '', atualizadoEm: '' };
const item = (id: string, status: Item['status'], extra: Partial<Item> = {}): Item => ({
  ...base, id, ambienteId: 'a1', vistoriaId: 'v1', nome: `Item ${id}`, ordem: 0, status, observacao: '', ...extra,
});

describe('calcularResumo', () => {
  it('conta cada status', () => {
    const r = calcularResumo([item('1', 'conforme'), item('2', 'conforme'), item('3', 'nao_conforme'), item('4', 'na'), item('5', null)]);
    expect(r).toEqual({ total: 5, conformes: 2, naoConformes: 1, na: 1, pendentes: 1 });
  });
  it('lista vazia', () => {
    expect(calcularResumo([])).toEqual({ total: 0, conformes: 0, naoConformes: 0, na: 0, pendentes: 0 });
    expect(progresso([])).toBe(0);
  });
  it('progresso em %', () => {
    expect(progresso([item('1', 'conforme'), item('2', null), item('3', 'na'), item('4', null)])).toBe(50);
  });
});

describe('regras de início da vistoria', () => {
  it('impede a saída sem entrada', () => {
    expect(podeIniciarSaida([]).permitido).toBe(false);
  });
  it('impede a saída com entrada em andamento', () => {
    expect(podeIniciarSaida([{ tipo: 'entrada', situacao: 'em_andamento' }]).permitido).toBe(false);
  });
  it('permite a saída com entrada concluída', () => {
    expect(podeIniciarSaida([{ tipo: 'entrada', situacao: 'concluida' }]).permitido).toBe(true);
  });
  it('impede segunda saída', () => {
    expect(podeIniciarSaida([{ tipo: 'entrada', situacao: 'concluida' }, { tipo: 'saida', situacao: 'em_andamento' }]).permitido).toBe(false);
  });
  it('impede segunda entrada', () => {
    expect(podeIniciarEntrada([]).permitido).toBe(true);
    expect(podeIniciarEntrada([{ tipo: 'entrada' }]).permitido).toBe(false);
  });
});

describe('statusDoContrato', () => {
  it('segue o ciclo entrada → saída', () => {
    expect(statusDoContrato([])).toBe('entrada_pendente');
    expect(statusDoContrato([{ tipo: 'entrada', situacao: 'em_andamento' }])).toBe('entrada_pendente');
    expect(statusDoContrato([{ tipo: 'entrada', situacao: 'concluida' }])).toBe('entrada_concluida');
    expect(statusDoContrato([{ tipo: 'entrada', situacao: 'concluida' }, { tipo: 'saida', situacao: 'em_andamento' }])).toBe('saida_pendente');
    expect(statusDoContrato([{ tipo: 'entrada', situacao: 'concluida' }, { tipo: 'saida', situacao: 'concluida' }])).toBe('saida_concluida');
  });
});

describe('listarPendencias', () => {
  it('mostra itens sem status com o nome do ambiente', () => {
    const amb: Ambiente = { ...base, id: 'a1', vistoriaId: 'v1', nome: 'Cozinha', tipoAmbiente: 'cozinha', ordem: 0 };
    const p = listarPendencias([amb], [item('1', 'conforme'), item('2', null)]);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ ambiente: 'Cozinha', item: 'Item 2' });
  });
});

describe('vistoria de saída', () => {
  it('copia a estrutura da entrada com status vazio e ligação ao item original', () => {
    const amb: Ambiente = { ...base, id: 'a1', vistoriaId: 'v1', nome: 'Sala', tipoAmbiente: 'sala', ordem: 0 };
    let n = 0;
    const { ambientes, itens } = montarEstruturaSaida([amb], [item('1', 'nao_conforme', { observacao: 'risco' })], 'v2', () => `n${n++}`, 'agora');
    expect(ambientes[0]).toMatchObject({ vistoriaId: 'v2', nome: 'Sala', ambienteEntradaId: 'a1' });
    expect(itens[0]).toMatchObject({ vistoriaId: 'v2', ambienteId: ambientes[0].id, status: null, observacao: '', itemEntradaId: '1' });
  });

  it('não atribui ao inquilino defeito que já existia na entrada', () => {
    const entrada = [item('e1', 'nao_conforme'), item('e2', 'conforme')];
    const saida = [
      item('s1', 'nao_conforme', { itemEntradaId: 'e1' }), // já existia
      item('s2', 'nao_conforme', { itemEntradaId: 'e2' }), // novo
      item('s3', 'nao_conforme'), // item adicionado só na saída
    ];
    expect(novasNaoConformidades(saida, entrada).map((i) => i.id)).toEqual(['s2', 's3']);
  });
});
