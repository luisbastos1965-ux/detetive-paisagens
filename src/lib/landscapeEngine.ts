import type {
  EvaluationResult,
  LandscapeCase,
  StudentInference,
} from "@/types/detetive";

export const PASS_SCORE = 60;
export const MAX_LIVES = 3;
export const FIELD_TRIPS = 4;

/** Erro grave: autorizar aquilo que devia ser proibido */
export function judgeCase(landscape: LandscapeCase, inference: StudentInference) {
  const critical = landscape.decisions.find(
    (d) =>
      d.expectedStance === "proibido" &&
      inference.decisionStances[d.id] === "permitido"
  );
  const passed =
    !critical && evaluateLandscapeCase(landscape, inference).score >= PASS_SCORE;
  return { passed, critical };
}

export function evaluateLandscapeCase(
  landscape: LandscapeCase,
  inference: StudentInference
): EvaluationResult {
  const lithologyOk = inference.lithology === landscape.expectedLithology;
  const unitOk = inference.unit === landscape.expectedUnit;
  const regionOk = inference.region === landscape.expectedRegion;

  const contradictoryIds = landscape.clues
    .filter((c) => c.reliability === "contraditoria")
    .map((c) => c.id);

  const openedSet = new Set(inference.openedClueIds ?? []);
  const dismissedSet = new Set(inference.dismissedClueIds);

  const openedContradictories = contradictoryIds.filter((id) =>
    openedSet.has(id)
  );
  const caughtOpenedContradictories = openedContradictories.every((id) =>
    dismissedSet.has(id)
  );
  const noFalseDismissals = inference.dismissedClueIds.every((id) =>
    contradictoryIds.includes(id)
  );
  const hasAnyDismissedContradictory =
    contradictoryIds.length === 0 ||
    contradictoryIds.some((id) => dismissedSet.has(id));

  const contradictionCaught =
    caughtOpenedContradictories &&
    noFalseDismissals &&
    hasAnyDismissedContradictory;

  let decisionsOkCount = 0;
  for (const d of landscape.decisions) {
    if (inference.decisionStances[d.id] === d.expectedStance) {
      decisionsOkCount += 1;
    }
  }

  let rawScore = 0;
  if (lithologyOk) rawScore += 25;
  if (unitOk) rawScore += 20;
  if (regionOk) rawScore += 15;
  if (contradictionCaught) rawScore += 15;

  const decisionsRatio =
    landscape.decisions.length > 0
      ? decisionsOkCount / landscape.decisions.length
      : 1;
  rawScore += Math.round(decisionsRatio * 25);

  const feedback: string[] = [];
  if (!lithologyOk) {
    feedback.push(
      "A litologia inferida não acompanha as evidências dominantes."
    );
  }
  if (!unitOk) {
    feedback.push(
      "Revê a relação entre a estrutura da rocha e a unidade geomorfológica."
    );
  }
  if (!regionOk) {
    feedback.push(
      "O enquadramento regional não bate certo com o conjunto de pistas."
    );
  }
  if (!contradictionCaught) {
    feedback.push(
      "A triagem falhou: ficou ruído por descartar ou descartaste evidência fiável."
    );
  }
  if (decisionsOkCount < landscape.decisions.length) {
    feedback.push(
      `Decisões de produto/geossítio alinhadas: ${decisionsOkCount}/${landscape.decisions.length}.`
    );
  }
  if (feedback.length === 0) {
    feedback.push(
      "Diagnóstico coerente: evidências, unidade e geoconservação alinhadas."
    );
  }

  return {
    score: Math.max(0, Math.min(100, rawScore)),
    lithologyOk,
    unitOk,
    regionOk,
    contradictionCaught,
    decisionsOkCount,
    decisionsTotal: landscape.decisions.length,
    feedback,
  };
}
