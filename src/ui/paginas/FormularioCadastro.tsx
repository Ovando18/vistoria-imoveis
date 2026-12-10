import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { carimbo, verificarUso } from '../../db/acoes';
import { novoId } from '../../core/id';
import { agoraISO } from '../../core/validacao/datas';
import { CADASTROS, type TabelaCadastro } from '../cadastros/definicoes';
import { Botao, Titulo } from '../componentes/base';
import { FormularioGenerico } from '../componentes/FormularioGenerico';

export function FormularioCadastro() {
  const { tipo, id } = useParams();
  const tabela = tipo as TabelaCadastro;
  const def = CADASTROS[tabela];
  const navegar = useNavigate();
  const novo = id === 'novo';
  // useLiveQuery devolve undefined enquanto carrega; usamos null para "não encontrado"
  const registro = useLiveQuery(async () => (novo ? def.novo() : (await db.table(tabela).get(id!)) ?? null), [tabela, id]);

  if (!def) return <p>Cadastro não encontrado.</p>;
  if (registro === undefined) return <p className="text-slate-500">Carregando…</p>;
  if (registro === null) return <p>Registro não encontrado.</p>;

  async function salvar(dados: Record<string, unknown>) {
    if (novo) await db.table(tabela).add({ ...dados, id: novoId(), ...carimbo() });
    else await db.table(tabela).put({ ...dados, atualizadoEm: agoraISO() });
    navegar(`/cadastros/${tabela}`, { replace: true });
  }

  async function excluir() {
    const emUso = await verificarUso(tabela, id!);
    if (emUso) return alert(`Não é possível excluir. ${emUso}`);
    if (!confirm(`Excluir este ${def.singular.toLowerCase()}?`)) return;
    await db.table(tabela).delete(id!);
    navegar(`/cadastros/${tabela}`, { replace: true });
  }

  return (
    <>
      <Titulo voltar={`/cadastros/${tabela}`}>{novo ? `Novo ${def.singular.toLowerCase()}` : `Editar ${def.singular.toLowerCase()}`}</Titulo>
      <FormularioGenerico key={id} def={def} inicial={registro as Record<string, unknown>} aoSalvar={salvar} />
      {!novo && <Botao variante="perigo" className="mt-3 w-full" onClick={excluir}>Excluir</Botao>}
    </>
  );
}
