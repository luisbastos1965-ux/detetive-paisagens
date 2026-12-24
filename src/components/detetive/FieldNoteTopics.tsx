import { useState } from "react";
import { GEOMORPH_LABELS, LITHOLOGY_LABELS } from "@/data/landscapes";
import type { LandscapeCase, StudentInference } from "@/types/detetive";

const MIN = 15;

const OPTIONS = {
  triagem: [
    "não é confirmado pelas outras evidências",
    "confunde a forma do terreno com a sua origem",
    "refere material trazido de fora ou um ponto muito localizado",
    "usa um termo sem provas no terreno",
    "é uma informação antiga, por isso não conta",
    "foi dito por uma pessoa local, por isso não conta",
  ],
  relevo: [
    "há uma depressão fechada",
    "o vale é estreito e encaixado",
    "há relevos isolados acima de uma superfície aplanada",
    "o relevo tem forma de cone ou de anel",
    "o terreno é baixo e feito de sedimentos",
    "a água ajudou a modelar as formas",
    "a erosão seguiu as fraturas da rocha",
  ],
  turismo: [
    "é preciso proteger o património geológico",
    "há risco de contaminação da água",
    "há risco de erosão ou derrocada",
    "a atividade exige limites de visitantes e percursos definidos",
    "a visita ajuda a interpretar a paisagem",
    "apoia a economia local",
    "há que respeitar a fauna e as épocas sensíveis",
    "o importante é receber o máximo de turistas",
  ],
};

function formatPhrases(phrases: string[]) {
  return phrases.length ? `${phrases.join("; ")}.` : "";
}

export function buildTopics(item: LandscapeCase, inf: StudentInference) {
  const titles = (dismissed: boolean) =>
    item.clues
      .filter((c) => inf.dismissedClueIds.includes(c.id) === dismissed)
      .map((c) => `«${c.title}»`)
      .join(", ");
  const out = titles(true);
  const observed = item.clues
    .filter(
      (c) =>
        inf.openedClueIds?.includes(c.id) &&
        !inf.dismissedClueIds.includes(c.id)
    )
    .map((c) => `observei «${c.title}»`);

  return [
    {
      id: "triagem",
      title: "A pista que descartei",
      ready: out !== "",
      starter: out
        ? `Descartei ${out} porque…`
        : "Primeiro marca uma pista como contraditória.",
      options: OPTIONS.triagem,
    },
    {
      id: "rocha",
      title: "A rocha",
      ready: inf.lithology !== "",
      starter: inf.lithology
        ? `Escolhi ${LITHOLOGY_LABELS[inf.lithology]} porque…`
        : "Primeiro escolhe a litologia.",
      options: [
        ...observed,
        "a rocha mostra camadas ou planos",
        "a rocha é maciça e sem camadas",
        "há sinais de dissolução da rocha",
        "há materiais de origem eruptiva",
      ],
    },
    {
      id: "relevo",
      title: "O relevo e a região",
      ready: inf.unit !== "" && inf.region !== "",
      starter:
        inf.unit && inf.region
          ? `A forma do terreno corresponde a «${GEOMORPH_LABELS[inf.unit]}», em ${inf.region}, porque…`
          : "Primeiro escolhe a unidade e a região.",
      options: OPTIONS.relevo,
    },
    {
      id: "turismo",
      title: "Turismo e conservação",
      ready: item.decisions.every((d) => inf.decisionStances[d.id]),
      starter: item.decisions.every((d) => inf.decisionStances[d.id])
        ? "Nas minhas decisões tive em conta que…"
        : "Primeiro classifica as três decisões.",
      options: OPTIONS.turismo,
    },
  ];
}

export function topicsComplete(item: LandscapeCase, inf: StudentInference) {
  return buildTopics(item, inf).every(
    (t) => t.ready && (inf.notes?.[t.id]?.trim().length ?? 0) >= MIN
  );
}

export function composeNote(item: LandscapeCase, inf: StudentInference) {
  return buildTopics(item, inf)
    .map(
      (t) =>
        `${t.title}: ${t.starter.replace("…", "")} ${
          inf.notes?.[t.id]?.trim() ?? ""
        }`
    )
    .join("\n");
}

function coherenceWarnings(
  item: LandscapeCase,
  inf: StudentInference
): string[] {
  const warnings: string[] = [];
  const joinedNotes = Object.values(inf.notes ?? {}).join(" ").toLowerCase();
  const hasProhibited = item.decisions.some(
    (d) =>
      d.expectedStance === "proibido" &&
      inf.decisionStances[d.id] === "proibido"
  );

  if (
    hasProhibited &&
    /(receber o máximo de turistas|abrir ao público sem restrições|sem limites)/.test(
      joinedNotes
    )
  ) {
    warnings.push(
      "A nota sugere abertura irrestrita num caso em que assinalaste restrições fortes de conservação."
    );
  }

  if (
    inf.dismissedClueIds.length === 0 &&
    item.clues.some((c) => c.reliability === "contraditoria")
  ) {
    warnings.push(
      "Ainda não assinalaste nenhuma pista como contraditória na triagem."
    );
  }

  return warnings;
}

export function FieldNoteTopics({
  item,
  inference,
  onChange,
}: {
  item: LandscapeCase;
  inference: StudentInference;
  onChange: (id: string, value: string) => void;
}) {
  const [selectedByTopic, setSelectedByTopic] = useState<
    Record<string, string[]>
  >({});

  const togglePhrase = (topicId: string, phrase: string) => {
    const currentList = selectedByTopic[topicId] ?? [];
    const exists = currentList.includes(phrase);
    const nextList = exists
      ? currentList.filter((p) => p !== phrase)
      : [...currentList, phrase];

    setSelectedByTopic((prev) => ({ ...prev, [topicId]: nextList }));

    const currentText = (inference.notes?.[topicId] ?? "").trim();
    const prevFormatted = formatPhrases(currentList);
    const nextFormatted = formatPhrases(nextList);

    if (!currentText || currentText === prevFormatted) {
      onChange(topicId, nextFormatted);
      return;
    }

    if (!exists) {
      onChange(topicId, `${currentText} ${phrase}.`);
    }
  };

  const warnings = coherenceWarnings(item, inference);
  const complete = topicsComplete(item, inference);

  return (
    <div className="space-y-3 border-t border-[#E4DFD3] pt-4">
      <h3 className="font-serif text-xl font-semibold">
        Justificação de campo
      </h3>
      <p className="text-sm text-[#4B534E]">
        Toca nas ideias que se aplicam: o rascunho preenche-se e podes editá-lo
        livremente sem perder o que já escreveste.
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        {buildTopics(item, inference).map((t) => {
          const value = inference.notes?.[t.id] ?? "";
          const activePhrases = selectedByTopic[t.id] ?? [];
          return (
            <div
              key={t.id}
              className="flex flex-col gap-2 border border-[#D6D0C2] bg-[#F4F1E8] p-3"
            >
              <p className="flex justify-between gap-2 font-mono text-[11px] font-bold uppercase text-[#1E5631]">
                {t.title}
                {value.trim().length >= MIN && <span>✓</span>}
              </p>
              <p className="text-sm font-semibold">{t.starter}</p>
              {t.ready && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {t.options.map((option) => {
                      const on = activePhrases.includes(option);
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={on}
                          onClick={() => togglePhrase(t.id, option)}
                          className={`border px-2.5 py-2 text-left text-xs ${
                            on
                              ? "border-[#1E5631] bg-[#1E5631] text-[#FAF8F3]"
                              : "border-[#C8C1B1] bg-white"
                          }`}
                        >
                          {on ? "✓ " : "+ "}
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  <textarea
                    rows={3}
                    aria-label={t.title}
                    value={value}
                    onChange={(e) => onChange(t.id, e.target.value)}
                    placeholder="O teu texto aparece aqui…"
                    className="mt-auto w-full border border-[#B7AEA0] bg-white p-3 text-sm"
                  />
                </>
              )}
            </div>
          );
        })}
      </div>

      {warnings.map((warning) => (
        <p
          key={warning}
          role="status"
          className="border border-[#B4652A]/50 bg-[#FBECE8]/70 px-3 py-2 text-xs text-[#7A3F12]"
        >
          {warning}
        </p>
      ))}

      {complete && (
        <details className="border border-[#C8C1B1] bg-[#FAF8F3] p-3 text-sm">
          <summary className="cursor-pointer font-mono text-[11px] font-bold uppercase text-[#1C2321]">
            Pré-visualizar rascunho da justificação
          </summary>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#464E49]">
            {composeNote(item, inference)}
          </pre>
        </details>
      )}
    </div>
  );
}
