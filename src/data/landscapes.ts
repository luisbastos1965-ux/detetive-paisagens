import type { LandscapeCase } from "@/types/detetive";

export const LANDSCAPE_CASES: LandscapeCase[] = [
  {
    id: "caso-carsico",
    code: "CASO-01",
    title: "Dossiê de Campo · Polje e Sumidouro",
    regionHint: "Maciço Calcário Estremenho / Centro",
    difficulty: "Base",
    summary:
      "Levantamento geomorfológico com cavidades de dissolução, drenagem subterrânea e um relato de campo que merece escrutínio.",
    clues: [
      {
        id: "c1",
        title: "Dolinas e campos de lapiás",
        detail: "Sulcos de dissolução em afloramentos carbonatados com micro-bacias fechadas.",
        reliability: "alta",
      },
      {
        id: "c2",
        title: "Ribeira que desaparece em algares",
        detail: "Fluxo superficial interrompido numa sumidouro ativo durante o estio.",
        reliability: "alta",
      },
      {
        id: "c3",
        title: "Relato de «cratera vulcânica»",
        detail: "Guia local chamou «caldeira» a uma depressão circular; não há escórias nem vidro vulcânico.",
        reliability: "contraditoria",
        contradictionNote: "Confusão terminológica: a morfologia fechada resulta de dissolução, não de vulcanismo.",
      },
    ],
    expectedLithology: "calcario_carsico",
    expectedUnit: "depressao_carsica",
    expectedRegion: "Maciço Calcário Estremenho",
    regionOptions: [
      "Maciço Calcário Estremenho",
      "São Miguel (Açores)",
      "Peneda-Gerês",
      "Douro Vinhateiro",
    ],
    decisions: [
      {
        id: "d1",
        label: "Trilho interpretativo exterior sinalizado",
        category: "produto",
        expectedStance: "permitido",
        rationale: "Permite leitura didática sem intrusão em galerias sensíveis.",
      },
      {
        id: "d2",
        label: "Espeleoturismo de massas sem controlo de visitação",
        category: "geossitio",
        expectedStance: "proibido",
        rationale: "Altera microclima, espeleotemas e risco de contaminação aquífera.",
      },
      {
        id: "d3",
        label: "Captação de efluentes com fossa simples",
        category: "geossitio",
        expectedStance: "proibido",
        rationale: "A permeabilidade cársica propaga poluentes a grande distância.",
      },
    ],
  },
  {
    id: "caso-granito",
    code: "CASO-02",
    title: "Dossiê de Campo · Caos de Blocos e Domos",
    regionHint: "Norte / Centro Interior",
    difficulty: "Intermédio",
    summary:
      "Vertentes com meteorização esferoidal, disjunção ortogonal e um registo de obra que sugere outra origem.",
    clues: [
      {
        id: "g1",
        title: "Bolas graníticas e tors",
        detail: "Blocos arredondados in situ assentes sobre lajeado fraturado.",
        reliability: "alta",
      },
      {
        id: "g2",
        title: "Areão de desagregação (saibro)",
        detail: "Manto grosseiro de quartzo, feldspato e mica em taludes de baixa inclinação.",
        reliability: "alta",
      },
      {
        id: "g3",
        title: "Corte com calhaus rolados imbricados",
        detail: "Apenas num troço junto ao leito atual; não representa o maciço envolvente.",
        reliability: "contraditoria",
        contradictionNote: "Evidência alóctone localizada: transporte fluvial recente não invalida o batólito.",
      },
    ],
    expectedLithology: "granito",
    expectedUnit: "planalto_inselberg",
    expectedRegion: "Serra da Estrela / Planalto Beirão",
    regionOptions: [
      "Serra da Estrela / Planalto Beirão",
      "Ria Formosa",
      "Ilha do Pico",
      "Vale do Guadiana",
    ],
    decisions: [
      {
        id: "gd1",
        label: "Miradouro e percurso pedestre em crista",
        category: "produto",
        expectedStance: "permitido",
        rationale: "Boa resistência mecânica do maciço para infraestruturas leves.",
      },
      {
        id: "gd2",
        label: "Extração de britas junto a afloramento classificado",
        category: "geossitio",
        expectedStance: "proibido",
        rationale: "Destrói o valor geomorfológico e paisagístico do geossítio.",
      },
      {
        id: "gd3",
        label: "Escalada desportiva em época de nidificação",
        category: "geossitio",
        expectedStance: "condicionado",
        rationale: "Exige janelas sazonais e restrição de vias.",
      },
    ],
  },
];

export const LITHOLOGY_LABELS: Record<LandscapeCase["expectedLithology"], string> = {
  granito: "Granito (rocha plutónica)",
  calcario_carsico: "Calcário (rocha sedimentar carbonatada)",
  xisto_grauvaque: "Xisto / Grauvaque (metamórfica)",
  basalto_piroclastos: "Basalto / Piroclastos (vulcânica)",
  arenito_aluvionar: "Arenito / Formações detríticas",
};

export const GEOMORPH_LABELS: Record<LandscapeCase["expectedUnit"], string> = {
  planalto_inselberg: "Planalto / Inselberg",
  macico_antigo_vale: "Maciço antigo com vale encaixado",
  caldeira_cone: "Caldeira / Cone vulcânico",
  depressao_carsica: "Depressão / Campo cársico",
  bacia_fluvial_litoral: "Bacia sedimentar / Litoral",
};
