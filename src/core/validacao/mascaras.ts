/**
 * Máscaras: colocam pontos, traços e parênteses enquanto o usuário digita.
 * Guardamos o valor já formatado, para exibir igual em todo lugar (tela e PDF).
 */
import { somenteDigitos } from './documentos';

function aplicar(digitos: string, padrao: string): string {
  let i = 0;
  let saida = '';
  for (const c of padrao) {
    if (i >= digitos.length) break;
    if (c === '#') saida += digitos[i++];
    else saida += c;
  }
  return saida;
}

export const mascaraCPF = (v: string) => aplicar(somenteDigitos(v).slice(0, 11), '###.###.###-##');
export const mascaraCNPJ = (v: string) => aplicar(somenteDigitos(v).slice(0, 14), '##.###.###/####-##');
export const mascaraCEP = (v: string) => aplicar(somenteDigitos(v).slice(0, 8), '#####-###');

export function mascaraCPFouCNPJ(v: string): string {
  return somenteDigitos(v).length <= 11 ? mascaraCPF(v) : mascaraCNPJ(v);
}

export function mascaraTelefone(v: string): string {
  const d = somenteDigitos(v).slice(0, 11);
  if (d.length <= 10) return aplicar(d, '(##) ####-####');
  return aplicar(d, '(##) #####-####');
}
