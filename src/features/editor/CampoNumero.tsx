import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  valor: number | undefined;
  onValor: (v: number | undefined) => void;
  /** Permite apagar o campo (valor indefinido). */
  opcional?: boolean;
  inteiro?: boolean;
  /** Como exibir o valor quando o campo não está sendo editado (ex.: "3,0"). */
  formatar?: (v: number) => string;
  /** Limites aplicados ao digitar. */
  min?: number;
  max?: number;
}

/** Campo numérico que aceita vírgula decimal e digitação parcial ("1,"). */
export function CampoNumero({ valor, onValor, opcional, inteiro, formatar: fmt, min, max, ...resto }: Props) {
  const formatar = (v: number | undefined) => (v === undefined ? "" : fmt ? fmt(v) : String(v).replace(".", ","));
  const [texto, setTexto] = useState(formatar(valor));

  useEffect(() => {
    const atual = Number(texto.replace(/\./g, "").replace(",", "."));
    if (valor === undefined ? texto !== "" : atual !== valor) setTexto(formatar(valor));
  }, [valor]); // sincroniza só quando o valor externo muda

  return (
    <Input
      inputMode={inteiro ? "numeric" : "decimal"}
      value={texto}
      onChange={(e) => {
        const t = e.target.value.replace(/[^\d.,-]/g, "");
        setTexto(t);
        if (t.trim() === "") {
          if (opcional) onValor(undefined);
          return;
        }
        const n = Number(t.replace(",", "."));
        if (Number.isFinite(n)) {
          let v = inteiro ? Math.round(n) : n;
          if (min !== undefined) v = Math.max(min, v);
          if (max !== undefined) v = Math.min(max, v);
          onValor(v);
        }
      }}
      onBlur={() => setTexto(formatar(valor))}
      {...resto}
    />
  );
}
