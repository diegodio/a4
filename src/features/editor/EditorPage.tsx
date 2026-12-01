import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleAlert,
  FileDown,
  FileText,
  Library,
  ListChecks,
  Loader2,
  PanelLeftOpen,
  Plus,
  Printer,
  Settings2,
  Sparkles,
} from "lucide-react";
import type { Cabecalho, ConfigImpressao, Questao, TipoQuestao } from "@/domain/prova";
import { gerarVersao } from "@/domain/versoes";
import { validarProva } from "@/domain/validar";
import { LETRAS_VERSAO } from "@/domain/letras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Marca } from "@/components/Marca";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { lerLocal, gravarLocal } from "@/lib/armazenamento";
import { useMedia } from "@/lib/useMedia";
import { cn } from "@/lib/utils";
import { PainelBanco } from "@/features/banco/PainelBanco";
import { PainelIA } from "@/features/ia/PainelIA";
import type { AlvoTexto } from "@/features/impressao/ProvaImpressa";
import { useEditorProva, type StatusSalvamento } from "./useEditorProva";
import * as op from "./operacoes";
import { PainelCabecalho } from "./PainelCabecalho";
import { PainelFormulario } from "./PainelFormulario";
import { PainelQuadro } from "./PainelQuadro";
import { novoFormulario } from "@/domain/fabrica";
import { ListaCards } from "./ListaCards";
import { FolhaAoVivo } from "./FolhaAoVivo";
import { ContadorPontos } from "./ContadorPontos";
import { ConfigImpressaoDialog } from "./ConfigImpressaoDialog";
import { Divisor } from "./Divisor";

const CHAVE_LAYOUT = "a4:ui:layout";
interface Layout {
  banco: number;
  cards: number;
  bancoAberto: boolean;
}
const LAYOUT_PADRAO: Layout = { banco: 260, cards: 520, bancoAberto: true };

function Status({ status, erro }: { status: StatusSalvamento; erro: string | null }) {
  const mapa = {
    salvo: { icone: <CheckCircle2 className="h-3.5 w-3.5" />, texto: "Salvo", cls: "text-muted-foreground" },
    pendente: { icone: <Loader2 className="h-3.5 w-3.5 opacity-50" />, texto: "Alterado", cls: "text-muted-foreground" },
    salvando: { icone: <Loader2 className="h-3.5 w-3.5 animate-spin" />, texto: "Salvando…", cls: "text-muted-foreground" },
    erro: { icone: <CircleAlert className="h-3.5 w-3.5" />, texto: "Erro ao salvar", cls: "text-destructive" },
  }[status];
  return (
    <span className={cn("flex items-center gap-1 whitespace-nowrap text-xs", mapa.cls)} role="status" title={erro ?? undefined}>
      {mapa.icone}
      {mapa.texto}
    </span>
  );
}

export default function EditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const ed = useEditorProva(id);
  const { prova, atualizar } = ed;
  const largo = useMedia("(min-width: 1024px)");

  const [layout, setLayoutBruto] = useState<Layout>(() => ({ ...LAYOUT_PADRAO, ...lerLocal<Partial<Layout>>(CHAVE_LAYOUT, {}) }));
  const setLayout = (fn: (l: Layout) => Layout) =>
    setLayoutBruto((l) => {
      const n = fn(l);
      try {
        gravarLocal(CHAVE_LAYOUT, n);
      } catch {
        /* preferência visual: ignora */
      }
      return n;
    });

  const [selecionadaId, setSelecionadaId] = useState<string | undefined>();
  const [indiceVersao, setIndiceVersao] = useState(0);
  const [aba, setAba] = useState<"cards" | "folha">("cards");
  const [bancoGaveta, setBancoGaveta] = useState(false);
  const [iaAberta, setIaAberta] = useState(false);
  const [configAberta, setConfigAberta] = useState(false);
  const [recolhidos, setRecolhidos] = useState<Set<string>>(() => new Set());
  const expandir = useCallback((qid: string) => setRecolhidos((s) => (s.has(qid) ? new Set([...s].filter((x) => x !== qid)) : s)), []);

  const nVersoes = prova?.impressao.numeroVersoes ?? 1;
  const versaoAtual = Math.min(indiceVersao, nVersoes - 1);
  const versao = useMemo(() => (prova ? gerarVersao(prova, versaoAtual) : null), [prova, versaoAtual]);
  const validacao = useMemo(() => (prova ? validarProva(prova) : null), [prova]);

  // Qualquer edição numa questão criada pela IA conta como revisão do professor.
  const alterarQuestao = useCallback(
    (qid: string, fn: (q: Questao) => Questao) =>
      atualizar((p) =>
        op.atualizarQuestao(p, qid, (q) => {
          const n = fn(q);
          if (n === q) return q;
          const { origemIA: _ia, importada: _imp, ...resto } = n;
          return resto as Questao;
        }),
      ),
    [atualizar],
  );
  const editarTexto = useCallback(
    (alvo: AlvoTexto, valor: string) =>
      atualizar((p) => {
        const n = op.editarTexto(p, alvo, valor);
        if ("questaoId" in alvo) return op.atualizarQuestao(n, alvo.questaoId, ({ origemIA: _ia, importada: _imp, ...q }) => q as Questao);
        return n;
      }),
    [atualizar],
  );
  const reordenar = useCallback((a: string, b: string) => atualizar((p) => op.moverPorId(p, a, b)), [atualizar]);

  const rolarParaCard = useCallback(
    (qid: string) => {
      if (!largo) setAba("cards");
      requestAnimationFrame(() => {
        const el = document.getElementById(`card-${qid}`);
        el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    },
    [largo],
  );
  const selecionarNaFolha = useCallback(
    (qid: string) => {
      setSelecionadaId(qid);
      if (largo) rolarParaCard(qid);
    },
    [largo, rolarParaCard],
  );
  const abrirNoCard = useCallback(
    (qid: string) => {
      expandir(qid);
      setSelecionadaId(qid);
      rolarParaCard(qid);
      requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>(`#card-${qid} textarea`)?.focus());
    },
    [rolarParaCard, expandir],
  );

  const adicionar = (tipo: TipoQuestao) => {
    let novoId = "";
    atualizar((p) => {
      const r = op.adicionarQuestao(p, tipo);
      novoId = r.id;
      return r.prova;
    });
    setIndiceVersao(0);
    requestAnimationFrame(() => {
      if (!novoId) return;
      setSelecionadaId(novoId);
      rolarParaCard(novoId);
      requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>(`#card-${novoId} textarea`)?.focus());
    });
  };

  const imprimir = async (versaoParam: string, modo: "aluno" | "gabarito") => {
    await ed.salvarAgora();
    navigate(`/prova/${id}/imprimir?versao=${versaoParam}&modo=${modo}&auto=1`);
  };

  if (ed.carregando) return <p className="p-8 text-sm text-muted-foreground">Carregando…</p>;
  if (ed.naoEncontrada || !prova || !versao || !validacao) {
    return (
      <div className="p-8">
        <p className="mb-2">Prova não encontrada neste navegador.</p>
        <Link to="/" className="text-primary underline">
          Voltar à lista
        </Link>
      </div>
    );
  }

  const letraAtual = LETRAS_VERSAO[versaoAtual];

  const colunaCards = (
    <div className="flex h-full min-w-0 flex-col">
      <div className="flex-1 space-y-3 overflow-auto p-3">
        <PainelCabecalho cabecalho={prova.cabecalho} onChange={(fn: (c: Cabecalho) => Cabecalho) => atualizar((p) => ({ ...p, cabecalho: fn(p.cabecalho) }))} />
        <PainelFormulario formulario={prova.formulario} onChange={(fn) => atualizar((p) => ({ ...p, formulario: fn(p.formulario ?? novoFormulario()) }))} />
        <PainelQuadro
          ativo={!!prova.impressao.quadroRespostas}
          posicao={prova.impressao.posicaoQuadro ?? "ultima"}
          onAtivo={(v) => atualizar((p) => ({ ...p, impressao: { ...p.impressao, quadroRespostas: v } }))}
          onPosicao={(v) => atualizar((p) => ({ ...p, impressao: { ...p.impressao, posicaoQuadro: v } }))}
        />
        {prova.questoes.length > 1 && (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setRecolhidos(new Set(prova.questoes.map((q) => q.id)))}>
              <ChevronsDownUp /> Recolher todas
            </Button>
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setRecolhidos(new Set())}>
              <ChevronsUpDown /> Expandir todas
            </Button>
          </div>
        )}
        {prova.questoes.length === 0 ? (
          <div className="rounded-lg border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
            Nenhuma questão ainda. Use os botões abaixo para adicionar.
          </div>
        ) : (
          <ListaCards
            questoes={prova.questoes}
            validacao={validacao}
            selecionadaId={selecionadaId}
            alterar={alterarQuestao}
            mover={(qid, d) =>
              atualizar((p) => {
                const i = p.questoes.findIndex((q) => q.id === qid);
                return op.moverPara(p, i, i + d);
              })
            }
            reordenar={reordenar}
            duplicar={(qid) => {
              let novo: string | undefined;
              atualizar((p) => {
                const r = op.duplicar(p, qid);
                novo = r.id;
                return r.prova;
              });
              requestAnimationFrame(() => novo && setSelecionadaId(novo));
            }}
            remover={(qid) => {
              const q = prova.questoes.find((x) => x.id === qid);
              const temConteudo = q && (q.enunciado.trim() || q.imagem);
              if (temConteudo && !window.confirm("Apagar esta questão?")) return;
              atualizar((p) => op.removerQuestao(p, qid));
            }}
            selecionar={setSelecionadaId}
            recolhidos={recolhidos}
            alternarRecolhido={(qid) =>
              setRecolhidos((s) => {
                const n = new Set(s);
                if (n.has(qid)) n.delete(qid);
                else n.add(qid);
                return n;
              })
            }
            confirmarIA={(qid) => alterarQuestao(qid, (q) => ({ ...q }))}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t bg-card px-3 py-2" role="toolbar" aria-label="Adicionar questão">
        <Button size="sm" variant="outline" onClick={() => adicionar("objetiva")}>
          <Plus /> Objetiva
        </Button>
        <Button size="sm" variant="outline" onClick={() => adicionar("vf")}>
          <Plus /> V/F
        </Button>
        <Button size="sm" variant="outline" onClick={() => adicionar("discursiva")}>
          <Plus /> Discursiva
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setIaAberta(true)}>
          <Sparkles /> Gerar com IA
        </Button>
      </div>
    </div>
  );

  const colunaFolha = (
    <FolhaAoVivo
      prova={prova}
      versao={versao}
      selecionadaId={selecionadaId}
      onSelecionar={selecionarNaFolha}
      onAbrirNoCard={abrirNoCard}
      editarTexto={editarTexto}
      alterarQuestao={alterarQuestao}
      reordenar={reordenar}
    />
  );

  return (
    <div className="flex h-full flex-col">
      {/* Barra superior */}
      <header className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-card px-3 py-1.5">
        <Marca />
        <span className="text-muted-foreground">·</span>
        <Input
          aria-label="Título da prova"
          placeholder="Sem título"
          title="Nome da prova na sua lista (não é impresso)"
          className="h-8 w-56 min-w-0 flex-shrink border-transparent bg-transparent font-medium hover:border-input focus-visible:border-input lg:w-72"
          value={prova.titulo}
          onChange={(e) => atualizar((p) => ({ ...p, titulo: e.target.value }))}
        />
        <Status status={ed.status} erro={ed.erro} />

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ContadorPontos prova={prova} />

          <div className="flex items-center rounded-md border p-0.5" role="radiogroup" aria-label="Versão mostrada na folha">
            {LETRAS_VERSAO.slice(0, nVersoes).map((l, i) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={i === versaoAtual}
                className={cn(
                  "h-7 w-7 rounded-sm text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  i === versaoAtual ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
                onClick={() => setIndiceVersao(i)}
                title={i === 0 ? "Versão A (original)" : `Versão ${l} (embaralhada)`}
              >
                {l}
              </button>
            ))}
            {nVersoes === 1 && (
              <button type="button" className="px-1.5 text-xs text-muted-foreground hover:text-foreground" onClick={() => setConfigAberta(true)} title="Criar versões embaralhadas">
                + versões
              </button>
            )}
          </div>

          <Button variant="outline" size="sm" onClick={() => setIaAberta(true)}>
            <Sparkles /> IA
          </Button>
          <Button variant="ghost" size="icon" aria-label="Configurações de impressão" title="Configurações de impressão" onClick={() => setConfigAberta(true)}>
            <Settings2 />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm">
                <Printer /> Imprimir <ChevronDown className="opacity-70" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!validacao.valida && (
                <>
                  <DropdownMenuLabel className="text-destructive">
                    {validacao.erros.length} problema(s) impedem a exportação
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onSelect={() => void imprimir(letraAtual, "aluno")}>
                <FileText /> Prova — versão {letraAtual}
              </DropdownMenuItem>
              {nVersoes > 1 && (
                <DropdownMenuItem onSelect={() => void imprimir("todas", "aluno")}>
                  <FileText /> Prova — todas as versões
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => void imprimir("todas", "gabarito")}>
                <ListChecks /> Gabarito
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>
                <FileDown /> DOCX (em breve)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Corpo */}
      {largo ? (
        <div className="flex min-h-0 flex-1">
          {layout.bancoAberto ? (
            <>
              <div style={{ width: layout.banco }} className="shrink-0 bg-card">
                <PainelBanco onRecolher={() => setLayout((l) => ({ ...l, bancoAberto: false }))} />
              </div>
              <Divisor rotulo="Largura do banco de questões" valor={layout.banco} min={200} max={420} onChange={(v) => setLayout((l) => ({ ...l, banco: v }))} />
            </>
          ) : (
            <div className="flex w-9 shrink-0 flex-col items-center border-r bg-card py-2">
              <Button variant="ghost" size="icon" aria-label="Abrir banco de questões" title="Banco de questões" onClick={() => setLayout((l) => ({ ...l, bancoAberto: true }))}>
                <PanelLeftOpen />
              </Button>
            </div>
          )}
          <div style={{ width: layout.cards }} className="shrink-0">
            {colunaCards}
          </div>
          <Divisor rotulo="Largura da coluna de questões" valor={layout.cards} min={380} max={900} onChange={(v) => setLayout((l) => ({ ...l, cards: v }))} />
          <div className="min-w-0 flex-1">{colunaFolha}</div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex border-b bg-card" role="tablist" aria-label="Área do editor">
            {(
              [
                ["cards", "Questões"],
                ["folha", "Folha"],
              ] as const
            ).map(([k, t]) => (
              <button
                key={k}
                role="tab"
                aria-selected={aba === k}
                className={cn("flex-1 border-b-2 py-2 text-sm", aba === k ? "border-primary font-medium" : "border-transparent text-muted-foreground")}
                onClick={() => setAba(k)}
              >
                {t}
              </button>
            ))}
            <Button variant="ghost" size="icon" className="m-1" aria-label="Banco de questões" onClick={() => setBancoGaveta(true)}>
              <Library />
            </Button>
          </div>
          <div className="min-h-0 flex-1">{aba === "cards" ? colunaCards : colunaFolha}</div>
          <Sheet open={bancoGaveta} onOpenChange={setBancoGaveta}>
            <SheetContent side="left" className="p-0">
              <SheetTitle className="sr-only">Banco de questões</SheetTitle>
              <PainelBanco />
            </SheetContent>
          </Sheet>
        </div>
      )}

      <PainelIA aberto={iaAberta} onAberto={setIaAberta} />
      <ConfigImpressaoDialog
        aberto={configAberta}
        onAberto={setConfigAberta}
        config={prova.impressao}
        onChange={(fn: (c: ConfigImpressao) => ConfigImpressao) => atualizar((p) => ({ ...p, impressao: fn(p.impressao) }))}
      />
    </div>
  );
}
