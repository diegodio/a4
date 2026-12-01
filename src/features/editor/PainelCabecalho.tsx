import { useId, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Cabecalho } from "@/domain/prova";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { lerLocal, gravarLocal } from "@/lib/armazenamento";
import { CampoNumero } from "./CampoNumero";
import { CampoImagem } from "./CampoImagem";

interface Props {
  cabecalho: Cabecalho;
  onChange: (fn: (c: Cabecalho) => Cabecalho) => void;
}

const CHAVE_ABERTO = "a4:ui:cabecalhoAberto";

export function PainelCabecalho({ cabecalho: c, onChange }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(() => lerLocal(CHAVE_ABERTO, true));
  const alternar = () => {
    setAberto(!aberto);
    try {
      gravarLocal(CHAVE_ABERTO, !aberto);
    } catch {
      /* preferência visual: ignora */
    }
  };
  const texto = (campo: "escola" | "professor" | "disciplina" | "turma" | "periodo", rotulo: string, ph?: string) => (
    <div className="space-y-1">
      <Label htmlFor={`${id}-${campo}`}>{rotulo}</Label>
      <Input id={`${id}-${campo}`} value={c[campo]} placeholder={ph} onChange={(e) => onChange((x) => ({ ...x, [campo]: e.target.value }))} />
    </div>
  );

  return (
    <section className="rounded-lg border bg-card">
      <button
        type="button"
        className="flex w-full items-center gap-1.5 px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={aberto}
        aria-controls={`${id}-corpo`}
        onClick={alternar}
      >
        {aberto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        Cabeçalho
        {!aberto && <span className="ml-2 truncate text-xs font-normal text-muted-foreground">{[c.escola, c.disciplina, c.turma].filter(Boolean).join(" · ")}</span>}
      </button>
      {aberto && (
        <div id={`${id}-corpo`} className="grid grid-cols-2 gap-x-3 gap-y-2 border-t p-3">
          <div className="col-span-2">{texto("escola", "Escola")}</div>
          <div className="col-span-2 space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Logo</span>
            <CampoImagem
              rotulo="Logo"
              completo={false}
              imagem={c.logoUrl ? { url: c.logoUrl, larguraPct: 100 } : undefined}
              onChange={(img) => onChange((x) => ({ ...x, logoUrl: img?.url }))}
            />
          </div>
          {texto("professor", "Professor(a)")}
          {texto("disciplina", "Disciplina")}
          {texto("turma", "Turma")}
          {texto("periodo", "Período", "ex.: 1º Trimestre")}
          <div className="space-y-1">
            <Label htmlFor={`${id}-data`}>Data</Label>
            <Input id={`${id}-data`} type="date" value={c.data} onChange={(e) => onChange((x) => ({ ...x, data: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-total`}>Valor total</Label>
            <CampoNumero
              id={`${id}-total`}
              opcional
              placeholder="opcional"
              valor={c.valorTotal}
              onValor={(v) => onChange((x) => ({ ...x, valorTotal: v === undefined ? undefined : Math.max(0, v) }))}
            />
          </div>
          <fieldset className="col-span-2 flex flex-wrap gap-x-4 gap-y-1">
            <legend className="mb-1 text-xs font-medium text-muted-foreground">Campos para o aluno preencher</legend>
            {(["nome", "numero", "turma"] as const).map((k) => (
              <label key={k} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  className="accent-[hsl(var(--primary))]"
                  checked={c.camposAluno[k]}
                  onChange={(e) => onChange((x) => ({ ...x, camposAluno: { ...x.camposAluno, [k]: e.target.checked } }))}
                />
                {k === "nome" ? "Nome" : k === "numero" ? "Número" : "Turma"}
              </label>
            ))}
          </fieldset>
          <div className="col-span-2 space-y-1">
            <Label htmlFor={`${id}-instr`}>Instruções</Label>
            <Textarea
              id={`${id}-instr`}
              rows={2}
              value={c.instrucoes}
              placeholder="ex.: - Use caneta azul ou preta. - Não é permitido o uso de calculadora."
              onChange={(e) => onChange((x) => ({ ...x, instrucoes: e.target.value }))}
            />
          </div>
        </div>
      )}
    </section>
  );
}
