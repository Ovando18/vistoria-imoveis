import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatarEndereco } from '../../core/modelos/tipos';
import { formatarData } from '../../core/validacao/datas';
import { ROTULO_STATUS_CONTRATO, type StatusContrato } from '../../core/vistoria/regras';
import { BotaoLink, Entrada, Selecao, Titulo } from '../componentes/base';
import { EtiquetaStatus } from '../componentes/EtiquetaStatus';
import { useContratos } from '../hooks/useContratos';

export function Painel() {
  const contratos = useContratos();
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<StatusContrato | ''>('');

  const lista = (contratos ?? []).filter((c) => {
    const texto = `${c.contrato.numero} ${c.locatario?.nome ?? ''} ${c.imovel ? formatarEndereco(c.imovel.endereco) : ''}`.toLowerCase();
    return texto.includes(busca.toLowerCase()) && (!filtro || c.status === filtro);
  });

  return (
    <>
      <Titulo acao={<BotaoLink para="/cadastros/contratos/novo">+ Contrato</BotaoLink>}>Vistorias</Titulo>
      <div className="mb-3 grid grid-cols-[1fr_auto] gap-2">
        <Entrada placeholder="Buscar endereço, inquilino ou contrato…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Selecao value={filtro} onChange={(e) => setFiltro(e.target.value as StatusContrato | '')} className="w-auto">
          <option value="">Todos</option>
          {Object.entries(ROTULO_STATUS_CONTRATO).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </Selecao>
      </div>

      {contratos && contratos.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-slate-600">
          <p className="mb-3">Nenhum contrato cadastrado ainda.</p>
          <p className="text-sm">Comece pelos <Link to="/cadastros" className="font-semibold text-marca underline">Cadastros</Link> ou crie <Link to="/configuracoes" className="font-semibold text-marca underline">dados de EXEMPLO</Link> em Ajustes.</p>
        </div>
      )}

      <div className="space-y-2">
        {lista.map((c) => (
          <Link key={c.contrato.id} to={`/contratos/${c.contrato.id}`} className="block rounded-2xl border border-slate-200 bg-white p-4 active:bg-slate-50">
            <div className="mb-1 flex items-start justify-between gap-2">
              <p className="font-semibold">{c.imovel ? formatarEndereco(c.imovel.endereco) : 'Imóvel não encontrado'}</p>
              <EtiquetaStatus status={c.status} />
            </div>
            <p className="text-sm text-slate-600">{c.locatario?.nome ?? '—'} · Contrato {c.contrato.numero}</p>
            <p className="text-xs text-slate-500">{formatarData(c.contrato.dataInicio)} a {formatarData(c.contrato.dataTermino)}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
