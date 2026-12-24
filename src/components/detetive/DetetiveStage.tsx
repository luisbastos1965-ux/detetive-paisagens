"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, EyeOff, ShieldCheck } from "lucide-react";
import {
  GEOMORPH_LABELS,
  LANDSCAPE_CASES,
  LITHOLOGY_LABELS,
} from "@/data/landscapes";
import {
  evaluateLandscapeCase,
  judgeCase,
  FIELD_TRIPS,
  MAX_LIVES,
  PASS_SCORE,
} from "@/lib/landscapeEngine";
import { LandscapeAnimatedPlate } from "./LandscapeAnimatedPlate";
import { Career, isSealed } from "./Career";
import { CaseReport, type CaseResult } from "./CaseReport";
import { FieldNoteTopics, composeNote, topicsComplete } from "./FieldNoteTopics";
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

const STORAGE_KEY = "detetive-paisagens-v2";
const LEVELS = ["Todos", "Base", "Intermédio", "Avançado"] as const;

export function DetetiveStage() {
  const [hasEnteredCase, setHasEnteredCase] = useState(false);
  const [caseIndex, setCaseIndex] = useState(0);
  const [phase, setPhase] = useState<"clues" | "inference" | "report">("clues");
  const [inferenceByCase, setInferenceByCase] = useState<
    Record<string, StudentInference>
  >({});

  const [results, setResults] = useState<Record<string, CaseResult>>({});
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("Todos");
  const [loaded, setLoaded] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      if (saved?.inference) setInferenceByCase(saved.inference);
      if (saved?.results) setResults(saved.results);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ inference: inferenceByCase, results })
      );
    } catch {}
  }, [loaded, inferenceByCase, results]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [hasEnteredCase, caseIndex, phase]);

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

  const result = results[currentCase.id];
  const locked = result?.locked ?? false;
  const all = Object.values(results);
  const solved = all.filter((r) => r.passed ?? r.best >= PASS_SCORE).length;
  const lives = Math.max(
    0,
    Math.min(
      MAX_LIVES,
      MAX_LIVES +
        all.reduce((n, r) => n + (r.bonus ?? 0) - (r.fails ?? 0), 0)
    )
  );
  const opened = inference.openedClueIds ?? [];
  const trips = FIELD_TRIPS - opened.length;
  const gameOver = lives === 0;
  const won = solved === LANDSCAPE_CASES.length;

  const missingChecklist = useMemo(() => {
    const items: string[] = [];
    if (!inference.lithology) items.push("litologia");
    if (!inference.unit) items.push("unidade");
    if (!inference.region) items.push("região");
    if (
      !currentCase.decisions.every((d) => Boolean(inference.decisionStances[d.id]))
    ) {
      items.push("decisões");
    }
    if (!topicsComplete(currentCase, inference)) items.push("justificação");
    return items;
  }, [currentCase, inference]);

  const resetAll = () => {
    setInferenceByCase({});
    setResults({});
    setConfirmReset(false);
  };

  const submit = () => {
    if (!locked) {
      if (gameOver) return;
      const { passed } = judgeCase(currentCase, inference);
      const fieldNote = composeNote(currentCase, inference);
      updateInference((prev) => ({ ...prev, fieldNote }));
      const score = evaluation.score;
      setResults((prev) => {
        const old = prev[currentCase.id];
        const firstPass = passed && !(old?.passed ?? false);
        return {
          ...prev,
          [currentCase.id]: {
            first: old?.first ?? score,
            best: Math.max(old?.best ?? 0, score),
            attempts: (old?.attempts ?? 0) + 1,
            locked: true,
            passed: passed || (old?.passed ?? false),
            fails: (old?.fails ?? 0) + (passed ? 0 : inference.bet ? 2 : 1),
            bonus:
              (old?.bonus ?? 0) +
              (firstPass && inference.bet && lives < MAX_LIVES ? 1 : 0),
          },
        };
      });
    }
    setPhase("report");
  };

  const canSubmit = missingChecklist.length === 0;

  const openCase = (idx: number) => {
    setCaseIndex(idx);
    setPhase(results[LANDSCAPE_CASES[idx].id]?.locked ? "report" : "clues");
    setHasEnteredCase(true);
  };

  const resetCase = () => {
    setInferenceByCase((prev) => ({
      ...prev,
      [currentCase.id]: createEmptyInference(),
    }));
    setResults((prev) => {
      const old = prev[currentCase.id];
      if (!old) return prev;
      return {
        ...prev,
        [currentCase.id]: {
          ...old,
          locked: false,
          fails: 0,
          bonus: 0,
        },
      };
    });
    setPhase("clues");
  };

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[#EFECE4] text-[#1C2321]">
      <header className="border-b border-[#C8C1B1] bg-[#FAF8F3] print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#4B534E]">
              <Compass className="h-3.5 w-3.5 text-[#1E5631]" />
              Laboratório de Geomorfologia Aplicada
            </div>
            <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight sm:text-4xl">
              Detetive de Paisagens
            </h1>
          </div>

          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
            <p
              className="font-mono text-xs uppercase"
              aria-label={`Credenciais: ${lives} de ${MAX_LIVES}`}
            >
              Credenciais{" "}
              <span className="text-lg text-[#7A3F12]">
                {"●".repeat(lives)}
                {"○".repeat(MAX_LIVES - lives)}
              </span>
            </p>
            {hasEnteredCase && (
              <button
                type="button"
                onClick={() => setHasEnteredCase(false)}
                className="inline-flex shrink-0 items-center gap-1.5 border border-[#C8C1B1] bg-[#EFECE4] px-3 py-2 font-mono text-[11px] uppercase hover:border-[#1C2321]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Trocar caso
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {!hasEnteredCase ? (
          <section className="space-y-4">
            <Career results={results} solved={solved} lives={lives} />
            <div className="border border-[#C8C1B1] bg-[#FAF8F3] p-5 sm:p-6 print:hidden">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#1E5631]">
                Seleção de Dossiê
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold">
                Escolhe o caso geomorfológico para investigar
              </h2>
              <p className="mt-2 max-w-3xl text-sm text-[#464E49]">
                Cada dossiê reúne evidências de terreno, várias pistas, algumas
                enganadoras, com saídas de campo limitadas, e decisões de produto
                turístico e geoconservação.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div
                className="flex w-full flex-wrap gap-1.5 sm:w-auto"
                role="group"
                aria-label="Filtrar por dificuldade"
              >
                {LEVELS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={level === l}
                    onClick={() => setLevel(l)}
                    className={`flex-1 border px-3 py-2 font-mono text-[11px] uppercase sm:flex-initial ${
                      level === l
                        ? "border-[#1C2321] bg-[#1C2321] text-[#FAF8F3]"
                        : "border-[#C8C1B1] bg-[#FAF8F3]"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <div className="flex w-full flex-wrap items-center justify-between gap-2 text-sm sm:w-auto sm:justify-start sm:gap-3">
                <span className="font-mono text-xs">
                  {solved}/{LANDSCAPE_CASES.length} aprovados
                </span>
                <progress
                  value={solved}
                  max={LANDSCAPE_CASES.length}
                  className="h-2 flex-1 accent-[#1E5631] sm:w-32 sm:flex-initial"
                />
                {confirmReset ? (
                  <div className="flex w-full gap-2 sm:w-auto">
                    <button
                      type="button"
                      onClick={resetAll}
                      className="flex-1 border border-[#7A3F12] bg-[#7A3F12] px-3 py-2 font-mono text-[11px] uppercase text-[#FAF8F3] sm:flex-initial"
                    >
                      Sim, apagar tudo
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 border border-[#C8C1B1] bg-[#FAF8F3] px-3 py-2 font-mono text-[11px] uppercase sm:flex-initial"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    disabled={
                      all.length === 0 &&
                      Object.keys(inferenceByCase).length === 0
                    }
                    className="w-full border border-[#B4652A] bg-[#FAF8F3] px-3 py-2 font-mono text-[11px] uppercase text-[#7A3F12] disabled:opacity-40 sm:w-auto"
                  >
                    {gameOver ? "Recomeçar campanha" : "Limpar progresso"}
                  </button>
                )}
              </div>
            </div>

            {(gameOver || won) && (
              <p
                role="status"
                className="border-2 border-[#1C2321] bg-[#FAF8F3] p-4 font-serif text-xl font-semibold"
              >
                {won
                  ? `Campanha ganha: ${LANDSCAPE_CASES.length} dossiês aprovados com ${lives} credenciais.`
                  : `Fim de jogo: licença suspensa com ${solved} dossiês aprovados. Recomeça a campanha.`}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:hidden">
              {LANDSCAPE_CASES.map((item, idx) => {
                if (level !== "Todos" && item.difficulty !== level) return null;
                const done = results[item.id];
                const saved = inferenceByCase[item.id];
                const hasProgress = Boolean(
                  saved &&
                    (saved.lithology ||
                      saved.unit ||
                      saved.region ||
                      saved.dismissedClueIds.length > 0 ||
                      Object.keys(saved.decisionStances).length > 0)
                );

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between border border-[#C8C1B1] bg-[#FAF8F3] p-3 sm:p-4"
                  >
                    <div>
                      <LandscapeAnimatedPlate
                        caseId={item.id}
                        label={item.code}
                        className="mb-3 aspect-[5/3]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase">
                        <span className="font-bold text-[#1E5631]">
                          {item.code} · {item.difficulty}
                        </span>
                        {(done ||
                          hasProgress ||
                          Boolean(saved?.openedClueIds?.length)) && (
                          <span className="border border-[#1E5631]/40 bg-[#EBF2EC] px-2 py-0.5 text-[#1E5631]">
                            {done
                              ? `${
                                  done.passed ?? done.best >= PASS_SCORE
                                    ? "Aprovado"
                                    : "Chumbado"
                                } · ${done.best}/100`
                              : "Em curso"}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 font-serif text-lg font-semibold leading-snug">
                        {item.title.replace("Dossiê de Campo · ", "")}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] text-[#4B534E]">
                        {item.regionHint}
                      </p>
                      <p className="mt-2 text-[13px] leading-relaxed text-[#464E49]">
                        {item.summary}
                      </p>
                    </div>

                    <div className="mt-3 border-t border-[#E4DFD3] pt-3">
                      <button
                        type="button"
                        onClick={() => openCase(idx)}
                        disabled={
                          (gameOver && !done) || isSealed(item, solved, done)
                        }
                        className="inline-flex w-full items-center justify-center gap-2 border border-[#1E5631] bg-[#1E5631] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#FAF8F3] transition hover:bg-[#1C2321] disabled:opacity-40"
                      >
                        {isSealed(item, solved, done)
                          ? "Requer 3 aprovações"
                          : done?.locked
                          ? "Rever dossiê"
                          : hasProgress
                          ? "Continuar dossiê"
                          : "Abrir dossiê"}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : (
          <>
            <section className="grid gap-5 border border-[#C8C1B1] bg-[#FAF8F3] p-4 sm:p-5 md:grid-cols-[2fr_3fr]">
              <LandscapeAnimatedPlate
                key={currentCase.id}
                caseId={currentCase.id}
                label={currentCase.code}
                className="aspect-[5/3] h-full"
              />
              <div className="flex flex-col justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1E5631]">
                    {currentCase.code} · {currentCase.difficulty} ·{" "}
                    {currentCase.regionHint}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl font-semibold lg:text-3xl">
                    {currentCase.title.replace("Dossiê de Campo · ", "")}
                  </h2>
                  <p className="mt-2 text-[#464E49]">{currentCase.summary}</p>
                </div>
                <nav
                  className="grid grid-cols-3 gap-1.5 border-t border-[#E4DFD3] pt-4 font-mono text-[11px] uppercase"
                  aria-label="Fases do dossiê"
                >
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
                      disabled={key === "report" && !locked}
                      aria-current={phase === key ? "step" : undefined}
                      className={`border px-2 py-3 disabled:opacity-40 ${
                        phase === key
                          ? "border-[#1C2321] bg-[#1C2321] font-bold text-[#FAF8F3]"
                          : "border-[#C8C1B1] bg-[#F4F1E8]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </nav>
              </div>
            </section>

            {phase === "clues" && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif text-xl font-semibold">
                    Triagem de Evidências (assinala o que é ruído ou contradição)
                  </h3>
                  <span className="font-mono text-xs text-[#4B534E]">
                    Saídas de campo: {trips} · Descartadas:{" "}
                    {inference.dismissedClueIds.length}
                  </span>
                </div>

                <fieldset
                  disabled={locked}
                  className="grid gap-4 md:grid-cols-3"
                >
                  {currentCase.clues.map((clue) => {
                    const dismissed =
                      inference.dismissedClueIds.includes(clue.id);
                    if (!opened.includes(clue.id)) {
                      return (
                        <button
                          key={clue.id}
                          type="button"
                          disabled={trips <= 0}
                          onClick={() =>
                            updateInference((prev) => ({
                              ...prev,
                              openedClueIds: [
                                ...(prev.openedClueIds ?? []),
                                clue.id,
                              ],
                            }))
                          }
                          className="min-h-40 border-2 border-dashed border-[#B7AEA0] bg-[#F4F1E8] p-5 text-center disabled:opacity-40"
                        >
                          <span className="block font-serif text-lg font-semibold">
                            Local por visitar
                          </span>
                          <span className="mt-1 block text-sm">
                            {trips > 0
                              ? "Gastar uma saída de campo"
                              : "Sem saídas de campo"}
                          </span>
                        </button>
                      );
                    }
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
                </fieldset>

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
                {!locked && missingChecklist.length > 0 && (
                  <p className="border border-[#C8C1B1] bg-[#F4F1E8] px-3 py-2 font-mono text-[11px] text-[#4B534E]">
                    Por preencher antes de validar:{" "}
                    <strong>{missingChecklist.join(" · ")}</strong>
                  </p>
                )}

                <fieldset disabled={locked} className="space-y-6">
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
                          Object.entries(LITHOLOGY_LABELS) as [
                            LithologyId,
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
                        {[...currentCase.regionOptions]
                          .sort((a, b) => a.localeCompare(b, "pt"))
                          .map((reg) => (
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
                        const currentStance =
                          inference.decisionStances[decision.id];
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
                              <p className="text-sm font-semibold">
                                {decision.label}
                              </p>
                            </div>

                            <div className="grid w-full grid-cols-3 gap-2.5 font-mono text-[10px] uppercase sm:w-auto sm:gap-2">
                              {(
                                [
                                  ["permitido", "Permitido"],
                                  ["condicionado", "Condicionado"],
                                  ["proibido", "Proibido"],
                                ] as const
                              ).map(([stance, label]) => {
                                const active = currentStance === stance;
                                const activeClass =
                                  stance === "proibido"
                                    ? "border-[#7A3F12] bg-[#7A3F12] font-bold text-[#FAF8F3]"
                                    : stance === "condicionado"
                                    ? "border-[#B4652A] bg-[#B4652A] font-bold text-[#FAF8F3]"
                                    : "border-[#1E5631] bg-[#1E5631] font-bold text-[#FAF8F3]";

                                return (
                                  <button
                                    key={stance}
                                    type="button"
                                    onClick={() =>
                                      setDecisionStance(decision.id, stance)
                                    }
                                    className={`min-h-11 border px-2 py-2.5 transition ${
                                      active
                                        ? activeClass
                                        : "border-[#C8C1B1] bg-white text-[#1C2321] hover:border-[#1C2321]"
                                    }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <FieldNoteTopics
                    item={currentCase}
                    inference={inference}
                    onChange={(id, value) =>
                      updateInference((prev) => ({
                        ...prev,
                        notes: { ...prev.notes, [id]: value },
                      }))
                    }
                  />
                </fieldset>

                <label className="flex items-start gap-3 border border-[#B4652A] p-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    disabled={locked}
                    checked={inference.bet ?? false}
                    onChange={(e) =>
                      updateInference((prev) => ({
                        ...prev,
                        bet: e.target.checked,
                      }))
                    }
                  />
                  <span>
                    <strong>Apostar no meu parecer.</strong> Se o caso for
                    aprovado pela primeira vez, recupero uma credencial; se
                    chumbar, perco duas.
                  </span>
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
                    disabled={!locked && (!canSubmit || gameOver)}
                    onClick={submit}
                    className="inline-flex items-center gap-2 border border-[#1E5631] bg-[#1E5631] px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#FAF8F3] disabled:opacity-40"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {locked ? "Ver resultado" : "Validar diagnóstico"}
                  </button>
                </div>
              </section>
            )}

            {phase === "report" && result && (
              <CaseReport
                item={currentCase}
                inference={inference}
                evaluation={evaluation}
                result={result}
                lives={lives}
                onRetry={resetCase}
                onNext={() =>
                  openCase((caseIndex + 1) % LANDSCAPE_CASES.length)
                }
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
