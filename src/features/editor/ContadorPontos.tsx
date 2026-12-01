import { CircleCheck, TriangleAlert } from "lucide-react";
import type { Prova } from "@/domain/prova";
import { situacaoPontos } from "@/domain/pontos";
import { fmtNumero, fmtValorProva } from "@/domain/formato";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export function ContadorPontos({ prova }: { prova: Prova }) {
  const s = situacaoPontos(prova);
  const temTotal = s.total !== undefined;
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          !temTotal && "text-muted-foreground",
          temTotal && s.bate && "border-emerald-600/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300",
          temTotal && !s.bate && "border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-300",
        )}
        aria-label="Pontos da prova — clique para detalhes"
      >
        {temTotal && (s.bate ? <CircleCheck className="h-4 w-4" /> : <TriangleAlert className="h-4 w-4" />)}
        Pontos {fmtValorProva(s.soma)}
        {temTotal && `/${fmtValorProva(s.total!)}`}
      </PopoverTrigger>
      <PopoverContent>
        <p className="mb-2 font-medium">Pontuação</p>
        <ul className="mb-2 max-h-48 space-y-0.5 overflow-auto text-xs">
          {prova.questoes.map((q, i) => (
            <li key={q.id} className="flex justify-between gap-2">
              <span className="truncate">Questão {i + 1}</span>
              <span className="tabular-nums">{fmtNumero(q.valor)}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs">
          Soma das questões: <strong>{fmtNumero(s.soma)}</strong>
        </p>
        {!temTotal ? (
          <p className="mt-1 text-xs text-muted-foreground">Defina o “Valor total” no cabeçalho para conferir a soma.</p>
        ) : s.bate ? (
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">Bate com o valor total da prova ({fmtNumero(s.total!)}).</p>
        ) : (
          <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
            {s.diferenca > 0
              ? `Faltam ${fmtNumero(s.diferenca)} ponto(s) para chegar ao valor total de ${fmtNumero(s.total!)}.`
              : `A soma passa ${fmtNumero(-s.diferenca)} ponto(s) do valor total de ${fmtNumero(s.total!)}.`}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
