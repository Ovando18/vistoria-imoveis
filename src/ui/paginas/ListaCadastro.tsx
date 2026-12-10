import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { CADASTROS, type TabelaCadastro } from '../cadastros/definicoes';
import { BotaoLink, Entrada, Titulo } from '../componentes/base';
import { useRotulos } from '../hooks/useRotulos';

export function ListaCadastro() {
  const tabela = useParams().tipo as TabelaCadastro;
  const def = CADASTROS[tabela];
  const [busca, setBusca] = useState('');
  const registros = useLiveQuery(() => db.table(tabela).toArray(), [tabela]);
  const { rotulo } = useRotulos();
  if (!def) return <p>Cadastro não encontrado.</p>;

  const itens = (registros ?? [])
    .map((r) => ({ id: r.id as string, ...def.resumo(r, rotulo) }))
    .filter((r) => `${r.titulo} ${r.sub}`.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));

  return (
    <>
      <Titulo voltar="/cadastros" acao={<BotaoLink para={`/cadastros/${tabela}/novo`}>+ Novo</BotaoLink>}>{def.titulo}</Titulo>
      <Entrada placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} className="mb-3" />
      {registros && itens.length === 0 && <p className="py-8 text-center text-slate-500">Nenhum cadastro ainda.</p>}
      <div className="space-y-2">
        {itens.map((r) => (
          <Link key={r.id} to={tabela === 'contratos' ? `/contratos/${r.id}` : `/cadastros/${tabela}/${r.id}`} className="block rounded-2xl border border-slate-200 bg-white p-4 active:bg-slate-50">
            <p className="font-semibold">{r.titulo}</p>
            <p className="text-sm text-slate-500">{r.sub}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
