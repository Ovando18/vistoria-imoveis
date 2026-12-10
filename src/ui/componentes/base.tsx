/** Componentes visuais básicos: botões grandes, cartões, campos e avisos. */
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { Link, useNavigate } from 'react-router-dom';

type Variante = 'primario' | 'secundario' | 'perigo' | 'fantasma' | 'sucesso';
const VARIANTES: Record<Variante, string> = {
  primario: 'bg-marca text-white active:bg-marca-claro disabled:bg-slate-400',
  secundario: 'bg-white text-marca border border-slate-300 active:bg-slate-100 disabled:text-slate-400',
  perigo: 'bg-white text-red-700 border border-red-300 active:bg-red-50',
  fantasma: 'text-marca active:bg-slate-100',
  sucesso: 'bg-green-600 text-white active:bg-green-700 disabled:bg-slate-400',
};

export function Botao({ variante = 'primario', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl px-4 py-2 font-semibold transition disabled:cursor-not-allowed ${VARIANTES[variante]} ${className}`}
      {...props}
    />
  );
}

export function BotaoLink({ para, variante = 'primario', className = '', children }: { para: string; variante?: Variante; className?: string; children: ReactNode }) {
  return (
    <Link to={para} className={`flex min-h-12 items-center justify-center rounded-xl px-4 py-2 font-semibold ${VARIANTES[variante]} ${className}`}>
      {children}
    </Link>
  );
}

export function Cartao({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

export function Titulo({ children, voltar, acao }: { children: ReactNode; voltar?: string | true; acao?: ReactNode }) {
  const navegar = useNavigate();
  return (
    <div className="mb-4 flex items-center gap-2">
      {voltar && (
        <button
          type="button"
          aria-label="Voltar"
          onClick={() => (voltar === true ? navegar(-1) : navegar(voltar))}
          className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-2xl text-marca active:bg-slate-200"
        >
          ‹
        </button>
      )}
      <h1 className="flex-1 text-xl font-bold text-marca">{children}</h1>
      {acao}
    </div>
  );
}

export function Campo({ rotulo, erro, children, dica }: { rotulo: string; erro?: string; dica?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{rotulo}</span>
      {children}
      {dica && !erro && <span className="mt-1 block text-xs text-slate-500">{dica}</span>}
      {erro && <span className="mt-1 block text-sm text-red-600">{erro}</span>}
    </label>
  );
}

const estiloEntrada = 'w-full min-h-12 rounded-xl border border-slate-300 bg-white px-3 text-base focus:border-marca focus:outline-none focus:ring-2 focus:ring-marca/20';

export function Entrada(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${estiloEntrada} ${props.className ?? ''}`} />;
}

export function Selecao(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${estiloEntrada} ${props.className ?? ''}`} />;
}

export function AreaTexto(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${estiloEntrada} py-2 ${props.className ?? ''}`} />;
}

export function Caixa({ rotulo, marcado, aoMudar }: { rotulo: string; marcado: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3">
      <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} className="h-5 w-5 accent-marca" />
      <span>{rotulo}</span>
    </label>
  );
}

export function Aviso({ tipo = 'info', children }: { tipo?: 'info' | 'erro' | 'alerta' | 'sucesso'; children: ReactNode }) {
  const cores = {
    info: 'bg-blue-50 border-blue-200 text-blue-900',
    erro: 'bg-red-50 border-red-200 text-red-900',
    alerta: 'bg-amber-50 border-amber-200 text-amber-900',
    sucesso: 'bg-green-50 border-green-200 text-green-900',
  };
  return <div className={`rounded-xl border p-3 text-sm ${cores[tipo]}`}>{children}</div>;
}

export function Etiqueta({ cor, children }: { cor: 'cinza' | 'azul' | 'verde' | 'amarelo' | 'vermelho'; children: ReactNode }) {
  const cores = {
    cinza: 'bg-slate-100 text-slate-700',
    azul: 'bg-blue-100 text-blue-800',
    verde: 'bg-green-100 text-green-800',
    amarelo: 'bg-amber-100 text-amber-800',
    vermelho: 'bg-red-100 text-red-800',
  };
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${cores[cor]}`}>{children}</span>;
}

export function BarraProgresso({ valor }: { valor: number }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full transition-all ${valor === 100 ? 'bg-green-600' : 'bg-marca'}`} style={{ width: `${valor}%` }} />
    </div>
  );
}
