import type { Afirmacao, Alternativa, Prova, Questao, QuestaoDiscursiva, QuestaoObjetiva, QuestaoVF, TipoQuestao } from "./prova";

export const novoId = (): string => crypto.randomUUID();

export function novaAlternativa(texto = ""): Alternativa {
  return { id: novoId(), texto };
}

export function novaAfirmacao(texto = "", verdadeira = true): Afirmacao {
  return { id: novoId(), texto, verdadeira };
}

export function novaQuestao(tipo: "objetiva", valor?: number): QuestaoObjetiva;
export function novaQuestao(tipo: "vf", valor?: number): QuestaoVF;
export function novaQuestao(tipo: "discursiva", valor?: number): QuestaoDiscursiva;
export function novaQuestao(tipo: TipoQuestao, valor?: number): Questao;
export function novaQuestao(tipo: TipoQuestao, valor = 1): Questao {
  const base = { id: novoId(), enunciado: "", valor, embaralharAlternativas: true };
  switch (tipo) {
    case "objetiva": {
      const alternativas = Array.from({ length: 4 }, () => novaAlternativa());
      return { ...base, tipo, alternativas, respostaCorretaId: alternativas[0].id };
    }
    case "vf":
      return { ...base, tipo, afirmacoes: [novaAfirmacao(), novaAfirmacao("", false)] };
    case "discursiva":
      return { ...base, tipo, linhasResposta: 8, estiloResposta: "linhas" };
  }
}

/** Converte a questão para outro tipo, preservando o que der (enunciado, imagem, valor…). */
export function converterQuestao(q: Questao, tipo: TipoQuestao): Questao {
  if (q.tipo === tipo) return q;
  const nova = novaQuestao(tipo, q.valor);
  return {
    ...nova,
    id: q.id,
    enunciado: q.enunciado,
    imagem: q.imagem,
    resolucao: q.resolucao,
    embaralharAlternativas: q.embaralharAlternativas,
  } as Questao;
}

/** Cópia profunda com IDs novos (questão e alternativas/afirmações). */
export function duplicarQuestao(q: Questao): Questao {
  const id = novoId();
  if (q.tipo === "objetiva") {
    const mapa = new Map<string, string>();
    const alternativas = q.alternativas.map((a) => {
      const nid = novoId();
      mapa.set(a.id, nid);
      return { ...a, id: nid };
    });
    return { ...q, id, alternativas, respostaCorretaId: mapa.get(q.respostaCorretaId) ?? alternativas[0]?.id ?? "" };
  }
  if (q.tipo === "vf") return { ...q, id, afirmacoes: q.afirmacoes.map((a) => ({ ...a, id: novoId() })) };
  return { ...q, id };
}

export function novoFormulario(): Prova["formulario"] {
  return { incluir: false, titulo: "Formulário", colunas: 3, itens: [] };
}

export function novaProva(titulo = "Nova prova"): Prova {
  return {
    versaoSchema: 1,
    titulo,
    cabecalho: {
      modelo: "newton",
      escola: "",
      professor: "",
      professora: false,
      disciplina: "",
      turma: "",
      data: new Date().toISOString().slice(0, 10),
      periodo: "1º Trimestre",
      tipoAvaliacao: "Avaliação",
      instrucoes: "",
      alunos: 1,
      camposAluno: { nome: true, numero: true, turma: false },
    },
    formulario: novoFormulario(),
    questoes: [],
    impressao: {
      colunas: 1,
      tamanhoFonte: 11,
      incluirFolhaRespostas: false,
      quadroRespostas: false,
      posicaoQuadro: "ultima",
      formatoValor: "extenso",
      posicaoValor: "direita",
      numeroVersoes: 1,
      embaralharQuestoes: false,
      semente: Math.floor(Math.random() * 1e9),
    },
  };
}
