/** Download e compartilhamento de arquivos (Web Share API: WhatsApp, e-mail etc. no celular). */

export function baixarArquivo(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function podeCompartilharArquivo(): boolean {
  try {
    const teste = new File([new Blob(['x'], { type: 'application/pdf' })], 'teste.pdf', { type: 'application/pdf' });
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [teste] });
  } catch {
    return false;
  }
}

/** Devolve true se o usuário compartilhou; false se cancelou. */
export async function compartilharArquivo(blob: Blob, nome: string, titulo: string, texto: string): Promise<boolean> {
  const arquivo = new File([blob], nome, { type: blob.type || 'application/pdf' });
  try {
    await navigator.share({ files: [arquivo], title: titulo, text: texto });
    return true;
  } catch (e) {
    if ((e as Error).name === 'AbortError') return false;
    throw e;
  }
}
