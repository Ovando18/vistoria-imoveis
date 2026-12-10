/**
 * Regras de negócio da vistoria. Nada aqui depende de tela ou banco:
 * recebe dados, devolve resultado. Por isso é fácil de testar.
 */
import type { Ambiente, ID, Item, StatusItem, Vistoria } from '../modelos/tipos';

export interface Resumo {
  total: number;
  conformes: number;
  naoConformes: number;
  na: number;
  pendentes: number;
}

export function calcularResumo(itens: Pick<Item, 'status'>[]): Resumo {
  const r: Resumo = { total: itens.length, conformes: 0, naoConformes: 0, na: 0, pendentes: 0 };
  for (const i of itens) {
    if (i.status === 'conforme') r.conformes++;
    else if (i.status === 'nao_conforme') r.naoConformes++;
    else if (i.status === 'na') r.na++;
    else r.pendentes++;
  }
  return r;
}

/** Percentual de itens avaliados (0 a 100), para a barra de progresso. */
export function progresso(itens: Pick<Item, 'status'>[]): number {
  if (itens.length === 0) return 0;
  const r = calcularResumo(itens);
  return Math.round(((r.total - r.pendentes) / r.total) * 100);
}

export interface Pendencia {
  ambiente: string;
  item: string;
  itemId: ID;
  ambienteId: ID;
}

/** Lista os itens sem status. A vistoria não pode ser finalizada enquanto houver algum. */
export function listarPendencias(ambientes: Ambiente[], itens: Item[]): Pendencia[] {
  const nomes = new Map(ambientes.map((a) => [a.id, a]));
  const ordemAmb = new Map(ambientes.map((a) => [a.id, a.ordem]));
  return itens
    .filter((i) => i.status === null)
    .sort((a, b) => (ordemAmb.get(a.ambienteId)! - ordemAmb.get(b.ambienteId)!) || a.ordem - b.ordem)
    .map((i) => ({ ambiente: nomes.get(i.ambienteId)?.nome ?? '?', item: i.nome, itemId: i.id, ambienteId: i.ambienteId }));
}

export interface Permissao {
  permitido: boolean;
  motivo?: string;
}

/** Só pode existir uma vistoria de entrada por contrato. */
export function podeIniciarEntrada(vistoriasDoContrato: Pick<Vistoria, 'tipo'>[]): Permissao {
  if (vistoriasDoContrato.some((v) => v.tipo === 'entrada')) {
    return { permitido: false, motivo: 'Este contrato já tem uma vistoria de entrada.' };
  }
  return { permitido: true };
}

/** A saída só fica disponível se existir uma entrada CONCLUÍDA, e só pode haver uma saída. */
export function podeIniciarSaida(vistoriasDoContrato: Pick<Vistoria, 'tipo' | 'situacao'>[]): Permissao {
  const entrada = vistoriasDoContrato.find((v) => v.tipo === 'entrada');
  if (!entrada) return { permitido: false, motivo: 'Faça primeiro a vistoria de entrada deste contrato.' };
  if (entrada.situacao !== 'concluida') return { permitido: false, motivo: 'A vistoria de entrada ainda não foi finalizada.' };
  if (vistoriasDoContrato.some((v) => v.tipo === 'saida')) {
    return { permitido: false, motivo: 'Este contrato já tem uma vistoria de saída.' };
  }
  return { permitido: true };
}

export type StatusContrato = 'entrada_pendente' | 'entrada_concluida' | 'saida_pendente' | 'saida_concluida';

export const ROTULO_STATUS_CONTRATO: Record<StatusContrato, string> = {
  entrada_pendente: 'Entrada pendente',
  entrada_concluida: 'Entrada concluída',
  saida_pendente: 'Saída pendente',
  saida_concluida: 'Saída concluída',
};

/**
 * Status do contrato no painel:
 * - Entrada pendente: sem entrada finalizada
 * - Entrada concluída: entrada finalizada e saída não iniciada
 * - Saída pendente: saída iniciada e não finalizada
 * - Saída concluída: as duas finalizadas
 */
export function statusDoContrato(vistorias: Pick<Vistoria, 'tipo' | 'situacao'>[]): StatusContrato {
  const entrada = vistorias.find((v) => v.tipo === 'entrada');
  const saida = vistorias.find((v) => v.tipo === 'saida');
  if (!entrada || entrada.situacao !== 'concluida') return 'entrada_pendente';
  if (!saida) return 'entrada_concluida';
  return saida.situacao === 'concluida' ? 'saida_concluida' : 'saida_pendente';
}

/**
 * Cria a estrutura da saída copiando ambientes e itens da entrada.
 * Os status ficam vazios e cada item aponta para o item da entrada (itemEntradaId).
 */
export function montarEstruturaSaida(
  ambientesEntrada: Ambiente[],
  itensEntrada: Item[],
  vistoriaSaidaId: ID,
  gerarId: () => ID,
  agora: string,
): { ambientes: Ambiente[]; itens: Item[] } {
  const ambientes: Ambiente[] = [];
  const itens: Item[] = [];
  for (const a of [...ambientesEntrada].sort((x, y) => x.ordem - y.ordem)) {
    const novoAmb: Ambiente = {
      id: gerarId(), criadoEm: agora, atualizadoEm: agora,
      vistoriaId: vistoriaSaidaId, nome: a.nome, tipoAmbiente: a.tipoAmbiente, ordem: a.ordem, ambienteEntradaId: a.id,
    };
    ambientes.push(novoAmb);
    for (const i of itensEntrada.filter((i) => i.ambienteId === a.id).sort((x, y) => x.ordem - y.ordem)) {
      itens.push({
        id: gerarId(), criadoEm: agora, atualizadoEm: agora,
        ambienteId: novoAmb.id, vistoriaId: vistoriaSaidaId, nome: i.nome, ordem: i.ordem,
        status: null, observacao: '', itemEntradaId: i.id,
      });
    }
  }
  return { ambientes, itens };
}

/**
 * Não conformidades NOVAS da saída: itens "não conforme" na saída que
 * não estavam "não conforme" na entrada (ou que não existiam na entrada).
 * Defeito que já existia na entrada não é atribuído ao inquilino.
 */
export function novasNaoConformidades(itensSaida: Item[], itensEntrada: Item[]): Item[] {
  const statusEntrada = new Map<ID, StatusItem>(itensEntrada.map((i) => [i.id, i.status]));
  return itensSaida.filter((i) => {
    if (i.status !== 'nao_conforme') return false;
    if (!i.itemEntradaId) return true;
    return statusEntrada.get(i.itemEntradaId) !== 'nao_conforme';
  });
}
