import type { Announcements, ScreenReaderInstructions } from "@dnd-kit/core";
import { KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

export function useSensoresDnd() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

export function anuncios(numeroDe: (id: string) => number): Announcements {
  return {
    onDragStart: ({ active }) => `Questão ${numeroDe(String(active.id))} selecionada para mover.`,
    onDragOver: ({ active, over }) =>
      over ? `Questão ${numeroDe(String(active.id))} sobre a posição ${numeroDe(String(over.id))}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `Questão movida para a posição ${numeroDe(String(over.id))}.` : `Questão ${numeroDe(String(active.id))} solta.`,
    onDragCancel: ({ active }) => `Movimento da questão ${numeroDe(String(active.id))} cancelado.`,
  };
}

export const instrucoesLeitor: ScreenReaderInstructions = {
  draggable:
    "Para mover a questão, pressione espaço ou Enter. Use as setas para cima e para baixo para escolher a posição e espaço ou Enter de novo para soltar. Esc cancela.",
};
