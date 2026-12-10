/**
 * Junta tudo o que vai no laudo, a partir do banco, num único objeto.
 * O componente do PDF só desenha o que recebe daqui: nenhum texto é inventado.
 */
import { db, ID_IMOBILIARIA } from '../db/banco';
import { formatarEndereco, ROTULO_TIPO_IMOVEL, type Foto, type ID, type StatusItem, type TipoVistoria } from '../core/modelos/tipos';
import { calcularResumo, novasNaoConformidades, type Resumo } from '../core/vistoria/regras';
import { sha256 } from '../core/laudo/laudo';
import { redimensionar } from '../core/fotos/fotos';
import { formatarPosicao } from '../core/fotos/fotos';

export interface FotoLaudo {
  rotulo: string; // ex.: "F3"
  miniatura: string; // data URL
  ampliada?: string; // data URL (só no anexo)
  tiradaEm: string;
  gps: string;
  hash: string;
}

export interface ItemLaudo {
  nome: string;
  status: StatusItem;
  observacao: string;
  fotos: FotoLaudo[];
  entrada?: { status: StatusItem; observacao: string; fotos: FotoLaudo[] };
  divergiuDaIA: boolean;
}

export interface Pessoa { nome: string; documento: string; extra?: string; assinatura?: string }

export interface DadosLaudo {
  tipo: TipoVistoria;
  numero: string;
  emitidoEm: string;
  imobiliaria: { nome: string; razaoSocial: string; cnpj: string; creci: string; endereco: string; contato: string; logo?: string; cor: string };
  imovel: { tipo: string; endereco: string; matricula: string };
  contrato: { numero: string; inicio: string; termino: string };
  locador: Pessoa & { email: string };
  locatario: Pessoa & { email: string };
  avaliador: Pessoa;
  entradaReferencia?: { numero: string; data: string };
  resumo: Resumo;
  novasNaoConformidades: { ambiente: string; item: string; observacao: string }[];
  ambientes: { nome: string; itens: ItemLaudo[] }[];
  anexo: FotoLaudo[];
  incluirAnexo: boolean;
}

export function blobParaDataUrl(blob: Blob): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(r.result as string);
    r.onerror = () => erro(r.error);
    r.readAsDataURL(blob);
  });
}

async function talvez(blob?: Blob) {
  return blob ? blobParaDataUrl(blob) : undefined;
}

export async function montarDadosLaudo(vistoriaId: ID, numero: string, emitidoEm: string): Promise<DadosLaudo> {
  const vistoria = await db.vistorias.get(vistoriaId);
  if (!vistoria) throw new Error('Vistoria não encontrada.');
  const contrato = (await db.contratos.get(vistoria.contratoId))!;
  const imovel = (await db.imoveis.get(contrato.imovelId))!;
  const locador = (await db.locadores.get(imovel.locadorId))!;
  const locatario = (await db.locatarios.get(contrato.locatarioId))!;
  const avaliador = (await db.avaliadores.get(vistoria.avaliadorId))!;
  const imob = await db.imobiliaria.get(ID_IMOBILIARIA);

  const ambientes = await db.ambientes.where('vistoriaId').equals(vistoriaId).sortBy('ordem');
  const itens = await db.itens.where('vistoriaId').equals(vistoriaId).toArray();
  const fotos = await db.fotos.where('vistoriaId').equals(vistoriaId).sortBy('tiradaEm');

  // Na saída, carregamos também os itens e fotos da entrada para o comparativo
  let itensEntrada: typeof itens = [];
  let fotosEntrada: Foto[] = [];
  let entradaReferencia: DadosLaudo['entradaReferencia'];
  if (vistoria.tipo === 'saida' && vistoria.vistoriaEntradaId) {
    itensEntrada = await db.itens.where('vistoriaId').equals(vistoria.vistoriaEntradaId).toArray();
    fotosEntrada = await db.fotos.where('vistoriaId').equals(vistoria.vistoriaEntradaId).sortBy('tiradaEm');
    const laudoEntrada = await db.laudos.where('vistoriaId').equals(vistoria.vistoriaEntradaId).first();
    const ve = await db.vistorias.get(vistoria.vistoriaEntradaId);
    entradaReferencia = { numero: laudoEntrada?.numero ?? '—', data: ve?.finalizadaEm ?? '' };
  }

  let contadorS = 0;
  let contadorE = 0;
  const anexo: FotoLaudo[] = [];
  const incluirAnexo = vistoria.incluirAnexoFotografico;

  async function prepararFoto(f: Foto, prefixo: 'F' | 'E', paraAnexo: boolean): Promise<FotoLaudo> {
    const rotulo = prefixo === 'F' ? `F${++contadorS}` : `E${++contadorE}`;
    const foto: FotoLaudo = {
      rotulo,
      miniatura: await blobParaDataUrl(f.miniatura),
      tiradaEm: f.tiradaEm,
      gps: formatarPosicao(f.latitude, f.longitude),
      hash: await sha256(await f.imagem.arrayBuffer()),
    };
    if (paraAnexo && incluirAnexo) {
      // Reduz para 1000px no anexo, para o PDF não ficar pesado demais para enviar
      foto.ampliada = await blobParaDataUrl((await redimensionar(f.imagem, 1000, 0.75)).blob);
      anexo.push(foto);
    }
    return foto;
  }

  const ambientesLaudo: DadosLaudo['ambientes'] = [];
  for (const a of ambientes) {
    const lista: ItemLaudo[] = [];
    for (const it of itens.filter((i) => i.ambienteId === a.id).sort((x, y) => x.ordem - y.ordem)) {
      const fs: FotoLaudo[] = [];
      for (const f of fotos.filter((f) => f.itemId === it.id)) fs.push(await prepararFoto(f, 'F', true));
      let entrada: ItemLaudo['entrada'];
      const ie = it.itemEntradaId ? itensEntrada.find((x) => x.id === it.itemEntradaId) : undefined;
      if (ie) {
        const fe: FotoLaudo[] = [];
        for (const f of fotosEntrada.filter((f) => f.itemId === ie.id)) fe.push(await prepararFoto(f, 'E', false));
        entrada = { status: ie.status, observacao: ie.observacao, fotos: fe };
      }
      lista.push({
        nome: it.nome, status: it.status, observacao: it.observacao, fotos: fs, entrada,
        divergiuDaIA: !!it.analiseIA && it.analiseIA.aceita === false,
      });
    }
    ambientesLaudo.push({ nome: a.nome, itens: lista });
  }

  const nomeAmb = new Map(ambientes.map((a) => [a.id, a.nome]));
  const novas = vistoria.tipo === 'saida'
    ? novasNaoConformidades(itens, itensEntrada).map((i) => ({ ambiente: nomeAmb.get(i.ambienteId) ?? '', item: i.nome, observacao: i.observacao }))
    : [];

  return {
    tipo: vistoria.tipo,
    numero,
    emitidoEm,
    imobiliaria: {
      nome: imob?.nomeFantasia || imob?.razaoSocial || '',
      razaoSocial: imob?.razaoSocial ?? '',
      cnpj: imob?.cnpj ?? '',
      creci: imob?.creci ?? '',
      endereco: imob ? formatarEndereco(imob.endereco) : '',
      contato: [imob?.telefone, imob?.email, imob?.site].filter(Boolean).join(' · '),
      logo: await talvez(imob?.logotipo),
      cor: imob?.corPrincipal || '#1e3a5f',
    },
    imovel: { tipo: ROTULO_TIPO_IMOVEL[imovel.tipo], endereco: formatarEndereco(imovel.endereco), matricula: imovel.matricula },
    contrato: { numero: contrato.numero, inicio: contrato.dataInicio, termino: contrato.dataTermino },
    locador: { nome: locador.nome, documento: locador.documento, email: locador.email, assinatura: await talvez(vistoria.assinaturaLocador) },
    locatario: { nome: locatario.nome, documento: locatario.cpf, extra: locatario.rg ? `RG ${locatario.rg}` : undefined, email: locatario.email, assinatura: await talvez(vistoria.assinaturaLocatario) },
    avaliador: {
      nome: avaliador.nome, documento: avaliador.cpf,
      extra: avaliador.registroNumero ? `${avaliador.registroTipo} ${avaliador.registroNumero}` : undefined,
      assinatura: await talvez(avaliador.assinatura),
    },
    entradaReferencia,
    resumo: calcularResumo(itens),
    novasNaoConformidades: novas,
    ambientes: ambientesLaudo,
    anexo,
    incluirAnexo,
  };
}

/**
 * Conteúdo usado no código de verificação: todos os textos + o hash de cada foto.
 * Deixamos de fora as imagens em si (já representadas pelo hash) e as assinaturas desenhadas.
 */
export function conteudoParaHash(d: DadosLaudo) {
  const limpaFoto = (f: FotoLaudo) => ({ rotulo: f.rotulo, tiradaEm: f.tiradaEm, gps: f.gps, hash: f.hash });
  return {
    ...d,
    imobiliaria: { ...d.imobiliaria, logo: undefined },
    locador: { ...d.locador, assinatura: undefined },
    locatario: { ...d.locatario, assinatura: undefined },
    avaliador: { ...d.avaliador, assinatura: undefined },
    ambientes: d.ambientes.map((a) => ({
      ...a,
      itens: a.itens.map((i) => ({ ...i, fotos: i.fotos.map(limpaFoto), entrada: i.entrada && { ...i.entrada, fotos: i.entrada.fotos.map(limpaFoto) } })),
    })),
    anexo: d.anexo.map(limpaFoto),
  };
}
