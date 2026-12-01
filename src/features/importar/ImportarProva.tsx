import { useRef, useState } from "react";
import { FileUp, Loader2, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Prova } from "@/domain/prova";
import { NOMES_TIPO } from "@/domain/prova";
import { novaProva } from "@/domain/fabrica";
import { interpretarTextoProva, type ResultadoImportacao } from "@/domain/importar";
import { fmtNumero, fmtValorProva } from "@/domain/formato";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useCriarProva } from "@/features/provas/hooks";
import { extrairLinhas } from "./extrair";

/** Botão "Importar prova": lê um PDF/DOCX pronto e cria uma prova no formato do A4 para revisão. */
export function ImportarProva() {
  const navigate = useNavigate();
  const criar = useCriarProva();
  const input = useRef<HTMLInputElement>(null);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<(ResultadoImportacao & { nome: string }) | null>(null);

  const escolher = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setErro(null);
    setLendo(true);
    try {
      const linhas = await extrairLinhas(arquivo);
      setResultado({ ...interpretarTextoProva(linhas), nome: arquivo.name });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível ler o arquivo.");
    } finally {
      setLendo(false);
      if (input.current) input.current.value = "";
    }
  };

  const confirmar = async () => {
    if (!resultado) return;
    const base = novaProva(resultado.nome.replace(/\.(pdf|docx?)$/i, ""));
    const doc: Prova = { ...base, cabecalho: { ...base.cabecalho, data: "", ...resultado.cabecalho }, questoes: resultado.questoes };
    try {
      const p = await criar.mutateAsync(doc);
      setResultado(null);
      navigate(`/prova/${p.id}`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível criar a prova.");
    }
  };

  const c = resultado?.cabecalho;
  const dadosCab = c
    ? [
        c.modelo === "newton" && "Cabeçalho: Newton Guimarães",
        c.tipoAvaliacao && c.disciplina && `${c.tipoAvaliacao} de ${c.disciplina}`,
        c.periodo,
        c.professor && `Prof. ${c.professor}`,
        c.valorTotal !== undefined && `Valor ${fmtValorProva(c.valorTotal)}`,
      ].filter(Boolean)
    : [];

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        aria-label="Arquivo da prova (PDF ou DOCX)"
        onChange={(e) => void escolher(e.target.files?.[0])}
      />
      <Button variant="outline" onClick={() => input.current?.click()} disabled={lendo}>
        {lendo ? <Loader2 className="animate-spin" /> : <FileUp />} {lendo ? "Lendo arquivo…" : "Importar prova"}
      </Button>

      <Dialog open={!!erro && !resultado} onOpenChange={(o) => !o && setErro(null)}>
        <DialogContent>
          <DialogTitle>Não foi possível importar</DialogTitle>
          <DialogDescription>{erro}</DialogDescription>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resultado} onOpenChange={(o) => !o && setResultado(null)}>
        <DialogContent className="max-w-2xl">
          <DialogTitle>Importar “{resultado?.nome}”</DialogTitle>
          <DialogDescription>
            {resultado?.questoes.length
              ? `${resultado.questoes.length} ${resultado.questoes.length === 1 ? "questão encontrada" : "questões encontradas"}. Confira antes de criar a prova.`
              : "Nenhuma questão encontrada."}
          </DialogDescription>
          {dadosCab.length > 0 && <p className="text-sm">{dadosCab.join(" · ")}</p>}
          {resultado && resultado.questoes.length > 0 && (
            <ol className="max-h-72 space-y-1.5 overflow-auto rounded-md border p-2 text-sm">
              {resultado.questoes.map((q, i) => (
                <li key={q.id} className="flex gap-2">
                  <span className="w-6 shrink-0 text-right font-semibold tabular-nums">{i + 1}.</span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2">{q.enunciado || "(sem enunciado)"}</span>
                    <span className="text-xs text-muted-foreground">
                      {NOMES_TIPO[q.tipo]}
                      {q.tipo === "objetiva" && ` · ${q.alternativas.length} alternativas`}
                      {q.tipo === "vf" && ` · ${q.afirmacoes.length} afirmações`} · {fmtNumero(q.valor)} pt
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
          {resultado && resultado.avisos.length > 0 && (
            <ul className="space-y-1 rounded-md bg-amber-500/10 p-2 text-xs text-amber-900 dark:text-amber-200">
              {resultado.avisos.map((a, i) => (
                <li key={i} className="flex gap-1.5">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {a}
                </li>
              ))}
            </ul>
          )}
          {erro && <p className="text-sm text-destructive">{erro}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResultado(null)}>
              Cancelar
            </Button>
            <Button onClick={confirmar} disabled={!resultado?.questoes.length || criar.isPending}>
              Criar prova
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
