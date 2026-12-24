import { useState } from "react";
import { LANDSCAPE_CASES } from "@/data/landscapes";
import { MAX_LIVES, PASS_SCORE } from "@/lib/landscapeEngine";
import type { LandscapeCase } from "@/types/detetive";
import type { CaseResult } from "./CaseReport";

const RANKS = [
  "Estagiário de campo",
  "Técnico de campo",
  "Especialista",
  "Perito em geoconservação",
];

const TERMS: Record<string, [string, string]> = {
  "caso-carsico": [
    "Carso",
    "Relevo moldado pela dissolução da rocha, com dolinas, lapiás, algares e drenagem subterrânea.",
  ],
  "caso-granito": [
    "Caos de blocos",
    "Amontoado de blocos arredondados pela meteorização ao longo das fraturas.",
  ],
  "caso-caldeira": [
    "Caldeira",
    "Grande depressão formada pelo abatimento do topo de um vulcão.",
  ],
  "caso-vale": [
    "Xistosidade",
    "Planos paralelos por onde a rocha metamórfica se abre em lâminas.",
  ],
  "caso-arriba": [
    "Arriba fóssil",
    "Escarpa antiga que o mar já não atinge.",
  ],
  "caso-serra": [
    "Vale de fratura",
    "Vale cujo traçado segue uma fratura da rocha, mais fácil de erodir.",
  ],
  "caso-lajido": [
    "Lajido",
    "Superfície de lava solidificada, muitas vezes enrugada em cordas.",
  ],
  "caso-barreira": [
    "Ilha-barreira",
    "Cordão de areia paralelo à costa, que protege uma laguna e migra.",
  ],
  "caso-monte": [
    "Monte-ilha",
    "Relevo residual isolado que a erosão deixou acima de uma superfície aplanada.",
  ],
};

export const isSealed = (
  item: LandscapeCase,
  solved: number,
  done?: CaseResult
) => item.difficulty === "Avançado" && solved < 3 && !done;

export function Career({
  results,
  solved,
  lives,
}: {
  results: Record<string, CaseResult>;
  solved: number;
  lives?: number;
}) {
  const [name, setName] = useState("");
  const [copiedMode, setCopiedMode] = useState<"text" | "tsv" | null>(null);

  const passed = LANDSCAPE_CASES.filter((c) => {
    const r = results[c.id];
    return r && (r.passed ?? r.best >= PASS_SCORE);
  });

  const average = passed.length
    ? Math.round(
        passed.reduce((n, c) => n + results[c.id].best, 0) / passed.length
      )
    : 0;

  const currentRank = RANKS[Math.floor(solved / 3)] ?? RANKS[RANKS.length - 1];
  const resolvedLives =
    typeof lives === "number"
      ? lives
      : Math.max(
          0,
          Math.min(
            MAX_LIVES,
            MAX_LIVES +
              Object.values(results).reduce(
                (n, r) => n + (r.bonus ?? 0) - (r.fails ?? 0),
                0
              )
          )
        );

  const sessionCode = `DP-${passed.length}/${LANDSCAPE_CASES.length}-L${resolvedLives}-M${average}`;

  const copyTextSummary = async () => {
    const lines = [
      `Detetive de Paisagens — Síntese de Sessão`,
      name.trim() ? `Aluno/a: ${name.trim()}` : null,
      `Código: ${sessionCode}`,
      `Categoria: ${currentRank}`,
      `Aprovados: ${passed.length}/${LANDSCAPE_CASES.length} · Média: ${average}/100 · Credenciais: ${resolvedLives}/${MAX_LIVES}`,
      ...passed.map(
        (c) =>
          `- ${c.code} (${c.title.replace("Dossiê de Campo · ", "")}): ${results[c.id].best}/100`
      ),
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedMode("text");
      window.setTimeout(() => setCopiedMode(null), 2500);
    } catch {}
  };

  const copyTsvRow = async () => {
    const student = (name.trim() || "Sem nome").replace(/\t/g, " ");
    const dateIso = new Date().toISOString().slice(0, 10);
    const row = [
      dateIso,
      student,
      sessionCode,
      `${passed.length}/${LANDSCAPE_CASES.length}`,
      `${average}`,
      `${resolvedLives}/${MAX_LIVES}`,
    ].join("\t");

    try {
      await navigator.clipboard.writeText(row);
      setCopiedMode("tsv");
      window.setTimeout(() => setCopiedMode(null), 2500);
    } catch {}
  };

  const box = "border border-[#C8C1B1] bg-[#FAF8F3] p-4";

  return (
    <div className="space-y-3">
      <p className="font-serif text-lg print:hidden">
        Categoria: <strong>{currentRank}</strong>
      </p>

      <details className={`${box} print:hidden`}>
        <summary className="cursor-pointer font-semibold">
          Caderno de campo ({passed.length}/{LANDSCAPE_CASES.length} conceitos)
        </summary>
                <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          {LANDSCAPE_CASES.map((c) => {
            const open = passed.includes(c);
            const score = results[c.id]?.best;
            return (
              <div
                key={c.id}
                className={`border p-3 text-sm transition ${
                  open
                    ? "border-[#1E5631] bg-[#EBF2EC]"
                    : "border-[#E4DFD3] bg-[#F4F1E8]/60 text-[#6B726D]"
                }`}
              >
                <dt className="flex items-center justify-between gap-2 font-bold">
                  <span className={open ? "text-[#1E5631]" : "text-[#1C2321]"}>
                    {open ? TERMS[c.id]?.[0] : "Por descobrir"}
                  </span>
                  {open ? (
                    <span className="border border-[#1E5631]/40 bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#1E5631]">
                      ✓ {c.code}
                      {typeof score === "number" ? ` · ${score}` : ""}
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-[#7A807B]">
                      {c.code}
                    </span>
                  )}
                </dt>
                <dd className={`mt-1 ${open ? "text-[#1C2321]" : "text-[#6B726D]"}`}>
                  {open ? TERMS[c.id]?.[1] : `Aprova o ${c.code}.`}
                </dd>
              </div>
            );
          })}
        </dl>
      </details>

      {passed.length > 0 && (
        <details className={`${box} print:border-4 print:border-double`}>
          <summary className="cursor-pointer font-semibold print:hidden">
            Diploma
          </summary>
          <div className="mt-3 text-center">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Escreve o teu nome"
              aria-label="Nome no diploma"
              className="w-full max-w-md border-b border-[#1C2321] bg-transparent p-2 text-center font-serif text-2xl"
            />
            <p className="mt-3 font-serif text-xl">
              {currentRank} · Detetive de Paisagens
            </p>
            <p className="mt-1 text-sm">
              {passed.length} dossiês aprovados · média de {average}/100 ·{" "}
              <span className="font-mono text-xs">{sessionCode}</span>
            </p>
            <ul className="mt-3 text-sm">
              {passed.map((c) => (
                <li key={c.id}>
                  {c.title.replace("Dossiê de Campo · ", "")}:{" "}
                  {results[c.id].best}/100
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
              <button
                type="button"
                onClick={copyTextSummary}
                className="border border-[#1E5631] bg-[#EBF2EC] px-4 py-2 font-mono text-xs font-bold uppercase text-[#1E5631]"
              >
                {copiedMode === "text" ? "Síntese copiada ✓" : "Copiar síntese"}
              </button>
              <button
                type="button"
                onClick={copyTsvRow}
                className="border border-[#C8C1B1] bg-[#F4F1E8] px-4 py-2 font-mono text-xs uppercase"
              >
                {copiedMode === "tsv" ? "Linha TSV copiada ✓" : "Linha folha cálculo"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="border border-[#1C2321] px-4 py-2 font-mono text-xs uppercase"
              >
                Imprimir ou guardar PDF
              </button>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
