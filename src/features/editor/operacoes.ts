import type { Prova, Questao, TipoQuestao } from "@/domain/prova";
import { duplicarQuestao, novaQuestao } from "@/domain/fabrica";
import type { AlvoTexto } from "@/features/impressao/ProvaImpressa";

/** Operações puras sobre o documento da prova, usadas pelo editor (cards e folha). */

export function atualizarQuestao(p: Prova, id: string, fn: (q: Questao) => Questao): Prova {
  return { ...p, questoes: p.questoes.map((q) => (q.id === id ? fn(q) : q)) };
}

export function adicionarQuestao(p: Prova, tipo: TipoQuestao): { prova: Prova; id: string } {
  const q = novaQuestao(tipo);
  return { prova: { ...p, questoes: [...p.questoes, q] }, id: q.id };
}

export function inserirQuestoes(p: Prova, questoes: Questao[]): Prova {
  return { ...p, questoes: [...p.questoes, ...questoes] };
}

export function removerQuestao(p: Prova, id: string): Prova {
  return { ...p, questoes: p.questoes.filter((q) => q.id !== id) };
}

export function duplicar(p: Prova, id: string): { prova: Prova; id?: string } {
  const i = p.questoes.findIndex((q) => q.id === id);
  if (i < 0) return { prova: p };
  const copia = duplicarQuestao(p.questoes[i]);
  const questoes = [...p.questoes];
  questoes.splice(i + 1, 0, copia);
  return { prova: { ...p, questoes }, id: copia.id };
}

export function moverPara(p: Prova, de: number, para: number): Prova {
  if (de === para || de < 0 || para < 0 || de >= p.questoes.length || para >= p.questoes.length) return p;
  const questoes = [...p.questoes];
  const [q] = questoes.splice(de, 1);
  questoes.splice(para, 0, q);
  return { ...p, questoes };
}

export function moverPorId(p: Prova, idAtivo: string, idAlvo: string): Prova {
  return moverPara(
    p,
    p.questoes.findIndex((q) => q.id === idAtivo),
    p.questoes.findIndex((q) => q.id === idAlvo),
  );
}

/** Grava um texto editado diretamente na folha. */
export function editarTexto(p: Prova, alvo: AlvoTexto, valor: string): Prova {
  switch (alvo.tipo) {
    case "titulo":
      return { ...p, titulo: valor };
    case "cabecalho":
      return { ...p, cabecalho: { ...p.cabecalho, [alvo.campo]: valor } };
    case "enunciado":
      return atualizarQuestao(p, alvo.questaoId, (q) => ({ ...q, enunciado: valor }));
    case "alternativa":
      return atualizarQuestao(p, alvo.questaoId, (q) =>
        q.tipo === "objetiva" ? { ...q, alternativas: q.alternativas.map((a) => (a.id === alvo.itemId ? { ...a, texto: valor } : a)) } : q,
      );
    case "afirmacao":
      return atualizarQuestao(p, alvo.questaoId, (q) =>
        q.tipo === "vf" ? { ...q, afirmacoes: q.afirmacoes.map((a) => (a.id === alvo.itemId ? { ...a, texto: valor } : a)) } : q,
      );
  }
}
