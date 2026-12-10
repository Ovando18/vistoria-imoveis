/** Galeria de fotos de um item: tirar pela câmera, enviar da galeria, ampliar e excluir. */
import { useState } from 'react';
import { formatarDataHora } from '../../core/validacao/datas';
import { formatarPosicao } from '../../core/fotos/fotos';
import type { Foto } from '../../core/modelos/tipos';
import { ImagemBlob } from './ImagemBlob';

export function Miniatura({ foto, aoAbrir }: { foto: Foto; aoAbrir: () => void }) {
  return (
    <button type="button" onClick={aoAbrir} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-200">
      <ImagemBlob blob={foto.miniatura} alt="Foto do item" className="h-full w-full object-cover" />
      <span className="absolute inset-x-0 bottom-0 bg-black/60 px-1 py-0.5 text-[10px] leading-tight text-white">
        {formatarDataHora(foto.tiradaEm)}
        {foto.latitude !== undefined && <> · 📍</>}
      </span>
    </button>
  );
}

export function VisualizadorFoto({ foto, aoFechar, aoExcluir }: { foto: Foto; aoFechar: () => void; aoExcluir?: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95" onClick={aoFechar}>
      <div className="flex-1 overflow-auto p-2">
        <ImagemBlob blob={foto.imagem} alt="Foto ampliada" className="mx-auto max-h-full max-w-full object-contain" />
      </div>
      <div className="space-y-2 p-4 text-sm text-white" onClick={(e) => e.stopPropagation()}>
        <p>📅 {formatarDataHora(foto.tiradaEm)} · {foto.origem === 'camera' ? 'Câmera' : 'Galeria'}</p>
        {foto.latitude !== undefined && <p>📍 {formatarPosicao(foto.latitude, foto.longitude)} (±{Math.round(foto.precisao ?? 0)} m)</p>}
        <div className="flex gap-2">
          {aoExcluir && (
            <button type="button" className="min-h-12 flex-1 rounded-xl bg-red-600 font-semibold" onClick={aoExcluir}>Excluir foto</button>
          )}
          <button type="button" className="min-h-12 flex-1 rounded-xl bg-white font-semibold text-slate-900" onClick={aoFechar}>Fechar</button>
        </div>
      </div>
    </div>
  );
}

export function ListaFotos({ fotos, aoExcluir, vazio = 'Sem fotos' }: { fotos: Foto[]; aoExcluir?: (id: string) => void; vazio?: string }) {
  const [aberta, setAberta] = useState<Foto | null>(null);
  return (
    <>
      {fotos.length === 0 ? (
        <p className="text-xs text-slate-400">{vazio}</p>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {fotos.map((f) => <Miniatura key={f.id} foto={f} aoAbrir={() => setAberta(f)} />)}
        </div>
      )}
      {aberta && (
        <VisualizadorFoto
          foto={aberta}
          aoFechar={() => setAberta(null)}
          aoExcluir={aoExcluir ? () => { if (confirm('Excluir esta foto?')) { aoExcluir(aberta.id); setAberta(null); } } : undefined}
        />
      )}
    </>
  );
}

/** Dois botões: câmera (abre direto a câmera no celular) e galeria (permite escolher várias). */
export function BotoesFoto({ aoEscolher, ocupado }: { aoEscolher: (arquivos: File[], origem: 'camera' | 'galeria') => void; ocupado?: boolean }) {
  const classe = 'flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-marca active:bg-slate-100';
  return (
    <div className="flex gap-2">
      <label className={classe}>
        📷 {ocupado ? 'Processando…' : 'Câmera'}
        <input type="file" accept="image/*" capture="environment" className="hidden" disabled={ocupado}
          onChange={(e) => { aoEscolher(Array.from(e.target.files ?? []), 'camera'); e.target.value = ''; }} />
      </label>
      <label className={classe}>
        🖼️ Galeria
        <input type="file" accept="image/*" multiple className="hidden" disabled={ocupado}
          onChange={(e) => { aoEscolher(Array.from(e.target.files ?? []), 'galeria'); e.target.value = ''; }} />
      </label>
    </div>
  );
}
