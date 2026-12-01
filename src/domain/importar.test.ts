import { describe, expect, it } from "vitest";
import { interpretarTextoProva, extrairCabecalho } from "./importar";
import { ProvaSchema } from "./prova";
import { novaProva } from "./fabrica";

const MODELO = `COLÉGIO ESTADUAL CÍVICO-MILITAR PROF. NEWTON GUIMARÃES
Nota
Aluno: ________________________________________ Nº. ____
Data ___/___/___ Valor: 3,0 Série: ______
3º TRIMESTRE
AVALIAÇÃO DE FÍSICA – VERSÃO H
Prof: Diego
Formulário
𝑣= λ·𝑓
QUESTÃO 1 (0,5) Sobre as ondas e suas
características, assinale a alternativa correta:
(a) O som é uma onda eletromagnética e, por
isso, consegue se propagar no vácuo.
(b) A luz é uma onda mecânica, pois precisa
de um meio material para se propagar.
(c) Uma onda transporta energia de um ponto
a outro sem transportar matéria.
(d) Em uma onda transversal, as partículas do
meio vibram na mesma direção em que a onda
se propaga.
(e) As ondas sonoras que se propagam no ar
são ondas transversais.
QUESTÃO 2 (0,5) Uma onda produzida em uma
corda tem período de 0,01 s. Qual é a frequência
dessa onda?
QUESTÃO 3 (0,5) Um diapasão emite um som
de frequência 1700 Hz.
QUADRO DE RESPOSTAS
Questão 1 2 3
Resposta`;

describe("importação", () => {
  it("reconhece questões, valores e alternativas do modelo", () => {
    const r = interpretarTextoProva(MODELO.split("\n"));
    expect(r.questoes).toHaveLength(3);
    const [q1, q2, q3] = r.questoes;
    expect(q1).toMatchObject({ tipo: "objetiva", valor: 0.5, importada: true });
    expect(q1.enunciado).toBe("Sobre as ondas e suas características, assinale a alternativa correta:");
    if (q1.tipo !== "objetiva") throw new Error();
    expect(q1.alternativas).toHaveLength(5);
    expect(q1.alternativas[3].texto).toBe("Em uma onda transversal, as partículas do meio vibram na mesma direção em que a onda se propaga.");
    expect(q2).toMatchObject({ tipo: "discursiva", valor: 0.5, enunciado: "Uma onda produzida em uma corda tem período de 0,01 s. Qual é a frequência dessa onda?" });
    expect(q3.enunciado).toBe("Um diapasão emite um som de frequência 1700 Hz.");
    // resultado é um documento válido
    const p = { ...novaProva(""), questoes: r.questoes };
    expect(ProvaSchema.safeParse(p).success).toBe(true);
  });

  it("lê o cabeçalho", () => {
    expect(extrairCabecalho(MODELO.split("QUESTÃO 1")[0])).toEqual({
      modelo: "newton",
      disciplina: "Física",
      tipoAvaliacao: "Avaliação",
      periodo: "3º Trimestre",
      professor: "Diego",
      valorTotal: 3,
    });
  });

  it("aceita numeração 1) / a) e V/F com ( )", () => {
    const r = interpretarTextoProva(
      ["Prova de Química", "1) Qual é o símbolo do sódio?", "a) S", "b) Na", "c) So", "2. Julgue:", "( ) A água ferve a 100 °C ao nível do mar.", "( ) O gelo é mais denso que a água.", "3 - Explique a fotossíntese."],
    );
    expect(r.questoes.map((q) => q.tipo)).toEqual(["objetiva", "vf", "discursiva"]);
    const vf = r.questoes[1];
    if (vf.tipo !== "vf") throw new Error();
    expect(vf.afirmacoes.map((a) => a.texto)).toEqual(["A água ferve a 100 °C ao nível do mar.", "O gelo é mais denso que a água."]);
  });

  it("não confunde números no meio do texto com novas questões", () => {
    const r = interpretarTextoProva(["1) Calcule:", "2) Outra", "5) não é a próxima", "3) Terceira"]);
    expect(r.questoes.map((q) => q.enunciado)).toEqual(["Calcule:", "Outra 5) não é a próxima", "Terceira"]);
  });

  it("avisa quando não encontra questões", () => {
    expect(interpretarTextoProva(["texto qualquer"]).avisos[0]).toMatch(/Nenhuma questão/);
  });
});
