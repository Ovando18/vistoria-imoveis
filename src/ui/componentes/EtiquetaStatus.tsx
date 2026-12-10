import { ROTULO_STATUS_CONTRATO, type StatusContrato } from '../../core/vistoria/regras';
import { Etiqueta } from './base';

const COR: Record<StatusContrato, 'cinza' | 'azul' | 'amarelo' | 'verde'> = {
  entrada_pendente: 'amarelo',
  entrada_concluida: 'azul',
  saida_pendente: 'amarelo',
  saida_concluida: 'verde',
};

export function EtiquetaStatus({ status }: { status: StatusContrato }) {
  return <Etiqueta cor={COR[status]}>{ROTULO_STATUS_CONTRATO[status]}</Etiqueta>;
}
