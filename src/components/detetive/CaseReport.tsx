import { useState } from "react";
import { GEOMORPH_LABELS, LITHOLOGY_LABELS } from "@/data/landscapes";
import { judgeCase, PASS_SCORE } from "@/lib/landscapeEngine";
import type {
  EvaluationResult,
  LandscapeCase,
  StudentInference,
} from "@/types/detetive";

export type CaseResult = {
  first: number;
  best: number;
  attempts: number;
  locked: boolean;
  passed?: boolean;
  fails?: number;
  bonus?: number;
};

export function CaseReport({
  item,
  inference,
  evaluation,
  result,
  lives,
  onRetry,
  onNext,
}: {
  lives: number;
  item: LandscapeCase;
  inference: StudentInference;
  evaluation: EvaluationResult;
  result: CaseResult;
  onRetry: () => void;
  onNext: () => void;
}) {
  const [copied, setCopied] = useState("Copiar relatório");
  const { passed, critical } = judgeCase(item, inference);
  const reveal = passed || lives === 0;
  const rows = [
    [
      "Litologia",
      evaluation.lithologyOk,
      inference.lithology ? LITHOLOGY_LABELS[inference.lithology] : "—",
      LITHOLOGY_LABELS[item.expectedLithology],
    ],
    [
      "Unidade",
      evaluation.unitOk,
      inference.unit ? GEOMORPH_LABELS[inference.unit] : "—",
      GEOMORPH_LABELS[item.expectedUnit],
    ],
    [
      "Região",
      evaluation.regionOk,
      inference.region || "—",
      item.expectedRegion,
    ],
  ] as const;

  const copy = async () => {
    const text = [
      `Detetive de Paisagens · ${item.code}: ${item.title}`,
      `Pontuação: ${evaluation.score}/100 (1.ª tentativa: ${result.first}; tentativas: ${result.attempts})`,
      ...rows.map(([name, ok, mine]) => `${name}: ${mine} ${ok ? "✓" : "✕"}`),
      ...item.decisions.map(
        (d) =>
          `${d.label}: ${inference.decisionStances[d.id] ?? "não respondido"}`
      ),
      `Justificação: ${inference.fieldNote || "—"}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied("Relatório copiado");
    } catch {
      setCopied("Não foi possível copiar");
    }
  };

  const mark = (ok: boolean) => (
    <strong className={ok ? "text-[#1E5631]" : "text-[#9A4F18]"}>
      {ok ? "✓ Certo" : "✕ A rever"}
    </strong>
  );
  const button = "border px-4 py-2.5 font-mono text-xs font-bold uppercase";

  return (
    <section className="space-y-5 border border-[#1E5631] bg-[#FAF8F3] p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-dashed border-[#C8C1B1] pb-4">
        <h3 className="font-serif text-2xl font-semibold">Parecer de campo</h3>
        <p className="text-sm text-[#4B534E]">
          <span className="mr-3 font-serif text-4xl font-bold text-[#1E5631]">
            {evaluation.score}/100
          </span>
        </p>
      </div>

      <div
        role="status"
        className={`border-2 p-4 ${
          passed
            ? "border-[#1E5631] bg-[#EBF2EC]"
            : "border-[#7A3F12] bg-[#FBECE8]"
        }`}
      >
        <p className="font-serif text-2xl font-bold">
          {passed
            ? "Parecer aprovado"
            : lives === 0
            ? "Fim de jogo: licença suspensa"
            : "Parecer chumbado"}
        </p>
        <p className="mt-1 text-sm">
          {passed
            ? "O dossiê foi aceite."
            : critical
            ? `Erro grave: autorizaste «${critical.label}», o que põe o local em risco.`
            : `São precisos ${PASS_SCORE} pontos para aprovar.`}
          {!passed && lives > 0 && ` Restam ${lives} credenciais.`}
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {rows.map(([name, ok, mine, right]) => (
          <div
            key={name}
            className="border border-[#D6D0C2] bg-[#F4F1E8] p-3 text-sm"
          >
            <p className="flex justify-between gap-2">
              <span>{name}</span>
              {mark(ok)}
            </p>
            <p className="mt-2">A tua resposta: {mine}</p>
            {!ok && reveal && (
              <p className="mt-1 text-[#1E5631]">Resposta certa: {right}</p>
            )}
          </div>
        ))}
      </div>

      <h4 className="font-serif text-lg font-semibold">Triagem de pistas</h4>
      {item.clues.map((c) => {
        const dismissed = inference.dismissedClueIds.includes(c.id);
        const bad = c.reliability === "contraditoria";
        if (!inference.openedClueIds?.includes(c.id) || (!bad && !dismissed))
          return null;
        const statusOk = bad === dismissed;
        return (
          <p key={c.id} className="border border-[#D6D0C2] p-3 text-sm">
            {mark(statusOk)} · <strong>{c.title}</strong>.{" "}
            {reveal
              ? bad
                ? c.contradictionNote
                : "Era uma evidência fiável e foi descartada."
              : statusOk
              ? "Triagem alinhada com o dossiê."
              : "Revê se esta pista devia mesmo ser descartada."}
          </p>
        );
      })}

      <h4 className="font-serif text-lg font-semibold">
        Turismo e geoconservação
      </h4>
      {item.decisions.map((d) => {
        const chosen = inference.decisionStances[d.id] ?? "não respondido";
        return (
          <div key={d.id} className="border border-[#D6D0C2] p-3 text-sm">
            <p>
              {mark(chosen === d.expectedStance)} · <strong>{d.label}</strong>
            </p>
            <p className="mt-1 text-[#4B534E]">
              Escolheste «{chosen}».
              {reveal &&
                ` O indicado é «${d.expectedStance}». ${d.rationale}`}
            </p>
          </div>
        );
      })}

      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
        <button
          type="button"
          onClick={onRetry}
          disabled={lives === 0}
          className={`${button} border-[#1C2321] disabled:opacity-40`}
        >
          Repetir caso
        </button>
        <button
          type="button"
          onClick={copy}
          className={`${button} border-[#1C2321]`}
        >
          {copied}
        </button>
        <button
          type="button"
          onClick={onNext}
          className={`${button} col-span-2 border-[#1E5631] bg-[#1E5631] text-[#FAF8F3] sm:col-span-1 sm:ml-auto`}
        >
          Próximo caso
        </button>
      </div>
    </section>
  );
}
