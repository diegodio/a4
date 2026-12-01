/**
 * Lê um arquivo de imagem e devolve um data URL redimensionado (máx. `maxLado` px no maior lado).
 * Usa WebP (preserva transparência) quando o navegador suporta; senão JPEG com fundo branco.
 */
export async function redimensionarImagem(arquivo: File, maxLado = 1600, qualidade = 0.85): Promise<string> {
  if (!arquivo.type.startsWith("image/")) throw new Error("O arquivo escolhido não é uma imagem.");
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * escala));
  const h = Math.max(1, Math.round(bitmap.height * escala));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível processar a imagem.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const webp = canvas.toDataURL("image/webp", qualidade);
  if (webp.startsWith("data:image/webp")) return webp;
  // fallback JPEG: pinta fundo branco por baixo
  const fundo = document.createElement("canvas");
  fundo.width = w;
  fundo.height = h;
  const fctx = fundo.getContext("2d")!;
  fctx.fillStyle = "#fff";
  fctx.fillRect(0, 0, w, h);
  fctx.drawImage(canvas, 0, 0);
  return fundo.toDataURL("image/jpeg", qualidade);
}
