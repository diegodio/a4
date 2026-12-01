import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Prova } from "@/domain/prova";
import { repositorio } from "./repositorio";

export const chaves = {
  lista: ["provas"] as const,
  prova: (id: string) => ["prova", id] as const,
};

export function useProvas() {
  return useQuery({ queryKey: chaves.lista, queryFn: () => repositorio.listar() });
}

export function useProva(id: string | undefined) {
  return useQuery({
    queryKey: chaves.prova(id ?? ""),
    queryFn: () => repositorio.obter(id!),
    enabled: !!id,
    staleTime: Infinity,
  });
}

export function useCriarProva() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (doc?: Prova) => repositorio.criar(doc),
    onSuccess: () => qc.invalidateQueries({ queryKey: chaves.lista }),
  });
}

export function useDuplicarProva() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositorio.duplicar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: chaves.lista }),
  });
}

export function useApagarProva() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositorio.apagar(id),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: chaves.prova(id) });
      return qc.invalidateQueries({ queryKey: chaves.lista });
    },
  });
}

export function useSalvarProva(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (doc: Prova) => repositorio.salvar(id, doc),
    onSuccess: (salva) => {
      qc.setQueryData(chaves.prova(id), salva);
      return qc.invalidateQueries({ queryKey: chaves.lista });
    },
  });
}
