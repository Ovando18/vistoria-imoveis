import { describe, expect, it } from 'vitest';
import { gerarChecklist } from './modelos';

const imovelBase = { qtdSalas: 1, qtdQuartos: 2, qtdBanheiros: 1, temGaragem: false, temArmariosEmbutidos: false, temPiscina: false, temAreaLazer: false };

describe('gerarChecklist', () => {
  it('numera quartos e só inclui o que existe', () => {
    const nomes = gerarChecklist(imovelBase).map((a) => a.nome);
    expect(nomes).toContain('Quarto 1');
    expect(nomes).toContain('Quarto 2');
    expect(nomes).toContain('Sala');
    expect(nomes).not.toContain('Piscina');
    expect(nomes).not.toContain('Garagem');
  });
  it('armários e piscina aparecem quando marcados', () => {
    const lista = gerarChecklist({ ...imovelBase, temArmariosEmbutidos: true, temPiscina: true });
    expect(lista.map((a) => a.nome)).toContain('Piscina');
    expect(lista.find((a) => a.nome === 'Quarto 1')!.itens).toContain('Armários embutidos');
  });
});
