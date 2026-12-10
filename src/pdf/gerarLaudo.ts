/**
 * Finaliza a vistoria e emite o laudo:
 * 1) confere se todos os itens têm status;
 * 2) numera o laudo e calcula o código de verificação;
 * 3) gera o PDF;
 * 4) só então trava a vistoria e guarda o PDF (se algo falhar antes, nada muda).
 */
import { createElement } from 'react';
import { db } from '../db/banco';
import { carimbo } from '../db/acoes';
import { novoId } from '../core/id';
import { agoraISO } from '../core/validacao/datas';
import { listarPendencias } from '../core/vistoria/regras';
import { calcularHashLaudo, gerarNumeroLaudo } from '../core/laudo/laudo';
import type { ID } from '../core/modelos/tipos';
import { conteudoParaHash, montarDadosLaudo } from './dadosLaudo';

export async function finalizarVistoria(vistoriaId: ID, aoProgredir?: (msg: string) => void): Promise<ID> {
  const vistoria = await db.vistorias.get(vistoriaId);
  if (!vistoria) throw new Error('Vistoria não encontrada.');
  if (vistoria.situacao === 'concluida') throw new Error('Esta vistoria já foi finalizada.');

  const ambientes = await db.ambientes.where('vistoriaId').equals(vistoriaId).toArray();
  const itens = await db.itens.where('vistoriaId').equals(vistoriaId).toArray();
  if (itens.length === 0) throw new Error('A vistoria não tem itens.');
  const pendentes = listarPendencias(ambientes, itens);
  if (pendentes.length) throw new Error(`Há ${pendentes.length} item(ns) sem status.`);

  const emitidoEm = agoraISO();
  const numerosExistentes = (await db.laudos.toArray()).map((l) => l.numero);
  const numero = gerarNumeroLaudo(vistoria.tipo, new Date(emitidoEm).getFullYear(), numerosExistentes);

  aoProgredir?.('Preparando fotos…');
  const dados = await montarDadosLaudo(vistoriaId, numero, emitidoEm);
  const hash = await calcularHashLaudo(conteudoParaHash(dados));

  aoProgredir?.('Gerando PDF…');
  // Carrega o gerador de PDF só agora (ele é grande), para o app abrir mais rápido
  const [{ pdf }, { LaudoPDF }] = await Promise.all([import('@react-pdf/renderer'), import('./LaudoPDF')]);
  const arquivo = await pdf(createElement(LaudoPDF, { d: dados, hash }) as never).toBlob();

  aoProgredir?.('Salvando…');
  const laudoId = novoId();
  await db.transaction('rw', [db.vistorias, db.laudos], async () => {
    await db.vistorias.update(vistoriaId, { situacao: 'concluida', finalizadaEm: emitidoEm, atualizadoEm: emitidoEm });
    await db.laudos.add({ id: laudoId, ...carimbo(), vistoriaId, numero, geradoEm: emitidoEm, hashVerificacao: hash, pdf: arquivo });
  });
  return laudoId;
}

export function nomeArquivoLaudo(numero: string) {
  return `Laudo-${numero}.pdf`;
}
