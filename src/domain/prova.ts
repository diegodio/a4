import { z } from "zod";

export const AlternativaSchema = z.object({
  id: z.string().uuid(),
  texto: z.string().min(1), // markdown + LaTeX
});

export const ImagemSchema = z.object({
  // aceita http(s) e data: (base64 temporário na fase 1)
  url: z.string().url(),
  legenda: z.string().optional(),
  larguraPct: z.number().min(10).max(100).default(60),
});

const QuestaoBase = z.object({
  id: z.string().uuid(),
  enunciado: z.string().min(1), // markdown + LaTeX
  imagem: ImagemSchema.optional(),
  valor: z.number().nonnegative(),
  embaralharAlternativas: z.boolean().default(true),
  resolucao: z.string().optional(), // comentário/resolução para o gabarito do professor
  /** Marcada quando a questão veio da IA e ainda não foi revisada pelo professor. */
  origemIA: z.boolean().optional(),
  /** Marcada quando a questão foi importada de um arquivo e ainda não foi revisada. */
  importada: z.boolean().optional(),
});

/** Objetiva sem o refine — usada dentro da união discriminada (que não aceita ZodEffects). */
export const QuestaoObjetivaBaseSchema = QuestaoBase.extend({
  tipo: z.literal("objetiva"),
  alternativas: z.array(AlternativaSchema).min(2).max(6),
  respostaCorretaId: z.string().uuid(),
});

export const QuestaoObjetivaSchema = QuestaoObjetivaBaseSchema.refine(
  (q) => q.alternativas.some((a) => a.id === q.respostaCorretaId),
  { message: "A resposta correta precisa ser uma das alternativas", path: ["respostaCorretaId"] },
);

export const AfirmacaoSchema = z.object({
  id: z.string().uuid(),
  texto: z.string().min(1),
  verdadeira: z.boolean(),
});

export const QuestaoVFSchema = QuestaoBase.extend({
  tipo: z.literal("vf"),
  afirmacoes: z.array(AfirmacaoSchema).min(1),
});

export const QuestaoDiscursivaSchema = QuestaoBase.extend({
  tipo: z.literal("discursiva"),
  /** Altura da área de resposta, em linhas (cada linha ≈ 8 mm). */
  linhasResposta: z.number().int().min(0).max(40).default(8),
  /** "linhas": pautado; "espaco": espaço em branco (ex.: para cálculos). */
  estiloResposta: z.enum(["linhas", "espaco"]).default("linhas"),
  respostaEsperada: z.string().optional(),
});

export const QuestaoSchema = z.discriminatedUnion("tipo", [
  QuestaoObjetivaBaseSchema,
  QuestaoVFSchema,
  QuestaoDiscursivaSchema,
]);

export const MODELOS_CABECALHO = ["newton", "personalizado"] as const;
export const TIPOS_AVALIACAO = ["Avaliação", "Prova", "Trabalho", "Recuperação"] as const;
export const PERIODOS = ["1º Trimestre", "2º Trimestre", "3º Trimestre"] as const;

export const CabecalhoSchema = z.object({
  /** "newton": cabeçalho do Colégio Newton Guimarães (escola e logo fixos). "personalizado": mesmo formato, campos livres. */
  modelo: z.enum(MODELOS_CABECALHO).default("personalizado"),
  escola: z.string().default(""),
  logoUrl: z.string().url().optional(),
  professor: z.string().default(""),
  /** Imprime "Prof.ª" em vez de "Prof.". */
  professora: z.boolean().default(false),
  disciplina: z.string().default(""),
  turma: z.string().default(""),
  data: z.string().default(""), // ISO yyyy-mm-dd
  periodo: z.string().default(""), // um de PERIODOS (string para aceitar valores antigos)
  /** Sai na 2ª linha do cabeçalho: "<TIPO> DE <DISCIPLINA>". */
  tipoAvaliacao: z.enum(TIPOS_AVALIACAO).default("Avaliação"),
  valorTotal: z.number().min(0).max(10).optional(), // 0,0 a 10,0
  instrucoes: z.string().default(""), // markdown
  /** 1 aluno ou dupla (2 linhas "Aluno / Nº"). */
  alunos: z.union([z.literal(1), z.literal(2)]).default(1),
  camposAluno: z.object({
    nome: z.boolean().default(true),
    numero: z.boolean().default(true),
    turma: z.boolean().default(false),
  }),
});

export const ConfigImpressaoSchema = z.object({
  colunas: z.union([z.literal(1), z.literal(2)]).default(1),
  tamanhoFonte: z.number().min(9).max(14).default(11),
  incluirFolhaRespostas: z.boolean().default(false),
  /** Quadro "Questão × Resposta" no pé da última página da prova. */
  quadroRespostas: z.boolean().default(false),
  /** Onde fica o quadro: no pé da última/1ª/2ª página, ou no começo (acima/abaixo do formulário). */
  posicaoQuadro: z.enum(["ultima", "pagina1", "pagina2", "antesFormulario", "depoisFormulario"]).default("ultima"),
  /** Valor da questão: "(0,5 pontos)" ou "(0,5)". */
  formatoValor: z.enum(["extenso", "curto"]).default("extenso"),
  /** Onde o valor aparece: à direita do enunciado ou logo após o número. */
  posicaoValor: z.enum(["direita", "antes"]).default("direita"),
  numeroVersoes: z.number().int().min(1).max(6).default(1),
  embaralharQuestoes: z.boolean().default(false),
  semente: z.number().int().default(() => Math.floor(Math.random() * 1e9)),
});

export const FormularioSchema = z.object({
  incluir: z.boolean().default(false),
  titulo: z.string().default("Formulário"),
  colunas: z.number().int().min(1).max(4).default(3),
  /** Cada item é uma célula (Markdown + LaTeX); quebras de linha viram linhas dentro da célula. */
  itens: z.array(z.object({ id: z.string().uuid(), texto: z.string() })).default([]),
});

export const ProvaSchema = z
  .object({
    versaoSchema: z.literal(1),
    // Título é só o nome da prova na lista; não é impresso e pode ficar vazio.
    titulo: z.string(),
    cabecalho: CabecalhoSchema,
    formulario: FormularioSchema.default({}),
    questoes: z.array(QuestaoSchema),
    impressao: ConfigImpressaoSchema,
  })
  .superRefine((prova, ctx) => {
    prova.questoes.forEach((q, i) => {
      if (q.tipo === "objetiva" && !q.alternativas.some((a) => a.id === q.respostaCorretaId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "A resposta correta precisa ser uma das alternativas",
          path: ["questoes", i, "respostaCorretaId"],
        });
      }
    });
  });

export type Prova = z.infer<typeof ProvaSchema>;
export type Questao = z.infer<typeof QuestaoSchema>;
export type QuestaoObjetiva = z.infer<typeof QuestaoObjetivaBaseSchema>;
export type QuestaoVF = z.infer<typeof QuestaoVFSchema>;
export type QuestaoDiscursiva = z.infer<typeof QuestaoDiscursivaSchema>;
export type TipoQuestao = Questao["tipo"];
export type Alternativa = z.infer<typeof AlternativaSchema>;
export type Afirmacao = z.infer<typeof AfirmacaoSchema>;
export type Cabecalho = z.infer<typeof CabecalhoSchema>;
export type ConfigImpressao = z.infer<typeof ConfigImpressaoSchema>;
export type Imagem = z.infer<typeof ImagemSchema>;
export type ModeloCabecalho = Cabecalho["modelo"];
export type Formulario = z.infer<typeof FormularioSchema>;

export const NOMES_TIPO: Record<TipoQuestao, string> = {
  objetiva: "Objetiva",
  vf: "Verdadeiro ou falso",
  discursiva: "Discursiva",
};
