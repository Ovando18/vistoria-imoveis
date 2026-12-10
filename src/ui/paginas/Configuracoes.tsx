import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, ID_IMOBILIARIA } from '../../db/banco';
import { carimbo } from '../../db/acoes';
import { exportarBackup, importarBackup } from '../../db/backup';
import { carregarExemplo } from '../../db/exemplo';
import { agoraISO } from '../../core/validacao/datas';
import { CADASTRO_IMOBILIARIA } from '../cadastros/definicoes';
import { Aviso, Botao, Cartao, Titulo } from '../componentes/base';
import { FormularioGenerico } from '../componentes/FormularioGenerico';
import { baixarArquivo } from '../compartilhar';

export function Configuracoes() {
  const imob = useLiveQuery(async () => (await db.imobiliaria.get(ID_IMOBILIARIA)) ?? null);
  const [mensagem, setMensagem] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function salvarImobiliaria(dados: Record<string, unknown>) {
    await db.imobiliaria.put({ ...(imob ?? carimbo()), ...dados, id: ID_IMOBILIARIA, atualizadoEm: agoraISO() } as never);
    setMensagem({ tipo: 'sucesso', texto: 'Dados da imobiliária salvos.' });
  }

  async function fazerBackup() {
    setOcupado(true);
    try {
      const blob = await exportarBackup();
      const data = new Date().toISOString().slice(0, 10);
      baixarArquivo(blob, `backup-vistorias-${data}.zip`);
      setMensagem({ tipo: 'sucesso', texto: 'Backup gerado. Guarde o arquivo em local seguro (ele contém dados pessoais).' });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: `Erro ao gerar backup: ${(e as Error).message}` });
    } finally { setOcupado(false); }
  }

  async function restaurar(arquivo?: File) {
    if (!arquivo) return;
    if (!confirm('Restaurar este backup vai SUBSTITUIR todos os dados deste aparelho. Continuar?')) return;
    setOcupado(true);
    try {
      await importarBackup(arquivo);
      setMensagem({ tipo: 'sucesso', texto: 'Backup restaurado com sucesso.' });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: `Não foi possível restaurar: ${(e as Error).message}` });
    } finally { setOcupado(false); }
  }

  async function exemplo() {
    await carregarExemplo();
    setMensagem({ tipo: 'sucesso', texto: 'Dados de EXEMPLO criados. Veja o contrato EXEMPLO-001 no Início.' });
  }

  if (imob === undefined) return <p className="text-slate-500">Carregando…</p>;

  return (
    <div className="space-y-6">
      <Titulo>Ajustes</Titulo>
      {mensagem && <Aviso tipo={mensagem.tipo}>{mensagem.texto}</Aviso>}

      <Cartao>
        <h2 className="mb-3 text-lg font-bold">Imobiliária</h2>
        <FormularioGenerico key={imob?.atualizadoEm ?? 'nova'} def={CADASTRO_IMOBILIARIA} inicial={(imob ?? CADASTRO_IMOBILIARIA.novo()) as Record<string, unknown>} aoSalvar={salvarImobiliaria} />
      </Cartao>

      <Cartao>
        <h2 className="mb-1 text-lg font-bold">Backup e restauração</h2>
        <p className="mb-3 text-sm text-slate-600">
          Nesta fase os dados ficam <b>somente neste aparelho</b>. Faça backup com frequência: se o navegador for limpo ou o aparelho for trocado, os dados se perdem.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Botao className="flex-1" onClick={fazerBackup} disabled={ocupado}>⬇️ Exportar backup (.zip)</Botao>
          <label className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 font-semibold text-marca">
            ⬆️ Restaurar backup
            <input type="file" accept=".zip,application/zip" className="hidden" disabled={ocupado} onChange={(e) => { restaurar(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
      </Cartao>

      <Cartao>
        <h2 className="mb-1 text-lg font-bold">Dados de exemplo</h2>
        <p className="mb-3 text-sm text-slate-600">Cria um contrato completo marcado como EXEMPLO, para testar sem digitar tudo.</p>
        <Botao variante="secundario" className="w-full" onClick={exemplo}>Criar dados de EXEMPLO</Botao>
      </Cartao>

      <Cartao>
        <h2 className="mb-1 text-lg font-bold">Privacidade (LGPD)</h2>
        <div className="space-y-2 text-sm text-slate-600">
          <p>Este sistema trata dados pessoais (nome, CPF, RG, contato, assinaturas e fotos do imóvel) com a finalidade exclusiva de registrar o estado do imóvel nas vistorias de entrada e saída do contrato de locação.</p>
          <p>Nesta versão, todos os dados ficam guardados apenas neste aparelho, sem envio a servidores. A localização (GPS) só é registrada nas fotos se você permitir.</p>
          <p>Compartilhe laudos e backups somente com as partes do contrato. Para excluir dados, apague os cadastros ou limpe os dados do site no navegador.</p>
        </div>
      </Cartao>
    </div>
  );
}
