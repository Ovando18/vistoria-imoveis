/**
 * Validação de CPF, CNPJ, e-mail e CEP.
 * CPF e CNPJ têm "dígitos verificadores": os dois últimos números são calculados
 * a partir dos anteriores. Se a conta não bater, o documento foi digitado errado.
 */

export const somenteDigitos = (v: string) => (v ?? '').replace(/\D/g, '');

export function validarCPF(valor: string): boolean {
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false; // 111.111.111-11 etc. são inválidos
  const digito = (base: string, pesoInicial: number) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (pesoInicial - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = digito(cpf.slice(0, 9), 10);
  const d2 = digito(cpf.slice(0, 10), 11);
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

export function validarCNPJ(valor: string): boolean {
  const cnpj = somenteDigitos(valor);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const digito = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = base.split('').reduce((acc, n, i) => acc + Number(n) * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = digito(cnpj.slice(0, 12));
  const d2 = digito(cnpj.slice(0, 13));
  return d1 === Number(cnpj[12]) && d2 === Number(cnpj[13]);
}

export function validarCPFouCNPJ(valor: string): boolean {
  const d = somenteDigitos(valor);
  return d.length === 11 ? validarCPF(d) : validarCNPJ(d);
}

export function validarEmail(valor: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((valor ?? '').trim());
}

export function validarCEP(valor: string): boolean {
  return somenteDigitos(valor).length === 8;
}

export function validarTelefone(valor: string): boolean {
  const d = somenteDigitos(valor);
  return d.length === 10 || d.length === 11;
}

/** Gera um CPF válido aleatório. Usado SOMENTE nos dados de EXEMPLO. */
export function gerarCPFExemplo(): string {
  const base = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join('');
  let cpf = base;
  for (const peso of [10, 11]) {
    let soma = 0;
    for (let i = 0; i < cpf.length; i++) soma += Number(cpf[i]) * (peso - i);
    const resto = (soma * 10) % 11;
    cpf += String(resto === 10 ? 0 : resto);
  }
  return validarCPF(cpf) ? cpf : gerarCPFExemplo();
}

/** Gera um CNPJ válido aleatório. Usado SOMENTE nos dados de EXEMPLO. */
export function gerarCNPJExemplo(): string {
  let cnpj = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).join('') + '0001';
  for (const pesos of [[5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]]) {
    const soma = cnpj.split('').reduce((acc, n, i) => acc + Number(n) * pesos[i], 0);
    const resto = soma % 11;
    cnpj += String(resto < 2 ? 0 : 11 - resto);
  }
  return validarCNPJ(cnpj) ? cnpj : gerarCNPJExemplo();
}
