import { useId, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { MODELOS_CABECALHO, PERIODOS, TIPOS_AVALIACAO, type Cabecalho, type ModeloCabecalho } from "@/domain/prova";

type TipoAvaliacao = (typeof TIPOS_AVALIACAO)[number];
import { PRESETS_CABECALHO, resolverCabecalho } from "@/domain/cabecalhos";
import { NativeSelect } from "@/components/ui/select";
import { urlLogo } from "@/features/impressao/ProvaImpressa";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EditorTexto } from "@/components/EditorTexto";
import { lerLocal, gravarLocal } from "@/lib/armazenamento";
import { CampoNumero } from "./CampoNumero";
import { fmtValorProva } from "@/domain/formato";
import { CampoImagem } from "./CampoImagem";

interface Props {
  cabecalho: Cabecalho;
  onChange: (fn: (c: Cabecalho) => Cabecalho) => void;
}

const CHAVE_ABERTO = "a4:ui:cabecalhoAberto";

export function PainelCabecalho({ cabecalho: c, onChange }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(() => lerLocal(CHAVE_ABERTO, true));
  const alternar = () => {
    setAberto(!aberto);
    try {
      gravarLocal(CHAVE_ABERTO, !aberto);
    } catch {
      /* preferência visual: ignora */
    }
  };
  const cab = resolverCabecalho(c);
  const texto = (campo: "escola" | "professor" | "disciplina" | "turma", rotulo: string, ph?: string) => (
    <div className="space-y-1">
      <Label htmlFor={`${id}-${campo}`}>{rotulo}</Label>
      <Input id={`${id}-${campo}`} value={c[campo]} placeholder={ph} onChange={(e) => onChange((x) => ({ ...x, [campo]: e.target.value }))} />
    </div>
  );

  return (
    <section className="rounded-lg border bg-card">
      <button
        type="button"
        className="flex w-full items-center gap-1.5 px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={aberto}
        aria-controls={`${id}-corpo`}
        onClick={alternar}
      >
        {aberto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        Cabeçalho
        {!aberto && <span className="ml-2 truncate text-xs font-normal text-muted-foreground">{[PRESETS_CABECALHO[c.modelo ?? "personalizado"]?.nome, c.disciplina, c.turma].filter(Boolean).join(" · ")}</span>}
      </button>
      {aberto && (
        <div id={`${id}-corpo`} className="grid grid-cols-2 gap-x-3 gap-y-2 border-t p-3">
          <div className="col-span-2 space-y-1">
            <Label htmlFor={`${id}-modelo`}>Modelo de cabeçalho</Label>
            <NativeSelect
              id={`${id}-modelo`}
              className="w-full"
              value={c.modelo ?? "personalizado"}
              onChange={(e) => onChange((x) => ({ ...x, modelo: e.target.value as ModeloCabecalho }))}
            >
              {MODELOS_CABECALHO.map((m) => (
                <option key={m} value={m}>
                  {PRESETS_CABECALHO[m].nome}
                </option>
              ))}
            </NativeSelect>
          </div>
          {cab.fixo ? (
            <div className="col-span-2 flex items-center gap-3 rounded-md border bg-background p-2">
              {cab.logo && <img src={urlLogo(cab.logo)} alt="" className="h-12 w-12 shrink-0 object-contain" />}
              <div className="min-w-0">
                <div className="text-sm font-medium">{cab.escola}</div>
                <div className="text-xs text-muted-foreground">Escola e logo fixos deste modelo. Para outra escola, escolha “Personalizado”.</div>
              </div>
            </div>
          ) : (
            <>
              <div className="col-span-2">{texto("escola", "Escola")}</div>
              <div className="col-span-2 space-y-1">
                <span className="text-xs font-medium text-muted-foreground">Logo</span>
                <CampoImagem
                  rotulo="Logo"
                  completo={false}
                  imagem={c.logoUrl ? { url: c.logoUrl, larguraPct: 100 } : undefined}
                  onChange={(img) => onChange((x) => ({ ...x, logoUrl: img?.url }))}
                />
              </div>
            </>
          )}
          <div className="space-y-1">
            {texto("professor", "Professor(a)")}
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                className="accent-[hsl(var(--primary))]"
                checked={c.professora ?? false}
                onChange={(e) => onChange((x) => ({ ...x, professora: e.target.checked }))}
              />
              Professora (imprime “Prof.ª” em vez de “Prof.”)
            </label>
          </div>
          {texto("disciplina", "Disciplina", "ex.: Física")}
          {texto("turma", "Série")}
          <div className="space-y-1">
            <Label htmlFor={`${id}-periodo`}>Período</Label>
            <NativeSelect id={`${id}-periodo`} className="w-full" value={c.periodo} onChange={(e) => onChange((x) => ({ ...x, periodo: e.target.value }))}>
              <option value="">(nenhum)</option>
              {PERIODOS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              {c.periodo && !(PERIODOS as readonly string[]).includes(c.periodo) && <option value={c.periodo}>{c.periodo}</option>}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-tipo`}>Tipo de avaliação</Label>
            <NativeSelect
              id={`${id}-tipo`}
              className="w-full"
              value={c.tipoAvaliacao ?? "Avaliação"}
              onChange={(e) => onChange((x) => ({ ...x, tipoAvaliacao: e.target.value as TipoAvaliacao }))}
            >
              {TIPOS_AVALIACAO.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-data`}>Data (vazio = ___/___/___)</Label>
            <Input id={`${id}-data`} type="date" value={c.data} onChange={(e) => onChange((x) => ({ ...x, data: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-total`}>Valor total</Label>
            <CampoNumero
              id={`${id}-total`}
              opcional
              placeholder="0,0 a 10,0"
              valor={c.valorTotal}
              formatar={fmtValorProva}
              min={0}
              max={10}
              onValor={(v) => onChange((x) => ({ ...x, valorTotal: v }))}
            />
          </div>
          <fieldset className="col-span-2 flex flex-wrap gap-x-4 gap-y-1">
            <legend className="mb-1 text-xs font-medium text-muted-foreground">Campos para o aluno preencher</legend>
            <NativeSelect
              aria-label="Quantidade de alunos"
              className="h-7 text-xs"
              value={c.alunos ?? 1}
              onChange={(e) => onChange((x) => ({ ...x, alunos: e.target.value === "2" ? 2 : 1 }))}
            >
              <option value={1}>1 aluno</option>
              <option value={2}>2 alunos (dupla)</option>
            </NativeSelect>
            {(["nome", "numero"] as const).map((k) => (
              <label key={k} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  className="accent-[hsl(var(--primary))]"
                  checked={c.camposAluno[k]}
                  onChange={(e) => onChange((x) => ({ ...x, camposAluno: { ...x.camposAluno, [k]: e.target.checked } }))}
                />
                {k === "nome" ? "Aluno" : "Número"}
              </label>
            ))}
          </fieldset>
          <div className="col-span-2 space-y-1">
            <Label htmlFor={`${id}-instr`}>Instruções</Label>
            <EditorTexto
              id={`${id}-instr`}
              aria-label="Instruções"
              rows={2}
              valor={c.instrucoes}
              placeholder="ex.: Use caneta azul ou preta. Não é permitido o uso de calculadora."
              onChange={(v) => onChange((x) => ({ ...x, instrucoes: v }))}
            />
          </div>
        </div>
      )}
    </section>
  );
}
