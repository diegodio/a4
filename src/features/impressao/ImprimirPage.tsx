import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Printer, TriangleAlert } from "lucide-react";
import { useProva } from "@/features/provas/hooks";
import { gerarVersoes } from "@/domain/versoes";
import { validarProva } from "@/domain/validar";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select";
import { ProvaImpressa } from "./ProvaImpressa";
import { GabaritoImpresso } from "./GabaritoImpresso";

/** Espera fontes e imagens carregarem antes de imprimir. */
export async function aguardarRecursos(raiz: HTMLElement | null) {
  await document.fonts.ready;
  const imgs = Array.from(raiz?.querySelectorAll("img") ?? []);
  await Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
  // dá tempo de recalcular o espaço do quadro de respostas depois das fontes/imagens
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}

/**
 * CSS de páginas nomeadas para o rodapé (margin boxes do @page).
 * O contador de páginas não reinicia entre versões no Chrome; por isso, ao imprimir todas as
 * versões num arquivo só, o rodapé mostra apenas "Versão X" (sem número de página).
 */
function cssRodapes(letras: string[], multiplas: boolean, comPagina: boolean) {
  const rodape = (nome: string, texto: string, pagina: boolean) =>
    `@page ${nome} { @bottom-center { content: "${texto}"${pagina ? " counter(page)" : ""}; font: 8pt "Source Serif 4", Georgia, serif; color: #555; } }`;
  return [
    ...letras.map((l) => {
      const texto = multiplas ? (comPagina ? `Versão ${l} — página ` : `Versão ${l}`) : "Página ";
      return `.pagina-${l} { page: versao-${l}; }\n${rodape(`versao-${l}`, texto, comPagina || !multiplas)}`;
    }),
    `.pagina-gabarito { page: gabarito; }\n${rodape("gabarito", "Gabarito — página ", true)}`,
  ].join("\n");
}

export default function ImprimirPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data, isLoading } = useProva(id);
  const ref = useRef<HTMLDivElement>(null);
  const [preparando, setPreparando] = useState(false);

  const modo = params.get("modo") === "gabarito" ? "gabarito" : "aluno";
  const versaoParam = params.get("versao") ?? "A";
  const prova = data?.documento;

  const versoes = useMemo(() => (prova ? gerarVersoes(prova) : []), [prova]);
  const validacao = useMemo(() => (prova ? validarProva(prova) : null), [prova]);
  const visiveis = versaoParam === "todas" ? versoes : versoes.filter((v) => v.letra === versaoParam).slice(0, 1);
  const bloqueado = !!validacao && !validacao.valida;

  const imprimir = async () => {
    setPreparando(true);
    try {
      await aguardarRecursos(ref.current);
    } finally {
      setPreparando(false);
    }
    window.print();
  };

  const auto = params.get("auto") === "1";
  useEffect(() => {
    if (auto && prova && !bloqueado) {
      const p = new URLSearchParams(params);
      p.delete("auto");
      setParams(p, { replace: true });
      void imprimir();
    }
  }, [auto, prova, bloqueado]);

  useEffect(() => {
    if (prova) document.title = `${modo === "gabarito" ? "Gabarito" : "Prova"} — ${prova.titulo.trim() || "Sem título"} · A4`;
    return () => {
      document.title = "A4";
    };
  }, [prova, modo]);

  if (isLoading) return <p className="p-8 text-sm text-muted-foreground">Carregando…</p>;
  if (!prova) {
    return (
      <div className="p-8">
        <p>Prova não encontrada.</p>
        <Link to="/" className="text-primary underline">
          Voltar à lista
        </Link>
      </div>
    );
  }

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    p.set(k, v);
    setParams(p, { replace: true });
  };

  return (
    <div className="min-h-full bg-background print:bg-white">
      <style>{cssRodapes(versoes.map((v) => v.letra), versoes.length > 1, modo === "gabarito" || visiveis.length === 1)}</style>
      <div className="nao-imprimir sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b bg-card px-4 py-2">
        <Button asChild variant="ghost" size="sm">
          <Link to={`/prova/${id}`}>
            <ArrowLeft /> Editor
          </Link>
        </Button>
        <span className="text-sm font-medium">{prova.titulo.trim() || "Sem título"}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="text-xs text-muted-foreground" htmlFor="imp-modo">
            Conteúdo
          </label>
          <NativeSelect id="imp-modo" value={modo} onChange={(e) => set("modo", e.target.value)}>
            <option value="aluno">Prova</option>
            <option value="gabarito">Gabarito</option>
          </NativeSelect>
          {modo === "aluno" && (
            <>
              <label className="text-xs text-muted-foreground" htmlFor="imp-versao">
                Versão
              </label>
              <NativeSelect id="imp-versao" value={versaoParam} onChange={(e) => set("versao", e.target.value)}>
                {versoes.map((v) => (
                  <option key={v.letra} value={v.letra}>
                    {v.letra}
                  </option>
                ))}
                {versoes.length > 1 && <option value="todas">Todas</option>}
              </NativeSelect>
            </>
          )}
          <Button onClick={imprimir} disabled={bloqueado || preparando}>
            <Printer /> {preparando ? "Preparando…" : "Imprimir / Salvar PDF"}
          </Button>
        </div>
        {bloqueado && validacao && (
          <div role="alert" className="basis-full rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm">
            <div className="flex items-center gap-1.5 font-medium text-destructive">
              <TriangleAlert className="h-4 w-4" /> Corrija antes de imprimir:
            </div>
            <ul className="ml-6 list-disc">
              {validacao.erros.slice(0, 8).map((e, i) => (
                <li key={i}>{e.mensagem}</li>
              ))}
              {validacao.erros.length > 8 && <li>… e mais {validacao.erros.length - 8}.</li>}
            </ul>
          </div>
        )}
        <p className="basis-full text-xs text-muted-foreground">
          Dica: na janela de impressão, escolha “Salvar como PDF”, papel A4, margens “Padrão” e desmarque “Cabeçalhos e rodapés”.
        </p>
      </div>

      <div ref={ref} className="flex flex-col items-center gap-6 py-6 print:block print:p-0">
        {modo === "gabarito" ? (
          <div className="pagina-gabarito shadow-md print:shadow-none">
            <GabaritoImpresso prova={prova} versoes={versoes} />
          </div>
        ) : (
          visiveis.map((v) => (
            <div key={v.letra} className={`pagina-${v.letra} shadow-md print:shadow-none folha-bloco`}>
              <ProvaImpressa prova={prova} versao={v} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
