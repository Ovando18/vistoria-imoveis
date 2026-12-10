/**
 * Modelos de ambientes e itens padrão.
 * Ficam no código (e não no banco) porque são a "receita" do checklist.
 * Ao criar a vistoria de entrada, o sistema monta a lista a partir do imóvel;
 * depois disso o vistoriador pode adicionar, renomear, duplicar ou remover.
 */
import type { Imovel, TipoAmbiente } from '../modelos/tipos';

const PINTURA = 'Pintura (paredes e teto)';
const PISOS = 'Pisos e rodapés';
const ESQUADRIAS = 'Esquadrias (portas, janelas, vidros, fechaduras)';
const BATENTES = 'Batentes e guarnições';
const HIDRAULICA = 'Torneiras, registros e louças';
const ELETRICA = 'Instalações elétricas (tomadas, interruptores, luminárias)';
const ARMARIOS = 'Armários embutidos';

export const ROTULO_TIPO_AMBIENTE: Record<TipoAmbiente, string> = {
  fachada: 'Fachada / Área externa',
  sala: 'Sala',
  cozinha: 'Cozinha',
  quarto: 'Quarto',
  banheiro: 'Banheiro',
  servico: 'Área de serviço / Lavanderia',
  garagem: 'Garagem',
  piscina: 'Piscina',
  lazer: 'Área de lazer / Churrasqueira',
  outro: 'Outro',
};

/** Itens de cada tipo de ambiente. "armarios: true" = só aparece se o imóvel tiver armários embutidos. */
const ITENS_POR_AMBIENTE: Record<TipoAmbiente, { nome: string; armarios?: boolean }[]> = {
  fachada: [{ nome: 'Portão e muros' }, { nome: PINTURA }, { nome: 'Pisos e calçada' }, { nome: ESQUADRIAS }, { nome: ELETRICA }],
  sala: [{ nome: PINTURA }, { nome: PISOS }, { nome: ESQUADRIAS }, { nome: BATENTES }, { nome: ELETRICA }, { nome: ARMARIOS, armarios: true }],
  cozinha: [
    { nome: PINTURA }, { nome: PISOS }, { nome: ESQUADRIAS }, { nome: BATENTES }, { nome: HIDRAULICA },
    { nome: 'Bancadas e pia' }, { nome: ELETRICA }, { nome: ARMARIOS, armarios: true },
  ],
  quarto: [{ nome: PINTURA }, { nome: PISOS }, { nome: ESQUADRIAS }, { nome: BATENTES }, { nome: ELETRICA }, { nome: ARMARIOS, armarios: true }],
  banheiro: [
    { nome: PINTURA }, { nome: 'Pisos e revestimentos' }, { nome: ESQUADRIAS }, { nome: BATENTES }, { nome: HIDRAULICA },
    { nome: 'Box e acessórios' }, { nome: ELETRICA }, { nome: ARMARIOS, armarios: true },
  ],
  servico: [{ nome: PINTURA }, { nome: PISOS }, { nome: ESQUADRIAS }, { nome: 'Tanque, torneiras e registros' }, { nome: ELETRICA }],
  garagem: [{ nome: 'Pisos' }, { nome: PINTURA }, { nome: 'Portão' }, { nome: ELETRICA }],
  piscina: [{ nome: 'Bordas' }, { nome: 'Revestimento' }, { nome: 'Equipamentos (bomba, filtro, iluminação)' }, { nome: 'Piso do entorno' }],
  lazer: [{ nome: 'Churrasqueira' }, { nome: 'Bancadas' }, { nome: 'Pisos' }, { nome: PINTURA }, { nome: HIDRAULICA }, { nome: ELETRICA }],
  outro: [{ nome: PINTURA }, { nome: PISOS }, { nome: ESQUADRIAS }, { nome: ELETRICA }],
};

export interface AmbienteModelo {
  nome: string;
  tipoAmbiente: TipoAmbiente;
  itens: string[];
}

export function itensDoAmbiente(tipo: TipoAmbiente, temArmarios: boolean): string[] {
  return ITENS_POR_AMBIENTE[tipo].filter((i) => !i.armarios || temArmarios).map((i) => i.nome);
}

/** Numera quando há mais de um: "Quarto 1", "Quarto 2"... */
function numerados(qtd: number, tipo: TipoAmbiente, rotulo: string, temArmarios: boolean): AmbienteModelo[] {
  return Array.from({ length: Math.max(0, qtd) }, (_, i) => ({
    nome: qtd > 1 ? `${rotulo} ${i + 1}` : rotulo,
    tipoAmbiente: tipo,
    itens: itensDoAmbiente(tipo, temArmarios),
  }));
}

/** Monta o checklist inicial de um imóvel. Só inclui o que o imóvel tem. */
export function gerarChecklist(imovel: Pick<Imovel,
  'qtdSalas' | 'qtdQuartos' | 'qtdBanheiros' | 'temGaragem' | 'temArmariosEmbutidos' | 'temPiscina' | 'temAreaLazer'>): AmbienteModelo[] {
  const arm = imovel.temArmariosEmbutidos;
  const um = (tipo: TipoAmbiente): AmbienteModelo => ({ nome: ROTULO_TIPO_AMBIENTE[tipo], tipoAmbiente: tipo, itens: itensDoAmbiente(tipo, arm) });
  const lista: AmbienteModelo[] = [
    um('fachada'),
    ...numerados(imovel.qtdSalas, 'sala', 'Sala', arm),
    um('cozinha'),
    ...numerados(imovel.qtdQuartos, 'quarto', 'Quarto', arm),
    ...numerados(imovel.qtdBanheiros, 'banheiro', 'Banheiro', arm),
    um('servico'),
  ];
  if (imovel.temGaragem) lista.push(um('garagem'));
  if (imovel.temPiscina) lista.push(um('piscina'));
  if (imovel.temAreaLazer) lista.push(um('lazer'));
  return lista;
}
