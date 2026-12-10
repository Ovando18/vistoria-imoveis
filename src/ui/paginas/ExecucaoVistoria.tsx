import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { adicionarAmbiente, duplicarAmbiente, excluirVistoria, moverAmbiente, removerAmbiente, renomearAmbiente } from '../../db/acoes';
import { formatarEndereco, ROTULO_TIPO_VISTORIA, type TipoAmbiente } from '../../core/modelos/tipos';
import { ROTULO_TIPO_AMBIENTE } from '../../core/checklist/modelos';
import { calcularResumo, progresso } from '../../core/vistoria/regras';
import { BarraProgresso, Botao, BotaoLink, Cartao, Entrada, Selecao, Titulo } from '../componentes/base';

export function ExecucaoVistoria() {
  const { id } = useParams();
  const navegar = useNavigate();
  const [editando, setEditando] = useState(false);
  const [novoNome, setNovoNome] = useState('');
  const [novoTipo, setNovoTipo] = useState<TipoAmbiente>('quarto');

  const dados = useLiveQuery(async () => {
    const vistoria = await db.vistorias.get(id!);
    if (!vistoria) return null;
    const contrato = await db.contratos.get(vistoria.contratoId);
    const imovel = contrato ? await db.imoveis.get(contrato.imovelId) : undefined;
    const ambientes = await db.ambientes.where('vistoriaId').equals(vistoria.id).sortBy('ordem');
    const itens = await db.itens.where('vistoriaId').equals(vistoria.id).toArray();
    const fotos = await db.fotos.where('vistoriaId').equals(vistoria.id).count();
    return { vistoria, contrato, imovel, ambientes, itens, fotos };
  }, [id]);

  if (dados === undefined) return <p className="text-slate-500">Carregando…</p>;
  if (dados === null) return <p>Vistoria não encontrada.</p>;
  const { vistoria, contrato, imovel, ambientes, itens, fotos } = dados;
  if (vistoria.situacao === 'concluida') return <Navigate to={`/vistorias/${id}/revisao`} replace />;

  const resumo = calcularResumo(itens);
  const pct = progresso(itens);

  async function adicionar() {
    const nome = novoNome.trim() || ROTULO_TIPO_AMBIENTE[novoTipo];
    await adicionarAmbiente(vistoria.id, nome, novoTipo);
    setNovoNome('');
  }

  async function renomear(ambId: string, atual: string) {
    const nome = prompt('Novo nome do ambiente:', atual);
    if (nome?.trim()) await renomearAmbiente(ambId, nome.trim());
  }

  async function excluir() {
    if (!confirm('Excluir esta vistoria em andamento? Todas as fotos e anotações dela serão apagadas.')) return;
    await excluirVistoria(vistoria.id);
    navegar(`/contratos/${vistoria.contratoId}`, { replace: true });
  }

  return (
    <div className="space-y-4">
      <Titulo voltar={`/contratos/${vistoria.contratoId}`}>Vistoria de {ROTULO_TIPO_VISTORIA[vistoria.tipo]}</Titulo>

      <Cartao>
        <p className="text-sm text-slate-600">{imovel ? formatarEndereco(imovel.endereco) : ''} · Contrato {contrato?.numero}</p>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="font-semibold">{resumo.total - resumo.pendentes} de {resumo.total} itens avaliados</span>
          <span className="text-slate-500">{fotos} fotos</span>
        </div>
        <div className="mt-2"><BarraProgresso valor={pct} /></div>
        <p className="mt-2 text-xs text-slate-500">✅ {resumo.conformes} · ❌ {resumo.naoConformes} · N/A {resumo.na} · Salvo automaticamente</p>
      </Cartao>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Ambientes</h2>
        <Botao variante="fantasma" onClick={() => setEditando(!editando)}>{editando ? 'Concluir edição' : '✏️ Editar ambientes'}</Botao>
      </div>

      <div className="space-y-2">
        {ambientes.map((a, i) => {
          const doAmb = itens.filter((it) => it.ambienteId === a.id);
          const r = calcularResumo(doAmb);
          const completo = r.pendentes === 0 && r.total > 0;
          return (
            <div key={a.id} className="rounded-2xl border border-slate-200 bg-white">
              <Link to={`/vistorias/${vistoria.id}/ambientes/${a.id}`} className="flex min-h-16 items-center gap-3 p-4 active:bg-slate-50">
                <span className="text-xl">{completo ? '✅' : r.pendentes < r.total ? '🟡' : '⚪'}</span>
                <span className="flex-1 font-semibold">{a.nome}</span>
                <span className="text-sm text-slate-500">{r.total - r.pendentes}/{r.total}</span>
                {r.naoConformes > 0 && <span className="text-xs font-semibold text-red-700">{r.naoConformes} ❌</span>}
              </Link>
              {editando && (
                <div className="flex flex-wrap gap-1 border-t border-slate-100 p-2 text-sm">
                  <Botao variante="fantasma" className="min-h-10 px-2" disabled={i === 0} onClick={() => moverAmbiente(a.id, -1)}>↑</Botao>
                  <Botao variante="fantasma" className="min-h-10 px-2" disabled={i === ambientes.length - 1} onClick={() => moverAmbiente(a.id, 1)}>↓</Botao>
                  <Botao variante="fantasma" className="min-h-10 px-2" onClick={() => renomear(a.id, a.nome)}>Renomear</Botao>
                  <Botao variante="fantasma" className="min-h-10 px-2" onClick={() => duplicarAmbiente(a.id)}>Duplicar</Botao>
                  <Botao variante="fantasma" className="min-h-10 px-2 text-red-700" onClick={() => confirm(`Remover "${a.nome}" com todos os itens e fotos?`) && removerAmbiente(a.id)}>Remover</Botao>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editando && (
        <Cartao className="space-y-2">
          <p className="font-semibold">Adicionar ambiente</p>
          <Selecao value={novoTipo} onChange={(e) => setNovoTipo(e.target.value as TipoAmbiente)}>
            {Object.entries(ROTULO_TIPO_AMBIENTE).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
          </Selecao>
          <Entrada placeholder={`Nome (padrão: ${ROTULO_TIPO_AMBIENTE[novoTipo]})`} value={novoNome} onChange={(e) => setNovoNome(e.target.value)} />
          <Botao className="w-full" onClick={adicionar}>Adicionar</Botao>
        </Cartao>
      )}

      <BotaoLink para={`/vistorias/${vistoria.id}/revisao`} variante={pct === 100 ? 'sucesso' : 'primario'}>Revisar e finalizar →</BotaoLink>
      <Botao variante="perigo" className="w-full" onClick={excluir}>Excluir vistoria</Botao>
    </div>
  );
}
