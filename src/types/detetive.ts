export type LithologyId =
  | "granito"
  | "calcario_carsico"
  | "xisto_grauvaque"
  | "basalto_piroclastos"
  | "arenito_aluvionar";

export type GeomorphUnitId =
  | "planalto_inselberg"
  | "macico_antigo_vale"
  | "caldeira_cone"
  | "depressao_carsica"
  | "bacia_fluvial_litoral";

export type ClueReliability = "alta" | "media" | "contraditoria";

export interface LandscapeClue {
  id: string;
  title: string;
  detail: string;
  reliability: ClueReliability;
  contradictionNote?: string;
}

export interface TourismDecisionOption {
  id: string;
  label: string;
  category: "produto" | "geossitio";
  expectedStance: "permitido" | "condicionado" | "proibido";
  rationale: string;
}

export interface LandscapeCase {
  id: string;
  code: string;
  title: string;
  regionHint: string;
  difficulty: "Base" | "Intermédio" | "Avançado";
  summary: string;
  clues: LandscapeClue[];
  expectedLithology: LithologyId;
  expectedUnit: GeomorphUnitId;
  expectedRegion: string;
  regionOptions: string[];
  decisions: TourismDecisionOption[];
}

export interface StudentInference {
  lithology: LithologyId | "";
  unit: GeomorphUnitId | "";
  region: string;
  dismissedClueIds: string[];
  decisionStances: Record<string, "permitido" | "condicionado" | "proibido">;
  fieldNote: string;
  notes?: Record<string, string>;
  openedClueIds?: string[];
  bet?: boolean;
}

export interface EvaluationResult {
  score: number;
  lithologyOk: boolean;
  unitOk: boolean;
  regionOk: boolean;
  contradictionCaught: boolean;
  decisionsOkCount: number;
  decisionsTotal: number;
  feedback: string[];
}