import { Library, PanelLeftClose, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Coluna do banco de questões. Fase 1: estado vazio explicando o recurso (o banco chega na fase 3). */
export function PainelBanco({ onRecolher }: { onRecolher?: () => void }) {
  return (
    <aside className="flex h-full flex-col" aria-label="Banco de questões">
      <div className="flex items-center gap-1 border-b px-3 py-2">
        <Library className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-medium">Banco de questões</h2>
        {onRecolher && (
          <Button variant="ghost" size="icon" className="ml-auto h-7 w-7" aria-label="Recolher banco de questões" title="Recolher" onClick={onRecolher}>
            <PanelLeftClose />
          </Button>
        )}
      </div>
      <div className="p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-2 h-4 w-4 text-muted-foreground" />
          <Input aria-label="Buscar no banco" placeholder="Buscar por texto, assunto, tag…" className="pl-8" disabled />
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 pb-10 text-center">
        <Library className="h-8 w-8 text-muted-foreground/60" />
        <p className="text-sm font-medium">Seu banco está vazio</p>
        <p className="text-xs text-muted-foreground">
          Em breve você poderá guardar questões aqui, buscar por assunto ou tag e arrastá-las para qualquer prova — sempre como uma cópia.
        </p>
      </div>
    </aside>
  );
}
