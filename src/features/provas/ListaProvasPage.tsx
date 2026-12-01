import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Copy, FilePlus2, FileText, Library, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Marca } from "@/components/Marca";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useApagarProva, useCriarProva, useDuplicarProva, useProvas } from "./hooks";
import type { ResumoProva } from "./repositorio";
import { ImportarProva } from "@/features/importar/ImportarProva";

function normalizar(s: string) {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function quando(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export default function ListaProvasPage() {
  const navigate = useNavigate();
  const { data: provas = [], isLoading } = useProvas();
  const criar = useCriarProva();
  const duplicar = useDuplicarProva();
  const apagar = useApagarProva();
  const [busca, setBusca] = useState("");
  const [paraApagar, setParaApagar] = useState<ResumoProva | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const filtradas = useMemo(() => {
    const q = normalizar(busca.trim());
    if (!q) return provas;
    return provas.filter((p) => normalizar(`${p.titulo} ${p.disciplina} ${p.turma}`).includes(q));
  }, [provas, busca]);

  const nova = async () => {
    try {
      const p = await criar.mutateAsync(undefined);
      navigate(`/prova/${p.id}`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível criar a prova.");
    }
  };

  return (
    <div className="min-h-full">
      <header className="flex h-12 items-center gap-3 border-b bg-card px-4">
        <Marca />
        <nav className="ml-4 flex gap-1 text-sm">
          <Button asChild variant="ghost" size="sm">
            <Link to="/">Provas</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/banco">
              <Library /> Banco de questões
            </Link>
          </Button>
        </nav>
        <span className="ml-auto text-xs text-muted-foreground">Modo local (salvo neste navegador)</span>
      </header>

      <main className="mx-auto max-w-4xl p-4 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-lg font-semibold">Minhas provas</h1>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-2 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Buscar provas"
              placeholder="Buscar por título, disciplina, turma…"
              className="w-64 pl-8"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <ImportarProva />
          <Button onClick={nova} disabled={criar.isPending}>
            <FilePlus2 /> Nova prova
          </Button>
        </div>

        {erro && (
          <p role="alert" className="mb-3 rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
            {erro}
          </p>
        )}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : provas.length === 0 ? (
          <div className="rounded-lg border border-dashed bg-card p-10 text-center">
            <FileText className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
            <p className="font-medium">Nenhuma prova ainda</p>
            <p className="mb-4 text-sm text-muted-foreground">Crie a primeira prova para começar.</p>
            <Button onClick={nova}>
              <FilePlus2 /> Nova prova
            </Button>
          </div>
        ) : filtradas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma prova encontrada para “{busca}”.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {filtradas.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <Link to={`/prova/${p.id}`} className="min-w-0 flex-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="truncate font-medium">{p.titulo.trim() || "Sem título"}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {[p.disciplina, p.turma, `${p.numQuestoes} ${p.numQuestoes === 1 ? "questão" : "questões"}`, `editada ${quando(p.atualizadoEm)}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </Link>
                <Button variant="ghost" size="icon" aria-label={`Duplicar ${p.titulo || "prova sem título"}`} title="Duplicar" onClick={() => duplicar.mutate(p.id)}>
                  <Copy />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Apagar ${p.titulo || "prova sem título"}`} title="Apagar" onClick={() => setParaApagar(p)}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </main>

      <Dialog open={!!paraApagar} onOpenChange={(o) => !o && setParaApagar(null)}>
        <DialogContent>
          <DialogTitle>Apagar prova?</DialogTitle>
          <DialogDescription>“{paraApagar?.titulo.trim() || "Sem título"}” será apagada deste navegador. Isso não pode ser desfeito.</DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setParaApagar(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (paraApagar) apagar.mutate(paraApagar.id);
                setParaApagar(null);
              }}
            >
              Apagar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
