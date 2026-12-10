import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { atualizarVistoria } from '../../db/acoes';
import { formatarEndereco, ROTULO_TIPO_VISTORIA } from '../../core/modelos/tipos';
import { formatarDataHora } from '../../core/validacao/datas';
import { hashCurto } from '../../core/laudo/laudo';
import { calcularResumo, listarPendencias, novasNaoConformidades } from '../../core/vistoria/regras';
import { finalizarVistoria } from '../../pdf/gerarLaudo';
import { Aviso, Botao, Caixa, Cartao, Titulo } from '../componentes/base';
import { Assinatura } from '../componentes/Assinatura';
import { AcoesLaudo } from '../componentes/AcoesLaudo';
import { ImagemBlob } from '../componentes/ImagemBlob';

export function RevisaoVistoria() {
  const { id } = useParams();
  const [gerando, setGerando] = useState('');
  const [erro, setErro] = useState('');

  const dados = useLiveQuery(async () => {
    const vistoria = await db.vistorias.get(id!);
    if (!vistoria) return null;
    const contrato = (await db.contratos.get(vistoria.contratoId))!;
    const imovel = await db.imoveis.get(contrato.imovelId);
    const locador = imovel ? await db.locadores.get(imovel.locadorId) : undefined;
    const locatario = await db.locatarios.get(contrato.locatarioId);
    const avaliador = await db.avaliadores.get(vistoria.avaliadorId);
    const ambientes = await db.ambientes.where('vistoriaId').equals(vistoria.id).toArray();
    const itens = await db.itens.where('vistoriaId').equals(vistoria.id).toArray();
    const itensEntrada = vistoria.vistoriaEntradaId ? await db.itens.where('vistoriaId').equals(vistoria.vistoriaEntradaId).toArray() : [];
    const laudo = await db.laudos.where('vistoriaId').equals(vistoria.id).first();
    return { vistoria, contrato, imovel, locador, locatario, avaliador, ambientes, itens, itensEntrada, laudo };
  }, [id]);

  if (dados === undefined) return <p className="text-slate-500">Carregando…</p>;
  if (dados === null) return <p>Vistoria não encontrada.</p>;
  const { vistoria, contrato, imovel, locador, locatario, avaliador, ambientes, itens, itensEntrada, laudo } = dados;
  const concluida = vistoria.situacao === 'concluida';
  const resumo = calcularResumo(itens);
  const pendencias = listarPendencias(ambientes, itens);
  const novas = vistoria.tipo === 'saida' ? novasNaoConformidades(itens, itensEntrada) : [];
  const nomeAmb = new Map(ambientes.map((a) => [a.id, a.nome]));
  const endereco = imovel ? formatarEndereco(imovel.endereco) : '';
  const assunto = `Laudo de Vistoria de ${ROTULO_TIPO_VISTORIA[vistoria.tipo]} – ${endereco}`;

  async function finalizar() {
    if (!confirm('Depois de finalizada, a vistoria não poderá mais ser alterada. Finalizar e gerar o laudo?')) return;
    setErro('');
    try {
      await finalizarVistoria(vistoria.id, setGerando);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setGerando('');
    }
  }

  return (
    <div className="space-y-4">
      <Titulo voltar={concluida ? `/contratos/${contrato.id}` : `/vistorias/${vistoria.id}`}>
        {concluida ? 'Laudo' : 'Revisão final'} · {ROTULO_TIPO_VISTORIA[vistoria.tipo]}
      </Titulo>

      {concluida && laudo && (
        <Cartao className="space-y-3 border-green-300">
          <div>
            <p className="text-lg font-bold text-green-800">Laudo {laudo.numero} emitido</p>
            <p className="text-sm text-slate-600">Em {formatarDataHora(laudo.geradoEm)} · Código de verificação {hashCurto(laudo.hashVerificacao)}</p>
          </div>
          <AcoesLaudo laudo={laudo} assunto={assunto} />
          <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            <p className="font-semibold">Destinatários sugeridos</p>
            <p>Locador: {locador?.email || '—'}</p>
            <p>Locatário: {locatario?.email || '—'}</p>
            <p className="mt-1 text-xs">O envio automático por e-mail entra na Fase 3. Por enquanto, use Compartilhar (celular) ou anexe o PDF baixado.</p>
          </div>
        </Cartao>
      )}

      <Cartao>
        <p className="mb-2 text-sm text-slate-600">{endereco} · Contrato {contrato.numero}</p>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div><p className="text-2xl font-bold">{resumo.total}</p><p className="text-xs text-slate-500">Itens</p></div>
          <div><p className="text-2xl font-bold text-green-700">{resumo.conformes}</p><p className="text-xs text-slate-500">Conformes</p></div>
          <div><p className="text-2xl font-bold text-red-700">{resumo.naoConformes}</p><p className="text-xs text-slate-500">Não conf.</p></div>
          <div><p className="text-2xl font-bold text-slate-500">{resumo.na}</p><p className="text-xs text-slate-500">N/A</p></div>
        </div>
        {vistoria.tipo === 'saida' && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="font-semibold">Não conformidades novas: {novas.length}</p>
            <ul className="list-disc pl-5 text-sm">
              {novas.map((i) => <li key={i.id}>{nomeAmb.get(i.ambienteId)} — {i.nome}{i.observacao ? `: ${i.observacao}` : ''}</li>)}
            </ul>
          </div>
        )}
      </Cartao>

      {!concluida && pendencias.length > 0 && (
        <Aviso tipo="alerta">
          <p className="mb-1 font-semibold">Faltam {pendencias.length} item(ns) sem status:</p>
          <ul className="space-y-0.5">
            {pendencias.slice(0, 15).map((p) => (
              <li key={p.itemId}>
                <Link className="underline" to={`/vistorias/${vistoria.id}/ambientes/${p.ambienteId}`}>{p.ambiente} — {p.item}</Link>
              </li>
            ))}
            {pendencias.length > 15 && <li>… e mais {pendencias.length - 15}.</li>}
          </ul>
        </Aviso>
      )}

      <Cartao className="space-y-4">
        <h2 className="text-lg font-bold">Assinaturas</h2>
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">Avaliador: {avaliador?.nome}</span>
          {avaliador?.assinatura ? (
            <ImagemBlob blob={avaliador.assinatura} alt="Assinatura do avaliador" className="h-24 w-full rounded-xl border border-slate-200 bg-white object-contain" />
          ) : (
            <p className="text-sm text-slate-500">Sem assinatura no cadastro do avaliador. <Link className="underline" to={`/cadastros/avaliadores/${avaliador?.id}`}>Adicionar</Link></p>
          )}
        </div>
        <Assinatura rotulo={`Locatário: ${locatario?.nome ?? ''} (opcional)`} valor={vistoria.assinaturaLocatario} desabilitado={concluida}
          aoMudar={(b) => atualizarVistoria(vistoria.id, { assinaturaLocatario: b })} />
        <Assinatura rotulo={`Locador: ${locador?.nome ?? ''} (opcional)`} valor={vistoria.assinaturaLocador} desabilitado={concluida}
          aoMudar={(b) => atualizarVistoria(vistoria.id, { assinaturaLocador: b })} />
      </Cartao>

      {!concluida && (
        <>
          <Caixa rotulo="Incluir anexo fotográfico (fotos grandes) no laudo" marcado={vistoria.incluirAnexoFotografico}
            aoMudar={(v) => atualizarVistoria(vistoria.id, { incluirAnexoFotografico: v })} />
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <Botao variante="sucesso" className="w-full text-lg" disabled={pendencias.length > 0 || !!gerando} onClick={finalizar}>
            {gerando || 'Finalizar vistoria e gerar laudo'}
          </Botao>
        </>
      )}
    </div>
  );
}
