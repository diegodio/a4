import type { Prova } from "./prova";

export function somaValores(prova: Pick<Prova, "questoes">): number {
  // arredonda para evitar 0.1 + 0.2 = 0.30000000000000004
  return Math.round(prova.questoes.reduce((s, q) => s + (Number.isFinite(q.valor) ? q.valor : 0), 0) * 100) / 100;
}

export interface SituacaoPontos {
  soma: number;
  total?: number;
  bate: boolean;
  diferenca: number;
}

export function situacaoPontos(prova: Prova): SituacaoPontos {
  const soma = somaValores(prova);
  const total = prova.cabecalho.valorTotal;
  if (total === undefined) return { soma, total, bate: true, diferenca: 0 };
  const diferenca = Math.round((total - soma) * 100) / 100;
  return { soma, total, bate: diferenca === 0, diferenca };
}
