import { ProvaSchema, type Prova, type Questao } from "./prova";
import { situacaoPontos } from "./pontos";
import { fmtNumero, VALOR_PROVA_MAX } from "./formato";

export interface Problema {
  /** Questão a que o problema se refere (ausente = prova/cabeçalho). */
  questaoId?: string;
  /** Campo dentro da questão ou da prova (ex.: "enunciado", "alternativas.2.texto", "titulo"). */
  campo: string;
  mensagem: string;
}

export interface ResultadoValidacao {
  valida: boolean;
  erros: Problema[];
  /** Avisos não impedem exportação (ex.: soma de pontos ≠ valor total). */
  avisos: Problema[];
}

function validarQuestao(q: Questao, n: number): Problema[] {
  const p: Problema[] = [];
  const add = (campo: string, mensagem: string) => p.push({ questaoId: q.id, campo, mensagem: `Questão ${n}: ${mensagem}` });

  if (!q.enunciado.trim()) add("enunciado", "o enunciado está vazio.");
  if (!Number.isFinite(q.valor) || q.valor < 0) add("valor", "o valor precisa ser um número maior ou igual a zero.");
  if (q.imagem && !q.imagem.url) add("imagem", "a imagem não tem endereço.");

  switch (q.tipo) {
    case "objetiva":
      if (q.alternativas.length < 2) add("alternativas", "precisa de pelo menos 2 alternativas.");
      if (q.alternativas.length > 6) add("alternativas", "pode ter no máximo 6 alternativas.");
      q.alternativas.forEach((a, i) => {
        if (!a.texto.trim()) add(`alternativas.${i}.texto`, `a alternativa ${String.fromCharCode(97 + i)}) está vazia.`);
      });
      if (!q.alternativas.some((a) => a.id === q.respostaCorretaId))
        add("respostaCorretaId", "marque qual alternativa é a correta.");
      break;
    case "vf":
      if (q.afirmacoes.length < 1) add("afirmacoes", "precisa de pelo menos 1 afirmação.");
      q.afirmacoes.forEach((a, i) => {
        if (!a.texto.trim()) add(`afirmacoes.${i}.texto`, `a afirmação ${i + 1} está vazia.`);
      });
      break;
    case "discursiva":
      if (!Number.isInteger(q.linhasResposta) || q.linhasResposta < 0 || q.linhasResposta > 40)
        add("linhasResposta", "o número de linhas deve ser um inteiro entre 0 e 40.");
      break;
  }
  return p;
}

/** Validação completa, com mensagens em português prontas para a interface. */
export function validarProva(prova: Prova): ResultadoValidacao {
  const erros: Problema[] = [];
  const avisos: Problema[] = [];

  if (prova.questoes.length === 0) erros.push({ campo: "questoes", mensagem: "A prova não tem nenhuma questão." });
  prova.questoes.forEach((q, i) => erros.push(...validarQuestao(q, i + 1)));

  // Rede de segurança: qualquer outra violação do schema que as regras acima não cobriram.
  const r = ProvaSchema.safeParse(prova);
  if (!r.success && erros.length === 0) {
    for (const issue of r.error.issues) {
      const [raiz, idx, ...resto] = issue.path;
      const q = raiz === "questoes" && typeof idx === "number" ? prova.questoes[idx] : undefined;
      erros.push({
        questaoId: q?.id,
        campo: q ? resto.join(".") : issue.path.join("."),
        mensagem: q ? `Questão ${(idx as number) + 1}: campo inválido (${resto.join(".") || "questão"}).` : `Campo inválido: ${issue.path.join(".")}.`,
      });
    }
  }

  const vt = prova.cabecalho.valorTotal;
  if (vt !== undefined && (!Number.isFinite(vt) || vt < 0 || vt > VALOR_PROVA_MAX))
    erros.push({ campo: "cabecalho.valorTotal", mensagem: "O valor da prova deve estar entre 0,0 e 10,0." });

  const pts = situacaoPontos(prova);
  if (!pts.bate && pts.total !== undefined) {
    avisos.push({
      campo: "cabecalho.valorTotal",
      mensagem: `A soma das questões (${fmtNumero(pts.soma)}) é diferente do valor total da prova (${fmtNumero(pts.total)}).`,
    });
  }

  return { valida: erros.length === 0, erros, avisos };
}

export function problemasDaQuestao(r: ResultadoValidacao, questaoId: string): Problema[] {
  return r.erros.filter((e) => e.questaoId === questaoId);
}
