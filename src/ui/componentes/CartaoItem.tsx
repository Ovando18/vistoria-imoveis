/**
 * Cartão de um item da vistoria: fotos, status (Conforme / Não conforme / N/A) e observação.
 * Na SAÍDA, mostra à esquerda o que foi registrado na ENTRADA (fotos, status e observação).
 */
import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { adicionarFoto, atualizarItem, excluirFoto, removerItem } from '../../db/acoes';
import { ROTULO_STATUS, type Item, type StatusItem } from '../../core/modelos/tipos';
import { AreaTexto, Etiqueta } from './base';
import { BotoesFoto, ListaFotos } from './Fotos';

const BOTOES: { valor: Exclude<StatusItem, null>; rotulo: string; ativo: string }[] = [
  { valor: 'conforme', rotulo: '✅ Conforme', ativo: 'bg-green-600 text-white border-green-600' },
  { valor: 'nao_conforme', rotulo: '❌ Não conforme', ativo: 'bg-red-600 text-white border-red-600' },
  { valor: 'na', rotulo: 'N/A', ativo: 'bg-slate-600 text-white border-slate-600' },
];

export function EtiquetaItem({ status }: { status: StatusItem }) {
  if (!status) return <Etiqueta cor="cinza">Pendente</Etiqueta>;
  return <Etiqueta cor={status === 'conforme' ? 'verde' : status === 'nao_conforme' ? 'vermelho' : 'cinza'}>{ROTULO_STATUS[status]}</Etiqueta>;
}

export function CartaoItem({ item, editando, saida }: { item: Item; editando: boolean; saida: boolean }) {
  const fotos = useLiveQuery(() => db.fotos.where('itemId').equals(item.id).sortBy('tiradaEm'), [item.id]) ?? [];
  const entrada = useLiveQuery(async () => {
    if (!item.itemEntradaId) return null;
    const it = await db.itens.get(item.itemEntradaId);
    const fs = await db.fotos.where('itemId').equals(item.itemEntradaId).sortBy('tiradaEm');
    return it ? { item: it, fotos: fs } : null;
  }, [item.itemEntradaId]);

  const [obs, setObs] = useState(item.observacao);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState('');
  const timer = useRef<number>(undefined);

  // Salvamento automático da observação: grava 600 ms depois que a pessoa para de digitar
  useEffect(() => {
    if (obs === item.observacao) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => atualizarItem(item.id, { observacao: obs }), 600);
    return () => window.clearTimeout(timer.current);
  }, [obs, item.id, item.observacao]);

  async function aoEscolherFotos(arquivos: File[], origem: 'camera' | 'galeria') {
    if (!arquivos.length) return;
    setProcessando(true);
    setErro('');
    try {
      for (const a of arquivos) await adicionarFoto(item.id, a, origem);
    } catch (e) {
      setErro(`Não foi possível salvar a foto: ${(e as Error).message}`);
    } finally {
      setProcessando(false);
    }
  }

  const blocoFotos = (
    <div className="space-y-2">
      <ListaFotos fotos={fotos} aoExcluir={(id) => excluirFoto(id)} vazio="Nenhuma foto ainda" />
      <BotoesFoto aoEscolher={aoEscolherFotos} ocupado={processando} />
      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </div>
  );

  return (
    <div id={`item-${item.id}`} className={`rounded-2xl border bg-white p-4 shadow-sm ${item.status ? 'border-slate-200' : 'border-amber-300'}`}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <h3 className="font-semibold">{item.nome}</h3>
        {editando ? (
          <button type="button" className="text-sm font-semibold text-red-700" onClick={() => confirm(`Remover o item "${item.nome}"?`) && removerItem(item.id)}>Remover</button>
        ) : (
          <EtiquetaItem status={item.status} />
        )}
      </div>

      {saida ? (
        <div className="mb-3 grid grid-cols-2 gap-3">
          <div className="min-w-0 rounded-xl bg-slate-50 p-2">
            <p className="mb-1 text-xs font-bold uppercase text-slate-500">Entrada</p>
            {entrada ? (
              <div className="space-y-1">
                <EtiquetaItem status={entrada.item.status} />
                {entrada.item.observacao && <p className="text-xs text-slate-700">“{entrada.item.observacao}”</p>}
                <ListaFotos fotos={entrada.fotos} vazio="Sem fotos na entrada" />
              </div>
            ) : (
              <p className="text-xs text-slate-500">Item incluído só na saída.</p>
            )}
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-xs font-bold uppercase text-slate-500">Saída</p>
            {blocoFotos}
          </div>
        </div>
      ) : (
        <div className="mb-3">{blocoFotos}</div>
      )}

      <div className="mb-3 grid grid-cols-[1fr_1fr_auto] gap-2">
        {BOTOES.map((b) => (
          <button key={b.valor} type="button"
            onClick={() => atualizarItem(item.id, { status: item.status === b.valor ? null : b.valor })}
            className={`min-h-14 rounded-xl border-2 px-3 text-sm font-bold transition ${item.status === b.valor ? b.ativo : 'border-slate-300 bg-white text-slate-700'}`}>
            {b.rotulo}
          </button>
        ))}
      </div>

      <AreaTexto placeholder={saida ? 'Observação (ex.: furo na parede próximo à porta)' : 'Observação (ex.: risco no piso já existente)'}
        value={obs} onChange={(e) => setObs(e.target.value)} onBlur={() => obs !== item.observacao && atualizarItem(item.id, { observacao: obs })} />
    </div>
  );
}
