import type { Prova } from "@/domain/prova";
import { migrarProva } from "@/domain/migrar";
import { duplicarQuestao, novaProva } from "@/domain/fabrica";
import { gravarLocal, lerLocal } from "@/lib/armazenamento";

export interface ProvaSalva {
  id: string;
  titulo: string;
  documento: Prova;
  criadoEm: string;
  atualizadoEm: string;
}

export type ResumoProva = Omit<ProvaSalva, "documento"> & {
  disciplina: string;
  turma: string;
  numQuestoes: number;
};

/**
 * Contrato de persistência. Fase 1: localStorage. Fase 2: Supabase (mesma interface).
 */
export interface RepositorioProvas {
  listar(): Promise<ResumoProva[]>;
  obter(id: string): Promise<ProvaSalva | null>;
  criar(documento?: Prova): Promise<ProvaSalva>;
  salvar(id: string, documento: Prova): Promise<ProvaSalva>;
  duplicar(id: string): Promise<ProvaSalva>;
  apagar(id: string): Promise<void>;
}

const CHAVE = "a4:provas:v1";

type Armazenado = Record<string, { id: string; documento: unknown; criadoEm: string; atualizadoEm: string }>;

function resumir(p: ProvaSalva): ResumoProva {
  return {
    id: p.id,
    titulo: p.titulo,
    criadoEm: p.criadoEm,
    atualizadoEm: p.atualizadoEm,
    disciplina: p.documento.cabecalho?.disciplina ?? "",
    turma: p.documento.cabecalho?.turma ?? "",
    numQuestoes: p.documento.questoes?.length ?? 0,
  };
}

function hidratar(bruto: Armazenado[string]): ProvaSalva | null {
  try {
    const documento = migrarProva(bruto.documento);
    return { id: bruto.id, titulo: documento.titulo, documento, criadoEm: bruto.criadoEm, atualizadoEm: bruto.atualizadoEm };
  } catch {
    return null;
  }
}

export const repositorioLocal: RepositorioProvas = {
  async listar() {
    const todos = lerLocal<Armazenado>(CHAVE, {});
    return Object.values(todos)
      .map(hidratar)
      .filter((p): p is ProvaSalva => p !== null)
      .map(resumir)
      .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
  },
  async obter(id) {
    const bruto = lerLocal<Armazenado>(CHAVE, {})[id];
    return bruto ? hidratar(bruto) : null;
  },
  async criar(documento = novaProva()) {
    const agora = new Date().toISOString();
    const p: ProvaSalva = { id: crypto.randomUUID(), titulo: documento.titulo, documento, criadoEm: agora, atualizadoEm: agora };
    const todos = lerLocal<Armazenado>(CHAVE, {});
    gravarLocal(CHAVE, { ...todos, [p.id]: p });
    return p;
  },
  async salvar(id, documento) {
    const todos = lerLocal<Armazenado>(CHAVE, {});
    const anterior = todos[id];
    const agora = new Date().toISOString();
    const p: ProvaSalva = { id, titulo: documento.titulo, documento, criadoEm: anterior?.criadoEm ?? agora, atualizadoEm: agora };
    gravarLocal(CHAVE, { ...todos, [id]: p });
    return p;
  },
  async duplicar(id) {
    const orig = await this.obter(id);
    if (!orig) throw new Error("Prova não encontrada.");
    const doc: Prova = {
      ...structuredClone(orig.documento),
      titulo: `${orig.documento.titulo.trim() || "Sem título"} (cópia)`,
    };
    doc.questoes = doc.questoes.map(duplicarQuestao);
    return this.criar(doc);
  },
  async apagar(id) {
    const todos = lerLocal<Armazenado>(CHAVE, {});
    delete todos[id];
    gravarLocal(CHAVE, todos);
  },
};

/** Repositório em uso. Na fase 2 passa a ser escolhido conforme login. */
export const repositorio: RepositorioProvas = repositorioLocal;
