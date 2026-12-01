import { describe, expect, it } from "vitest";
import { gerarVersao, gerarVersoes } from "./versoes";
import { gerarGabarito } from "./gabarito";
import { validarProva } from "./validar";
import { mulberry32, embaralhar } from "./rng";
import { novaAfirmacao, novaAlternativa, novaProva, novaQuestao, duplicarQuestao } from "./fabrica";
import { migrarProva } from "./migrar";
import { ProvaSchema, type Prova, type QuestaoObjetiva } from "./prova";
import { situacaoPontos } from "./pontos";

function objetiva(enunciado: string, textos: string[], correta: number, valor = 1): QuestaoObjetiva {
  const alternativas = textos.map((t) => novaAlternativa(t));
  return {
    id: crypto.randomUUID(),
    tipo: "objetiva",
    enunciado,
    valor,
    embaralharAlternativas: true,
    alternativas,
    respostaCorretaId: alternativas[correta].id,
  };
}

function provaExemplo(numeroVersoes = 4): Prova {
  const p = novaProva("Física — Cinemática");
  p.impressao = { ...p.impressao, numeroVersoes, embaralharQuestoes: true, semente: 12345 };
  p.questoes = [
    objetiva("Velocidade média de $\\Delta s = 100\\,m$ em $10\\,s$?", ["1 m/s", "10 m/s", "100 m/s", "0,1 m/s"], 1, 2),
    objetiva("Unidade de aceleração no SI?", ["m/s", "m/s²", "N", "J", "W"], 1, 2),
    { ...novaQuestao("vf"), enunciado: "Julgue.", afirmacoes: [novaAfirmacao("A", true), novaAfirmacao("B", false), novaAfirmacao("C", false)] },
    { ...novaQuestao("discursiva", 3), enunciado: "Explique MRU.", respostaEsperada: "Velocidade constante." },
    objetiva("Qual é a maior?", ["1", "2", "3"], 2, 1),
  ];
  return p;
}

describe("rng", () => {
  it("mulberry32 é determinístico", () => {
    const a = mulberry32(42), b = mulberry32(42);
    const sa = Array.from({ length: 10 }, a), sb = Array.from({ length: 10 }, b);
    expect(sa).toEqual(sb);
    expect(sa.every((x) => x >= 0 && x < 1)).toBe(true);
  });
  it("embaralhar não altera o original e preserva os itens", () => {
    const orig = [1, 2, 3, 4, 5, 6];
    const r = embaralhar(orig, mulberry32(1));
    expect(orig).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...r].sort()).toEqual(orig);
  });
});

describe("versões", () => {
  it("a mesma semente gera sempre as mesmas versões", () => {
    const p = provaExemplo();
    const v1 = gerarVersoes(p), v2 = gerarVersoes(structuredClone(p));
    const ids = (vs: typeof v1) => vs.map((v) => v.questoes.map((q) => [q.questao.id, q.letraCorreta, q.questao.tipo === "objetiva" ? q.questao.alternativas.map((a) => a.id) : []]));
    expect(ids(v1)).toEqual(ids(v2));
  });

  it("sementes diferentes produzem ordens diferentes", () => {
    const p = provaExemplo(6);
    const q = { ...p, impressao: { ...p.impressao, semente: 999 } };
    const ordem = (x: Prova) => gerarVersoes(x).slice(1).map((v) => v.questoes.map((n) => n.questao.id).join()).join("|");
    expect(ordem(p)).not.toEqual(ordem(q));
  });

  it("versão A é idêntica ao original", () => {
    const p = provaExemplo();
    const a = gerarVersao(p, 0);
    expect(a.letra).toBe("A");
    expect(a.embaralhada).toBe(false);
    expect(a.questoes.map((q) => q.questao)).toEqual(p.questoes);
    expect(a.questoes.map((q) => q.numero)).toEqual([1, 2, 3, 4, 5]);
  });

  it("gera letras A, B, C… conforme numeroVersoes", () => {
    expect(gerarVersoes(provaExemplo(3)).map((v) => v.letra)).toEqual(["A", "B", "C"]);
  });

  it("não embaralha a ordem das questões quando embaralharQuestoes = false", () => {
    const p = provaExemplo();
    p.impressao.embaralharQuestoes = false;
    for (const v of gerarVersoes(p)) expect(v.questoes.map((q) => q.questao.id)).toEqual(p.questoes.map((q) => q.id));
  });

  it("respeita embaralharAlternativas = false", () => {
    const p = provaExemplo(6);
    const q0 = p.questoes[0] as QuestaoObjetiva;
    p.questoes[0] = { ...q0, embaralharAlternativas: false };
    for (const v of gerarVersoes(p)) {
      const q = v.questoes.find((x) => x.questao.id === q0.id)!.questao as QuestaoObjetiva;
      expect(q.alternativas.map((a) => a.id)).toEqual(q0.alternativas.map((a) => a.id));
    }
  });
});

describe("gabarito", () => {
  it("a letra correta continua apontando para a alternativa certa após embaralhar", () => {
    const p = provaExemplo(6);
    const corretoPorQuestao = new Map(
      p.questoes.filter((q): q is QuestaoObjetiva => q.tipo === "objetiva").map((q) => [q.id, q.alternativas.find((a) => a.id === q.respostaCorretaId)!.texto]),
    );
    for (const v of gerarVersoes(p)) {
      const gab = gerarGabarito(v);
      for (const item of gab) {
        const nv = v.questoes.find((q) => q.numero === item.numero)!;
        expect(item.questaoId).toBe(nv.questao.id);
        if (nv.questao.tipo === "objetiva") {
          const idx = item.resposta.charCodeAt(0) - 97;
          expect(nv.questao.alternativas[idx].texto).toBe(corretoPorQuestao.get(nv.questao.id));
        }
      }
    }
  });

  it("formata V/F e discursiva", () => {
    const gab = gerarGabarito(gerarVersao(provaExemplo(), 0));
    expect(gab[1].resposta).toBe("b");
    expect(gab[2].resposta).toBe("V F F");
    expect(gab[3].resposta).toBe("Discursiva — Velocidade constante.");
    expect(gab[3].valor).toBe(3);
  });

  it("V/F embaralhado mantém o gabarito coerente com as afirmações", () => {
    const p = provaExemplo(6);
    for (const v of gerarVersoes(p)) {
      const nv = v.questoes.find((q) => q.questao.tipo === "vf")!;
      const item = gerarGabarito(v).find((g) => g.numero === nv.numero)!;
      if (nv.questao.tipo !== "vf") throw new Error();
      expect(item.resposta).toBe(nv.questao.afirmacoes.map((a) => (a.verdadeira ? "V" : "F")).join(" "));
    }
  });
});

describe("validação", () => {
  it("prova exemplo é válida", () => {
    const r = validarProva(provaExemplo());
    expect(r.erros).toEqual([]);
    expect(r.valida).toBe(true);
    expect(ProvaSchema.safeParse(provaExemplo()).success).toBe(true);
  });

  it("acusa resposta correta inexistente", () => {
    const p = provaExemplo();
    const q = p.questoes[0] as QuestaoObjetiva;
    p.questoes[0] = { ...q, respostaCorretaId: crypto.randomUUID() };
    const r = validarProva(p);
    expect(r.valida).toBe(false);
    expect(r.erros).toContainEqual(expect.objectContaining({ questaoId: q.id, campo: "respostaCorretaId" }));
    expect(r.erros[0].mensagem).toMatch(/Questão 1/);
    // o schema zod também rejeita
    const z = ProvaSchema.safeParse(p);
    expect(z.success).toBe(false);
    if (!z.success) expect(z.error.issues[0].message).toBe("A resposta correta precisa ser uma das alternativas");
  });

  it("acusa enunciado e alternativas vazias", () => {
    const p = provaExemplo();
    p.questoes.push(novaQuestao("objetiva"));
    const r = validarProva(p);
    const doNovo = r.erros.filter((e) => e.questaoId === p.questoes[5].id);
    expect(doNovo.map((e) => e.campo)).toEqual(expect.arrayContaining(["enunciado", "alternativas.0.texto"]));
  });

  it("valor total diferente é aviso, não erro", () => {
    const p = provaExemplo();
    p.cabecalho.valorTotal = 10;
    const r = validarProva(p);
    expect(r.valida).toBe(true);
    expect(r.avisos).toHaveLength(1);
    expect(situacaoPontos(p)).toMatchObject({ soma: 9, total: 10, bate: false, diferenca: 1 });
  });
});

describe("fábrica e migração", () => {
  it("duplicar troca IDs e mantém a resposta correta", () => {
    const q = objetiva("x", ["a", "b", "c"], 2);
    const d = duplicarQuestao(q) as QuestaoObjetiva;
    expect(d.id).not.toBe(q.id);
    expect(d.alternativas[2].id).toBe(d.respostaCorretaId);
    expect(d.alternativas.map((a) => a.texto)).toEqual(["a", "b", "c"]);
  });

  it("migrar aceita v1 e rejeita versões futuras", () => {
    const p = provaExemplo();
    expect(migrarProva(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(() => migrarProva({ ...p, versaoSchema: 99 })).toThrow();
  });

  it("aceita imagem em data: URL", () => {
    const p = provaExemplo();
    p.questoes[0] = { ...p.questoes[0], imagem: { url: "data:image/png;base64,iVBORw0KGgo=", larguraPct: 60 } };
    expect(ProvaSchema.safeParse(p).success).toBe(true);
  });
});

describe("cabeçalho e título", () => {
  it("título vazio não impede a exportação", () => {
    const p = provaExemplo();
    p.titulo = "";
    expect(validarProva(p).valida).toBe(true);
    expect(ProvaSchema.safeParse(p).success).toBe(true);
  });

  it("prova antiga sem modelo de cabeçalho vira 'personalizado'", () => {
    const p = provaExemplo();
    const { modelo: _m, ...semModelo } = p.cabecalho;
    const migrada = migrarProva(JSON.parse(JSON.stringify({ ...p, cabecalho: semModelo })));
    expect(migrada.cabecalho.modelo).toBe("personalizado");
  });

  it("preset Newton fixa escola e logo; personalizado usa os campos", async () => {
    const { resolverCabecalho } = await import("./cabecalhos");
    const p = provaExemplo();
    expect(resolverCabecalho({ ...p.cabecalho, modelo: "newton", escola: "X" })).toMatchObject({
      escola: "COLÉGIO ESTADUAL CÍVICO-MILITAR PROF. NEWTON GUIMARÃES",
      fixo: true,
    });
    expect(resolverCabecalho({ ...p.cabecalho, modelo: "personalizado", escola: "Escola Y" })).toMatchObject({ escola: "Escola Y", fixo: false });
  });
});

describe("discursiva", () => {
  it("estiloResposta padrão é 'linhas' e aceita 'espaco'", () => {
    const p = provaExemplo();
    const antiga = JSON.parse(JSON.stringify(p));
    delete antiga.questoes[3].estiloResposta;
    expect(migrarProva(antiga).questoes[3]).toMatchObject({ tipo: "discursiva", estiloResposta: "linhas" });
    const q = p.questoes[3];
    if (q.tipo !== "discursiva") throw new Error();
    p.questoes[3] = { ...q, estiloResposta: "espaco" };
    expect(ProvaSchema.safeParse(p).success).toBe(true);
  });
});

describe("tipo de avaliação", () => {
  it("prova antiga ganha tipo 'Avaliação'; tipos válidos são aceitos", () => {
    const p = provaExemplo();
    const antiga = JSON.parse(JSON.stringify(p));
    delete antiga.cabecalho.tipoAvaliacao;
    expect(migrarProva(antiga).cabecalho.tipoAvaliacao).toBe("Avaliação");
    expect(ProvaSchema.safeParse({ ...p, cabecalho: { ...p.cabecalho, tipoAvaliacao: "Recuperação" } }).success).toBe(true);
  });
});

describe("valor da prova", () => {
  it("formata com vírgula e 1 casa", async () => {
    const { fmtValorProva } = await import("./formato");
    expect(fmtValorProva(3)).toBe("3,0");
    expect(fmtValorProva(2.5)).toBe("2,5");
    expect(fmtValorProva(10)).toBe("10,0");
    expect(fmtValorProva(7.25)).toBe("7,25");
  });
  it("só aceita de 0,0 a 10,0", () => {
    const p = provaExemplo();
    p.cabecalho.valorTotal = 12;
    expect(validarProva(p).erros.map((e) => e.mensagem)).toContain("O valor da prova deve estar entre 0,0 e 10,0.");
    p.cabecalho.valorTotal = 10;
    expect(validarProva(p).erros).toEqual([]);
  });
});
