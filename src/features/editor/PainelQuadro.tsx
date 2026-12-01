import { useId } from "react";
import { Table2 } from "lucide-react";
import type { ConfigImpressao } from "@/domain/prova";
import { NativeSelect } from "@/components/ui/select";

type Posicao = ConfigImpressao["posicaoQuadro"];

const POSICOES: { valor: Posicao; rotulo: string }[] = [
  { valor: "ultima", rotulo: "No pé da última página" },
  { valor: "pagina1", rotulo: "No pé da 1ª página" },
  { valor: "pagina2", rotulo: "No pé da 2ª página" },
  { valor: "antesFormulario", rotulo: "No começo, acima do formulário" },
  { valor: "depoisFormulario", rotulo: "No começo, abaixo do formulário" },
];

/** Liga/desliga o quadro de respostas e escolhe onde ele fica na prova. */
export function PainelQuadro({
  ativo,
  posicao,
  onAtivo,
  onPosicao,
}: {
  ativo: boolean;
  posicao: Posicao;
  onAtivo: (v: boolean) => void;
  onPosicao: (p: Posicao) => void;
}) {
  const id = useId();
  return (
    <section className="space-y-2 rounded-lg border bg-card px-3 py-2">
      <div className="flex items-start gap-2">
        <Table2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <label className="flex flex-1 items-start justify-between gap-3 text-sm">
          <span>
            <span className="font-medium">Quadro de respostas</span>
            <span className="block text-xs text-muted-foreground">Tabela “Questão × Resposta”.</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap pt-0.5 text-xs">
            <input type="checkbox" className="accent-[hsl(var(--primary))]" checked={ativo} onChange={(e) => onAtivo(e.target.checked)} />
            Incluir na prova
          </span>
        </label>
      </div>
      {ativo && (
        <div className="flex items-center gap-2 pl-6">
          <label htmlFor={`${id}-pos`} className="text-xs font-medium text-muted-foreground">
            Posição
          </label>
          <NativeSelect id={`${id}-pos`} className="h-7 flex-1 text-xs" value={posicao} onChange={(e) => onPosicao(e.target.value as Posicao)}>
            {POSICOES.map((p) => (
              <option key={p.valor} value={p.valor}>
                {p.rotulo}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      {ativo && (posicao === "pagina1" || posicao === "pagina2") && (
        <p className="pl-6 text-xs text-muted-foreground">
          As questões que não couberem antes do quadro continuam na página seguinte. Se a prova for mais curta, o quadro fica no pé da última página.
        </p>
      )}
    </section>
  );
}
