import { Table2 } from "lucide-react";

/** Liga/desliga o quadro de respostas (fica no pé da última página da prova). */
export function PainelQuadro({ ativo, onChange }: { ativo: boolean; onChange: (v: boolean) => void }) {
  return (
    <section className="flex items-start gap-2 rounded-lg border bg-card px-3 py-2">
      <Table2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <label className="flex flex-1 items-start justify-between gap-3 text-sm">
        <span>
          <span className="font-medium">Quadro de respostas</span>
          <span className="block text-xs text-muted-foreground">Tabela “Questão × Resposta” sempre no pé da última página da prova.</span>
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap pt-0.5 text-xs">
          <input type="checkbox" className="accent-[hsl(var(--primary))]" checked={ativo} onChange={(e) => onChange(e.target.checked)} />
          Incluir na prova
        </span>
      </label>
    </section>
  );
}
