import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { formatarEndereco, ROTULO_TIPO_VISTORIA } from '../../core/modelos/tipos';
import { formatarDataHora } from '../../core/validacao/datas';
import { Entrada, Etiqueta, Titulo } from '../componentes/base';
import { AcoesLaudo } from '../componentes/AcoesLaudo';

export function Historico() {
  const [busca, setBusca] = useState('');
  const laudos = useLiveQuery(async () => {
    const lista = await db.laudos.toArray();
    return Promise.all(lista.map(async (laudo) => {
      const vistoria = await db.vistorias.get(laudo.vistoriaId);
      const contrato = vistoria ? await db.contratos.get(vistoria.contratoId) : undefined;
      const imovel = contrato ? await db.imoveis.get(contrato.imovelId) : undefined;
      const locatario = contrato ? await db.locatarios.get(contrato.locatarioId) : undefined;
      return { laudo, vistoria, contrato, endereco: imovel ? formatarEndereco(imovel.endereco) : '', locatario: locatario?.nome ?? '' };
    })).then((l) => l.sort((a, b) => b.laudo.geradoEm.localeCompare(a.laudo.geradoEm)));
  });

  const filtrados = (laudos ?? []).filter((l) => `${l.laudo.numero} ${l.endereco} ${l.locatario}`.toLowerCase().includes(busca.toLowerCase()));

  return (
    <>
      <Titulo>Laudos emitidos</Titulo>
      <Entrada placeholder="Buscar nº, endereço ou inquilino…" value={busca} onChange={(e) => setBusca(e.target.value)} className="mb-3" />
      {laudos?.length === 0 && <p className="py-8 text-center text-slate-500">Nenhum laudo emitido ainda.</p>}
      <div className="space-y-3">
        {filtrados.map(({ laudo, vistoria, endereco, locatario }) => (
          <div key={laudo.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <Link to={`/vistorias/${laudo.vistoriaId}/revisao`} className="block">
              <div className="flex items-center justify-between">
                <span className="font-bold">{laudo.numero}</span>
                {vistoria && <Etiqueta cor={vistoria.tipo === 'entrada' ? 'azul' : 'verde'}>{ROTULO_TIPO_VISTORIA[vistoria.tipo]}</Etiqueta>}
              </div>
              <p className="text-sm text-slate-600">{endereco}</p>
              <p className="text-xs text-slate-500">{locatario} · {formatarDataHora(laudo.geradoEm)}</p>
            </Link>
            <AcoesLaudo laudo={laudo} assunto={`Laudo de Vistoria de ${vistoria ? ROTULO_TIPO_VISTORIA[vistoria.tipo] : ''} – ${endereco}`} mostrarHistorico={false} />
          </div>
        ))}
      </div>
    </>
  );
}
