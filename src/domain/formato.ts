/** Número no padrão brasileiro (vírgula decimal), até 2 casas. */
export function fmtNumero(n: number): string {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/** Valor da prova: sempre com vírgula e ao menos 1 casa decimal (3 → "3,0", 2.5 → "2,5"). */
export function fmtValorProva(n: number): string {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}

export const VALOR_PROVA_MAX = 10;

/** yyyy-mm-dd → dd/mm/aaaa (sem passar por Date, para não sofrer com fuso). */
export function fmtData(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}
