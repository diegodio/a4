import { useCallback, useEffect, useRef, useState } from "react";
import type { Prova } from "@/domain/prova";
import { useProva, useSalvarProva } from "@/features/provas/hooks";

export type StatusSalvamento = "salvo" | "pendente" | "salvando" | "erro";

const ATRASO_AUTOSAVE = 1000;

/**
 * Estado do documento no editor + autosave com debounce (~1 s).
 * Rascunhos inválidos também são salvos; a validação só bloqueia exportação.
 */
export function useEditorProva(id: string | undefined) {
  const consulta = useProva(id);
  const salvar = useSalvarProva(id ?? "");
  const [prova, setProva] = useState<Prova | null>(null);
  const [status, setStatus] = useState<StatusSalvamento>("salvo");
  const [erro, setErro] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const ultimo = useRef<Prova | null>(null);
  const sujo = useRef(false);

  // carrega uma vez por id
  const carregadoId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (consulta.data && carregadoId.current !== id) {
      carregadoId.current = id;
      setProva(consulta.data.documento);
      ultimo.current = consulta.data.documento;
    }
  }, [consulta.data, id]);

  const gravar = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!sujo.current || !ultimo.current) return;
    sujo.current = false;
    setStatus("salvando");
    try {
      await salvar.mutateAsync(ultimo.current);
      setErro(null);
      setStatus(sujo.current ? "pendente" : "salvo");
    } catch (e) {
      sujo.current = true;
      setErro(e instanceof Error ? e.message : "Erro ao salvar.");
      setStatus("erro");
    }
  }, [salvar]);

  const atualizar = useCallback(
    (fn: (p: Prova) => Prova) => {
      setProva((atual) => {
        if (!atual) return atual;
        const nova = fn(atual);
        if (nova === atual) return atual;
        ultimo.current = nova;
        sujo.current = true;
        return nova;
      });
      setStatus("pendente");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void gravar(), ATRASO_AUTOSAVE);
    },
    [gravar],
  );

  // grava pendências ao sair da tela ou fechar a aba
  useEffect(() => {
    const antesDeSair = (e: BeforeUnloadEvent) => {
      if (sujo.current) {
        void gravar();
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", antesDeSair);
    return () => {
      window.removeEventListener("beforeunload", antesDeSair);
      if (sujo.current) void gravar();
    };
  }, [gravar]);

  return {
    prova,
    carregando: consulta.isLoading,
    naoEncontrada: !consulta.isLoading && consulta.data === null,
    status,
    erro,
    atualizar,
    salvarAgora: gravar,
  };
}
