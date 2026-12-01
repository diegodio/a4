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
