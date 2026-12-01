import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DndContext, DragOverlay, closestCenter, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { GripVertical, PanelLeftOpen, Shuffle } from "lucide-react";
import { NOMES_TIPO, type Prova, type Questao, type TipoQuestao } from "@/domain/prova";
import type { VersaoProva } from "@/domain/versoes";
import { converterQuestao } from "@/domain/fabrica";
import { letraAlternativa } from "@/domain/letras";
import { ProvaImpressa, type AlvoTexto, type InteracaoFolha } from "@/features/impressao/ProvaImpressa";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CampoNumero } from "./CampoNumero";
import { anuncios, instrucoesLeitor, useSensoresDnd } from "./dnd";

const MM = 96 / 25.4; // px por mm
const LARGURA_A4 = 210 * MM;

interface Props {
  prova: Prova;
  versao: VersaoProva;
  selecionadaId?: string;
  onSelecionar: (id: string) => void;
  onAbrirNoCard: (id: string) => void;
  editarTexto: (alvo: AlvoTexto, valor: string) => void;
  alterarQuestao: (id: string, fn: (q: Questao) => Questao) => void;
  reordenar: (idAtivo: string, idAlvo: string) => void;
}

const MenuFlutuante = forwardRef<
  HTMLDivElement,
  { questao: Questao; pos: { top: number; left: number } | null; alterar: (fn: (q: Questao) => Questao) => void; abrirNoCard: () => void }
>(function MenuFlutuante({ questao: q, pos, alterar, abrirNoCard }, ref) {
  return (
    <div
      ref={ref}
      className="nao-imprimir absolute z-20 flex items-center gap-1.5 rounded-md border bg-popover p-1 font-sans text-xs text-popover-foreground shadow-md"
      style={pos ? { top: pos.top, left: pos.left } : { visibility: "hidden", top: 0, left: 0 }}
      role="toolbar"
      aria-label="Ajustes da questão"
    >
      <NativeSelect aria-label="Tipo da questão" className="h-7 text-xs" value={q.tipo} onChange={(e) => alterar((x) => converterQuestao(x, e.target.value as TipoQuestao))}>
        {(Object.keys(NOMES_TIPO) as TipoQuestao[]).map((t) => (
          <option key={t} value={t}>
            {NOMES_TIPO[t]}
          </option>
        ))}
      </NativeSelect>
      {q.tipo === "objetiva" && (
        <NativeSelect
          aria-label="Alternativa correta"
          className="h-7 text-xs"
          value={q.respostaCorretaId}
          onChange={(e) => alterar((x) => (x.tipo === "objetiva" ? { ...x, respostaCorretaId: e.target.value } : x))}
        >
          {q.alternativas.map((a, i) => (
            <option key={a.id} value={a.id}>
              Correta: {letraAlternativa(i)}
            </option>
          ))}
        </NativeSelect>
      )}
      <span className="text-muted-foreground">Valor</span>
      <CampoNumero aria-label="Valor da questão" className="h-7 w-14 text-right text-xs" valor={q.valor} onValor={(v) => alterar((x) => ({ ...x, valor: v ?? 0 }))} />
      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={abrirNoCard} title="Imagem, resolução e demais campos">
        <PanelLeftOpen /> Abrir no card
      </Button>
    </div>
  );
});

function QuestaoNaFolha(props: {
  questao: Questao;
  numero: number;
  editavel: boolean;
  selecionada: boolean;
  onSelecionar: () => void;
  children: ReactNode;
}) {
  const { questao, editavel, selecionada } = props;
  const { attributes, listeners, setNodeRef, isDragging, over, active, index, activeIndex } = useSortable({ id: questao.id, disabled: !editavel });
  const alvo = over?.id === questao.id && active && active.id !== questao.id;
  return (
    <div
      ref={setNodeRef}
      id={`folha-${questao.id}`}
      className={cn("folha-selecionavel group", selecionada && "folha-selecionada", questao.origemIA && "folha-ia", isDragging && "opacity-40")}
      onClick={props.onSelecionar}
    >
      {alvo && <div className={cn("absolute inset-x-0 h-0.5 bg-[hsl(213_52%_35%)]", activeIndex > index ? "-top-1.5" : "-bottom-1.5")} />}
      {editavel && (
        <button
          type="button"
          className="nao-imprimir absolute -left-[9mm] top-0 cursor-grab rounded-sm p-0.5 text-zinc-400 opacity-0 hover:text-zinc-700 focus-visible:opacity-100 group-hover:opacity-100"
          aria-label={`Arrastar questão ${props.numero} na folha`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}
      {props.children}
    </div>
  );
}

export function FolhaAoVivo({ prova, versao, selecionadaId, onSelecionar, onAbrirNoCard, editarTexto, alterarQuestao, reordenar }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const folha = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [altura, setAltura] = useState(0);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const sensores = useSensoresDnd();
  const editavel = !versao.embaralhada;

  // Menu flutuante: abre ao clicar numa questão na folha; fecha ao clicar fora, Esc ou trocar a seleção.
  const [menuId, setMenuId] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const questaoMenu = editavel && menuId ? prova.questoes.find((q) => q.id === menuId) : undefined;

  useEffect(() => {
    if (menuId && selecionadaId !== menuId) setMenuId(null);
  }, [selecionadaId, menuId]);

  useEffect(() => {
    if (!menuId) return;
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (menuRef.current?.contains(alvo) || document.getElementById(`folha-${menuId}`)?.contains(alvo)) return;
      setMenuId(null);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setMenuId(null);
    document.addEventListener("pointerdown", fora, true);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora, true);
      document.removeEventListener("keydown", tecla);
    };
  }, [menuId]);

  useLayoutEffect(() => {
    const caixa = area.current, menu = menuRef.current;
    const el = menuId ? document.getElementById(`folha-${menuId}`) : null;
    if (!caixa || !menu || !el) {
      setMenuPos(null);
      return;
    }
    const a = caixa.getBoundingClientRect(), r = el.getBoundingClientRect();
    const w = menu.offsetWidth, h = menu.offsetHeight, m = 8;
    let top = r.top - a.top + caixa.scrollTop - h - 6;
    if (top < caixa.scrollTop + m) top = r.bottom - a.top + caixa.scrollTop + 6; // não cabe em cima: vai para baixo
    const left = Math.min(Math.max(r.right - a.left + caixa.scrollLeft - w, caixa.scrollLeft + m), caixa.scrollLeft + caixa.clientWidth - w - m);
    setMenuPos({ top, left });
  }, [menuId, questaoMenu, zoom, altura]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setZoom(Math.min(1.25, Math.max(0.3, (el.clientWidth - 48) / LARGURA_A4))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = folha.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAltura(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // rola a folha até a questão selecionada (seleção vinda dos cards)
  useEffect(() => {
    if (!selecionadaId) return;
    const el = document.getElementById(`folha-${selecionadaId}`);
    const caixa = area.current;
    if (!el || !caixa) return;
    const r = el.getBoundingClientRect(), c = caixa.getBoundingClientRect();
    if (r.top < c.top || r.bottom > c.bottom) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selecionadaId]);

  const numeroDe = (id: string) => versao.questoes.find((q) => q.questao.id === id)?.numero ?? 0;

  const interacao: InteracaoFolha = useMemo(
    () => ({
      editavel,
      editarTexto,
      envolverLista: (conteudo) => (
        <DndContext
          sensors={sensores}
          collisionDetection={closestCenter}
          onDragStart={(e: DragStartEvent) => setArrastando(String(e.active.id))}
          onDragCancel={() => setArrastando(null)}
          onDragEnd={({ active, over }: DragEndEvent) => {
            setArrastando(null);
            if (over && active.id !== over.id) reordenar(String(active.id), String(over.id));
          }}
          accessibility={{ announcements: anuncios(numeroDe), screenReaderInstructions: instrucoesLeitor }}
        >
          <SortableContext items={versao.questoes.map((q) => q.questao.id)} strategy={rectSortingStrategy}>
            {conteudo}
          </SortableContext>
          <DragOverlay dropAnimation={null}>
            {arrastando ? (
              <div className="rounded-md border bg-popover px-3 py-1.5 text-sm shadow-lg">Questão {numeroDe(arrastando)}</div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ),
      envolverQuestao: (questao, numero, conteudo) => (
        <QuestaoNaFolha
          questao={questao}
          numero={numero}
          editavel={editavel}
          selecionada={selecionadaId === questao.id}
          onSelecionar={() => {
            onSelecionar(questao.id);
            setMenuId(questao.id);
          }}
        >
          {conteudo}
        </QuestaoNaFolha>
      ),
    }),
    [editavel, editarTexto, sensores, versao, arrastando, selecionadaId, onSelecionar, reordenar],
  );

  // guias aproximadas de quebra de página (A4 com margens de 15 mm → 267 mm úteis por página)
  const guias: number[] = [];
  const util = 267 * MM;
  for (let y = 15 * MM + util; y < altura - 15 * MM; y += util) guias.push(y);

  return (
    <div ref={area} className="relative h-full overflow-auto bg-zinc-200/70 dark:bg-zinc-800/60">
      {versao.embaralhada && (
        <div className="sticky top-0 z-10 flex justify-center pt-2">
          <span className="flex items-center gap-1.5 rounded-full border bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 shadow-sm">
            <Shuffle className="h-3.5 w-3.5" /> Versão {versao.letra} (embaralhada) — para editar, volte à versão A ou use os cards
          </span>
        </div>
      )}
      {questaoMenu && (
        <MenuFlutuante
          ref={menuRef}
          questao={questaoMenu}
          pos={menuPos}
          alterar={(fn) => alterarQuestao(questaoMenu.id, fn)}
          abrirNoCard={() => {
            setMenuId(null);
            onAbrirNoCard(questaoMenu.id);
          }}
        />
      )}
      <div className="flex justify-center px-6 py-6">
        <div ref={folha} className="relative shadow-[0_1px_3px_rgba(0,0,0,.12),0_8px_24px_rgba(0,0,0,.08)]" style={{ zoom }}>
          <ProvaImpressa prova={prova} versao={versao} interacao={interacao} folhaRespostas={false} />
          {guias.map((y, i) => (
            <div key={y} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-zinc-300" style={{ top: y }} aria-hidden>
              <span className="absolute right-1 -top-4 font-sans text-[10px] text-zinc-400">fim da página {i + 1} (aprox.)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
