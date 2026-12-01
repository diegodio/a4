import { useId, useRef, useState, type ReactNode } from "react";
import { Bold, Italic, List, ListOrdered, Sigma } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Markdown } from "@/components/Markdown";
import { cn } from "@/lib/utils";

interface Props {
  id?: string;
  valor: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  invalido?: boolean;
  "aria-label"?: string;
  /** Mostra a prévia renderizada abaixo quando há formatação ou equação. */
  previa?: boolean;
}

/** Atalhos de LaTeX para Física/Matemática: rótulo visível → trecho inserido (| = posição do cursor). */
const SIMBOLOS: { rotulo: ReactNode; titulo: string; latex: string }[] = [
  { rotulo: "a⁄b", titulo: "Fração", latex: "\\frac{|}{}" },
  { rotulo: "x²", titulo: "Potência", latex: "^{|}" },
  { rotulo: "x₀", titulo: "Índice", latex: "_{|}" },
  { rotulo: "√", titulo: "Raiz quadrada", latex: "\\sqrt{|}" },
  { rotulo: <Markdown inline texto={"$\\vec{v}$"} />, titulo: "Vetor", latex: "\\vec{|}" },
  { rotulo: "Δ", titulo: "Delta", latex: "\\Delta " },
  { rotulo: "·", titulo: "Multiplicação (ponto)", latex: " \\cdot " },
  { rotulo: "×", titulo: "Multiplicação (×)", latex: " \\times " },
  { rotulo: "°", titulo: "Grau", latex: "^{\\circ}" },
  { rotulo: "±", titulo: "Mais ou menos", latex: " \\pm " },
  { rotulo: "≈", titulo: "Aproximadamente", latex: " \\approx " },
  { rotulo: "≠", titulo: "Diferente", latex: " \\neq " },
  { rotulo: "≤", titulo: "Menor ou igual", latex: " \\leq " },
  { rotulo: "≥", titulo: "Maior ou igual", latex: " \\geq " },
  { rotulo: "→", titulo: "Seta", latex: " \\rightarrow " },
  { rotulo: "∞", titulo: "Infinito", latex: "\\infty " },
  { rotulo: "α", titulo: "alfa", latex: "\\alpha " },
  { rotulo: "β", titulo: "beta", latex: "\\beta " },
  { rotulo: "θ", titulo: "teta", latex: "\\theta " },
  { rotulo: "λ", titulo: "lambda", latex: "\\lambda " },
  { rotulo: "μ", titulo: "mi", latex: "\\mu " },
  { rotulo: "π", titulo: "pi", latex: "\\pi " },
  { rotulo: "ρ", titulo: "rô", latex: "\\rho " },
  { rotulo: "ω", titulo: "ômega", latex: "\\omega " },
  { rotulo: "Ω", titulo: "Ômega (ohm)", latex: "\\Omega " },
  { rotulo: "m/s", titulo: "Unidade (texto reto)", latex: "\\,\\text{|}" },
];

function BotaoBarra({ titulo, onClick, children }: { titulo: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      onMouseDown={(e) => e.preventDefault()} // mantém a seleção do texto
      onClick={onClick}
      className="inline-flex h-7 min-w-7 items-center justify-center rounded-sm px-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4"
    >
      {children}
    </button>
  );
}

/** Insere `trecho` (com | marcando o cursor) num campo de texto controlado. */
function inserirNoCampo(el: HTMLTextAreaElement | null, valor: string, trecho: string, onChange: (v: string) => void) {
  const ini = el?.selectionStart ?? valor.length;
  const fim = el?.selectionEnd ?? valor.length;
  const marca = trecho.indexOf("|");
  const limpo = trecho.replace("|", "");
  onChange(valor.slice(0, ini) + limpo + valor.slice(fim));
  const pos = ini + (marca >= 0 ? marca : limpo.length);
  requestAnimationFrame(() => {
    el?.focus();
    el?.setSelectionRange(pos, pos);
  });
}

function PainelEquacao({ inicial, onInserir }: { inicial: string; onInserir: (latex: string, destaque: boolean) => void }) {
  const id = useId();
  const [latex, setLatex] = useState(inicial);
  const [destaque, setDestaque] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">Equação</div>
      <div className="flex flex-wrap gap-0.5" role="toolbar" aria-label="Símbolos">
        {SIMBOLOS.map((s) => (
          <button
            key={s.titulo}
            type="button"
            title={s.titulo}
            aria-label={s.titulo}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => inserirNoCampo(ref.current, latex, s.latex, setLatex)}
            className="h-7 min-w-7 rounded-sm border px-1 font-serif text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {s.rotulo}
          </button>
        ))}
      </div>
      <Textarea
        ref={ref}
        id={`${id}-latex`}
        aria-label="Equação em LaTeX"
        rows={2}
        autoFocus
        value={latex}
        placeholder="ex.: v = \frac{\Delta s}{\Delta t}"
        className="font-mono text-xs"
        onChange={(e) => setLatex(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && latex.trim()) {
            e.preventDefault();
            onInserir(latex.trim(), destaque);
          }
        }}
      />
      <div className="min-h-10 rounded-md border bg-white p-2 text-center text-zinc-900" aria-label="Prévia da equação">
        {latex.trim() ? <Markdown texto={`$$\n${latex}\n$$`} /> : <span className="text-xs text-zinc-400">A prévia aparece aqui</span>}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1.5 text-xs">
          <input type="checkbox" className="accent-[hsl(var(--primary))]" checked={destaque} onChange={(e) => setDestaque(e.target.checked)} />
          Em destaque (linha própria, centralizada)
        </label>
        <Button size="sm" className="ml-auto" disabled={!latex.trim()} onClick={() => onInserir(latex.trim(), destaque)}>
          Inserir
        </Button>
      </div>
    </div>
  );
}

/**
 * Pequeno editor de texto: campo simples + barra de botões (negrito, itálico, listas, equação).
 * O conteúdo continua sendo Markdown + LaTeX (fonte da verdade no JSON); os botões só inserem a marcação.
 */
export function EditorTexto({ id, valor, onChange, rows = 3, placeholder, invalido, previa = true, ...aria }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [eqAberta, setEqAberta] = useState(false);
  const [eqInicial, setEqInicial] = useState("");

  const envolver = (antes: string, depois = antes) => {
    const el = ref.current;
    const ini = el?.selectionStart ?? valor.length;
    const fim = el?.selectionEnd ?? valor.length;
    const sel = valor.slice(ini, fim);
    // desfaz se já estiver envolvido
    if (sel.startsWith(antes) && sel.endsWith(depois) && sel.length >= antes.length + depois.length) {
      const miolo = sel.slice(antes.length, sel.length - depois.length);
      onChange(valor.slice(0, ini) + miolo + valor.slice(fim));
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(ini, ini + miolo.length);
      });
      return;
    }
    onChange(valor.slice(0, ini) + antes + sel + depois + valor.slice(fim));
    requestAnimationFrame(() => {
      el?.focus();
      if (sel) el?.setSelectionRange(ini + antes.length, ini + antes.length + sel.length);
      else el?.setSelectionRange(ini + antes.length, ini + antes.length);
    });
  };

  const lista = (numerada: boolean) => {
    const el = ref.current;
    const ini = el?.selectionStart ?? valor.length;
    const fim = el?.selectionEnd ?? valor.length;
    const inicioLinha = valor.lastIndexOf("\n", ini - 1) + 1;
    const fimLinha = valor.indexOf("\n", fim);
    const ate = fimLinha === -1 ? valor.length : fimLinha;
    const linhas = valor.slice(inicioLinha, ate).split("\n");
    const novas = linhas.map((l, i) => (numerada ? `${i + 1}. ` : "- ") + l.replace(/^(\s*([-*]|\d+\.)\s+)/, ""));
    // lista em Markdown precisa de linha em branco antes
    const prefixo = inicioLinha > 0 && valor.slice(0, inicioLinha).trim() && !valor.slice(0, inicioLinha).endsWith("\n\n") ? "\n" : "";
    const bloco = prefixo + novas.join("\n");
    onChange(valor.slice(0, inicioLinha) + bloco + valor.slice(ate));
    requestAnimationFrame(() => {
      el?.focus();
      const pos = inicioLinha + bloco.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  const abrirEquacao = () => {
    const el = ref.current;
    const sel = el ? valor.slice(el.selectionStart, el.selectionEnd) : "";
    setEqInicial(sel.replace(/^\$+|\$+$/g, ""));
    setEqAberta(true);
  };

  const inserirEquacao = (latex: string, destaque: boolean) => {
    setEqAberta(false);
    const el = ref.current;
    const ini = el?.selectionStart ?? valor.length;
    const fim = el?.selectionEnd ?? valor.length;
    let trecho = destaque ? `$$${latex}$$` : `$${latex}$`;
    if (destaque) {
      if (ini > 0 && valor[ini - 1] !== "\n") trecho = "\n" + trecho;
      if (fim < valor.length && valor[fim] !== "\n") trecho += "\n";
    }
    onChange(valor.slice(0, ini) + trecho + valor.slice(fim));
    requestAnimationFrame(() => {
      el?.focus();
      const pos = ini + trecho.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  const temFormatacao = /[$*_]|^\s*([-*]|\d+\.)\s/m.test(valor);

  return (
    <div className="space-y-1">
      <div className={cn("rounded-md border border-input bg-card focus-within:ring-2 focus-within:ring-ring", invalido && "border-destructive")}>
        <div className="flex items-center gap-0.5 border-b px-1 py-0.5" role="toolbar" aria-label="Formatação">
          <BotaoBarra titulo="Negrito (Ctrl+B)" onClick={() => envolver("**")}>
            <Bold />
          </BotaoBarra>
          <BotaoBarra titulo="Itálico (Ctrl+I)" onClick={() => envolver("*")}>
            <Italic />
          </BotaoBarra>
          <BotaoBarra titulo="Lista com marcadores" onClick={() => lista(false)}>
            <List />
          </BotaoBarra>
          <BotaoBarra titulo="Lista numerada" onClick={() => lista(true)}>
            <ListOrdered />
          </BotaoBarra>
          <span className="mx-1 h-4 w-px bg-border" />
          <Popover open={eqAberta} onOpenChange={setEqAberta}>
            <PopoverTrigger asChild>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.preventDefault();
                  abrirEquacao();
                }}
                className="inline-flex h-7 items-center gap-1 rounded-sm px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title="Inserir equação"
              >
                <Sigma className="h-4 w-4" /> Equação
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80" onOpenAutoFocus={(e) => e.preventDefault()}>
              {eqAberta && <PainelEquacao inicial={eqInicial} onInserir={inserirEquacao} />}
            </PopoverContent>
          </Popover>
        </div>
        <Textarea
          ref={ref}
          id={id}
          rows={rows}
          value={valor}
          placeholder={placeholder}
          aria-invalid={invalido}
          aria-label={aria["aria-label"]}
          className="rounded-t-none border-0 focus-visible:ring-0"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
              e.preventDefault();
              envolver("**");
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
              e.preventDefault();
              envolver("*");
            }
          }}
        />
      </div>
      {previa && temFormatacao && (
        <div className="rounded-md border border-dashed bg-white p-2 font-serif text-sm text-zinc-900" aria-label="Prévia">
          <Markdown texto={valor} />
        </div>
      )}
    </div>
  );
}
