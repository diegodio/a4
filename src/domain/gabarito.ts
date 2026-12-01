import type { TipoQuestao } from "./prova";
import type { VersaoProva } from "./versoes";

export interface ItemGabarito {
  numero: number;
  questaoId: string;
  tipo: TipoQuestao;
  resposta: string;
  valor: number;
  resolucao?: string;
}

export function gerarGabarito(versao: VersaoProva): ItemGabarito[] {
  return versao.questoes.map(({ numero, questao, letraCorreta }) => {
    let resposta: string;
    switch (questao.tipo) {
      case "objetiva":
        resposta = letraCorreta ?? "?";
        break;
      case "vf":
        resposta = questao.afirmacoes.map((a) => (a.verdadeira ? "V" : "F")).join(" ");
        break;
      case "discursiva":
        resposta = questao.respostaEsperada?.trim()
          ? `Discursiva — ${questao.respostaEsperada.trim()}`
          : "Discursiva";
        break;
    }
    return { numero, questaoId: questao.id, tipo: questao.tipo, resposta, valor: questao.valor, resolucao: questao.resolucao };
  });
}
