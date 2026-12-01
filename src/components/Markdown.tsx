import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { cn } from "@/lib/utils";

const PLUGINS_REMARK = [remarkMath];
const PLUGINS_REHYPE: Parameters<typeof ReactMarkdown>[0]["rehypePlugins"] = [[rehypeKatex, { throwOnError: false, strict: false }]];
/** Fora do escopo do enunciado: viram texto simples. (HTML cru já não é renderizado pelo react-markdown.) */
const BLOQUEADOS = ["a", "img", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "table", "thead", "tbody", "tr", "th", "td", "pre"];

const componentesInline: Components = {
  p: ({ children }) => <span>{children}</span>,
};

interface Props {
  texto: string;
  /** Renderiza sem <p> (para alternativas, afirmações, campos curtos). */
  inline?: boolean;
  className?: string;
}

/**
 * Markdown simples (negrito, itálico, listas) + LaTeX ($...$ e $$...$$) via KaTeX.
 * Elementos fora da lista (links, imagens, títulos, HTML cru) são reduzidos a texto.
 */
/** `$$...$$` sozinho numa linha vira bloco (o remark-math só trata como bloco com $$ em linhas próprias). */
export function normalizarLatex(texto: string): string {
  return texto.replace(/^[ \t]*\$\$(.+?)\$\$[ \t]*$/gm, (_m, eq: string) => `$$\n${eq.trim()}\n$$`);
}

export const Markdown = memo(function Markdown({ texto, inline, className }: Props) {
  const Tag = inline ? "span" : "div";
  return (
    <Tag className={cn("md", className)}>
      <ReactMarkdown
        remarkPlugins={PLUGINS_REMARK}
        rehypePlugins={PLUGINS_REHYPE}
        disallowedElements={BLOQUEADOS}
        unwrapDisallowed
        components={inline ? componentesInline : undefined}
      >
        {normalizarLatex(texto)}
      </ReactMarkdown>
    </Tag>
  );
});
