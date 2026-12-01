/** Acesso ao localStorage sempre protegido: pode não existir (modo privado, bloqueio) ou estourar a cota. */
export function lerLocal<T>(chave: string, padrao: T): T {
  try {
    const bruto = window.localStorage.getItem(chave);
    return bruto === null ? padrao : (JSON.parse(bruto) as T);
  } catch {
    return padrao;
  }
}

export class ErroArmazenamento extends Error {}

export function gravarLocal(chave: string, valor: unknown): void {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor));
  } catch (e) {
    const cota = e instanceof DOMException && (e.name === "QuotaExceededError" || e.code === 22);
    throw new ErroArmazenamento(
      cota
        ? "O armazenamento do navegador está cheio. Imagens grandes ocupam muito espaço: remova algumas ou use imagens menores."
        : "Não foi possível gravar no armazenamento do navegador.",
    );
  }
}

export function removerLocal(chave: string): void {
  try {
    window.localStorage.removeItem(chave);
  } catch {
    /* ignora */
  }
}
