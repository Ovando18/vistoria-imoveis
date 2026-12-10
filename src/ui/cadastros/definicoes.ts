/**
 * Definição de cada cadastro: quais campos tem, de que tipo, e como aparece na lista.
 * Um único formulário genérico lê estas definições e monta a tela.
 * Assim, para incluir um campo novo, basta acrescentar uma linha aqui.
 */
import type { Avaliador, Contrato, Imobiliaria, Imovel, Locador, Locatario, Registro } from '../../core/modelos/tipos';
import { enderecoVazio, formatarEndereco, ROTULO_TIPO_IMOVEL } from '../../core/modelos/tipos';
import { formatarData } from '../../core/validacao/datas';
import { somenteDigitos, validarCNPJ, validarCPF } from '../../core/validacao/documentos';

export type TipoCampo =
  | 'texto' | 'email' | 'cpf' | 'cnpj' | 'documento' | 'telefone' | 'data' | 'numero'
  | 'selecao' | 'caixa' | 'endereco' | 'assinatura' | 'imagem' | 'referencia' | 'cor';

export type TabelaCadastro = 'avaliadores' | 'locadores' | 'locatarios' | 'imoveis' | 'contratos';

export interface DefCampo {
  nome: string;
  rotulo: string;
  tipo: TipoCampo;
  obrigatorio?: boolean;
  opcoes?: { valor: string; rotulo: string }[];
  tabela?: TabelaCadastro;
  dica?: string;
  meia?: boolean; // ocupa meia largura em telas maiores
}

type Dados = Record<string, unknown>;

export interface DefCadastro {
  tabela: TabelaCadastro | 'imobiliaria';
  titulo: string;
  singular: string;
  campos: DefCampo[];
  novo: () => Dados;
  resumo: (r: Dados, rotulosRef: (tabela: TabelaCadastro, id: string) => string) => { titulo: string; sub: string };
  validarExtra?: (d: Dados) => Record<string, string>;
}

const OPCOES_REGISTRO = ['CRECI', 'CREA', 'CAU', 'Outro'].map((v) => ({ valor: v, rotulo: v }));

export const CADASTRO_IMOBILIARIA: DefCadastro = {
  tabela: 'imobiliaria',
  titulo: 'Imobiliária',
  singular: 'Imobiliária',
  campos: [
    { nome: 'razaoSocial', rotulo: 'Razão social', tipo: 'texto', obrigatorio: true },
    { nome: 'nomeFantasia', rotulo: 'Nome fantasia', tipo: 'texto' },
    { nome: 'cnpj', rotulo: 'CNPJ', tipo: 'cnpj', obrigatorio: true, meia: true },
    { nome: 'creci', rotulo: 'CRECI jurídico', tipo: 'texto', meia: true },
    { nome: 'endereco', rotulo: 'Endereço', tipo: 'endereco' },
    { nome: 'telefone', rotulo: 'Telefone', tipo: 'telefone', meia: true },
    { nome: 'email', rotulo: 'E-mail', tipo: 'email', meia: true },
    { nome: 'site', rotulo: 'Site', tipo: 'texto' },
    { nome: 'logotipo', rotulo: 'Logotipo (PNG, JPG ou SVG)', tipo: 'imagem', dica: 'Aparece no cabeçalho do laudo.' },
    { nome: 'corPrincipal', rotulo: 'Cor principal do laudo', tipo: 'cor' },
    { nome: 'incluirAnexoFotografico', rotulo: 'Incluir anexo fotográfico (fotos grandes) no laudo, por padrão', tipo: 'caixa' },
  ],
  novo: (): Omit<Imobiliaria, keyof Registro> => ({
    razaoSocial: '', nomeFantasia: '', cnpj: '', creci: '', endereco: enderecoVazio(), telefone: '', email: '', site: '',
    corPrincipal: '#1e3a5f', incluirAnexoFotografico: true,
  }),
  resumo: (r) => ({ titulo: String(r.razaoSocial), sub: String(r.cnpj) }),
};

export const CADASTROS: Record<TabelaCadastro, DefCadastro> = {
  avaliadores: {
    tabela: 'avaliadores',
    titulo: 'Avaliadores / Vistoriadores',
    singular: 'Avaliador',
    campos: [
      { nome: 'nome', rotulo: 'Nome completo', tipo: 'texto', obrigatorio: true },
      { nome: 'cpf', rotulo: 'CPF', tipo: 'cpf', obrigatorio: true },
      { nome: 'registroTipo', rotulo: 'Registro profissional', tipo: 'selecao', opcoes: OPCOES_REGISTRO, meia: true },
      { nome: 'registroNumero', rotulo: 'Número do registro', tipo: 'texto', meia: true },
      { nome: 'telefone', rotulo: 'Telefone', tipo: 'telefone', meia: true },
      { nome: 'email', rotulo: 'E-mail', tipo: 'email', meia: true },
      { nome: 'assinatura', rotulo: 'Assinatura', tipo: 'assinatura' },
    ],
    novo: (): Omit<Avaliador, keyof Registro> => ({ nome: '', cpf: '', registroTipo: 'CRECI', registroNumero: '', telefone: '', email: '' }),
    resumo: (r) => ({ titulo: String(r.nome), sub: `${r.registroTipo} ${r.registroNumero}`.trim() }),
  },
  locadores: {
    tabela: 'locadores',
    titulo: 'Locadores (proprietários)',
    singular: 'Locador',
    campos: [
      { nome: 'tipoPessoa', rotulo: 'Tipo de pessoa', tipo: 'selecao', opcoes: [{ valor: 'fisica', rotulo: 'Pessoa física' }, { valor: 'juridica', rotulo: 'Pessoa jurídica' }] },
      { nome: 'nome', rotulo: 'Nome ou razão social', tipo: 'texto', obrigatorio: true },
      { nome: 'documento', rotulo: 'CPF ou CNPJ', tipo: 'documento', obrigatorio: true },
      { nome: 'telefone', rotulo: 'Telefone', tipo: 'telefone', meia: true },
      { nome: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true, meia: true, dica: 'Destino principal do laudo.' },
    ],
    novo: (): Omit<Locador, keyof Registro> => ({ tipoPessoa: 'fisica', nome: '', documento: '', telefone: '', email: '' }),
    resumo: (r) => ({ titulo: String(r.nome), sub: String(r.documento) }),
    validarExtra: (d): Record<string, string> => {
      const doc = somenteDigitos(String(d.documento ?? ''));
      if (!doc) return {};
      if (d.tipoPessoa === 'fisica' && !validarCPF(doc)) return { documento: 'CPF inválido.' };
      if (d.tipoPessoa === 'juridica' && !validarCNPJ(doc)) return { documento: 'CNPJ inválido.' };
      return {};
    },
  },
  locatarios: {
    tabela: 'locatarios',
    titulo: 'Locatários (inquilinos)',
    singular: 'Locatário',
    campos: [
      { nome: 'nome', rotulo: 'Nome completo', tipo: 'texto', obrigatorio: true },
      { nome: 'cpf', rotulo: 'CPF', tipo: 'cpf', obrigatorio: true, meia: true },
      { nome: 'rg', rotulo: 'RG', tipo: 'texto', meia: true },
      { nome: 'dataNascimento', rotulo: 'Data de nascimento (opcional)', tipo: 'data' },
      { nome: 'telefone', rotulo: 'Telefone', tipo: 'telefone', meia: true },
      { nome: 'email', rotulo: 'E-mail', tipo: 'email', meia: true },
    ],
    novo: (): Omit<Locatario, keyof Registro> => ({ nome: '', cpf: '', rg: '', dataNascimento: '', telefone: '', email: '' }),
    resumo: (r) => ({ titulo: String(r.nome), sub: String(r.cpf) }),
  },
  imoveis: {
    tabela: 'imoveis',
    titulo: 'Imóveis',
    singular: 'Imóvel',
    campos: [
      { nome: 'tipo', rotulo: 'Tipo', tipo: 'selecao', opcoes: Object.entries(ROTULO_TIPO_IMOVEL).map(([valor, rotulo]) => ({ valor, rotulo })) },
      { nome: 'locadorId', rotulo: 'Locador (proprietário)', tipo: 'referencia', tabela: 'locadores', obrigatorio: true },
      { nome: 'endereco', rotulo: 'Endereço', tipo: 'endereco' },
      { nome: 'matricula', rotulo: 'Matrícula (opcional)', tipo: 'texto' },
      { nome: 'qtdSalas', rotulo: 'Salas', tipo: 'numero', meia: true },
      { nome: 'qtdQuartos', rotulo: 'Quartos', tipo: 'numero', meia: true },
      { nome: 'qtdBanheiros', rotulo: 'Banheiros', tipo: 'numero', meia: true },
      { nome: 'temGaragem', rotulo: 'Tem garagem', tipo: 'caixa' },
      { nome: 'temArmariosEmbutidos', rotulo: 'Tem armários embutidos', tipo: 'caixa' },
      { nome: 'temPiscina', rotulo: 'Tem piscina', tipo: 'caixa' },
      { nome: 'temAreaLazer', rotulo: 'Tem área de lazer / churrasqueira', tipo: 'caixa' },
    ],
    novo: (): Omit<Imovel, keyof Registro> => ({
      tipo: 'apartamento', endereco: enderecoVazio(), matricula: '', locadorId: '',
      qtdSalas: 1, qtdQuartos: 1, qtdBanheiros: 1, temGaragem: false, temArmariosEmbutidos: false, temPiscina: false, temAreaLazer: false,
    }),
    resumo: (r, ref) => ({
      titulo: formatarEndereco(r.endereco as Imovel['endereco']) || '(sem endereço)',
      sub: `${ROTULO_TIPO_IMOVEL[r.tipo as Imovel['tipo']]} · ${ref('locadores', String(r.locadorId))}`,
    }),
    validarExtra: (d) => {
      const e = d.endereco as Imovel['endereco'];
      const erros: Record<string, string> = {};
      if (!e.logradouro || !e.numero || !e.cidade || !e.uf) erros.endereco = 'Preencha logradouro, número, cidade e UF.';
      return erros;
    },
  },
  contratos: {
    tabela: 'contratos',
    titulo: 'Contratos de locação',
    singular: 'Contrato',
    campos: [
      { nome: 'numero', rotulo: 'Nº do contrato', tipo: 'texto', obrigatorio: true },
      { nome: 'imovelId', rotulo: 'Imóvel', tipo: 'referencia', tabela: 'imoveis', obrigatorio: true },
      { nome: 'locatarioId', rotulo: 'Locatário (inquilino)', tipo: 'referencia', tabela: 'locatarios', obrigatorio: true },
      { nome: 'dataInicio', rotulo: 'Início', tipo: 'data', obrigatorio: true, meia: true },
      { nome: 'dataTermino', rotulo: 'Término', tipo: 'data', obrigatorio: true, meia: true },
    ],
    novo: (): Omit<Contrato, keyof Registro> => ({ numero: '', imovelId: '', locatarioId: '', dataInicio: '', dataTermino: '' }),
    resumo: (r, ref) => ({
      titulo: `Contrato ${r.numero} · ${ref('locatarios', String(r.locatarioId))}`,
      sub: `${ref('imoveis', String(r.imovelId))} · ${formatarData(String(r.dataInicio))} a ${formatarData(String(r.dataTermino))}`,
    }),
    validarExtra: (d): Record<string, string> =>
      d.dataInicio && d.dataTermino && String(d.dataTermino) <= String(d.dataInicio)
        ? { dataTermino: 'O término deve ser depois do início.' }
        : {},
  },
};
