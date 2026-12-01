import { useId, useState } from "react";
import { ChevronDown, ChevronRight, Plus, X } from "lucide-react";
import type { Formulario } from "@/domain/prova";
import { novoFormulario, novoId } from "@/domain/fabrica";
import { EditorTexto } from "@/components/EditorTexto";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { gravarLocal, lerLocal } from "@/lib/armazenamento";

interface Props {
  formulario: Formulario | undefined;
  onChange: (fn: (f: Formulario) => Formulario) => void;
}

const CHAVE_ABERTO = "a4:ui:formularioAberto";

/** Formulário de fórmulas impresso entre o cabeçalho e as questões (tabela com N colunas). */
export function PainelFormulario({ formulario, onChange }: Props) {
  const id = useId();
  const f = formulario ?? novoFormulario();
  const [aberto, setAberto] = useState(() => lerLocal(CHAVE_ABERTO, false));
  const alternar = () => {
    setAberto(!aberto);
    try {
      gravarLocal(CHAVE_ABERTO, !aberto);
    } catch {
      /* preferência visual */
    }
  };
  const mudar = (fn: (f: Formulario) => Formulario) => onChange((atual) => fn(atual ?? novoFormulario()));

  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center gap-1.5 px-3 py-2">
        <button
          type="button"
          className="flex flex-1 items-center gap-1.5 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-expanded={aberto}
          aria-controls={`${id}-corpo`}
          onClick={alternar}
        >
          {aberto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          Formulário
          <span className="ml-2 truncate text-xs font-normal text-muted-foreground">
            {f.incluir ? `${f.itens.length} ${f.itens.length === 1 ? "item" : "itens"}` : "não incluído"}
          </span>
        </button>
        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            className="accent-[hsl(var(--primary))]"
            checked={f.incluir}
            onChange={(e) => {
              const incluir = e.target.checked;
              mudar((x) => ({ ...x, incluir, itens: incluir && x.itens.length === 0 ? [{ id: novoId(), texto: "" }] : x.itens }));
              if (incluir && !aberto) alternar();
            }}
          />
          Incluir na prova
        </label>
      </div>
      {aberto && (
        <div id={`${id}-corpo`} className="space-y-3 border-t p-3">
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <div className="space-y-1">
              <Label htmlFor={`${id}-titulo`}>Título</Label>
              <Input id={`${id}-titulo`} value={f.titulo} onChange={(e) => mudar((x) => ({ ...x, titulo: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${id}-cols`}>Colunas</Label>
              <NativeSelect id={`${id}-cols`} value={f.colunas} onChange={(e) => mudar((x) => ({ ...x, colunas: Number(e.target.value) }))}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Cada item é uma célula da tabela. Use o botão Equação; para pôr duas fórmulas na mesma célula, coloque uma por linha.
          </p>
          {f.itens.map((item, i) => (
            <div key={item.id} className="flex items-start gap-1.5">
              <span className="mt-2 w-5 text-right text-xs tabular-nums text-muted-foreground">{i + 1}.</span>
              <div className="min-w-0 flex-1">
                <EditorTexto
                  aria-label={`Item ${i + 1} do formulário`}
                  rows={2}
                  valor={item.texto}
                  placeholder="ex.: $v = \lambda \cdot f$"
                  previa={false}
                  onChange={(v) => mudar((x) => ({ ...x, itens: x.itens.map((it) => (it.id === item.id ? { ...it, texto: v } : it)) }))}
                />
                {item.texto.trim() && (
                  <div className="mt-1 rounded-md border border-dashed bg-white p-2 text-center font-serif text-sm text-zinc-900" aria-label="Prévia do item">
                    {item.texto.split("\n").map((l, k) => (
                      <div key={k}>
                        <Markdown inline texto={l} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="mt-1 h-7 w-7 shrink-0"
                aria-label={`Remover item ${i + 1} do formulário`}
                onClick={() => mudar((x) => ({ ...x, itens: x.itens.filter((it) => it.id !== item.id) }))}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => mudar((x) => ({ ...x, incluir: true, itens: [...x.itens, { id: novoId(), texto: "" }] }))}
          >
            <Plus /> Item
          </Button>
        </div>
      )}
    </section>
  );
}
