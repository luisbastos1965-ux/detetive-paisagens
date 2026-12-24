"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  EyeOff,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  GEOMORPH_LABELS,
  LANDSCAPE_CASES,
  LITHOLOGY_LABELS,
} from "@/data/landscapes";
import { evaluateLandscapeCase } from "@/lib/landscapeEngine";
import type {
  GeomorphUnitId,
  LithologyId,
  StudentInference,
} from "@/types/detetive";

function createEmptyInference(): StudentInference {
  return {
    lithology: "",
    unit: "",
    region: "",
    dismissedClueIds: [],
    decisionStances: {},
    fieldNote: "",
  };
}

export function DetetiveStage() {
  const [caseIndex, setCaseIndex] = useState(0);
  const [phase, setPhase] = useState<"clues" | "inference" | "report">("clues");
  const [inferenceByCase, setInferenceByCase] = useState<
    Record<string, StudentInference>
  >({});

  const currentCase = LANDSCAPE_CASES[caseIndex] ?? LANDSCAPE_CASES[0];
  const inference =
    inferenceByCase[currentCase.id] ?? createEmptyInference();

  const updateInference = (
    updater: (prev: StudentInference) => StudentInference
  ) => {
    setInferenceByCase((prev) => ({
      ...prev,
      [currentCase.id]: updater(prev[currentCase.id] ?? createEmptyInference()),
    }));
  };

  const toggleDismissClue = (clueId: string) => {
    updateInference((prev) => {
      const exists = prev.dismissedClueIds.includes(clueId);
      return {
        ...prev,
        dismissedClueIds: exists
          ? prev.dismissedClueIds.filter((id) => id !== clueId)
          : [...prev.dismissedClueIds, clueId],
      };
    });
  };

  const setDecisionStance = (
    decisionId: string,
    stance: "permitido" | "condicionado" | "proibido"
  ) => {
    updateInference((prev) => ({
      ...prev,
      decisionStances: {
        ...prev.decisionStances,
        [decisionId]: stance,
      },
    }));
  };

  const evaluation = useMemo(
    () => evaluateLandscapeCase(currentCase, inference),
    [currentCase, inference]
  );

  const canSubmit =
    Boolean(inference.lithology) &&
    Boolean(inference.unit) &&
    Boolean(inference.region) &&
    currentCase.decisions.every((d) => Boolean(inference.decisionStances[d.id]));

  const selectCase = (idx: number) => {
    setCaseIndex(idx);
    setPhase("clues");
  };

  const resetCase = () => {
    setInferenceByCase((prev) => ({
      ...prev,
      [currentCase.id]: createEmptyInference(),
    }));
    setPhase("clues");
  };

  return (
    <div className="min-h-[100dvh] bg-[#EFECE4] text-[#1C2321]">
      <header className="border-b border-[#C8C1B1] bg-[#FAF8F3]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#4B534E]">
              <Compass className="h-3.5 w-3.5 text-[#1E5631]" />
              Laboratório de Geomorfologia Aplicada
            </div>
            <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight sm:text-4xl">
              Detetive de Paisagens
            </h1>
          </div>

          <div className="flex w-full flex-wrap gap-1.5 sm:w-auto" role="group">
            {LANDSCAPE_CASES.map((item, idx) => {
              const active = idx === caseIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectCase(idx)}
                  className={`flex-1 border px-3 py-2 font-mono text-[11px] uppercase sm:flex-initial ${
                    active
                      ? "border-[#1E5631] bg-[#1E5631] font-bold text-[#FAF8F3]"
                      : "border-[#C8C1B1] bg-[#EFECE4] text-[#1C2321] hover:border-[#1C2321]"
                  }`}
                >
                  {item.code}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="border border-[#C8C1B1] bg-[#FAF8F3] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-[#C8C1B1] pb-4">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E5631]">
                {currentCase.code} · {currentCase.difficulty} ·{" "}
                {currentCase.regionHint}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold">
                {currentCase.title}
              </h2>
              <p className="mt-2 text-sm text-[#464E49]">
                {currentCase.summary}
              </p>
            </div>

            <div className="flex w-full gap-1.5 font-mono text-[10px] uppercase sm:w-auto">
              {(
                [
                  ["clues", "1. Pistas"],
                  ["inference", "2. Parecer"],
                  ["report", "3. Resultado"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPhase(key)}
                  className={`flex-1 border px-3 py-2 sm:flex-initial ${
                    phase === key
                      ? "border-[#1C2321] bg-[#1C2321] font-bold text-[#FAF8F3]"
                      : "border-[#C8C1B1] bg-[#F4F1E8] text-[#4B534E]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {phase === "clues" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-xl font-semibold">
                Triagem de Evidências (assinala o que é ruído ou contradição)
              </h3>
              <span className="font-mono text-xs text-[#4B534E]">
                Descartadas: {inference.dismissedClueIds.length}/
                {currentCase.clues.length}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {currentCase.clues.map((clue) => {
                const dismissed = inference.dismissedClueIds.includes(clue.id);
                return (
                  <article
                    key={clue.id}
                    className={`flex flex-col justify-between border p-5 transition ${
                      dismissed
                        ? "border-[#B4652A] bg-[#FBECE8]/50"
                        : "border-[#C8C1B1] bg-[#FAF8F3]"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-serif text-lg font-semibold leading-snug">
                          {clue.title}
                        </h4>
                        {dismissed && (
                          <span className="shrink-0 border border-[#B4652A] bg-[#FAF8F3] px-2 py-0.5 font-mono text-[10px] uppercase text-[#7A3F12]">
                            Descartada
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-[#464E49]">
                        {clue.detail}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleDismissClue(clue.id)}
                      className={`mt-4 inline-flex w-full items-center justify-center gap-2 border py-2.5 font-mono text-xs font-bold uppercase ${
                        dismissed
                          ? "border-[#1C2321] bg-[#FAF8F3] text-[#1C2321]"
                          : "border-[#B4652A] bg-[#FAF8F3] text-[#7A3F12] hover:bg-[#B4652A] hover:text-[#FAF8F3]"
                      }`}
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      {dismissed
                        ? "Manter pista no dossiê"
                        : "Marcar como contraditória"}
                    </button>
                  </article>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPhase("inference")}
                className="inline-flex w-full items-center justify-center gap-2 border border-[#1E5631] bg-[#1E5631] px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#FAF8F3] sm:w-auto"
              >
                Passar à inferência e geossítio
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {phase === "inference" && (
          <section className="space-y-6 border border-[#1C2321] bg-[#FAF8F3] p-5 sm:p-6">
            <div className="grid gap-4 lg:grid-cols-3">
              <label className="block space-y-1.5">
                <span className="font-mono text-[11px] font-bold uppercase text-[#1E5631]">
                  1. Litologia dominante
                </span>
                <select
                  value={inference.lithology}
                  onChange={(e) =>
                    updateInference((prev) => ({
                      ...prev,
                      lithology: e.target.value as LithologyId | "",
                    }))
                  }
                  className="w-full border border-[#B7AEA0] bg-white p-3 text-sm"
                >
                  <option value="">Selecionar rocha…</option>
                  {(
                    Object.entries(LITHOLOGY_LABELS) as [LithologyId, string][]
                  ).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono text-[11px] font-bold uppercase text-[#1E5631]">
                  2. Unidade geomorfológica
                </span>
                <select
                  value={inference.unit}
                  onChange={(e) =>
                    updateInference((prev) => ({
                      ...prev,
                      unit: e.target.value as GeomorphUnitId | "",
                    }))
                  }
                  className="w-full border border-[#B7AEA0] bg-white p-3 text-sm"
                >
                  <option value="">Selecionar unidade…</option>
                  {(
                    Object.entries(GEOMORPH_LABELS) as [
                      GeomorphUnitId,
                      string,
                    ][]
                  ).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono text-[11px] font-bold uppercase text-[#1E5631]">
                  3. Enquadramento regional
                </span>
                <select
                  value={inference.region}
                  onChange={(e) =>
                    updateInference((prev) => ({
                      ...prev,
                      region: e.target.value,
                    }))
                  }
                  className="w-full border border-[#B7AEA0] bg-white p-3 text-sm"
                >
                  <option value="">Selecionar região…</option>
                  {currentCase.regionOptions.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-3 border-t border-[#E4DFD3] pt-4">
              <h3 className="font-serif text-xl font-semibold">
                Decisão de Produto Turístico e Geossítio
              </h3>
              <div className="space-y-3">
                {currentCase.decisions.map((decision) => {
                  const currentStance = inference.decisionStances[decision.id];
                  return (
                    <div
                      key={decision.id}
                      className="flex flex-col justify-between gap-3 border border-[#D6D0C2] bg-[#F4F1E8] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] uppercase text-[#4B534E]">
                          {decision.category === "produto"
                            ? "Produto turístico"
                            : "Gestão de geossítio"}
                        </span>
                        <p className="text-sm font-semibold">{decision.label}</p>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] uppercase sm:w-auto">
                        {(
                          [
                            ["permitido", "Permitido"],
                            ["condicionado", "Condicionado"],
                            ["proibido", "Proibido"],
                          ] as const
                        ).map(([stance, label]) => (
                          <button
                            key={stance}
                            type="button"
                            onClick={() =>
                              setDecisionStance(decision.id, stance)
                            }
                            className={`border px-2.5 py-2 ${
                              currentStance === stance
                                ? "border-[#1E5631] bg-[#1E5631] font-bold text-[#FAF8F3]"
                                : "border-[#C8C1B1] bg-white text-[#1C2321]"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="font-mono text-[11px] font-bold uppercase text-[#4B534E]">
                Nota breve de campo (opcional)
              </span>
              <textarea
                rows={3}
                value={inference.fieldNote}
                onChange={(e) =>
                  updateInference((prev) => ({
                    ...prev,
                    fieldNote: e.target.value,
                  }))
                }
                placeholder="Justifica em 1–2 frases a pista que descartaste..."
                className="w-full border border-[#B7AEA0] bg-white p-3 text-sm"
              />
            </label>

            <div className="flex flex-wrap justify-between gap-3">
              <button
                type="button"
                onClick={() => setPhase("clues")}
                className="inline-flex items-center gap-1.5 border border-[#C8C1B1] px-4 py-2.5 font-mono text-xs uppercase"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Rever pistas
              </button>
              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => setPhase("report")}
                className="inline-flex items-center gap-2 border border-[#1E5631] bg-[#1E5631] px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#FAF8F3] disabled:opacity-40"
              >
                <ShieldCheck className="h-4 w-4" />
                Validar diagnóstico
              </button>
            </div>
          </section>
        )}

        {phase === "report" && (
          <section className="space-y-4 border border-[#1E5631] bg-[#FAF8F3] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-[#C8C1B1] pb-4">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase text-[#1E5631]">
                  Parecer de Campo · {currentCase.code}
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold">
                  {currentCase.title}
                </h3>
              </div>
              <div className="border border-[#1E5631] bg-[#EBF2EC] px-4 py-2 text-center font-mono">
                <span className="block text-[10px] uppercase text-[#1E5631]">
                  Coerência
                </span>
                <span className="text-xl font-bold tabular-nums text-[#1E5631]">
                  {evaluation.score}/100
                </span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 font-mono text-xs">
              <div className="border border-[#D6D0C2] bg-[#F4F1E8] p-3">
                Litologia: <strong>{evaluation.lithologyOk ? "✓" : "✕"}</strong>
              </div>
              <div className="border border-[#D6D0C2] bg-[#F4F1E8] p-3">
                Unidade: <strong>{evaluation.unitOk ? "✓" : "✕"}</strong>
              </div>
              <div className="border border-[#D6D0C2] bg-[#F4F1E8] p-3">
                Região: <strong>{evaluation.regionOk ? "✓" : "✕"}</strong>
              </div>
              <div className="border border-[#D6D0C2] bg-[#F4F1E8] p-3">
                Contradição:{" "}
                <strong>{evaluation.contradictionCaught ? "✓" : "✕"}</strong>
              </div>
            </div>

            <div className="space-y-2">
              {evaluation.feedback.map((line) => (
                <p
                  key={line}
                  className="flex items-start gap-2 border border-[#E4DFD3] bg-[#F4F1E8]/60 p-3 text-sm"
                >
                  {evaluation.score === 100 ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E5631]" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B4652A]" />
                  )}
                  <span>{line}</span>
                </p>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#E4DFD3] pt-4">
              <h4 className="font-mono text-xs font-bold uppercase text-[#4B534E]">
                Chave técnica de geoconservação
              </h4>
              {currentCase.decisions.map((d) => (
                <div
                  key={d.id}
                  className="border border-[#D6D0C2] bg-[#F4F1E8] p-3 text-xs"
                >
                  <p className="font-bold">
                    {d.label} —{" "}
                    <span className="uppercase text-[#1E5631]">
                      {d.expectedStance}
                    </span>
                  </p>
                  <p className="mt-1 text-[#4B534E]">{d.rationale}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={resetCase}
                className="inline-flex items-center gap-2 border border-[#1C2321] bg-[#FAF8F3] px-4 py-2.5 font-mono text-xs font-bold uppercase"
              >
                <RotateCcw className="h-4 w-4" />
                Repetir caso
              </button>
              <button
                type="button"
                onClick={() =>
                  selectCase((caseIndex + 1) % LANDSCAPE_CASES.length)
                }
                className="inline-flex items-center gap-2 border border-[#1E5631] bg-[#1E5631] px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#FAF8F3]"
              >
                Próximo caso
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
