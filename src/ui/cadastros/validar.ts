import type { DefCadastro } from './definicoes';
import { validarCNPJ, validarCPF, validarCPFouCNPJ, validarEmail, validarTelefone, validarCEP } from '../../core/validacao/documentos';
import type { Endereco } from '../../core/modelos/tipos';

/** Valida os dados do formulário conforme a definição. Devolve { campo: mensagem }. */
export function validarCadastro(def: DefCadastro, dados: Record<string, unknown>): Record<string, string> {
  const erros: Record<string, string> = {};
  for (const c of def.campos) {
    const v = dados[c.nome];
    const vazio = v === undefined || v === null || v === '';
    if (c.obrigatorio && vazio) { erros[c.nome] = 'Campo obrigatório.'; continue; }
    if (vazio) continue;
    const s = String(v);
    if (c.tipo === 'cpf' && !validarCPF(s)) erros[c.nome] = 'CPF inválido.';
    if (c.tipo === 'cnpj' && !validarCNPJ(s)) erros[c.nome] = 'CNPJ inválido.';
    if (c.tipo === 'documento' && !validarCPFouCNPJ(s)) erros[c.nome] = 'CPF ou CNPJ inválido.';
    if (c.tipo === 'email' && !validarEmail(s)) erros[c.nome] = 'E-mail inválido.';
    if (c.tipo === 'telefone' && !validarTelefone(s)) erros[c.nome] = 'Telefone incompleto.';
    if (c.tipo === 'endereco') {
      const e = v as Endereco;
      if (e.cep && !validarCEP(e.cep)) erros[c.nome] = 'CEP incompleto.';
    }
  }
  return { ...erros, ...(def.validarExtra?.(dados) ?? {}) };
}
