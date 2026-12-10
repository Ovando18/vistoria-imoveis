import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { criarVistoria } from '../../db/acoes';
import { podeIniciarEntrada, podeIniciarSaida } from '../../core/vistoria/regras';
import type { TipoVistoria } from '../../core/modelos/tipos';
import { Aviso, Botao, BotaoLink, Campo, Selecao, Titulo } from '../componentes/base';
import { useContratos } from '../hooks/useContratos';
import { formatarEndereco } from '../../core/modelos/tipos';

export function NovaVistoria() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const contratos = useContratos();
  const avaliadores = useLiveQuery(() => db.avaliadores.toArray());
  const [contratoId, setContratoId] = useState(params.get('contrato') ?? '');
  const [tipo, setTipo] = useState<TipoVistoria>((params.get('tipo') as TipoVistoria) ?? 'entrada');
  const [avaliadorId, setAvaliadorId] = useState('');
  const [erro, setErro] = useState('');
  const [criando, setCriando] = useState(false);

  const escolhido = contratos?.find((c) => c.contrato.id === contratoId);
  const permissao = escolhido ? (tipo === 'entrada' ? podeIniciarEntrada(escolhido.vistorias) : podeIniciarSaida(escolhido.vistorias)) : null;
  const avaliador = avaliadorId || (avaliadores?.length === 1 ? avaliadores[0].id : '');

  async function criar() {
    setErro('');
    setCriando(true);
    try {
      const id = await criarVistoria(contratoId, avaliador, tipo);
      navegar(`/vistorias/${id}`, { replace: true });
    } catch (e) {
      setErro((e as Error).message);
      setCriando(false);
    }
  }

  return (
    <div className="space-y-4">
      <Titulo voltar>Nova vistoria</Titulo>
      <Campo rotulo="Contrato / imóvel">
        <Selecao value={contratoId} onChange={(e) => setContratoId(e.target.value)}>
          <option value="">Selecione…</option>
          {contratos?.map((c) => (
            <option key={c.contrato.id} value={c.contrato.id}>
              {c.contrato.numero} · {c.imovel ? formatarEndereco(c.imovel.endereco) : '?'}
            </option>
          ))}
        </Selecao>
      </Campo>

      <div>
        <span className="mb-1 block text-sm font-medium text-slate-700">Tipo</span>
        <div className="grid grid-cols-2 gap-2">
          {(['entrada', 'saida'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTipo(t)}
              className={`min-h-14 rounded-xl border-2 font-semibold ${tipo === t ? 'border-marca bg-marca text-white' : 'border-slate-300 bg-white'}`}>
              {t === 'entrada' ? '🔑 Entrada' : '🚪 Saída'}
            </button>
          ))}
        </div>
      </div>

      <Campo rotulo="Avaliador / vistoriador">
        <Selecao value={avaliador} onChange={(e) => setAvaliadorId(e.target.value)}>
          <option value="">Selecione…</option>
          {avaliadores?.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
        </Selecao>
      </Campo>
      {avaliadores?.length === 0 && <Aviso tipo="alerta">Nenhum avaliador cadastrado. <BotaoLink variante="fantasma" para="/cadastros/avaliadores/novo">Cadastrar avaliador</BotaoLink></Aviso>}

      {permissao && !permissao.permitido && <Aviso tipo="alerta">{permissao.motivo}</Aviso>}
      {tipo === 'saida' && permissao?.permitido && (
        <Aviso>A saída copia todos os ambientes e itens da entrada. Em cada item você verá as fotos e o estado da entrada ao lado.</Aviso>
      )}
      {erro && <Aviso tipo="erro">{erro}</Aviso>}

      <Botao className="w-full" disabled={!contratoId || !avaliador || !permissao?.permitido || criando} onClick={criar}>
        {criando ? 'Criando…' : 'Começar vistoria'}
      </Botao>
    </div>
  );
}
