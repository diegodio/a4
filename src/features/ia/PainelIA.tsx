import { Sparkles } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

const TAREFAS = [
  { titulo: "Gerar questões", desc: "A partir de tema, série, quantidade, tipo e dificuldade." },
  { titulo: "Gerar distratores", desc: "Alternativas erradas plausíveis para uma objetiva." },
  { titulo: "Revisar enunciado", desc: "Sugestões de clareza, ambiguidade e português." },
  { titulo: "Gerar resolução", desc: "Resolução passo a passo para o gabarito do professor." },
];

/** Painel lateral da IA. Fase 1: apresenta as tarefas; a integração (Edge Function + NVIDIA) chega na fase 4. */
export function PainelIA({ aberto, onAberto }: { aberto: boolean; onAberto: (v: boolean) => void }) {
  return (
    <Sheet open={aberto} onOpenChange={onAberto}>
      <SheetContent side="left">
        <SheetTitle className="flex items-center gap-2 text-base font-semibold">
          <Sparkles className="h-4 w-4" /> Assistente de IA
        </SheetTitle>
        <SheetDescription className="text-sm text-muted-foreground">
          Em breve. As questões geradas entram como rascunho para você revisar antes de adicionar à prova.
        </SheetDescription>
        <ul className="space-y-2">
          {TAREFAS.map((t) => (
            <li key={t.titulo} className="rounded-md border p-3 opacity-70">
              <div className="text-sm font-medium">{t.titulo}</div>
              <div className="text-xs text-muted-foreground">{t.desc}</div>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
