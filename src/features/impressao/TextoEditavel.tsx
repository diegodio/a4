import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Markdown } from "@/components/Markdown";
import { cn } from "@/lib/utils";

interface Props {
  valor: string;
  onSalvar?: (v: string) => void;
  editavel?: boolean;
  inline?: boolean;
  /** Texto mostrado (só na tela) quando vazio. */
  vazio?: string;
  rotulo: string;
  className?: string;
}

/**
 * Texto da folha: mostra Markdown/LaTeX renderizado; com duplo clique vira um campo com o texto cru.
 * Ao sair (blur, Ctrl+Enter ou Enter em campos curtos) grava; Esc cancela.
 */
export function TextoEditavel({ valor, onSalvar, editavel, inline, vazio, rotulo, className }: Props) {
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(valor);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!editando) setRascunho(valor);
  }, [valor, editando]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [rascunho, editando]);

  useEffect(() => {
    if (editando) {
      ref.current?.focus();
      ref.current?.select();
    }
  }, [editando]);

  const confirmar = () => {
    setEditando(false);
    if (rascunho !== valor) onSalvar?.(rascunho);
  };

  if (editando) {
    return (
      <textarea
        ref={ref}
        aria-label={rotulo}
        className={cn("folha-edicao", inline && "folha-edicao-inline")}
        value={rascunho}
        rows={1}
        onChange={(e) => setRascunho(e.target.value)}
        onBlur={confirmar}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") {
            setRascunho(valor);
            setEditando(false);
          } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey || (inline && !e.shiftKey))) {
            e.preventDefault();
            confirmar();
          }
        }}
      />
    );
  }

  const conteudo = valor.trim() ? (
    <Markdown texto={valor} inline={inline} />
  ) : editavel && vazio ? (
    <span className="folha-placeholder">{vazio}</span>
  ) : null;

  if (!editavel) return inline ? <span className={className}>{conteudo}</span> : <div className={className}>{conteudo}</div>;

  const Tag = inline ? "span" : "div";
  return (
    <Tag
      className={cn("folha-editavel", className)}
      title="Duplo clique para editar"
      role="button"
      tabIndex={0}
      aria-label={`${rotulo} (duplo clique ou F2 para editar)`}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditando(true);
      }}
      onKeyDown={(e) => {
        if (e.key === "F2") {
          e.preventDefault();
          setEditando(true);
        }
      }}
    >
      {conteudo}
    </Tag>
  );
}
