import type { Cabecalho, Questao } from "./prova";
import { PERIODOS, TIPOS_AVALIACAO } from "./prova";
import { novaAfirmacao, novaAlternativa, novoId } from "./fabrica";

/**
 * Converte o texto de uma prova pronta (extraído de PDF/DOCX) em questões do A4.
 * Heurística: reconhece "QUESTÃO 1", "1)", "1.", "1 -"; valor "(0,5)"; alternativas "(a)", "a)", "A)";
 * afirmações de V/F "( )". O resultado sempre precisa de revisão do professor.
 */

export interface ResultadoImportacao {
  cabecalho: Partial<Cabecalho>;
  questoes: Questao[];
  avisos: string[];
}

const RE_QUESTAO_PALAVRA = /^\s*QUEST[ÃA]O\s*(\d{1,3})\s*[.:)–-]?\s*(.*)$/i;
const RE_QUESTAO_NUM = /^\s*(\d{1,3})\s*(?:[).]|\s[–-])\s+(.*)$/;
const RE_VALOR = /^\(\s*(\d+(?:[.,]\d+)?)\s*(?:pts?\.?|pontos?)?\s*\)\s*/i;
const RE_ALT = /^\s*(?:\(\s*([a-fA-F])\s*\)|([a-fA-F])\s*\))\s*(.*)$/;
const RE_ALT_PONTO = /^\s*([a-f])\.\s+(.*)$/; // "a. texto" (só minúscula, para não confundir com iniciais)
const RE_VF = /^\s*\(\s{0,4}\)\s*(.*)$/;
const RE_FIM = /^\s*(QUADRO DE RESPOSTAS|GABARITO|FOLHA DE RESPOSTAS)\b/i;

interface Bruta {
  numero: number;
  valor?: number;
  enunciado: string[];
  alternativas: string[][];
  afirmacoes: string[][];
}

/** Junta linhas quebradas pelo PDF (desfaz hifenização no fim da linha). */
function juntar(linhas: string[]): string {
  let s = "";
  for (const bruta of linhas) {
    const l = bruta.trim();
    if (!l) continue;
    if (!s) s = l;
    else if (/[A-Za-zÀ-ú]-$/.test(s) && /^[a-zà-ú]/.test(l)) s = s.slice(0, -1) + l;
    else s += " " + l;
  }
  return s.replace(/\s{2,}/g, " ").trim();
}

function numero(s: string): number {
  return Number(s.replace(",", "."));
}

function tituloCaso(s: string): string {
  return s
    .toLowerCase()
    .replace(/(^|\s)([a-zà-ú])/g, (_m, esp: string, c: string) => esp + c.toUpperCase())
    .replace(/\b(De|Da|Do|Das|Dos|E)\b/g, (m) => m.toLowerCase());
}

/** Lê dados do cabeçalho no texto antes da primeira questão. */
export function extrairCabecalho(texto: string): Partial<Cabecalho> {
  const c: Partial<Cabecalho> = {};
  if (/NEWTON\s+GUIMAR[ÃA]ES/i.test(texto)) c.modelo = "newton";
  const tipos = TIPOS_AVALIACAO.map((t) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "")).join("|");
  const semAcento = texto.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const mTipo = new RegExp(`\\b(${tipos})\\s+DE\\s+([A-Za-z ]+?)(?:\\s*[–-]\\s*VERSAO|\\s{2,}|\\n|$)`, "i").exec(semAcento);
  if (mTipo) {
    const idx = mTipo.index + mTipo[0].indexOf(mTipo[2]);
    const disciplinaOriginal = texto.slice(idx, idx + mTipo[2].length).trim();
    c.disciplina = tituloCaso(disciplinaOriginal);
    const tipo = TIPOS_AVALIACAO.find((t) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase() === mTipo[1].toLowerCase());
    if (tipo) c.tipoAvaliacao = tipo;
  }
  const mPer = /([123])\s*[ºo°]\s*TRIMESTRE/i.exec(texto);
  if (mPer) c.periodo = PERIODOS[Number(mPer[1]) - 1];
  const mProf = /^.*?\bProf(\.?ª|a)?\.?\s*:\s*([^\n]+?)\s*$/im.exec(texto);
  if (mProf && mProf[2].trim()) {
    c.professor = mProf[2].trim();
    if (mProf[1]) c.professora = true;
  }
  const mValor = /Valor\s*:\s*(\d+(?:[.,]\d+)?)/i.exec(texto);
  if (mValor && numero(mValor[1]) <= 10) c.valorTotal = numero(mValor[1]);
  return c;
}

export function interpretarTextoProva(linhas: string[]): ResultadoImportacao {
  const avisos: string[] = [];
  const brutas: Bruta[] = [];
  const antes: string[] = [];
  let atual: Bruta | null = null;
  let alvo: string[] | null = null; // onde vão as linhas de continuação

  for (const linhaOriginal of linhas) {
    const linha = linhaOriginal.replace(/ /g, " ").replace(/\s+$/, "");
    if (!linha.trim()) continue;
    if (RE_FIM.test(linha)) {
      if (atual) break;
      continue;
    }

    const mPalavra = RE_QUESTAO_PALAVRA.exec(linha);
    const mNum = mPalavra ? null : RE_QUESTAO_NUM.exec(linha);
    const esperado: number = ((atual as Bruta | null)?.numero ?? 0) + 1;
    const n = mPalavra ? Number(mPalavra[1]) : mNum ? Number(mNum[1]) : NaN;
    // Numeração solta ("1)") só conta se seguir a sequência, para não confundir com números no texto.
    if (mPalavra || (mNum && n === esperado)) {
      let resto = (mPalavra ? mPalavra[2] : mNum![2]).trim();
      const mv = RE_VALOR.exec(resto);
      let valor: number | undefined;
      if (mv) {
        valor = numero(mv[1]);
        resto = resto.slice(mv[0].length);
      }
      atual = { numero: n, valor, enunciado: resto ? [resto] : [], alternativas: [], afirmacoes: [] };
      brutas.push(atual);
      alvo = atual.enunciado;
      continue;
    }

    if (!atual) {
      antes.push(linha);
      continue;
    }

    const mAlt = RE_ALT.exec(linha) ?? RE_ALT_PONTO.exec(linha);
    if (mAlt) {
      const letra = (mAlt[1] ?? mAlt[2] ?? "").toLowerCase();
      const texto = (RE_ALT.exec(linha) ? mAlt[3] : mAlt[2]) ?? "";
      // só aceita a próxima letra da sequência (a, b, c…)
      if (letra.charCodeAt(0) - 97 === atual.alternativas.length) {
        const nova = texto ? [texto] : [];
        atual.alternativas.push(nova);
        alvo = nova;
        continue;
      }
    }
    const mVf = RE_VF.exec(linha);
    if (mVf && atual.alternativas.length === 0) {
      const nova = mVf[1] ? [mVf[1]] : [];
      atual.afirmacoes.push(nova);
      alvo = nova;
      continue;
    }
    alvo?.push(linha);
  }

  const cabecalho = extrairCabecalho(antes.join("\n"));

  const questoes: Questao[] = brutas.map((b) => {
    const base = {
      id: novoId(),
      enunciado: juntar(b.enunciado),
      valor: b.valor ?? 1,
      embaralharAlternativas: true,
      importada: true,
    };
    if (b.alternativas.length >= 2) {
      const alternativas = b.alternativas.slice(0, 6).map((a) => novaAlternativa(juntar(a)));
      if (b.alternativas.length > 6) avisos.push(`Questão ${b.numero}: só as 6 primeiras alternativas foram importadas.`);
      return { ...base, tipo: "objetiva" as const, alternativas, respostaCorretaId: alternativas[0].id };
    }
    if (b.afirmacoes.length >= 1) {
      return { ...base, tipo: "vf" as const, afirmacoes: b.afirmacoes.map((a) => novaAfirmacao(juntar(a), true)) };
    }
    return { ...base, tipo: "discursiva" as const, linhasResposta: 6, estiloResposta: "espaco" as const };
  });

  if (questoes.length === 0) {
    avisos.push("Nenhuma questão foi reconhecida. As questões precisam começar com “QUESTÃO 1”, “1)” ou “1.”.");
  } else {
    if (questoes.some((q) => q.tipo === "objetiva")) avisos.push("A resposta correta das objetivas não vem no arquivo: marque-a em cada questão.");
    if (questoes.some((q) => q.tipo === "vf")) avisos.push("Nas questões de V/F, marque quais afirmações são verdadeiras.");
    avisos.push("Imagens e tabelas do arquivo não são importadas; equações podem vir como texto simples.");
  }
  return { cabecalho, questoes, avisos };
}
