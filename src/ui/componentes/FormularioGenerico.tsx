/** Monta um formulário a partir de uma definição de cadastro (ver cadastros/definicoes.ts). */
import { useState } from 'react';
import type { DefCadastro, DefCampo } from '../cadastros/definicoes';
import { validarCadastro } from '../cadastros/validar';
import { Aviso, Botao, Caixa, Campo, Entrada, Selecao } from './base';
import { Assinatura } from './Assinatura';
import { ImagemBlob } from './ImagemBlob';
import { mascaraCEP, mascaraCNPJ, mascaraCPF, mascaraCPFouCNPJ, mascaraTelefone } from '../../core/validacao/mascaras';
import { prepararImagemPNG } from '../../core/fotos/fotos';
import { buscarCep } from '../hooks/buscarCep';
import { useRotulos } from '../hooks/useRotulos';
import type { Endereco } from '../../core/modelos/tipos';

type Dados = Record<string, unknown>;

const MASCARAS: Partial<Record<DefCampo['tipo'], (v: string) => string>> = {
  cpf: mascaraCPF, cnpj: mascaraCNPJ, documento: mascaraCPFouCNPJ, telefone: mascaraTelefone,
};

export function FormularioGenerico({ def, inicial, aoSalvar, textoBotao = 'Salvar' }: {
  def: DefCadastro; inicial: Dados; aoSalvar: (d: Dados) => Promise<void>; textoBotao?: string;
}) {
  const [dados, setDados] = useState<Dados>(inicial);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const { opcoes } = useRotulos();
  const mudar = (nome: string, valor: unknown) => setDados((d) => ({ ...d, [nome]: valor }));

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const encontrados = validarCadastro(def, dados);
    setErros(encontrados);
    if (Object.keys(encontrados).length) return;
    setSalvando(true);
    try { await aoSalvar(dados); } finally { setSalvando(false); }
  }

  function renderCampo(c: DefCampo) {
    const valor = dados[c.nome];
    const erro = erros[c.nome];
    const rotulo = c.rotulo + (c.obrigatorio ? ' *' : '');
    switch (c.tipo) {
      case 'caixa':
        return <Caixa rotulo={c.rotulo} marcado={!!valor} aoMudar={(v) => mudar(c.nome, v)} />;
      case 'endereco':
        return <CamposEndereco valor={valor as Endereco} aoMudar={(v) => mudar(c.nome, v)} erro={erro} />;
      case 'assinatura':
        return <Assinatura rotulo={c.rotulo} valor={valor as Blob | undefined} aoMudar={(v) => mudar(c.nome, v)} />;
      case 'imagem':
        return (
          <Campo rotulo={c.rotulo} dica={c.dica} erro={erro}>
            <div className="space-y-2">
              {valor instanceof Blob && <ImagemBlob blob={valor} alt="Logotipo" className="h-24 rounded-lg border border-slate-200 bg-white object-contain p-2" />}
              <div className="flex gap-2">
                <input type="file" accept="image/png,image/jpeg,image/svg+xml" className="block w-full text-sm file:mr-3 file:min-h-12 file:rounded-xl file:border-0 file:bg-marca file:px-4 file:font-semibold file:text-white"
                  onChange={async (e) => { const f = e.target.files?.[0]; if (f) mudar(c.nome, (await prepararImagemPNG(f, 800)).blob); }} />
                {valor instanceof Blob && <Botao variante="perigo" onClick={() => mudar(c.nome, undefined)}>Remover</Botao>}
              </div>
            </div>
          </Campo>
        );
      case 'selecao':
      case 'referencia': {
        const lista = c.tipo === 'referencia' ? opcoes(c.tabela!) : c.opcoes!;
        return (
          <Campo rotulo={rotulo} erro={erro}>
            <Selecao value={String(valor ?? '')} onChange={(e) => mudar(c.nome, e.target.value)}>
              {c.tipo === 'referencia' && <option value="">Selecione…</option>}
              {lista.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
            </Selecao>
            {c.tipo === 'referencia' && lista.length === 0 && <span className="mt-1 block text-xs text-amber-700">Nenhum cadastro encontrado. Cadastre primeiro.</span>}
          </Campo>
        );
      }
      case 'numero':
        return (
          <Campo rotulo={rotulo} erro={erro}>
            <Entrada type="number" inputMode="numeric" min={0} max={30} value={Number(valor ?? 0)} onChange={(e) => mudar(c.nome, Math.max(0, Number(e.target.value)))} />
          </Campo>
        );
      case 'cor':
        return (
          <Campo rotulo={c.rotulo}>
            <input type="color" value={String(valor ?? '#1e3a5f')} onChange={(e) => mudar(c.nome, e.target.value)} className="h-12 w-24 rounded-xl border border-slate-300" />
          </Campo>
        );
      default: {
        const mascara = MASCARAS[c.tipo];
        const tipoInput = c.tipo === 'email' ? 'email' : c.tipo === 'data' ? 'date' : c.tipo === 'telefone' ? 'tel' : 'text';
        const modo = ['cpf', 'cnpj', 'documento', 'telefone'].includes(c.tipo) ? 'numeric' : undefined;
        return (
          <Campo rotulo={rotulo} erro={erro} dica={c.dica}>
            <Entrada type={tipoInput} inputMode={modo} value={String(valor ?? '')}
              onChange={(e) => mudar(c.nome, mascara ? mascara(e.target.value) : e.target.value)} />
          </Campo>
        );
      }
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-4">
        {def.campos.map((c) => (
          <div key={c.nome} className={c.meia ? 'col-span-2 sm:col-span-1' : 'col-span-2'}>{renderCampo(c)}</div>
        ))}
      </div>
      {Object.keys(erros).length > 0 && <Aviso tipo="erro">Corrija os campos destacados.</Aviso>}
      <Botao type="submit" className="w-full" disabled={salvando}>{salvando ? 'Salvando…' : textoBotao}</Botao>
    </form>
  );
}

function CamposEndereco({ valor, aoMudar, erro }: { valor: Endereco; aoMudar: (e: Endereco) => void; erro?: string }) {
  const [buscando, setBuscando] = useState(false);
  const [avisoCep, setAvisoCep] = useState('');
  const set = (campo: keyof Endereco, v: string) => aoMudar({ ...valor, [campo]: v });

  async function aoDigitarCep(v: string) {
    const cep = mascaraCEP(v);
    aoMudar({ ...valor, cep });
    setAvisoCep('');
    if (cep.length === 9) {
      setBuscando(true);
      const r = await buscarCep(cep);
      setBuscando(false);
      if (r) aoMudar({ ...valor, cep, ...r });
      else setAvisoCep('CEP não encontrado ou sem internet. Preencha manualmente.');
    }
  }

  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 p-3">
      <legend className="px-1 text-sm font-medium text-slate-700">Endereço</legend>
      <Campo rotulo="CEP" dica={buscando ? 'Buscando endereço…' : 'O endereço é preenchido automaticamente.'} erro={avisoCep || undefined}>
        <Entrada inputMode="numeric" value={valor.cep} onChange={(e) => aoDigitarCep(e.target.value)} />
      </Campo>
      <Campo rotulo="Logradouro"><Entrada value={valor.logradouro} onChange={(e) => set('logradouro', e.target.value)} /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Número"><Entrada value={valor.numero} onChange={(e) => set('numero', e.target.value)} /></Campo>
        <Campo rotulo="Complemento"><Entrada value={valor.complemento} onChange={(e) => set('complemento', e.target.value)} /></Campo>
      </div>
      <Campo rotulo="Bairro"><Entrada value={valor.bairro} onChange={(e) => set('bairro', e.target.value)} /></Campo>
      <div className="grid grid-cols-[1fr_5rem] gap-3">
        <Campo rotulo="Cidade"><Entrada value={valor.cidade} onChange={(e) => set('cidade', e.target.value)} /></Campo>
        <Campo rotulo="UF"><Entrada maxLength={2} value={valor.uf} onChange={(e) => set('uf', e.target.value.toUpperCase())} /></Campo>
      </div>
      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </fieldset>
  );
}
