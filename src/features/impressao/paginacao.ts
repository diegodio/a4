/**
 * Simula a paginação da folha impressa (A4, margens de 15 mm → 267 mm úteis) para saber
 * quanto espaço em branco colocar antes do quadro de respostas, de modo que ele fique
 * no pé da última página. Questões não se quebram entre páginas (break-inside: avoid).
 * Todas as medidas em px CSS (96 px por polegada).
 */

export const PX_POR_MM = 96 / 25.4;
export const ALTURA_UTIL = 267 * PX_POR_MM;
/** Folga para arredondamentos, evitando que o quadro escorregue para a página seguinte. */
export const FOLGA = 3 * PX_POR_MM;
const TOL = 0.5;

/** Distribui blocos em 2 colunas de altura `h`; devolve quantos couberam. */
function preencherDuasColunas(blocos: number[], h: number): number {
  let i = 0;
  for (let col = 0; col < 2; col++) {
    let y = 0;
    while (i < blocos.length && (y === 0 || y + blocos[i] <= h + TOL)) {
      if (y === 0 && blocos[i] > h + TOL && col === 1) return i; // não cabe nem sozinho
      y += blocos[i];
      i++;
    }
  }
  return i;
}

/** Menor altura de coluna em que os blocos cabem em 2 colunas (balanceamento da última página). */
export function alturaBalanceada(blocos: number[]): number {
  if (blocos.length === 0) return 0;
  let lo = Math.max(...blocos);
  let hi = blocos.reduce((s, b) => s + b, 0);
  for (let k = 0; k < 40 && hi - lo > 0.5; k++) {
    const meio = (lo + hi) / 2;
    if (preencherDuasColunas(blocos, meio) === blocos.length) hi = meio;
    else lo = meio;
  }
  return hi;
}

/** Altura usada na última página depois de todas as questões. */
export function alturaUsadaUltimaPagina(inicio: number, blocos: number[], colunas: 1 | 2, pagina = ALTURA_UTIL): number {
  if (colunas === 1) {
    let y = inicio;
    for (const b of blocos) {
      if (y > 0 && y + b > pagina + TOL) y = 0;
      y += b;
      while (y > pagina + TOL) y -= pagina; // bloco maior que a página (quebra forçada)
    }
    return y;
  }
  let i = 0;
  let topo = inicio;
  for (let guarda = 0; guarda < 500; guarda++) {
    const disp = pagina - topo;
    const resto = blocos.slice(i);
    if (preencherDuasColunas(resto, disp) === resto.length) return topo + alturaBalanceada(resto);
    const n = preencherDuasColunas(resto, disp);
    i += Math.max(1, n);
    topo = 0;
    if (i >= blocos.length) return 0;
  }
  return 0;
}

/** Espaço (px) a inserir antes do quadro para que ele termine no pé da página. */
export function espacoAntesDoQuadro(usado: number, alturaQuadro: number, pagina = ALTURA_UTIL): number {
  const restante = pagina - usado;
  const espaco = restante >= alturaQuadro + FOLGA ? restante - alturaQuadro : restante + pagina - alturaQuadro;
  return Math.max(0, espaco - FOLGA);
}

/**
 * Quantos blocos cabem nas páginas 1..n, reservando `reserva` px no pé da página n
 * (para o quadro de respostas). O restante continua na página n + 1.
 */
export function blocosAtePagina(inicio: number, blocos: number[], colunas: 1 | 2, n: number, reserva: number, pagina = ALTURA_UTIL): number {
  let i = 0;
  let topo = inicio;
  for (let pg = 1; pg <= n && i < blocos.length; pg++) {
    const disp = pagina - topo - (pg === n ? reserva : 0);
    if (colunas === 1) {
      let y = 0;
      while (i < blocos.length && (y + blocos[i] <= disp + TOL || (y === 0 && blocos[i] > pagina - topo && pg < n))) {
        y += blocos[i];
        i++;
      }
    } else {
      i += preencherDuasColunas(blocos.slice(i), disp);
    }
    topo = 0;
  }
  return i;
}

export interface PaginaSimulada {
  /** Índices [de, ate) dos blocos (questões) nesta página. */
  de: number;
  ate: number;
  /** Altura ocupada pelas questões nesta página (a partir de `topo`). */
  usado: number;
  /** Espaço já ocupado no topo da página (cabeçalho/formulário na 1ª). */
  topo: number;
  /** 2 colunas balanceadas (última página de um trecho), em vez de preencher a 1ª coluna inteira. */
  balanceada: boolean;
}

/**
 * Divide as questões em páginas, como o navegador faz ao imprimir.
 * `reserva` deixa espaço no pé da página `naPagina` (quadro de respostas); ali o trecho termina.
 */
export function paginar(
  inicio: number,
  blocos: number[],
  colunas: 1 | 2,
  reserva?: { naPagina: number; altura: number },
  pagina = ALTURA_UTIL,
): PaginaSimulada[] {
  const paginas: PaginaSimulada[] = [];
  let i = 0;
  let topo = inicio;
  for (let pg = 1; pg < 500; pg++) {
    const comReserva = reserva?.naPagina === pg;
    const disp = pagina - topo - (comReserva ? reserva!.altura : 0);
    const resto = blocos.slice(i);
    let k = 0;
    let usado = 0;
    let balanceada = false;
    if (colunas === 1) {
      while (k < resto.length && (usado + resto[k] <= disp + TOL || (usado === 0 && resto[k] > pagina - topo))) {
        usado += resto[k];
        k++;
      }
    } else if (preencherDuasColunas(resto, disp) === resto.length) {
      k = resto.length;
      balanceada = true;
      usado = alturaBalanceada(resto);
    } else {
      k = preencherDuasColunas(resto, disp);
      usado = disp;
      if (comReserva) {
        balanceada = true;
        usado = alturaBalanceada(resto.slice(0, k));
      }
    }
    if (k === 0 && topo === 0 && !comReserva && resto.length) {
      k = 1; // bloco maior que uma página inteira
      usado = resto[0];
    }
    paginas.push({ de: i, ate: i + k, usado, topo, balanceada });
    i += k;
    if (i >= blocos.length) break;
    topo = 0;
  }
  return paginas;
}
