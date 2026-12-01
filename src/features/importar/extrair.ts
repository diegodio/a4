/**
 * Extrai linhas de texto de PDF (pdf.js) ou DOCX (mammoth), na ordem de leitura.
 * As bibliotecas são carregadas sob demanda, só quando o professor importa um arquivo.
 */

interface ItemTexto {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Agrupa itens em linhas pela coordenada y e junta os textos da esquerda para a direita. */
function linhasDe(itens: ItemTexto[]): { y: number; texto: string }[] {
  const ordenados = [...itens].sort((a, b) => b.y - a.y || a.x - b.x);
  const linhas: { y: number; itens: ItemTexto[] }[] = [];
  for (const it of ordenados) {
    const tol = Math.max(2, it.h * 0.5);
    const l = linhas.find((x) => Math.abs(x.y - it.y) <= tol);
    if (l) l.itens.push(it);
    else linhas.push({ y: it.y, itens: [it] });
  }
  return linhas
    .sort((a, b) => b.y - a.y)
    .map((l) => {
      const its = l.itens.sort((a, b) => a.x - b.x);
      let texto = "";
      let fim = -Infinity;
      for (const it of its) {
        const gap = it.x - fim;
        if (texto && gap > Math.max(1, it.h * 0.15) && !texto.endsWith(" ") && !it.str.startsWith(" ")) texto += " ";
        texto += it.str;
        fim = it.x + it.w;
      }
      return { y: l.y, texto: texto.trim() };
    })
    .filter((l) => l.texto);
}

/**
 * Página em duas colunas: itens que não cruzam o meio vão para a coluna da esquerda/direita.
 * Faixas de linhas inteiras (que cruzam o meio, ex.: cabeçalho, quadro) quebram os blocos.
 */
function ordenarColunas(itens: ItemTexto[], largura: number): string[] {
  const meio = largura / 2;
  const cruza = (it: ItemTexto) => it.x < meio - 4 && it.x + it.w > meio + 4;
  const linhasTodas = linhasDe(itens);
  // y das linhas que têm algum item atravessando o meio = linha de largura total
  const yLargos = new Set<number>();
  for (const it of itens) if (cruza(it)) yLargos.add(Math.round(it.y));
  const ehLarga = (y: number) => [...yLargos].some((yy) => Math.abs(yy - y) <= 2);

  const saida: string[] = [];
  let bloco: ItemTexto[] = [];
  const despejar = () => {
    if (!bloco.length) return;
    saida.push(...linhasDe(bloco.filter((i) => i.x + i.w / 2 < meio)).map((l) => l.texto));
    saida.push(...linhasDe(bloco.filter((i) => i.x + i.w / 2 >= meio)).map((l) => l.texto));
    bloco = [];
  };
  for (const l of linhasTodas) {
    const doY = itens.filter((i) => Math.abs(i.y - l.y) <= Math.max(2, i.h * 0.5));
    if (ehLarga(l.y)) {
      despejar();
      saida.push(l.texto);
    } else bloco.push(...doY);
  }
  despejar();
  return saida;
}

export async function extrairLinhasPdf(dados: ArrayBuffer): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(dados) }).promise;
  const linhas: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const pagina = await doc.getPage(p);
    const conteudo = await pagina.getTextContent();
    const itens: ItemTexto[] = [];
    for (const it of conteudo.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      itens.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) });
    }
    linhas.push(...ordenarColunas(itens, pagina.view[2] - pagina.view[0]));
  }
  await doc.destroy();
  return linhas;
}

export async function extrairLinhasDocx(dados: ArrayBuffer): Promise<string[]> {
  // build de navegador do mammoth (sem dependências de Node)
  const mod = (await import("mammoth/mammoth.browser.min.js")) as unknown as {
    default?: { extractRawText: (o: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }> };
    extractRawText?: (o: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
  };
  const mammoth = mod.extractRawText ? mod : mod.default!;
  const r = await mammoth.extractRawText!({ arrayBuffer: dados });
  return r.value.split(/\r?\n/);
}

export class ErroImportacao extends Error {}

export async function extrairLinhas(arquivo: File): Promise<string[]> {
  const nome = arquivo.name.toLowerCase();
  const dados = await arquivo.arrayBuffer();
  if (nome.endsWith(".pdf") || arquivo.type === "application/pdf") return extrairLinhasPdf(dados);
  if (nome.endsWith(".docx")) return extrairLinhasDocx(dados);
  if (nome.endsWith(".doc"))
    throw new ErroImportacao("Arquivos .doc (Word antigo) não podem ser lidos no navegador. No Word, use “Salvar como” → .docx ou PDF e importe de novo.");
  throw new ErroImportacao("Formato não suportado. Envie um arquivo PDF ou DOCX.");
}
