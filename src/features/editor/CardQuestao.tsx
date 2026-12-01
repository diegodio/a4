import { forwardRef, useId, type HTMLAttributes } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, CircleAlert, Copy, FileInput, GripVertical, Plus, Sparkles, Trash2, X } from "lucide-react";
import { NOMES_TIPO, type Questao, type TipoQuestao } from "@/domain/prova";
import type { Problema } from "@/domain/validar";
import { converterQuestao, novaAfirmacao, novaAlternativa } from "@/domain/fabrica";
import { letraAlternativa } from "@/domain/letras";
import { EditorTexto } from "@/components/EditorTexto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CampoNumero } from "./CampoNumero";
import { CampoImagem } from "./CampoImagem";

export interface CardQuestaoProps {
  questao: Questao;
  numero: number;
  total: number;
  problemas: Problema[];
  selecionada: boolean;
  onChange: (fn: (q: Questao) => Questao) => void;
  onMover: (delta: -1 | 1) => void;
  onDuplicar: () => void;
  onRemover: () => void;
  onSelecionar: () => void;
  onConfirmarIA: () => void;
  recolhido: boolean;
  onAlternarRecolhido: () => void;
  /** Props do dnd-kit para a alça de arrastar. */
  alca?: HTMLAttributes<HTMLButtonElement>;
  arrastando?: boolean;
  style?: React.CSSProperties;
}

function erroDe(problemas: Problema[], campo: string) {
  return problemas.find((p) => p.campo === campo)?.mensagem.replace(/^Questão \d+: /, "");
}

export const CardQuestao = forwardRef<HTMLDivElement, CardQuestaoProps>(function CardQuestao(props, ref) {
  const { questao: q, numero, total, problemas, selecionada, onChange, alca, arrastando, style } = props;
  const id = useId();
  const erroEnunciado = erroDe(problemas, "enunciado");

  return (
    <div
      ref={ref}
      id={`card-${q.id}`}
      style={style}
      onFocusCapture={props.onSelecionar}
      onPointerDownCapture={props.onSelecionar}
      className={cn(
        "rounded-lg border bg-card text-card-foreground transition-shadow",
        selecionada && "border-primary ring-1 ring-primary",
        arrastando && "z-10 opacity-80 shadow-lg",
        (q.origemIA || q.importada) && "border-l-4 border-l-violet-500",
      )}
      aria-label={`Questão ${numero}`}
      role="group"
    >
      {/* Barra do card */}
      <div className="flex items-center gap-1 border-b px-2 py-1.5">
        <button
          type="button"
          className="cursor-grab rounded-sm p-1 text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          aria-label={`Arrastar questão ${numero} (use espaço e setas pelo teclado)`}
          {...alca}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="rounded-sm p-0.5 text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-expanded={!props.recolhido}
          aria-label={props.recolhido ? `Expandir questão ${numero}` : `Recolher questão ${numero}`}
          title={props.recolhido ? "Expandir" : "Recolher"}
          onClick={props.onAlternarRecolhido}
        >
          {props.recolhido ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        <span className="mr-1 text-sm font-semibold tabular-nums">{numero}.</span>
        <Label htmlFor={`${id}-tipo`} className="sr-only">
          Tipo da questão
        </Label>
        <NativeSelect
          id={`${id}-tipo`}
          value={q.tipo}
          onChange={(e) => onChange((atual) => converterQuestao(atual, e.target.value as TipoQuestao))}
          className="h-7 text-xs"
        >
          {(Object.keys(NOMES_TIPO) as TipoQuestao[]).map((t) => (
            <option key={t} value={t}>
              {NOMES_TIPO[t]}
            </option>
          ))}
        </NativeSelect>
        <Label htmlFor={`${id}-valor`} className="ml-2">
          Valor
        </Label>
        <CampoNumero
          id={`${id}-valor`}
          className="h-7 w-16 text-right"
          valor={q.valor}
          onValor={(v) => onChange((atual) => ({ ...atual, valor: v ?? 0 }))}
        />
        <div className="ml-auto flex items-center">
          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Mover para cima" title="Mover para cima" disabled={numero === 1} onClick={() => props.onMover(-1)}>
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Mover para baixo" title="Mover para baixo" disabled={numero === total} onClick={() => props.onMover(1)}>
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Duplicar questão" title="Duplicar" onClick={props.onDuplicar}>
            <Copy />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-destructive" aria-label="Apagar questão" title="Apagar" onClick={props.onRemover}>
            <Trash2 />
          </Button>
        </div>
      </div>

      {props.recolhido ? (
        <button
          type="button"
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-muted-foreground hover:bg-accent/50"
          onClick={props.onAlternarRecolhido}
          aria-label={`Expandir questão ${numero}`}
        >
          <span className="min-w-0 flex-1 truncate">{q.enunciado.trim() || "(sem enunciado)"}</span>
          {problemas.length > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-xs text-destructive">
              <CircleAlert className="h-3.5 w-3.5" /> {problemas.length}
            </span>
          )}
        </button>
      ) : (
      <div className="space-y-3 p-3">
        {q.importada && !q.origemIA && (
          <div className="flex items-center gap-2 rounded-md bg-violet-500/10 px-2 py-1.5 text-xs text-violet-700 dark:text-violet-300">
            <FileInput className="h-3.5 w-3.5" /> Importada de arquivo — confira o texto e a resposta correta.
            <Button size="sm" variant="outline" className="ml-auto h-6 text-xs" onClick={props.onConfirmarIA}>
              Confirmar
            </Button>
          </div>
        )}
        {q.origemIA && (
          <div className="flex items-center gap-2 rounded-md bg-violet-500/10 px-2 py-1.5 text-xs text-violet-700 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5" /> Criada pela IA — revise antes de usar.
            <Button size="sm" variant="outline" className="ml-auto h-6 text-xs" onClick={props.onConfirmarIA}>
              Confirmar
            </Button>
          </div>
        )}

        {/* Enunciado */}
        <div className="space-y-1">
          <Label htmlFor={`${id}-enunciado`}>Enunciado</Label>
          <EditorTexto
            id={`${id}-enunciado`}
            aria-label="Enunciado"
            rows={3}
            valor={q.enunciado}
            placeholder="Digite o enunciado…"
            invalido={!!erroEnunciado}
            onChange={(v) => onChange((atual) => ({ ...atual, enunciado: v }))}
          />
        </div>

        <CampoImagem imagem={q.imagem} onChange={(imagem) => onChange((atual) => ({ ...atual, imagem }))} />

        {/* Específicos por tipo */}
        {q.tipo === "objetiva" && (
          <fieldset className="space-y-1.5">
            <legend className="mb-1 text-xs font-medium text-muted-foreground">Alternativas (marque a correta)</legend>
            {q.alternativas.map((a, i) => {
              const erro = erroDe(problemas, `alternativas.${i}.texto`);
              return (
                <div key={a.id} className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name={`${id}-correta`}
                    id={`${id}-alt-${a.id}`}
                    checked={q.respostaCorretaId === a.id}
                    onChange={() => onChange((atual) => (atual.tipo === "objetiva" ? { ...atual, respostaCorretaId: a.id } : atual))}
                    className="h-4 w-4 accent-[hsl(var(--primary))]"
                    aria-label={`Alternativa ${letraAlternativa(i)} é a correta`}
                  />
                  <label htmlFor={`${id}-alt-txt-${a.id}`} className="w-4 text-sm font-semibold">
                    {letraAlternativa(i)})
                  </label>
                  <Input
                    id={`${id}-alt-txt-${a.id}`}
                    value={a.texto}
                    placeholder={`Alternativa ${letraAlternativa(i)}`}
                    aria-invalid={!!erro}
                    className={cn("h-8 text-sm", erro && "border-destructive", q.respostaCorretaId === a.id && "border-primary/60 bg-primary/5")}
                    onChange={(e) =>
                      onChange((atual) =>
                        atual.tipo === "objetiva"
                          ? { ...atual, alternativas: atual.alternativas.map((x) => (x.id === a.id ? { ...x, texto: e.target.value } : x)) }
                          : atual,
                      )
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0"
                    aria-label={`Remover alternativa ${letraAlternativa(i)}`}
                    disabled={q.alternativas.length <= 2}
                    onClick={() =>
                      onChange((atual) => {
                        if (atual.tipo !== "objetiva") return atual;
                        const alternativas = atual.alternativas.filter((x) => x.id !== a.id);
                        const respostaCorretaId = atual.respostaCorretaId === a.id ? alternativas[0].id : atual.respostaCorretaId;
                        return { ...atual, alternativas, respostaCorretaId };
                      })
                    }
                  >
                    <X />
                  </Button>
                </div>
              );
            })}
            <Button
              variant="ghost"
              size="sm"
              disabled={q.alternativas.length >= 6}
              onClick={() => onChange((atual) => (atual.tipo === "objetiva" ? { ...atual, alternativas: [...atual.alternativas, novaAlternativa()] } : atual))}
            >
              <Plus /> Alternativa
            </Button>
          </fieldset>
        )}

        {q.tipo === "vf" && (
          <fieldset className="space-y-1.5">
            <legend className="mb-1 text-xs font-medium text-muted-foreground">Afirmações</legend>
            {q.afirmacoes.map((a, i) => {
              const erro = erroDe(problemas, `afirmacoes.${i}.texto`);
              return (
                <div key={a.id} className="flex items-center gap-1.5">
                  <NativeSelect
                    aria-label={`Afirmação ${i + 1} é verdadeira ou falsa`}
                    value={a.verdadeira ? "V" : "F"}
                    className={cn("h-8 w-12 shrink-0 px-1 text-center font-semibold", a.verdadeira ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}
                    onChange={(e) =>
                      onChange((atual) =>
                        atual.tipo === "vf"
                          ? { ...atual, afirmacoes: atual.afirmacoes.map((x) => (x.id === a.id ? { ...x, verdadeira: e.target.value === "V" } : x)) }
                          : atual,
                      )
                    }
                  >
                    <option value="V">V</option>
                    <option value="F">F</option>
                  </NativeSelect>
                  <Input
                    aria-label={`Texto da afirmação ${i + 1}`}
                    value={a.texto}
                    placeholder={`Afirmação ${i + 1}`}
                    aria-invalid={!!erro}
                    className={cn("h-8 text-sm", erro && "border-destructive")}
                    onChange={(e) =>
                      onChange((atual) =>
                        atual.tipo === "vf"
                          ? { ...atual, afirmacoes: atual.afirmacoes.map((x) => (x.id === a.id ? { ...x, texto: e.target.value } : x)) }
                          : atual,
                      )
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0"
                    aria-label={`Remover afirmação ${i + 1}`}
                    disabled={q.afirmacoes.length <= 1}
                    onClick={() => onChange((atual) => (atual.tipo === "vf" ? { ...atual, afirmacoes: atual.afirmacoes.filter((x) => x.id !== a.id) } : atual))}
                  >
                    <X />
                  </Button>
                </div>
              );
            })}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange((atual) => (atual.tipo === "vf" ? { ...atual, afirmacoes: [...atual.afirmacoes, novaAfirmacao()] } : atual))}
            >
              <Plus /> Afirmação
            </Button>
          </fieldset>
        )}

        {q.tipo === "discursiva" && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor={`${id}-estilo`}>Área de resposta</Label>
              <NativeSelect
                id={`${id}-estilo`}
                className="h-7 text-xs"
                value={q.estiloResposta ?? "linhas"}
                onChange={(e) => onChange((atual) => (atual.tipo === "discursiva" ? { ...atual, estiloResposta: e.target.value === "espaco" ? "espaco" : "linhas" } : atual))}
              >
                <option value="linhas">Com linhas</option>
                <option value="espaco">Espaço em branco (sem linhas)</option>
              </NativeSelect>
              <Label htmlFor={`${id}-linhas`}>Altura (em linhas)</Label>
              <CampoNumero
                id={`${id}-linhas`}
                inteiro
                className="h-7 w-16"
                valor={q.linhasResposta}
                onValor={(v) => onChange((atual) => (atual.tipo === "discursiva" ? { ...atual, linhasResposta: Math.max(0, Math.min(40, v ?? 0)) } : atual))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${id}-esperada`}>Resposta esperada (vai para o gabarito)</Label>
              <EditorTexto
                id={`${id}-esperada`}
                aria-label="Resposta esperada"
                rows={2}
                valor={q.respostaEsperada ?? ""}
                onChange={(v) => onChange((atual) => (atual.tipo === "discursiva" ? { ...atual, respostaEsperada: v || undefined } : atual))}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {q.tipo !== "discursiva" && (
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                className="accent-[hsl(var(--primary))]"
                checked={q.embaralharAlternativas}
                onChange={(e) => onChange((atual) => ({ ...atual, embaralharAlternativas: e.target.checked }))}
              />
              Embaralhar {q.tipo === "vf" ? "afirmações" : "alternativas"} nas versões
            </label>
          )}
        </div>

        <details className="group" open={!!q.resolucao}>
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">Resolução (só no gabarito do professor)</summary>
          <div className="mt-1">
            <EditorTexto
              aria-label="Resolução"
              rows={3}
              valor={q.resolucao ?? ""}
              onChange={(v) => onChange((atual) => ({ ...atual, resolucao: v || undefined }))}
            />
          </div>
        </details>

        {problemas.length > 0 && (
          <ul className="space-y-0.5 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive" aria-live="polite">
            {problemas.map((p, i) => (
              <li key={i}>• {p.mensagem.replace(/^Questão \d+: /, "")}</li>
            ))}
          </ul>
        )}
      </div>
      )}
    </div>
  );
});
