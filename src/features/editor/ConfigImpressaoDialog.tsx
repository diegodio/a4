import { useId } from "react";
import { Dices } from "lucide-react";
import type { ConfigImpressao } from "@/domain/prova";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { CampoNumero } from "./CampoNumero";

interface Props {
  aberto: boolean;
  onAberto: (v: boolean) => void;
  config: ConfigImpressao;
  onChange: (fn: (c: ConfigImpressao) => ConfigImpressao) => void;
}

export function ConfigImpressaoDialog({ aberto, onAberto, config: c, onChange }: Props) {
  const id = useId();
  const check = (k: "incluirFolhaRespostas" | "embaralharQuestoes", rotulo: string, ajuda?: string) => (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-0.5 accent-[hsl(var(--primary))]" checked={c[k]} onChange={(e) => onChange((x) => ({ ...x, [k]: e.target.checked }))} />
      <span>
        {rotulo}
        {ajuda && <span className="block text-xs text-muted-foreground">{ajuda}</span>}
      </span>
    </label>
  );
  return (
    <Dialog open={aberto} onOpenChange={onAberto}>
      <DialogContent>
        <DialogTitle>Configurações de impressão</DialogTitle>
        <DialogDescription>Valem para a folha ao vivo, o PDF e as versões.</DialogDescription>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor={`${id}-col`}>Colunas</Label>
            <NativeSelect id={`${id}-col`} className="w-full" value={c.colunas} onChange={(e) => onChange((x) => ({ ...x, colunas: e.target.value === "2" ? 2 : 1 }))}>
              <option value={1}>1 coluna</option>
              <option value={2}>2 colunas</option>
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-fonte`}>Tamanho da fonte</Label>
            <NativeSelect
              id={`${id}-fonte`}
              className="w-full"
              value={c.tamanhoFonte}
              onChange={(e) => onChange((x) => ({ ...x, tamanhoFonte: Number(e.target.value) }))}
            >
              {[9, 10, 11, 12, 13, 14].map((n) => (
                <option key={n} value={n}>
                  {n} pt
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-versoes`}>Número de versões</Label>
            <NativeSelect
              id={`${id}-versoes`}
              className="w-full"
              value={c.numeroVersoes}
              onChange={(e) => onChange((x) => ({ ...x, numeroVersoes: Number(e.target.value) }))}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "(só A)" : `(A–${"ABCDEF"[n - 1]})`}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-semente`}>Semente do embaralhamento</Label>
            <div className="flex gap-1">
              <CampoNumero id={`${id}-semente`} inteiro valor={c.semente} onValor={(v) => onChange((x) => ({ ...x, semente: v ?? 0 }))} />
              <Button
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Sortear nova semente"
                title="Sortear nova semente"
                onClick={() => onChange((x) => ({ ...x, semente: Math.floor(Math.random() * 1e9) }))}
              >
                <Dices />
              </Button>
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-fmtvalor`}>Valor da questão</Label>
            <NativeSelect
              id={`${id}-fmtvalor`}
              className="w-full"
              value={c.formatoValor ?? "extenso"}
              onChange={(e) => onChange((x) => ({ ...x, formatoValor: e.target.value === "curto" ? "curto" : "extenso" }))}
            >
              <option value="extenso">(0,5 pontos)</option>
              <option value="curto">(0,5)</option>
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-posvalor`}>Posição do valor</Label>
            <NativeSelect
              id={`${id}-posvalor`}
              className="w-full"
              value={c.posicaoValor ?? "direita"}
              onChange={(e) => onChange((x) => ({ ...x, posicaoValor: e.target.value === "antes" ? "antes" : "direita" }))}
            >
              <option value="direita">À direita do enunciado</option>
              <option value="antes">Após o número: “1. (0,5) …”</option>
            </NativeSelect>
          </div>
          <div className="col-span-2 space-y-2">
            {check("embaralharQuestoes", "Embaralhar a ordem das questões nas versões B, C…", "A versão A mantém sempre a ordem original.")}
            {check("incluirFolhaRespostas", "Folha de respostas separada", "Grade de bolinhas para as questões objetivas, em página separada.")}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          A mesma semente sempre gera as mesmas versões. Troque a semente para obter um novo embaralhamento.
        </p>
      </DialogContent>
    </Dialog>
  );
}
