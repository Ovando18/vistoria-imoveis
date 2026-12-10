import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { formatarEndereco } from '../../core/modelos/tipos';
import type { TabelaCadastro } from '../cadastros/definicoes';

/** Carrega nomes legíveis dos cadastros (ex.: id do locador → "Maria Silva"). */
export function useRotulos() {
  const dados = useLiveQuery(async () => ({
    locadores: await db.locadores.toArray(),
    locatarios: await db.locatarios.toArray(),
    imoveis: await db.imoveis.toArray(),
    avaliadores: await db.avaliadores.toArray(),
    contratos: await db.contratos.toArray(),
  }));
  const rotulo = (tabela: TabelaCadastro, id: string): string => {
    if (!dados) return '';
    switch (tabela) {
      case 'locadores': return dados.locadores.find((x) => x.id === id)?.nome ?? '—';
      case 'locatarios': return dados.locatarios.find((x) => x.id === id)?.nome ?? '—';
      case 'avaliadores': return dados.avaliadores.find((x) => x.id === id)?.nome ?? '—';
      case 'imoveis': { const i = dados.imoveis.find((x) => x.id === id); return i ? formatarEndereco(i.endereco) : '—'; }
      case 'contratos': return dados.contratos.find((x) => x.id === id)?.numero ?? '—';
    }
  };
  const opcoes = (tabela: TabelaCadastro) => {
    if (!dados) return [];
    return (dados[tabela] as { id: string }[]).map((r) => ({ valor: r.id, rotulo: rotulo(tabela, r.id) }));
  };
  return { carregado: !!dados, rotulo, opcoes };
}
