/** Assinatura desenhada com o dedo (ou mouse), ou enviada como imagem. Salva como PNG. */
import { useEffect, useRef, useState } from 'react';
import SignaturePad from 'signature_pad';
import { Botao } from './base';
import { ImagemBlob } from './ImagemBlob';
import { prepararImagemPNG } from '../../core/fotos/fotos';

export function Assinatura({ valor, aoMudar, rotulo, desabilitado }: { valor?: Blob; aoMudar: (b?: Blob) => void; rotulo: string; desabilitado?: boolean }) {
  const [desenhando, setDesenhando] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<SignaturePad | null>(null);

  useEffect(() => {
    if (!desenhando || !canvasRef.current) return;
    const canvas = canvasRef.current;
    // Ajusta à densidade de pixels da tela, para o traço não ficar borrado
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    canvas.getContext('2d')!.scale(ratio, ratio);
    padRef.current = new SignaturePad(canvas, { penColor: '#0f172a', minWidth: 0.8, maxWidth: 2.5 });
    return () => padRef.current?.off();
  }, [desenhando]);

  async function salvarDesenho() {
    const pad = padRef.current;
    if (!pad || pad.isEmpty()) return setDesenhando(false);
    const blob = await new Promise<Blob | null>((ok) => canvasRef.current!.toBlob(ok, 'image/png'));
    if (blob) aoMudar(blob);
    setDesenhando(false);
  }

  async function enviarImagem(arquivo?: File) {
    if (!arquivo) return;
    aoMudar((await prepararImagemPNG(arquivo, 600)).blob);
  }

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-slate-700">{rotulo}</span>
      {desenhando ? (
        <div className="space-y-2">
          <canvas ref={canvasRef} className="h-40 w-full touch-none rounded-xl border-2 border-dashed border-slate-400 bg-white" />
          <div className="flex gap-2">
            <Botao variante="secundario" className="flex-1" onClick={() => padRef.current?.clear()}>Limpar</Botao>
            <Botao variante="secundario" className="flex-1" onClick={() => setDesenhando(false)}>Cancelar</Botao>
            <Botao className="flex-1" onClick={salvarDesenho}>Salvar</Botao>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {valor ? (
            <ImagemBlob blob={valor} alt={rotulo} className="h-28 w-full rounded-xl border border-slate-200 bg-white object-contain" />
          ) : (
            <div className="flex h-20 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500">Sem assinatura</div>
          )}
          {!desabilitado && (
            <div className="flex flex-wrap gap-2">
              <Botao variante="secundario" className="flex-1 text-sm whitespace-nowrap" onClick={() => setDesenhando(true)}>✍️ Desenhar</Botao>
              <label className="flex min-h-12 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-marca">
                📎 Enviar imagem
                <input type="file" accept="image/*" className="hidden" onChange={(e) => enviarImagem(e.target.files?.[0])} />
              </label>
              {valor && <Botao variante="perigo" className="text-sm" onClick={() => aoMudar(undefined)}>Remover</Botao>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
