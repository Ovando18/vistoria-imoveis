/** Datas sempre exibidas no padrão brasileiro dd/mm/aaaa. */

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** Aceita "aaaa-mm-dd" (data pura) ou ISO completo. */
export function formatarData(valor?: string): string {
  if (!valor) return '';
  const soData = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (soData) return `${soData[3]}/${soData[2]}/${soData[1]}`; // evita erro de fuso horário
  const d = new Date(valor);
  if (isNaN(d.getTime())) return '';
  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatarDataHora(valor?: string): string {
  if (!valor) return '';
  const d = new Date(valor);
  if (isNaN(d.getTime())) return '';
  return `${formatarData(valor)} ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

export function agoraISO(): string {
  return new Date().toISOString();
}
