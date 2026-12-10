/**
 * Dados de EXEMPLO para testar o sistema. Todos os nomes têm "EXEMPLO",
 * e-mails usam o domínio reservado exemplo.com, e CPF/CNPJ são gerados aleatoriamente (válidos só no cálculo).
 */
import { db, ID_IMOBILIARIA } from './banco';
import { carimbo } from './acoes';
import { novoId } from '../core/id';
import { gerarCNPJExemplo, gerarCPFExemplo } from '../core/validacao/documentos';
import { mascaraCNPJ, mascaraCPF } from '../core/validacao/mascaras';

export async function carregarExemplo() {
  const locadorId = novoId();
  const locatarioId = novoId();
  const imovelId = novoId();
  const hoje = new Date();
  const umAno = new Date(hoje.getFullYear() + 1, hoje.getMonth(), hoje.getDate());
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const endereco = {
    cep: '00000-000', logradouro: 'Rua EXEMPLO', numero: '100', complemento: 'Apto 12',
    bairro: 'Bairro EXEMPLO', cidade: 'Cidade EXEMPLO', uf: 'SP',
  };

  await db.transaction('rw', [db.imobiliaria, db.avaliadores, db.locadores, db.locatarios, db.imoveis, db.contratos], async () => {
    if (!(await db.imobiliaria.get(ID_IMOBILIARIA))) {
      await db.imobiliaria.add({
        id: ID_IMOBILIARIA, ...carimbo(),
        razaoSocial: 'Imobiliária EXEMPLO Ltda', nomeFantasia: 'Imobiliária EXEMPLO', cnpj: mascaraCNPJ(gerarCNPJExemplo()),
        creci: 'J-00000', endereco, telefone: '(11) 3000-0000', email: 'contato@exemplo.com', site: 'www.exemplo.com',
        corPrincipal: '#1e3a5f', incluirAnexoFotografico: true,
      });
    }
    await db.avaliadores.add({
      id: novoId(), ...carimbo(), nome: 'Avaliador EXEMPLO', cpf: mascaraCPF(gerarCPFExemplo()),
      registroTipo: 'CRECI', registroNumero: '00000-F', telefone: '(11) 90000-0001', email: 'avaliador@exemplo.com',
    });
    await db.locadores.add({
      id: locadorId, ...carimbo(), tipoPessoa: 'fisica', nome: 'Locador EXEMPLO', documento: mascaraCPF(gerarCPFExemplo()),
      telefone: '(11) 90000-0002', email: 'locador@exemplo.com',
    });
    await db.locatarios.add({
      id: locatarioId, ...carimbo(), nome: 'Locatário EXEMPLO', cpf: mascaraCPF(gerarCPFExemplo()), rg: '00.000.000-0',
      dataNascimento: '', telefone: '(11) 90000-0003', email: 'locatario@exemplo.com',
    });
    await db.imoveis.add({
      id: imovelId, ...carimbo(), tipo: 'apartamento', endereco, matricula: '', locadorId,
      qtdSalas: 1, qtdQuartos: 2, qtdBanheiros: 1, temGaragem: true,
      temArmariosEmbutidos: true, temPiscina: false, temAreaLazer: false,
    });
    await db.contratos.add({
      id: novoId(), ...carimbo(), imovelId, locatarioId, numero: 'EXEMPLO-001', dataInicio: iso(hoje), dataTermino: iso(umAno),
    });
  });
}
