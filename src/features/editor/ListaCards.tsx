import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Questao } from "@/domain/prova";
import type { ResultadoValidacao } from "@/domain/validar";
import { CardQuestao, type CardQuestaoProps } from "./CardQuestao";
import { anuncios, instrucoesLeitor, useSensoresDnd } from "./dnd";

type Acoes = {
  alterar: (id: string, fn: (q: Questao) => Questao) => void;
  mover: (id: string, delta: -1 | 1) => void;
  reordenar: (idAtivo: string, idAlvo: string) => void;
  duplicar: (id: string) => void;
  remover: (id: string) => void;
  selecionar: (id: string) => void;
  confirmarIA: (id: string) => void;
  alternarRecolhido: (id: string) => void;
};

interface Props extends Acoes {
  questoes: Questao[];
  validacao: ResultadoValidacao;
  selecionadaId?: string;
  recolhidos: Set<string>;
}

function CardOrdenavel(props: Omit<CardQuestaoProps, "alca" | "arrastando" | "style">) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.questao.id });
  return (
    <CardQuestao
      ref={setNodeRef}
      {...props}
      alca={{ ...attributes, ...listeners }}
      arrastando={isDragging}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    />
  );
}

export function ListaCards({ questoes, validacao, selecionadaId, recolhidos, ...acoes }: Props) {
  const sensores = useSensoresDnd();
  const numeroDe = (id: string) => questoes.findIndex((q) => q.id === id) + 1;

  const aoSoltar = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) acoes.reordenar(String(active.id), String(over.id));
  };

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={closestCenter}
      onDragEnd={aoSoltar}
      accessibility={{ announcements: anuncios(numeroDe), screenReaderInstructions: instrucoesLeitor }}
    >
      <SortableContext items={questoes.map((q) => q.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-3">
          {questoes.map((q, i) => (
            <CardOrdenavel
              key={q.id}
              questao={q}
              numero={i + 1}
              total={questoes.length}
              problemas={validacao.erros.filter((e) => e.questaoId === q.id)}
              selecionada={selecionadaId === q.id}
              onChange={(fn) => acoes.alterar(q.id, fn)}
              onMover={(d) => acoes.mover(q.id, d)}
              onDuplicar={() => acoes.duplicar(q.id)}
              onRemover={() => acoes.remover(q.id)}
              onSelecionar={() => acoes.selecionar(q.id)}
              onConfirmarIA={() => acoes.confirmarIA(q.id)}
              recolhido={recolhidos.has(q.id)}
              onAlternarRecolhido={() => acoes.alternarRecolhido(q.id)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
