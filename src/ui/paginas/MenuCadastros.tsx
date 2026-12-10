import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { CADASTROS, type TabelaCadastro } from '../cadastros/definicoes';
import { Titulo } from '../componentes/base';

const ORDEM: { tabela: TabelaCadastro; icone: string }[] = [
  { tabela: 'contratos', icone: '📑' },
  { tabela: 'imoveis', icone: '🏢' },
  { tabela: 'locadores', icone: '🔑' },
  { tabela: 'locatarios', icone: '🧑' },
  { tabela: 'avaliadores', icone: '📋' },
];

export function MenuCadastros() {
  const contagens = useLiveQuery(async () => Object.fromEntries(await Promise.all(ORDEM.map(async (o) => [o.tabela, await db.table(o.tabela).count()]))));
  return (
    <>
      <Titulo>Cadastros</Titulo>
      <div className="space-y-2">
        {ORDEM.map(({ tabela, icone }) => (
          <Link key={tabela} to={`/cadastros/${tabela}`} className="flex min-h-16 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 active:bg-slate-50">
            <span className="text-2xl">{icone}</span>
            <span className="flex-1 font-semibold">{CADASTROS[tabela].titulo}</span>
            <span className="rounded-full bg-slate-100 px-2.5 text-sm text-slate-600">{contagens?.[tabela] ?? '…'}</span>
          </Link>
        ))}
        <Link to="/configuracoes" className="flex min-h-16 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 active:bg-slate-50">
          <span className="text-2xl">🏛️</span>
          <span className="flex-1 font-semibold">Imobiliária (em Ajustes)</span>
        </Link>
      </div>
      <p className="mt-4 text-sm text-slate-500">Ordem sugerida para começar: imobiliária → avaliador → locador → imóvel → locatário → contrato.</p>
    </>
  );
}
