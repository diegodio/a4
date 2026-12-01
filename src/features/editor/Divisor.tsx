import { useRef } from "react";

interface Props {
  rotulo: string;
  valor: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}

/** Alça para redimensionar colunas (mouse e teclado: setas ←/→). */
export function Divisor({ rotulo, valor, min, max, onChange }: Props) {
  const inicio = useRef<{ x: number; v: number } | null>(null);
  const limitar = (v: number) => Math.round(Math.min(max, Math.max(min, v)));
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={rotulo}
      aria-valuenow={valor}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      className="group relative z-10 w-1 shrink-0 cursor-col-resize bg-border transition-colors hover:bg-primary/40 focus-visible:bg-primary focus-visible:outline-none"
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        inicio.current = { x: e.clientX, v: valor };
      }}
      onPointerMove={(e) => {
        if (inicio.current) onChange(limitar(inicio.current.v + e.clientX - inicio.current.x));
      }}
      onPointerUp={() => (inicio.current = null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onChange(limitar(valor - 20));
        if (e.key === "ArrowRight") onChange(limitar(valor + 20));
      }}
    />
  );
}
