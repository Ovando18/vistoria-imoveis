/**
 * Backup e restauração em um único arquivo .zip:
 *  - dados.json: todos os registros (textos)
 *  - arquivos/: fotos, logotipo, assinaturas e PDFs
 * No JSON, cada arquivo vira uma referência { "$arquivo": "arquivos/xxx.jpg", "tipo": "image/jpeg" }.
 */
import { db, TABELAS } from './banco';
import { novoId } from '../core/id';

const VERSAO_BACKUP = 1;
type Referencia = { $arquivo: string; tipo: string };

const extensao = (tipo: string) =>
  ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' } as Record<string, string>)[tipo] ?? 'bin';

export async function exportarBackup(): Promise<Blob> {
  const { default: JSZip } = await import('jszip'); // carregado só quando usado
  const zip = new JSZip();
  const dados: Record<string, unknown[]> = {};
  for (const nome of TABELAS) {
    const registros = await db.table(nome).toArray();
    dados[nome] = registros.map((r: Record<string, unknown>) => {
      const copia: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(r)) {
        if (v instanceof Blob) {
          const caminho = `arquivos/${novoId()}.${extensao(v.type)}`;
          zip.file(caminho, v);
          copia[k] = { $arquivo: caminho, tipo: v.type } satisfies Referencia;
        } else copia[k] = v;
      }
      return copia;
    });
  }
  zip.file('dados.json', JSON.stringify({ versao: VERSAO_BACKUP, geradoEm: new Date().toISOString(), dados }, null, 1));
  // Fotos JPEG já estão comprimidas: "STORE" (sem compactar de novo) é bem mais rápido
  return zip.generateAsync({ type: 'blob', compression: 'STORE' });
}

/** ATENÇÃO: substitui TODOS os dados do aparelho pelos do backup. */
export async function importarBackup(arquivo: Blob): Promise<void> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(arquivo);
  const json = zip.file('dados.json');
  if (!json) throw new Error('Arquivo inválido: não é um backup deste sistema.');
  const conteudo = JSON.parse(await json.async('string')) as { versao: number; dados: Record<string, Record<string, unknown>[]> };
  if (conteudo.versao !== VERSAO_BACKUP) throw new Error('Versão de backup não suportada.');

  // Primeiro lê tudo (fora da transação), depois grava tudo de uma vez
  const prontos: Record<string, Record<string, unknown>[]> = {};
  for (const nome of TABELAS) {
    prontos[nome] = [];
    for (const r of conteudo.dados[nome] ?? []) {
      const copia: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(r)) {
        if (v && typeof v === 'object' && '$arquivo' in v) {
          const ref = v as Referencia;
          const f = zip.file(ref.$arquivo);
          copia[k] = f ? new Blob([await f.async('arraybuffer')], { type: ref.tipo }) : undefined;
        } else copia[k] = v;
      }
      prontos[nome].push(copia);
    }
  }
  await db.transaction('rw', TABELAS.map((n) => db.table(n)), async () => {
    for (const nome of TABELAS) {
      await db.table(nome).clear();
      await db.table(nome).bulkAdd(prontos[nome]);
    }
  });
}
