export const LETRAS_VERSAO = ["A", "B", "C", "D", "E", "F"] as const;

/** a, b, c, … para alternativas. */
export function letraAlternativa(indice: number): string {
  return String.fromCharCode(97 + indice);
}
