import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { formatarEndereco, ROTULO_TIPO_IMOVEL, ROTULO_TIPO_VISTORIA } from '../../core/modelos/tipos';
import { formatarData, formatarDataHora } from '../../core/validacao/datas';
import { podeIniciarEntrada, podeIniciarSaida, progresso, statusDoContrato } from '../../core/vistoria/regras';
import { BarraProgresso, BotaoLink, Cartao, Etiqueta, Titulo } from '../componentes/base';
import { EtiquetaStatus } from '../componentes/EtiquetaStatus';

export function DetalheContrato() {
  const { id } = useParams();
  const dados = useLiveQuery(async () => {
    const contrato = await db.contratos.get(id!);
    if (!contrato) return null;
    const imovel = await db.imoveis.get(contrato.imovelId);
    const locador = imovel ? await db.locadores.get(imovel.locadorId) : undefined;
    const locatario = await db.locatarios.get(contrato.locatarioId);
    const vistorias = await db.vistorias.where('contratoId').equals(contrato.id).toArray();
    const detalhes = await Promise.all(vistorias.map(async (v) => ({
      vistoria: v,
      progresso: progresso(await db.itens.where('vistoriaId').equals(v.id).toArray()),
      laudo: await db.laudos.where('vistoriaId').equals(v.id).first(),
    })));
    return { contrato, imovel, locador, locatario, vistorias, detalhes };
  }, [id]);

  if (dados === undefined) return <p className="text-slate-500">Carregando…</p>;
  if (dados === null) return <p>Contrato não encontrado.</p>;
  const { contrato, imovel, locador, locatario, vistorias, detalhes } = dados;
  const entrada = podeIniciarEntrada(vistorias);
  const saida = podeIniciarSaida(vistorias);
  const ordenadas = [...detalhes].sort((a) => (a.vistoria.tipo === 'entrada' ? -1 : 1));

  return (
    <div className="space-y-4">
      <Titulo voltar="/" acao={<BotaoLink variante="fantasma" para={`/cadastros/contratos/${contrato.id}`}>Editar</BotaoLink>}>Contrato {contrato.numero}</Titulo>

      <Cartao>
        <div className="mb-2"><EtiquetaStatus status={statusDoContrato(vistorias)} /></div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-slate-500">Imóvel</dt><dd>{imovel ? `${ROTULO_TIPO_IMOVEL[imovel.tipo]} · ${formatarEndereco(imovel.endereco)}` : '—'}</dd>
          <dt className="text-slate-500">Locador</dt><dd>{locador?.nome ?? '—'}</dd>
          <dt className="text-slate-500">Locatário</dt><dd>{locatario?.nome ?? '—'}</dd>
          <dt className="text-slate-500">Vigência</dt><dd>{formatarData(contrato.dataInicio)} a {formatarData(contrato.dataTermino)}</dd>
        </dl>
      </Cartao>

      <h2 className="text-lg font-bold">Vistorias</h2>
      {ordenadas.map(({ vistoria: v, progresso: p, laudo }) => (
        <Link key={v.id} to={v.situacao === 'concluida' ? `/vistorias/${v.id}/revisao` : `/vistorias/${v.id}`} className="block rounded-2xl border border-slate-200 bg-white p-4 active:bg-slate-50">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold">Vistoria de {ROTULO_TIPO_VISTORIA[v.tipo]}</span>
            {v.situacao === 'concluida' ? <Etiqueta cor="verde">Concluída</Etiqueta> : <Etiqueta cor="amarelo">Em andamento · {p}%</Etiqueta>}
          </div>
          {v.situacao !== 'concluida' && <BarraProgresso valor={p} />}
          <p className="mt-2 text-xs text-slate-500">
            Iniciada em {formatarDataHora(v.iniciadaEm)}
            {v.finalizadaEm && <> · Finalizada em {formatarDataHora(v.finalizadaEm)}</>}
            {laudo && <> · Laudo {laudo.numero}</>}
          </p>
        </Link>
      ))}

      <div className="grid gap-2">
        {entrada.permitido && <BotaoLink para={`/vistorias/nova?contrato=${contrato.id}&tipo=entrada`}>Iniciar vistoria de entrada</BotaoLink>}
        {saida.permitido && <BotaoLink para={`/vistorias/nova?contrato=${contrato.id}&tipo=saida`}>Iniciar vistoria de saída</BotaoLink>}
        {!entrada.permitido && !saida.permitido && !vistorias.some((v) => v.tipo === 'saida') && (
          <p className="text-center text-sm text-slate-500">{saida.motivo}</p>
        )}
      </div>
    </div>
  );
}
