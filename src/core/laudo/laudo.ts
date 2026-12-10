/** Numeração e código de verificação (hash) do laudo. */
import type { TipoVistoria } from '../modelos/tipos';
import { sha256Puro } from './sha256';

/**
 * Próximo número no formato VE-2026-0001 (entrada) ou VS-2026-0001 (saída).
 * A sequência recomeça a cada ano e é separada por tipo.
 */
export function gerarNumeroLaudo(tipo: TipoVistoria, ano: number, numerosExistentes: string[]): string {
  const prefixo = `${tipo === 'entrada' ? 'VE' : 'VS'}-${ano}-`;
  const maior = numerosExistentes
    .filter((n) => n.startsWith(prefixo))
    .map((n) => Number(n.slice(prefixo.length)))
    .filter((n) => Number.isFinite(n))
    .reduce((a, b) => Math.max(a, b), 0);
  return prefixo + String(maior + 1).padStart(4, '0');
}

/** JSON com as chaves sempre na mesma ordem, para o hash não mudar à toa. */
export function jsonEstavel(valor: unknown): string {
  if (valor === null || typeof valor !== 'object') return JSON.stringify(valor) ?? 'null';
  if (Array.isArray(valor)) return `[${valor.map(jsonEstavel).join(',')}]`;
  const obj = valor as Record<string, unknown>;
  return `{${Object.keys(obj).sort().filter((k) => obj[k] !== undefined).map((k) => `${JSON.stringify(k)}:${jsonEstavel(obj[k])}`).join(',')}}`;
}

function paraHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256(dados: string | ArrayBuffer): Promise<string> {
  const bytes = typeof dados === 'string' ? new TextEncoder().encode(dados) : new Uint8Array(dados);
  // crypto.subtle só existe em HTTPS (ou localhost); fora disso usamos a versão em JavaScript
  if (globalThis.crypto?.subtle) return paraHex(await crypto.subtle.digest('SHA-256', bytes));
  return sha256Puro(bytes);
}

/**
 * Código de verificação: SHA-256 de todo o conteúdo do laudo (textos + hash de cada foto).
 * Funciona como uma "impressão digital": qualquer alteração gera outro código.
 */
export async function calcularHashLaudo(conteudo: unknown): Promise<string> {
  return sha256(jsonEstavel(conteudo));
}

/** Versão curta e legível do hash, para o rodapé: "A1B2-C3D4-E5F6-7890". */
export function hashCurto(hash: string): string {
  return (hash.slice(0, 16).toUpperCase().match(/.{4}/g) ?? []).join('-');
}
