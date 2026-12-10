import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { adicionarItem } from '../../db/acoes';
import { calcularResumo } from '../../core/vistoria/regras';
import { BarraProgresso, Botao, Entrada, Titulo } from '../componentes/base';
import { CartaoItem } from '../componentes/CartaoItem';
import { progresso } from '../../core/vistoria/regras';

export function AmbienteVistoria() {
  const { id, ambienteId } = useParams();
  const navegar = useNavigate();
  const [editando, setEditando] = useState(false);
  const [novoItem, setNovoItem] = useState('');

  const dados = useLiveQuery(async () => {
    const vistoria = await db.vistorias.get(id!);
    const ambientes = await db.ambientes.where('vistoriaId').equals(id!).sortBy('ordem');
    const itens = await db.itens.where('ambienteId').equals(ambienteId!).sortBy('ordem');
    return { vistoria, ambientes, itens };
  }, [id, ambienteId]);

  if (!dados) return <p className="text-slate-500">Carregando…</p>;
  const { vistoria, ambientes, itens } = dados;
  if (!vistoria) return <p>Vistoria não encontrada.</p>;
  if (vistoria.situacao === 'concluida') return <Navigate to={`/vistorias/${id}/revisao`} replace />;
  const idx = ambientes.findIndex((a) => a.id === ambienteId);
  const ambiente = ambientes[idx];
  if (!ambiente) return <p>Ambiente não encontrado.</p>;
  const anterior = ambientes[idx - 1];
  const proximo = ambientes[idx + 1];
  const r = calcularResumo(itens);

  async function adicionar() {
    if (!novoItem.trim()) return;
    await adicionarItem(ambiente.id, novoItem.trim());
    setNovoItem('');
  }

  return (
    <div className="space-y-4">
      <Titulo voltar={`/vistorias/${id}`} acao={<Botao variante="fantasma" onClick={() => setEditando(!editando)}>{editando ? 'OK' : '✏️ Itens'}</Botao>}>
        {ambiente.nome}
      </Titulo>
      <div>
        <p className="mb-1 text-sm text-slate-600">{r.total - r.pendentes} de {r.total} itens · ambiente {idx + 1} de {ambientes.length}</p>
        <BarraProgresso valor={progresso(itens)} />
      </div>

      {itens.map((it) => <CartaoItem key={it.id} item={it} editando={editando} saida={vistoria.tipo === 'saida'} />)}

      {editando && (
        <div className="flex gap-2">
          <Entrada placeholder="Nome do novo item" value={novoItem} onChange={(e) => setNovoItem(e.target.value)} />
          <Botao onClick={adicionar}>Adicionar</Botao>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Botao variante="secundario" disabled={!anterior} onClick={() => anterior && navegar(`/vistorias/${id}/ambientes/${anterior.id}`, { replace: true })}>← {anterior?.nome ?? 'Anterior'}</Botao>
        {proximo ? (
          <Botao onClick={() => { navegar(`/vistorias/${id}/ambientes/${proximo.id}`, { replace: true }); window.scrollTo(0, 0); }}>{proximo.nome} →</Botao>
        ) : (
          <Botao variante="sucesso" onClick={() => navegar(`/vistorias/${id}/revisao`)}>Revisar →</Botao>
        )}
      </div>
    </div>
  );
}
