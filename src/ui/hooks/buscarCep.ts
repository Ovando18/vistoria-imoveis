import { somenteDigitos } from '../../core/validacao/documentos';
import type { Endereco } from '../../core/modelos/tipos';

/** Consulta o ViaCEP (gratuito, sem chave). Sem internet, devolve null e o usuário digita à mão. */
export async function buscarCep(cep: string): Promise<Partial<Endereco> | null> {
  const d = somenteDigitos(cep);
  if (d.length !== 8) return null;
  try {
    const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
    if (!r.ok) return null;
    const j = await r.json();
    if (j.erro) return null;
    return { logradouro: j.logradouro ?? '', bairro: j.bairro ?? '', cidade: j.localidade ?? '', uf: j.uf ?? '' };
  } catch {
    return null;
  }
}
