import { describe, expect, it } from "vitest";
import { alturaBalanceada, alturaUsadaUltimaPagina, espacoAntesDoQuadro, FOLGA } from "./paginacao";

describe("paginação do quadro de respostas", () => {
  const P = 1000;
  it("1 coluna: soma até quebrar a página", () => {
    expect(alturaUsadaUltimaPagina(200, [300, 300], 1, P)).toBe(800);
    // terceiro bloco não cabe: vai para a página 2
    expect(alturaUsadaUltimaPagina(200, [300, 300, 300], 1, P)).toBe(300);
  });
  it("2 colunas: última página balanceada", () => {
    expect(alturaBalanceada([100, 100, 100, 100])).toBeCloseTo(200, 0);
    expect(alturaUsadaUltimaPagina(200, [100, 100, 100, 100], 2, P)).toBeCloseTo(400, 0);
    // 2 colunas de 800 na pág. 1 levam 16 blocos de 100; sobram 2 → pág. 2 com 100
    expect(alturaUsadaUltimaPagina(200, Array(18).fill(100), 2, P)).toBeCloseTo(100, 0);
  });
  it("quadro vai ao pé da página, ou ao pé da seguinte se não couber", () => {
    expect(espacoAntesDoQuadro(300, 100, P)).toBeCloseTo(600 - FOLGA, 5);
    expect(espacoAntesDoQuadro(950, 100, P)).toBeCloseTo(50 + 900 - FOLGA, 5);
  });
});

describe("quadro no pé de uma página específica", () => {
  const P = 1000;
  it("1 coluna: reserva o espaço do quadro na página escolhida", async () => {
    const { blocosAtePagina } = await import("./paginacao");
    // pág. 1: início 200, reserva 150 → cabem 650 → 2 blocos de 300
    expect(blocosAtePagina(200, Array(8).fill(300), 1, 1, 150, P)).toBe(2);
    // pág. 1 com 3 blocos (sem reserva), pág. 2 com reserva 150 → 850 → 2 blocos
    expect(blocosAtePagina(200, Array(8).fill(300), 1, 2, 150, P)).toBe(4);
    // prova menor que a página pedida: todos os blocos
    expect(blocosAtePagina(200, [100, 100], 1, 2, 150, P)).toBe(2);
  });
  it("2 colunas", async () => {
    const { blocosAtePagina } = await import("./paginacao");
    // pág. 1: 1000-200-200 = 600 por coluna → 6 + 6 blocos de 100
    expect(blocosAtePagina(200, Array(30).fill(100), 2, 1, 200, P)).toBe(12);
  });
});
