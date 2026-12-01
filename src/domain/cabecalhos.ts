import type { Cabecalho, ModeloCabecalho } from "./prova";

export interface PresetCabecalho {
  nome: string;
  /** Nome da escola impresso (fixo no preset). */
  escola?: string;
  /** Caminho do logo relativo à raiz publicada do app. */
  logo?: string;
}

export const PRESETS_CABECALHO: Record<ModeloCabecalho, PresetCabecalho> = {
  newton: {
    nome: "Newton Guimarães",
    escola: "COLÉGIO ESTADUAL CÍVICO-MILITAR PROF. NEWTON GUIMARÃES",
    logo: "cabecalhos/newton-guimaraes.jpg",
  },
  personalizado: { nome: "Personalizado" },
};

export interface CabecalhoResolvido {
  escola: string;
  /** Caminho relativo (preset) ou URL completa (personalizado). */
  logo?: string;
  /** Escola e logo vêm do preset e não são editáveis. */
  fixo: boolean;
}

/** Escola e logo efetivos, considerando o modelo escolhido. */
export function resolverCabecalho(c: Cabecalho): CabecalhoResolvido {
  const preset = PRESETS_CABECALHO[c.modelo ?? "personalizado"] ?? PRESETS_CABECALHO.personalizado;
  if (preset.escola) return { escola: preset.escola, logo: preset.logo, fixo: true };
  return { escola: c.escola, logo: c.logoUrl, fixo: false };
}
