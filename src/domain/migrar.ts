import { ProvaSchema, type Prova } from "./prova";

export const VERSAO_SCHEMA_ATUAL = 1;

/**
 * Converte qualquer JSON salvo para a versão atual do schema.
 * Hoje só existe a v1; novas versões devem acrescentar um passo aqui (v1 → v2 → …).
 * Não valida estritamente: um rascunho inválido continua abrindo no editor.
 */
export function migrarProva(dado: unknown): Prova {
  if (typeof dado !== "object" || dado === null) throw new Error("Documento de prova inválido.");
  const obj = dado as Record<string, unknown>;
  const versao = typeof obj.versaoSchema === "number" ? obj.versaoSchema : 1;
  if (versao > VERSAO_SCHEMA_ATUAL) {
    throw new Error(`Esta prova foi salva por uma versão mais nova do A4 (schema v${versao}).`);
  }
  // v1: aplica defaults do schema quando possível; se o rascunho for inválido, mantém como está.
  const r = ProvaSchema.safeParse({ ...obj, versaoSchema: 1 });
  return r.success ? r.data : ({ ...obj, versaoSchema: 1 } as Prova);
}
