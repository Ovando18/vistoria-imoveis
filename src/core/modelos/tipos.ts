/**
 * Tipos (entidades) do sistema.
 * Datas ficam como texto ISO (ex.: "2026-12-10T19:40:00.000Z") porque é o formato
 * mais seguro para guardar e sincronizar. Na tela, mostramos em dd/mm/aaaa.
 */

export type ID = string;

/** Campos que todo registro tem. */
export interface Registro {
  id: ID;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Endereco {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export interface Imobiliaria extends Registro {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  creci: string;
  endereco: Endereco;
  telefone: string;
  email: string;
  site: string;
  /** Sempre guardado como PNG ou JPEG (SVG é convertido), pois o PDF só aceita esses formatos. */
  logotipo?: Blob;
  corPrincipal: string;
  incluirAnexoFotografico: boolean;
}

export type TipoRegistroProfissional = 'CRECI' | 'CREA' | 'CAU' | 'Outro';

export interface Avaliador extends Registro {
  nome: string;
  cpf: string;
  registroTipo: TipoRegistroProfissional;
  registroNumero: string;
  telefone: string;
  email: string;
  assinatura?: Blob;
}

export type TipoPessoa = 'fisica' | 'juridica';

export interface Locador extends Registro {
  tipoPessoa: TipoPessoa;
  /** Nome (pessoa física) ou razão social (pessoa jurídica). */
  nome: string;
  /** CPF ou CNPJ, conforme tipoPessoa. */
  documento: string;
  telefone: string;
  email: string;
}

export interface Locatario extends Registro {
  nome: string;
  cpf: string;
  rg: string;
  dataNascimento: string; // "aaaa-mm-dd" ou vazio
  telefone: string;
  email: string;
}

export type TipoImovel = 'casa' | 'apartamento' | 'sala_comercial' | 'outro';

export interface Imovel extends Registro {
  tipo: TipoImovel;
  endereco: Endereco;
  matricula: string;
  locadorId: ID;
  qtdSalas: number;
  qtdQuartos: number;
  qtdBanheiros: number;
  temGaragem: boolean;
  temArmariosEmbutidos: boolean;
  temPiscina: boolean;
  temAreaLazer: boolean;
}

export interface Contrato extends Registro {
  imovelId: ID;
  locatarioId: ID;
  numero: string;
  dataInicio: string; // "aaaa-mm-dd"
  dataTermino: string; // "aaaa-mm-dd"
}

export type TipoVistoria = 'entrada' | 'saida';
export type SituacaoVistoria = 'em_andamento' | 'concluida';

export interface Vistoria extends Registro {
  contratoId: ID;
  avaliadorId: ID;
  tipo: TipoVistoria;
  /** Só na saída: a vistoria de entrada usada na comparação. */
  vistoriaEntradaId?: ID;
  situacao: SituacaoVistoria;
  iniciadaEm: string;
  finalizadaEm?: string;
  assinaturaLocatario?: Blob;
  assinaturaLocador?: Blob;
  incluirAnexoFotografico: boolean;
}

export type TipoAmbiente =
  | 'fachada'
  | 'sala'
  | 'cozinha'
  | 'quarto'
  | 'banheiro'
  | 'servico'
  | 'garagem'
  | 'piscina'
  | 'lazer'
  | 'outro';

export interface Ambiente extends Registro {
  vistoriaId: ID;
  nome: string;
  tipoAmbiente: TipoAmbiente;
  ordem: number;
  /** Só na saída: o ambiente correspondente da entrada. */
  ambienteEntradaId?: ID;
}

/** null = ainda não avaliado. */
export type StatusItem = 'conforme' | 'nao_conforme' | 'na' | null;

/** Preenchido a partir da Fase 2 (IA). */
export interface AnaliseIA {
  sugestao: 'conforme' | 'nao_conforme' | 'inconclusivo';
  confianca: number;
  motivo: string;
  alteracoesDetectadas: string[];
  desgasteNatural: boolean;
  analisadoEm: string;
  aceita?: boolean;
}

export interface Item extends Registro {
  ambienteId: ID;
  vistoriaId: ID;
  nome: string;
  ordem: number;
  status: StatusItem;
  observacao: string;
  /** Só na saída: o item correspondente da entrada (para o lado a lado). */
  itemEntradaId?: ID;
  analiseIA?: AnaliseIA;
}

export type OrigemFoto = 'camera' | 'galeria';

export interface Foto extends Registro {
  itemId: ID;
  vistoriaId: ID;
  imagem: Blob;
  miniatura: Blob;
  largura: number;
  altura: number;
  tiradaEm: string;
  latitude?: number;
  longitude?: number;
  precisao?: number;
  origem: OrigemFoto;
}

export interface Laudo extends Registro {
  vistoriaId: ID;
  numero: string;
  geradoEm: string;
  hashVerificacao: string;
  pdf: Blob;
}

export type CanalEnvio = 'download' | 'compartilhar' | 'email';

export interface Envio extends Registro {
  laudoId: ID;
  enviadoEm: string;
  canal: CanalEnvio;
  destinatarios: string[];
}

export const ROTULO_STATUS: Record<Exclude<StatusItem, null>, string> = {
  conforme: 'Conforme',
  nao_conforme: 'Não conforme',
  na: 'N/A',
};

export const ROTULO_TIPO_IMOVEL: Record<TipoImovel, string> = {
  casa: 'Casa',
  apartamento: 'Apartamento',
  sala_comercial: 'Sala comercial',
  outro: 'Outro',
};

export const ROTULO_TIPO_VISTORIA: Record<TipoVistoria, string> = {
  entrada: 'Entrada',
  saida: 'Saída',
};

export function enderecoVazio(): Endereco {
  return { cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' };
}

export function formatarEndereco(e: Endereco): string {
  const linha1 = [e.logradouro, e.numero].filter(Boolean).join(', ');
  const partes = [linha1, e.complemento, e.bairro, [e.cidade, e.uf].filter(Boolean).join('/')].filter(Boolean);
  return partes.join(' - ') + (e.cep ? ` - CEP ${e.cep}` : '');
}
