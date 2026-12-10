/**
 * Tratamento de fotos no próprio aparelho:
 * 1) reduz o lado maior para até 1600px e salva em JPEG qualidade 0,8 (uma foto de 4 MB vira ~300 KB);
 * 2) gera uma miniatura pequena para listas rápidas;
 * 3) tenta obter a localização (GPS) sem travar o trabalho se o usuário negar.
 */

export interface ImagemProcessada {
  blob: Blob;
  largura: number;
  altura: number;
}

async function carregarImagem(arquivo: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    // "from-image" respeita a rotação gravada pela câmera (foto em pé continua em pé)
    return await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(arquivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function redimensionar(
  arquivo: Blob,
  ladoMaior = 1600,
  qualidade = 0.8,
  tipo: 'image/jpeg' | 'image/png' = 'image/jpeg',
): Promise<ImagemProcessada> {
  const img = await carregarImagem(arquivo);
  const w0 = img.width;
  const h0 = img.height;
  const escala = Math.min(1, ladoMaior / Math.max(w0, h0));
  const largura = Math.round(w0 * escala);
  const altura = Math.round(h0 * escala);
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d')!;
  if (tipo === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'; // JPEG não tem transparência: fundo branco
    ctx.fillRect(0, 0, largura, altura);
  }
  ctx.drawImage(img, 0, 0, largura, altura);
  if ('close' in img) img.close();
  const blob = await new Promise<Blob>((ok, erro) =>
    canvas.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível processar a imagem.'))), tipo, qualidade),
  );
  return { blob, largura, altura };
}

export const comprimirFoto = (arquivo: Blob) => redimensionar(arquivo, 1600, 0.8);
export const gerarMiniatura = (arquivo: Blob) => redimensionar(arquivo, 360, 0.7);

/** Logotipo e assinaturas viram PNG (mantém transparência). SVG também é convertido, pois o PDF não aceita SVG. */
export const prepararImagemPNG = (arquivo: Blob, ladoMaior = 800) => redimensionar(arquivo, ladoMaior, 1, 'image/png');

export interface Posicao {
  latitude: number;
  longitude: number;
  precisao: number;
}

let ultimaPosicao: { pos: Posicao; em: number } | null = null;

/** Pede a localização com limite de 6 segundos. Se negar ou falhar, devolve null e a foto é salva sem GPS. */
export function obterPosicao(): Promise<Posicao | null> {
  if (ultimaPosicao && Date.now() - ultimaPosicao.em < 60_000) return Promise.resolve(ultimaPosicao.pos);
  if (!('geolocation' in navigator)) return Promise.resolve(null);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = { latitude: p.coords.latitude, longitude: p.coords.longitude, precisao: p.coords.accuracy };
        ultimaPosicao = { pos, em: Date.now() };
        resolve(pos);
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60_000 },
    );
  });
}

export function formatarPosicao(lat?: number, lon?: number): string {
  if (lat === undefined || lon === undefined) return '';
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}
