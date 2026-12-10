/**
 * Banco de dados local (IndexedDB) usando Dexie.
 * Cada "tabela" abaixo guarda um tipo de registro. A string ao lado
 * diz quais campos são indexados (permitem busca rápida). O primeiro é a chave.
 */
import Dexie, { type EntityTable } from 'dexie';
import type {
  Ambiente, Avaliador, Contrato, Envio, Foto, Imobiliaria, Imovel, Item, Laudo, Locador, Locatario, Vistoria,
} from '../core/modelos/tipos';

export class BancoVistoria extends Dexie {
  imobiliaria!: EntityTable<Imobiliaria, 'id'>;
  avaliadores!: EntityTable<Avaliador, 'id'>;
  locadores!: EntityTable<Locador, 'id'>;
  locatarios!: EntityTable<Locatario, 'id'>;
  imoveis!: EntityTable<Imovel, 'id'>;
  contratos!: EntityTable<Contrato, 'id'>;
  vistorias!: EntityTable<Vistoria, 'id'>;
  ambientes!: EntityTable<Ambiente, 'id'>;
  itens!: EntityTable<Item, 'id'>;
  fotos!: EntityTable<Foto, 'id'>;
  laudos!: EntityTable<Laudo, 'id'>;
  envios!: EntityTable<Envio, 'id'>;

  constructor() {
    super('vistoria-imoveis');
    this.version(1).stores({
      imobiliaria: 'id',
      avaliadores: 'id, nome',
      locadores: 'id, nome',
      locatarios: 'id, nome',
      imoveis: 'id, locadorId',
      contratos: 'id, imovelId, locatarioId',
      vistorias: 'id, contratoId, tipo',
      ambientes: 'id, vistoriaId',
      itens: 'id, vistoriaId, ambienteId, itemEntradaId',
      fotos: 'id, itemId, vistoriaId',
      laudos: 'id, vistoriaId, numero',
      envios: 'id, laudoId',
    });
  }
}

export const db = new BancoVistoria();

/** Ordem usada no backup. */
export const TABELAS = [
  'imobiliaria', 'avaliadores', 'locadores', 'locatarios', 'imoveis', 'contratos',
  'vistorias', 'ambientes', 'itens', 'fotos', 'laudos', 'envios',
] as const;
export type NomeTabela = (typeof TABELAS)[number];

export const ID_IMOBILIARIA = 'imobiliaria';
