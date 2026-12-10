import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { registrarEnvio } from '../../db/acoes';
import type { Laudo } from '../../core/modelos/tipos';
import { formatarDataHora } from '../../core/validacao/datas';
import { nomeArquivoLaudo } from '../../pdf/gerarLaudo';
import { baixarArquivo, compartilharArquivo, podeCompartilharArquivo } from '../compartilhar';
import { Botao } from './base';

const ROTULO_CANAL = { download: 'Download', compartilhar: 'Compartilhado', email: 'E-mail' };

/** Botões de baixar e compartilhar o PDF, e histórico de envios. */
export function AcoesLaudo({ laudo, assunto, mostrarHistorico = true }: { laudo: Laudo; assunto: string; mostrarHistorico?: boolean }) {
  const envios = useLiveQuery(() => db.envios.where('laudoId').equals(laudo.id).toArray(), [laudo.id]);
  const [erro, setErro] = useState('');
  const nome = nomeArquivoLaudo(laudo.numero);

  async function baixar() {
    baixarArquivo(laudo.pdf, nome);
    await registrarEnvio(laudo.id, 'download');
  }

  async function compartilhar() {
    setErro('');
    try {
      const ok = await compartilharArquivo(laudo.pdf, nome, assunto, `${assunto}. Segue o laudo em anexo.`);
      if (ok) await registrarEnvio(laudo.id, 'compartilhar');
    } catch (e) {
      setErro(`Não foi possível compartilhar: ${(e as Error).message}`);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Botao className="flex-1" onClick={baixar}>⬇️ Baixar PDF</Botao>
        {podeCompartilharArquivo() && <Botao variante="secundario" className="flex-1" onClick={compartilhar}>📤 Compartilhar</Botao>}
      </div>
      {erro && <p className="text-sm text-red-600">{erro}</p>}
      {mostrarHistorico && envios && envios.length > 0 && (
        <ul className="text-xs text-slate-500">
          {[...envios].sort((a, b) => b.enviadoEm.localeCompare(a.enviadoEm)).map((e) => (
            <li key={e.id}>{ROTULO_CANAL[e.canal]} em {formatarDataHora(e.enviadoEm)}{e.destinatarios.length ? ` para ${e.destinatarios.join(', ')}` : ''}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
