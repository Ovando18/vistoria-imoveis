/**
 * Ações que gravam no banco. As telas chamam estas funções em vez de mexer
 * no banco diretamente, assim as regras (ex.: vistoria finalizada não pode mudar)
 * ficam num lugar só.
 */
import { db } from './banco';
import { novoId } from '../core/id';
import { agoraISO } from '../core/validacao/datas';
import { gerarChecklist, itensDoAmbiente } from '../core/checklist/modelos';
import { montarEstruturaSaida, podeIniciarEntrada, podeIniciarSaida } from '../core/vistoria/regras';
import { comprimirFoto, gerarMiniatura, obterPosicao } from '../core/fotos/fotos';
import type { Ambiente, CanalEnvio, ID, Item, OrigemFoto, TipoAmbiente, Vistoria } from '../core/modelos/tipos';

export function carimbo() {
  const agora = agoraISO();
  return { criadoEm: agora, atualizadoEm: agora };
}

export class ErroRegra extends Error {}

async function garantirEditavel(vistoriaId: ID): Promise<Vistoria> {
  const v = await db.vistorias.get(vistoriaId);
  if (!v) throw new ErroRegra('Vistoria não encontrada.');
  if (v.situacao === 'concluida') throw new ErroRegra('Esta vistoria já foi finalizada e não pode ser alterada.');
  return v;
}

// ---------- Criação de vistorias ----------

export async function criarVistoria(contratoId: ID, avaliadorId: ID, tipo: 'entrada' | 'saida'): Promise<ID> {
  return db.transaction('rw', [db.vistorias, db.ambientes, db.itens, db.contratos, db.imoveis, db.imobiliaria], async () => {
    const vistorias = await db.vistorias.where('contratoId').equals(contratoId).toArray();
    const permissao = tipo === 'entrada' ? podeIniciarEntrada(vistorias) : podeIniciarSaida(vistorias);
    if (!permissao.permitido) throw new ErroRegra(permissao.motivo);

    const contrato = await db.contratos.get(contratoId);
    if (!contrato) throw new ErroRegra('Contrato não encontrado.');
    const imobiliaria = await db.imobiliaria.toCollection().first();
    const id = novoId();
    const agora = agoraISO();
    const entrada = vistorias.find((v) => v.tipo === 'entrada');

    await db.vistorias.add({
      id, ...carimbo(), contratoId, avaliadorId, tipo, situacao: 'em_andamento', iniciadaEm: agora,
      vistoriaEntradaId: tipo === 'saida' ? entrada!.id : undefined,
      incluirAnexoFotografico: imobiliaria?.incluirAnexoFotografico ?? true,
    });

    if (tipo === 'entrada') {
      const imovel = await db.imoveis.get(contrato.imovelId);
      if (!imovel) throw new ErroRegra('Imóvel do contrato não encontrado.');
      const ambientes: Ambiente[] = [];
      const itens: Item[] = [];
      gerarChecklist(imovel).forEach((modelo, ordem) => {
        const amb: Ambiente = { id: novoId(), ...carimbo(), vistoriaId: id, nome: modelo.nome, tipoAmbiente: modelo.tipoAmbiente, ordem };
        ambientes.push(amb);
        modelo.itens.forEach((nome, o) => itens.push(novoItem(amb, nome, o)));
      });
      await db.ambientes.bulkAdd(ambientes);
      await db.itens.bulkAdd(itens);
    } else {
      const ambEntrada = await db.ambientes.where('vistoriaId').equals(entrada!.id).toArray();
      const itensEntrada = await db.itens.where('vistoriaId').equals(entrada!.id).toArray();
      const { ambientes, itens } = montarEstruturaSaida(ambEntrada, itensEntrada, id, novoId, agora);
      await db.ambientes.bulkAdd(ambientes);
      await db.itens.bulkAdd(itens);
    }
    return id;
  });
}

function novoItem(amb: Ambiente, nome: string, ordem: number): Item {
  return { id: novoId(), ...carimbo(), ambienteId: amb.id, vistoriaId: amb.vistoriaId, nome, ordem, status: null, observacao: '' };
}

/** Exclui uma vistoria em andamento (com ambientes, itens e fotos). */
export async function excluirVistoria(vistoriaId: ID) {
  await garantirEditavel(vistoriaId);
  await db.transaction('rw', [db.vistorias, db.ambientes, db.itens, db.fotos], async () => {
    await db.fotos.where('vistoriaId').equals(vistoriaId).delete();
    await db.itens.where('vistoriaId').equals(vistoriaId).delete();
    await db.ambientes.where('vistoriaId').equals(vistoriaId).delete();
    await db.vistorias.delete(vistoriaId);
  });
}

export async function atualizarVistoria(vistoriaId: ID, mudancas: Partial<Vistoria>) {
  await garantirEditavel(vistoriaId);
  await db.vistorias.update(vistoriaId, { ...mudancas, atualizadoEm: agoraISO() });
}

// ---------- Itens ----------

export async function atualizarItem(itemId: ID, mudancas: Partial<Pick<Item, 'status' | 'observacao' | 'nome'>>) {
  const item = await db.itens.get(itemId);
  if (!item) return;
  await garantirEditavel(item.vistoriaId);
  await db.itens.update(itemId, { ...mudancas, atualizadoEm: agoraISO() });
}

export async function adicionarItem(ambienteId: ID, nome: string) {
  const amb = await db.ambientes.get(ambienteId);
  if (!amb) return;
  await garantirEditavel(amb.vistoriaId);
  const qtd = await db.itens.where('ambienteId').equals(ambienteId).count();
  await db.itens.add(novoItem(amb, nome, qtd));
}

export async function removerItem(itemId: ID) {
  const item = await db.itens.get(itemId);
  if (!item) return;
  await garantirEditavel(item.vistoriaId);
  await db.transaction('rw', [db.itens, db.fotos], async () => {
    await db.fotos.where('itemId').equals(itemId).delete();
    await db.itens.delete(itemId);
  });
}

// ---------- Ambientes ----------

export async function adicionarAmbiente(vistoriaId: ID, nome: string, tipo: TipoAmbiente) {
  await garantirEditavel(vistoriaId);
  const vistoria = (await db.vistorias.get(vistoriaId))!;
  const contrato = await db.contratos.get(vistoria.contratoId);
  const imovel = contrato ? await db.imoveis.get(contrato.imovelId) : undefined;
  const ordem = await db.ambientes.where('vistoriaId').equals(vistoriaId).count();
  const amb: Ambiente = { id: novoId(), ...carimbo(), vistoriaId, nome, tipoAmbiente: tipo, ordem };
  await db.transaction('rw', [db.ambientes, db.itens], async () => {
    await db.ambientes.add(amb);
    await db.itens.bulkAdd(itensDoAmbiente(tipo, imovel?.temArmariosEmbutidos ?? false).map((n, i) => novoItem(amb, n, i)));
  });
  return amb.id;
}

export async function renomearAmbiente(ambienteId: ID, nome: string) {
  const amb = await db.ambientes.get(ambienteId);
  if (!amb) return;
  await garantirEditavel(amb.vistoriaId);
  await db.ambientes.update(ambienteId, { nome, atualizadoEm: agoraISO() });
}

/** Duplica o ambiente com os mesmos itens, mas sem status, observações e fotos. */
export async function duplicarAmbiente(ambienteId: ID) {
  const amb = await db.ambientes.get(ambienteId);
  if (!amb) return;
  await garantirEditavel(amb.vistoriaId);
  const itens = await db.itens.where('ambienteId').equals(ambienteId).sortBy('ordem');
  const ordem = await db.ambientes.where('vistoriaId').equals(amb.vistoriaId).count();
  const copia: Ambiente = { id: novoId(), ...carimbo(), vistoriaId: amb.vistoriaId, nome: `${amb.nome} (cópia)`, tipoAmbiente: amb.tipoAmbiente, ordem };
  await db.transaction('rw', [db.ambientes, db.itens], async () => {
    await db.ambientes.add(copia);
    await db.itens.bulkAdd(itens.map((i, o) => novoItem(copia, i.nome, o)));
  });
}

export async function removerAmbiente(ambienteId: ID) {
  const amb = await db.ambientes.get(ambienteId);
  if (!amb) return;
  await garantirEditavel(amb.vistoriaId);
  await db.transaction('rw', [db.ambientes, db.itens, db.fotos], async () => {
    const ids = await db.itens.where('ambienteId').equals(ambienteId).primaryKeys();
    await db.fotos.where('itemId').anyOf(ids).delete();
    await db.itens.bulkDelete(ids);
    await db.ambientes.delete(ambienteId);
  });
}

export async function moverAmbiente(ambienteId: ID, direcao: -1 | 1) {
  const amb = await db.ambientes.get(ambienteId);
  if (!amb) return;
  await garantirEditavel(amb.vistoriaId);
  const lista = await db.ambientes.where('vistoriaId').equals(amb.vistoriaId).sortBy('ordem');
  const i = lista.findIndex((a) => a.id === ambienteId);
  const j = i + direcao;
  if (j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  await db.transaction('rw', db.ambientes, async () => {
    for (let k = 0; k < lista.length; k++) await db.ambientes.update(lista[k].id, { ordem: k });
  });
}

// ---------- Fotos ----------

export async function adicionarFoto(itemId: ID, arquivo: File, origem: OrigemFoto) {
  const item = await db.itens.get(itemId);
  if (!item) return;
  await garantirEditavel(item.vistoriaId);
  // Comprime e pega o GPS ao mesmo tempo, para ser mais rápido
  const [imagem, miniatura, posicao] = await Promise.all([comprimirFoto(arquivo), gerarMiniatura(arquivo), obterPosicao()]);
  // Câmera: hora de agora. Galeria: data do arquivo (quando a foto foi tirada/salva).
  const tiradaEm = origem === 'galeria' && arquivo.lastModified ? new Date(arquivo.lastModified).toISOString() : agoraISO();
  await db.fotos.add({
    id: novoId(), ...carimbo(), itemId, vistoriaId: item.vistoriaId,
    imagem: imagem.blob, miniatura: miniatura.blob, largura: imagem.largura, altura: imagem.altura,
    tiradaEm, origem,
    latitude: posicao?.latitude, longitude: posicao?.longitude, precisao: posicao?.precisao,
  });
}

export async function excluirFoto(fotoId: ID) {
  const foto = await db.fotos.get(fotoId);
  if (!foto) return;
  await garantirEditavel(foto.vistoriaId);
  await db.fotos.delete(fotoId);
}

// ---------- Envios ----------

export async function registrarEnvio(laudoId: ID, canal: CanalEnvio, destinatarios: string[] = []) {
  await db.envios.add({ id: novoId(), ...carimbo(), laudoId, enviadoEm: agoraISO(), canal, destinatarios });
}

// ---------- Exclusão de cadastros (com proteção) ----------

export async function verificarUso(tabela: 'avaliadores' | 'locadores' | 'locatarios' | 'imoveis' | 'contratos', id: ID): Promise<string | null> {
  switch (tabela) {
    case 'avaliadores':
      return (await db.vistorias.filter((v) => v.avaliadorId === id).count()) ? 'Este avaliador tem vistorias registradas.' : null;
    case 'locadores':
      return (await db.imoveis.where('locadorId').equals(id).count()) ? 'Este locador está ligado a um imóvel.' : null;
    case 'locatarios':
      return (await db.contratos.where('locatarioId').equals(id).count()) ? 'Este locatário está ligado a um contrato.' : null;
    case 'imoveis':
      return (await db.contratos.where('imovelId').equals(id).count()) ? 'Este imóvel tem contratos cadastrados.' : null;
    case 'contratos':
      return (await db.vistorias.where('contratoId').equals(id).count()) ? 'Este contrato tem vistorias registradas.' : null;
  }
}
