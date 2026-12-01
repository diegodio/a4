import { useId, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import type { Imagem } from "@/domain/prova";
import { redimensionarImagem } from "@/lib/imagem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  imagem: Imagem | undefined;
  onChange: (img: Imagem | undefined) => void;
  rotulo?: string;
  /** Mostra controles de largura e legenda (questões); o logo não precisa. */
  completo?: boolean;
}

/** Upload (redimensionado no navegador, máx. 1600 px) ou URL. Fase 1: guarda como data URL. */
export function CampoImagem({ imagem, onChange, rotulo = "Imagem", completo = true }: Props) {
  const id = useId();
  const arquivo = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [url, setUrl] = useState("");

  const escolher = async (f: File | undefined) => {
    if (!f) return;
    setErro(null);
    setCarregando(true);
    try {
      const dataUrl = await redimensionarImagem(f);
      onChange({ url: dataUrl, larguraPct: imagem?.larguraPct ?? 60, legenda: imagem?.legenda });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a imagem.");
    } finally {
      setCarregando(false);
      if (arquivo.current) arquivo.current.value = "";
    }
  };

  return (
    <div className="space-y-1.5">
      <input
        ref={arquivo}
        id={`${id}-arquivo`}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={`Enviar arquivo de ${rotulo.toLowerCase()}`}
        onChange={(e) => void escolher(e.target.files?.[0])}
      />
      {!imagem ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => arquivo.current?.click()} disabled={carregando}>
            <ImagePlus /> {carregando ? "Processando…" : `Adicionar ${rotulo.toLowerCase()}`}
          </Button>
          <span className="text-xs text-muted-foreground">ou</span>
          <Input
            aria-label={`Endereço (URL) de ${rotulo.toLowerCase()}`}
            placeholder="cole uma URL https://…"
            className="h-8 min-w-0 flex-1"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && /^https?:\/\//.test(url.trim())) {
                e.preventDefault();
                onChange({ url: url.trim(), larguraPct: 60 });
                setUrl("");
              }
            }}
          />
        </div>
      ) : (
        <div className="flex gap-3 rounded-md border bg-background p-2">
          <img src={imagem.url} alt="" className="h-16 w-20 shrink-0 rounded-sm border bg-white object-contain" />
          <div className="min-w-0 flex-1 space-y-1.5">
            {completo && (
              <>
                <div className="flex items-center gap-2">
                  <Label htmlFor={`${id}-larg`} className="w-14 shrink-0">
                    Largura
                  </Label>
                  <input
                    id={`${id}-larg`}
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={imagem.larguraPct}
                    onChange={(e) => onChange({ ...imagem, larguraPct: Number(e.target.value) })}
                    className="flex-1 accent-[hsl(var(--primary))]"
                  />
                  <span className="w-10 text-right text-xs tabular-nums">{imagem.larguraPct}%</span>
                </div>
                <Input
                  aria-label="Legenda da imagem"
                  placeholder="Legenda (opcional)"
                  className="h-7"
                  value={imagem.legenda ?? ""}
                  onChange={(e) => onChange({ ...imagem, legenda: e.target.value || undefined })}
                />
              </>
            )}
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => arquivo.current?.click()}>
                Trocar
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange(undefined)}>
                <Trash2 /> Remover
              </Button>
            </div>
          </div>
        </div>
      )}
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}
