import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/banco';
import { statusDoContrato, type StatusContrato } from '../../core/vistoria/regras';
import type { Contrato, Imovel, Locatario, Vistoria } from '../../core/modelos/tipos';

export interface ContratoCompleto {
  contrato: Contrato;
  imovel?: Imovel;
  locatario?: Locatario;
  vistorias: Vistoria[];
  status: StatusContrato;
}

/** Junta contrato + imóvel + locatário + vistorias, para o painel. */
export function useContratos(): ContratoCompleto[] | undefined {
  return useLiveQuery(async () => {
    const [contratos, imoveis, locatarios, vistorias] = await Promise.all([
      db.contratos.toArray(), db.imoveis.toArray(), db.locatarios.toArray(), db.vistorias.toArray(),
    ]);
    return contratos.map((c) => {
      const vs = vistorias.filter((v) => v.contratoId === c.id);
      return {
        contrato: c,
        imovel: imoveis.find((i) => i.id === c.imovelId),
        locatario: locatarios.find((l) => l.id === c.locatarioId),
        vistorias: vs,
        status: statusDoContrato(vs),
      };
    }).sort((a, b) => b.contrato.atualizadoEm.localeCompare(a.contrato.atualizadoEm));
  });
}
