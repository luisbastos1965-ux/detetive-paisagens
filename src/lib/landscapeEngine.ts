import type {
  EvaluationResult,
  LandscapeCase,
  StudentInference,
} from "@/types/detetive";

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

  const contradictionCaught =
    contradictoryIds.length === 0 ||
    contradictoryIds.every((id) => inference.dismissedClueIds.includes(id));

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
    feedback.push("A litologia inferida não acompanha as evidências dominantes.");
  }
  if (!unitOk) {
    feedback.push("Revê a relação entre a estrutura da rocha e a unidade geomorfológica.");
  }
  if (!regionOk) {
    feedback.push("O enquadramento regional não bate certo com o conjunto de pistas.");
  }
  if (!contradictionCaught) {
    feedback.push("Ficou por sinalizar/descartar uma pista contraditória do dossiê.");
  }
  if (decisionsOkCount < landscape.decisions.length) {
    feedback.push(
      `Decisões de produto/geossítio alinhadas: ${decisionsOkCount}/${landscape.decisions.length}.`
    );
  }
  if (feedback.length === 0) {
    feedback.push("Diagnóstico coerente: evidências, unidade e geoconservação alinhadas.");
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
