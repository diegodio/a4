import type { Prova, Questao } from "./prova";
import { embaralhar, mulberry32 } from "./rng";
import { LETRAS_VERSAO, letraAlternativa } from "./letras";

export interface QuestaoNaVersao {
  /** Numeração final (1, 2, 3…) nesta versão. */
  numero: number;
  /** Questão com alternativas/afirmações já na ordem desta versão. */
  questao: Questao;
  /** Para objetivas: letra correta já mapeada nesta versão (a, b, c…). */
  letraCorreta?: string;
}

export interface VersaoProva {
  letra: string;
  indice: number;
  embaralhada: boolean;
  questoes: QuestaoNaVersao[];
}

function letraCorretaDe(q: Questao): string | undefined {
  if (q.tipo !== "objetiva") return undefined;
  const i = q.alternativas.findIndex((a) => a.id === q.respostaCorretaId);
  return i >= 0 ? letraAlternativa(i) : undefined;
}

function embaralharItensDaQuestao(q: Questao, rand: () => number): Questao {
  if (!q.embaralharAlternativas) return q;
  if (q.tipo === "objetiva") return { ...q, alternativas: embaralhar(q.alternativas, rand) };
  if (q.tipo === "vf") return { ...q, afirmacoes: embaralhar(q.afirmacoes, rand) };
  return q;
}

function montar(questoes: Questao[]): QuestaoNaVersao[] {
  return questoes.map((questao, i) => ({ numero: i + 1, questao, letraCorreta: letraCorretaDe(questao) }));
}

/** Gera uma versão específica (índice 0 = A = ordem original). */
export function gerarVersao(prova: Prova, indice: number): VersaoProva {
  const letra = LETRAS_VERSAO[indice] ?? String(indice + 1);
  if (indice === 0) {
    return { letra, indice, embaralhada: false, questoes: montar(prova.questoes) };
  }
  const rand = mulberry32(prova.impressao.semente + indice);
  const ordem = prova.impressao.embaralharQuestoes ? embaralhar(prova.questoes, rand) : prova.questoes.slice();
  const questoes = ordem.map((q) => embaralharItensDaQuestao(q, rand));
  return { letra, indice, embaralhada: true, questoes: montar(questoes) };
}

/** Gera todas as versões conforme `numeroVersoes`. Função pura e determinística. */
export function gerarVersoes(prova: Prova): VersaoProva[] {
  const n = Math.max(1, Math.min(LETRAS_VERSAO.length, prova.impressao.numeroVersoes));
  return Array.from({ length: n }, (_, i) => gerarVersao(prova, i));
}
