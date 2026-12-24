import { useId, type ReactNode } from "react";

type P = [number, number];

/** Gerador determinístico: o mesmo desenho no servidor e no cliente */
function rng(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Perfil natural a partir de poucos pontos de controlo, fechado até à base */
function ridge(points: P[], rough: number, seed: number) {
  const r = rng(seed);
  let pts = points;
  for (let k = 0, a = rough; k < 4; k++, a /= 2) {
    pts = pts.flatMap(([x, y], i): P[] => {
      const n = pts[i + 1];
      if (!n) return [[x, y]];
      return [[x, y], [(x + n[0]) / 2, (y + n[1]) / 2 + (r() - 0.5) * a]];
    });
  }
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}V260H${pts[0][0]}Z`;
}

/** Coberto vegetal: copas pequenas espalhadas numa faixa */
function shrubs(x0: number, x1: number, y0: number, y1: number, n: number, seed: number, dy = 0) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const t = r();
    const x = x0 + t * (x1 - x0);
    const y = y0 + r() * (y1 - y0) + t * dy;
    const s = 1.6 + r() * 3;
    return (
      <g key={`${seed}-${i}`}>
        <ellipse cx={x + 1.5} cy={y + s * 0.7} rx={s * 1.2} ry={s * 0.4} fill="#1C2321" opacity=".25" />
        <ellipse cx={x} cy={y} rx={s} ry={s * 0.85} fill={i % 3 ? "#46573F" : "#60704B"} />
      </g>
    );
  });
}

/** Bloco rochoso com face iluminada e sombra */
function rock(x: number, y: number, w: number, h: number, light = "#C9C0AD", dark = "#7E776A") {
  return (
    <g key={`${x}-${y}`}>
      <ellipse cx={x + w * 0.15} cy={y + h * 0.46} rx={w * 0.62} ry={h * 0.16} fill="#1C2321" opacity=".3" />
      <path d={`M${x - w / 2} ${y + h * 0.4}C${x - w * 0.58} ${y - h * 0.3} ${x - w * 0.2} ${y - h * 0.62} ${x + w * 0.1} ${y - h / 2}C${x + w / 2} ${y - h * 0.42} ${x + w * 0.56} ${y} ${x + w * 0.46} ${y + h * 0.42}Z`} fill={dark} />
      <path d={`M${x - w / 2} ${y + h * 0.4}C${x - w * 0.58} ${y - h * 0.3} ${x - w * 0.2} ${y - h * 0.62} ${x + w * 0.1} ${y - h / 2}C${x - w * 0.1} ${y - h * 0.2} ${x} ${y + h * 0.1} ${x - w * 0.14} ${y + h * 0.42}Z`} fill={light} />
    </g>
  );
}

const lines = (d: string, color = "#1C2321", opacity = 0.35, width = 0.9) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" opacity={opacity} />
);

function water(id: string, d: string, glints: string) {
  return (
    <>
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} fill="#4E7880" />
      <g clipPath={`url(#${id})`}>
        <path d={d} fill="#DCE6DD" opacity=".25" transform="translate(0 -14)" />
        <path className="lp-glint" d={glints} stroke="#F6F4E6" strokeWidth="1.1" fill="none" />
      </g>
    </>
  );
}

type Scene = {
  sky: [string, string];
  far: [string, P[]];
  draw: (id: string) => ReactNode;
};

const SCENES: Record<string, Scene> = {
  "caso-carsico": {
    sky: ["#8FAEB8", "#F3E6C8"],
    far: ["#8FA29A", [[-20, 118], [90, 84], [190, 112], [300, 78], [420, 104]]],
    draw: () => (
      <>
        <g className="lp-b">
          <path d={ridge([[-20, 126], [80, 116], [130, 128], [200, 166], [268, 130], [330, 114], [420, 124]], 8, 3)} fill="#8E9470" />
          {shrubs(0, 130, 134, 170, 22, 5)}
          {shrubs(280, 400, 128, 168, 20, 9)}
          <ellipse cx="200" cy="167" rx="30" ry="6" fill="#8A5A3C" />
          <ellipse cx="206" cy="168" rx="7" ry="2.6" fill="#1C2321" />
        </g>
        <path d={ridge([[-20, 184], [60, 170], [130, 200], [250, 196], [330, 172], [420, 182]], 26, 11)} fill="#D3CCB8" />
        {lines("M14 196l7 34M27 190l8 46M44 188l6 40M60 196l9 36M82 206l5 30M300 204l8 34M322 192l6 44M344 194l9 40M368 196l5 36M388 192l8 38", "#4F4B40", 0.6, 2)}
        {[[108, 214, 30, 20], [268, 220, 40, 24], [180, 232, 24, 14]].map(([x, y, w, h]) => rock(x, y, w, h, "#E4DECB", "#99927F"))}
      </>
    ),
  },
  "caso-granito": {
    sky: ["#7F9FB4", "#F1DFC0"],
    far: ["#8E9DA3", [[-20, 122], [80, 76], [170, 116], [260, 96], [340, 110], [420, 90]]],
    draw: () => (
      <>
        <g className="lp-b">
          <path d={ridge([[-20, 150], [70, 134], [190, 156], [300, 138], [420, 148]], 10, 4)} fill="#8C8462" />
          {[[286, 134, 34, 28], [316, 140, 26, 20], [291, 112, 25, 19]].map(([x, y, w, h]) => rock(x, y, w, h))}
        </g>
        <path d={ridge([[-20, 196], [110, 180], [240, 204], [420, 184]], 12, 8)} fill="#A58F63" />
        {[[62, 184, 78, 56], [122, 196, 60, 42], [86, 144, 56, 38], [102, 115, 36, 25], [352, 198, 80, 50], [226, 214, 34, 22]].map(([x, y, w, h]) => rock(x, y, w, h))}
        {lines("M46 170l18 36M84 132l4 26M340 178l22 40M50 196h30", "#3E3A32", 0.55)}
        {shrubs(140, 310, 204, 232, 18, 21)}
      </>
    ),
  },
  "caso-caldeira": {
    sky: ["#6F9BB0", "#E9EBD9"],
    far: ["#7F9C93", [[-20, 122], [60, 80], [140, 100], [250, 102], [330, 76], [420, 116]]],
    draw: (id) => (
      <>
        {water(`${id}w`, "M40 142Q200 108 362 142Q300 190 200 190Q96 190 40 142Z", "M80 140h240M110 152h190M90 164h220M140 176h130")}
        <path d="M178 148L198 126Q204 130 210 126L232 148Q205 154 178 148Z" fill="#4F6B48" />
        <ellipse cx="204" cy="127" rx="6" ry="2" fill="#2F3E2E" />
        <g className="lp-b">
          <path d={ridge([[-20, 96], [42, 100], [96, 156], [160, 190], [250, 192], [312, 160], [362, 94], [420, 108]], 10, 6)} fill="#557450" />
          {shrubs(0, 70, 112, 150, 24, 31, 20)}
          {shrubs(330, 400, 140, 172, 22, 33, -34)}
          {lines("M2 130q40 6 86 34M4 146q46 8 100 36M398 128q-40 8-76 40M396 148q-44 10-90 42", "#D9CFAE", 0.55, 1.6)}
        </g>
        <path d={ridge([[-20, 204], [90, 196], [200, 226], [320, 198], [420, 208]], 14, 13)} fill="#34453A" />
        {shrubs(0, 120, 208, 232, 26, 41)}
        {shrubs(290, 400, 206, 232, 24, 43)}
      </>
    ),
  },
  "caso-vale": {
    sky: ["#9AB0B4", "#F6DDB2"],
    far: ["#9C9A8B", [[-20, 96], [100, 66], [200, 132], [300, 60], [420, 92]]],
    draw: (id) => {
      const slope = (d: string, fill: string, terraces: string) => (
        <>
          <path d={d} fill={fill} />
          {lines(terraces, "#E6D5A8", 0.85, 2.4)}
          {lines(terraces, "#3F4A2E", 0.9, 1)}
        </>
      );
      return (
        <>
          {water(`${id}w`, "M188 160C250 178 232 210 300 260H80C160 214 140 182 188 160Z", "M150 184h70M130 204h90M120 222h100M140 234h70")}
          <g className="lp-b">
            {slope(ridge([[-20, 92], [60, 98], [190, 172], [162, 200], [112, 260], [-20, 260]], 4, 7), "#8B8252",
              "M-10 112Q70 120 168 176M-10 130Q70 138 160 190M-10 150Q60 156 144 206M-10 172Q50 178 124 222M-10 196Q40 202 108 238")}
          </g>
          {slope(ridge([[420, 74], [340, 86], [212, 172], [232, 200], [236, 260]].reverse() as P[], 4, 9), "#7A7048",
            "M410 96Q320 110 232 174M410 116Q330 130 234 188M410 140Q330 154 238 204M410 166Q340 178 244 218M410 194Q340 204 248 236")}
          <path d="M330 112h20v12h-20Z" fill="#F4EFE2" />
          <path d="M327 113l13-9 13 9Z" fill="#B4652A" />
          {shrubs(0, 90, 214, 236, 18, 51)}
        </>
      );
    },
  },
  "caso-arriba": {
    sky: ["#7BA7BC", "#F7E7C4"],
    far: ["#8CA9AC", [[-20, 142], [200, 138], [420, 140]]],
    draw: (id) => {
      const cliff = "M-20 70L40 66L96 58L146 74L176 70L186 96L200 112L196 132L218 150L232 178L262 200H-20Z";
      return (
        <>
          {water(`${id}w`, "M150 140H420V220H150Z", "M230 152h170M210 166h190M240 180h160M270 194h130")}
          <clipPath id={`${id}c`}><path d={cliff} /></clipPath>
          <path d={cliff} fill="#C08D55" />
          <g clipPath={`url(#${id}c)`}>
            {[["#D9B57C", 82, 14], ["#A96F45", 108, 9], ["#E3CA98", 128, 16], ["#9C7A57", 160, 7], ["#D4A469", 176, 18]].map(([c, y, h]) => (
              <path key={y} d={`M-20 ${y}q70-6 140 0t160-2v${h}q-90 6-160 0t-140 2Z`} fill={c as string} />
            ))}
            {[20, 62, 108, 152, 188].map((x) => (
              <path key={x} d={`M${x} 50l10 46-5 54 9 60h-20l3-70-6-40Z`} fill="#6E4329" opacity=".28" />
            ))}
          </g>
          {lines("M-20 69L40 65L96 57L146 73L176 69", "#5E6B45", 1, 5)}
          {shrubs(0, 170, 58, 66, 20, 61)}
          <path d={ridge([[-20, 196], [110, 186], [260, 202], [420, 214]], 6, 17)} fill="#E6D2A4" />
          <g className="lp-a">{lines("M255 204q50-10 100 8t70 2", "#FBF8EC", 0.9, 2.5)}</g>
          {shrubs(0, 150, 208, 232, 18, 63)}
          {lines("M40 232l-3-16M46 232l2-20M52 232l7-15M96 236l-2-14M102 236l5-17", "#7A7A48", 0.9, 1.4)}
        </>
      );
    },
  },
  "caso-serra": {
    sky: ["#7C97AC", "#EBDFC8"],
    far: ["#8494A0", [[-20, 110], [44, 56], [96, 98], [180, 58], [256, 114], [344, 48], [420, 96]]],
    draw: (id) => (
      <>
        <g className="lp-b">
          <path d={ridge([[-20, 88], [52, 72], [120, 150], [192, 186], [204, 260], [-20, 260]], 14, 19)} fill="#66735A" />
          <path d={ridge([[204, 260], [210, 186], [284, 140], [346, 62], [420, 82]], 14, 23)} fill="#56654F" />
          {[[40, 90, 34, 22], [96, 134, 22, 16], [356, 76, 38, 24], [310, 116, 24, 18]].map(([x, y, w, h]) => rock(x, y, w, h, "#BDB8AC", "#77766F"))}
          {shrubs(0, 150, 116, 184, 30, 71, 26)}
          {shrubs(250, 400, 168, 190, 30, 73, -60)}
        </g>
        {water(`${id}w`, "M196 182h11l-9 18 28 16 14 44h-90l40-40 16-20Z", "M160 204h80M150 218h90M140 232h110")}
        {lines("M201 184l-3 16 14 9", "#F6F4E6", 0.9, 2)}
        {[[46, 218, 92, 46], [118, 230, 54, 30], [300, 228, 64, 36], [372, 210, 86, 52]].map(([x, y, w, h]) => rock(x, y, w, h))}
      </>
    ),
  },
  "caso-lajido": {
    sky: ["#6E98B3", "#F0E3CC"],
    far: ["#8AA5AE", [[-20, 156], [200, 150], [420, 154]]],
    draw: () => (
      <>
        <path d={ridge([[20, 172], [110, 140], [188, 62], [200, 66], [212, 60], [300, 134], [396, 170]], 6, 81)} fill="#6C7468" />
        {lines("M194 68l-26 70M204 68l8 84M212 66l40 70", "#3F453C", 0.5, 2)}
        <g className="lp-b">
          <path d={ridge([[-20, 172], [90, 164], [220, 176], [320, 162], [420, 170]], 8, 83)} fill="#4A4A46" />
          {shrubs(20, 380, 170, 182, 30, 85)}
        </g>
        <path d={ridge([[-20, 194], [130, 188], [280, 196], [420, 188]], 6, 87)} fill="#2E2E2C" />
        {lines("M-10 206H410M-10 224H410M30 194L6 244M90 192L76 244M150 192L146 244M214 192L220 244M276 194L292 244M336 192L362 244M390 190L424 236", "#8F897C", 0.95, 3.5)}
        {shrubs(20, 380, 212, 218, 26, 89)}
        {shrubs(20, 380, 232, 238, 24, 91)}
      </>
    ),
  },
  "caso-barreira": {
    sky: ["#7FB0C4", "#F8E9C8"],
    far: ["#8FAAA6", [[-20, 122], [200, 116], [420, 120]]],
    draw: (id) => (
      <>
        {water(`${id}w`, "M-20 128H420V260H-20Z", "M20 140h360M40 162h300M10 188h370M70 214h320M30 232h300")}
        <g className="lp-a">
          <path d="M-20 146Q80 136 190 145Q120 156 -20 156ZM224 147Q320 138 420 144V156Q300 158 224 147Z" fill="#E6D3A6" />
          {shrubs(0, 150, 142, 148, 16, 93)}
          {shrubs(260, 400, 142, 148, 16, 95)}
        </g>
        <path d="M-20 186Q70 166 150 184Q120 204 40 200L-20 214ZM230 196Q300 172 420 182V222Q330 196 270 212Z" fill="#7D8552" />
        <path d="M-20 232Q100 204 200 226T420 224V260H-20Z" fill="#8A7658" />
        {lines("M40 232l-3-15M46 232l2-19M52 233l7-14M300 232l-3-15M307 232l3-19M313 233l7-13M120 224l-2-12M126 224l4-14", "#5F6B3E", 0.95, 1.5)}
        {lines("M262 186v18M262 204l10 6M270 183v16M270 199l9 5M266 186q-12-2-8-12q4 8 12 7", "#F4EFE2", 0.95, 1.6)}
      </>
    ),
  },
  "caso-monte": {
    sky: ["#8AA6BA", "#F6DCB0"],
    far: ["#99A3A0", [[-20, 154], [120, 146], [260, 156], [420, 148]]],
    draw: () => (
      <>
        <path d={ridge([[50, 176], [120, 140], [160, 92], [208, 72], [252, 98], [292, 142], [360, 176]], 16, 97)} fill="#7C7762" />
        {[[190, 92, 40, 30], [222, 84, 30, 24], [164, 118, 34, 24], [252, 120, 42, 30], [132, 146, 30, 22]].map(([x, y, w, h]) => rock(x, y, w, h))}
        <path d="M200 66V50h5v4h4v-4h5v4h4v-4h5v18Z" fill="#5E5A4E" />
        {[[196, 122], [214, 128], [232, 138], [182, 140]].map(([x, y]) => (
          <g key={x}>
            <path d={`M${x} ${y}h13v9h-13Z`} fill="#F1EADA" />
            <path d={`M${x - 2} ${y}l8-6 9 6Z`} fill="#A9552C" />
          </g>
        ))}
        <g className="lp-b">
          <path d={ridge([[-20, 180], [100, 170], [220, 184], [330, 174], [420, 180]], 8, 99)} fill="#B39A5E" />
          {shrubs(0, 400, 178, 200, 30, 101)}
        </g>
        <path d={ridge([[-20, 214], [140, 204], [280, 222], [420, 208]], 10, 103)} fill="#96804C" />
        {shrubs(0, 400, 216, 236, 24, 105)}
        {[[56, 214, 58, 36], [352, 224, 72, 40]].map(([x, y, w, h]) => rock(x, y, w, h))}
      </>
    ),
  },
};

const CSS = `
.lp-a{animation:lp-drift 16s ease-in-out infinite alternate}
.lp-b{animation:lp-drift 11s ease-in-out infinite alternate-reverse}
.lp-mist{animation:lp-mist 38s ease-in-out infinite alternate}
.lp-sun{animation:lp-sun 7s ease-in-out infinite alternate}
.lp-glint{stroke-dasharray:7 19;animation:lp-glint 6s linear infinite}
.lp-dust{animation:lp-dust 13s linear infinite}
@keyframes lp-drift{from{transform:translateX(-4px)}to{transform:translateX(4px)}}
@keyframes lp-mist{from{transform:translateX(-60px)}to{transform:translateX(70px)}}
@keyframes lp-sun{from{opacity:.55}to{opacity:1}}
@keyframes lp-glint{to{stroke-dashoffset:-72}}
@keyframes lp-dust{from{transform:translate(0,0);opacity:0}20%{opacity:.8}to{transform:translate(36px,-30px);opacity:0}}
@media (prefers-reduced-motion:reduce){[class^="lp-"]{animation:none!important}}
`;

export function LandscapeAnimatedPlate({
  caseId,
  label,
  className = "",
}: {
  caseId: string;
  label: string;
  className?: string;
}) {
  const id = `lp${useId().replace(/:/g, "")}`;
  const scene = SCENES[caseId] ?? SCENES["caso-granito"];

  return (
    <svg
      viewBox="0 0 400 240"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Chapa de campo animada, ${label}`}
      className={`block w-full border border-[#1C2321] ${className}`}
    >
      <style>{CSS}</style>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2=".65">
          <stop offset="0" stopColor={scene.sky[0]} />
          <stop offset="1" stopColor={scene.sky[1]} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#FFF8DE" />
          <stop offset="1" stopColor="#FFF8DE" stopOpacity="0" />
        </radialGradient>
        {/* sombra crescente em direção à base */}
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".55" stopColor="#1C2321" stopOpacity="0" />
          <stop offset="1" stopColor="#1C2321" stopOpacity=".38" />
        </linearGradient>
      </defs>

      <rect width="400" height="240" fill={`url(#${id}s)`} />
      <circle className="lp-sun" cx="296" cy="42" r="70" fill={`url(#${id}g)`} />
      <circle cx="296" cy="42" r="11" fill="#FFF6D8" />
      <g className="lp-mist" fill={`url(#${id}g)`} opacity=".8">
        <ellipse cx="80" cy="44" rx="86" ry="10" />
        <ellipse cx="118" cy="36" rx="44" ry="12" />
        <ellipse cx="310" cy="70" rx="70" ry="7" />
      </g>
      {lines("M168 40q5-5 9 0q4-5 9 0M194 54q3-3 6 0q3-3 6 0", "#1C2321", 0.55)}

      <path className="lp-a" d={ridge(scene.far[1], 16, 2)} fill={scene.far[0]} />
      {/* neblina entre o fundo e os primeiros planos */}
      <g className="lp-mist" fill={`url(#${id}g)`} opacity=".65">
        <ellipse cx="120" cy="124" rx="190" ry="20" />
        <ellipse cx="350" cy="136" rx="120" ry="14" />
      </g>
      {scene.draw(id)}

      <rect width="400" height="240" fill={`url(#${id}d)`} />
      <g fill="#FFF8DE">
        {[40, 130, 225, 330].map((x, i) => (
          <circle key={x} className="lp-dust" cx={x} cy={190 - (i % 2) * 50} r="1.3" style={{ animationDelay: `${i * -3}s` }} />
        ))}
      </g>
      <rect x="6" y="6" width="388" height="228" fill="none" stroke="#FAF8F3" strokeOpacity=".7" />
    </svg>
  );
}