import { buildSketch } from "@/lib/geometry";
import type { DetailKind, MeasureLine } from "@/lib/geometry/shared";
import { CHART_H, CHART_W, CX } from "@/lib/geometry/shared";
import type { Garment, Measurements } from "@/lib/types";

/**
 * Chart size dalam bentuk SVG murni.
 *
 * Aturan yang wajib dijaga supaya export PNG sama persis dengan preview:
 * - hanya atribut SVG inline, tanpa class Tailwind / CSS eksternal;
 * - hanya font sistem, karena webfont tidak ikut saat SVG dirender ke canvas;
 * - tanpa hooks dan tanpa akses `window`, supaya bisa dirender di server nanti.
 */

const FONT = "Helvetica Neue, Helvetica, Arial, sans-serif";
const INK = "#1f2937";
const MUTED = "#6b7280";
const ACCENT = "#c2410c";
const ACCENT_ON = "#7c2d12";
const LEADER = "#cbd5e1";
const LABEL_FS = 25;

const DETAIL_STYLE: Record<
  DetailKind,
  { stroke: string; width: number; dash?: string }
> = {
  seam: { stroke: "#9ca3af", width: 2 },
  stitch: { stroke: "#b2b9c4", width: 1.7, dash: "9 7" },
  rib: { stroke: "#c2c8d2", width: 1.5 },
  edge: { stroke: "#4b5563", width: 2.6 },
};

const fmt = (n: number) =>
  Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);

/** Perkiraan lebar teks; cukup akurat untuk memilih label panjang vs pendek. */
const textW = (s: string, size: number) => s.length * size * 0.53;

function labelFor(l: MeasureLine, span: number) {
  const value = `${fmt(l.value)} ${l.unit}`;
  if (l.preferShort) return `${l.short} ${value}`;
  if (l.place !== "on") return `${l.label} ${value}`;
  const full = `${l.label} ${value}`;
  if (textW(full, LABEL_FS) <= span - 26) return full;
  const short = `${l.short} ${value}`;
  // Label pendek boleh sedikit melewati ujung garis — masih jauh lebih jelas
  // daripada angka telanjang tanpa nama ukuran.
  if (textW(short, LABEL_FS) <= span + 70) return short;
  return value;
}

/**
 * Untuk label yang duduk di atas garis, garisnya dipotong jadi dua segmen.
 * Tanpa ini garis tetap terlihat di sela-sela huruf dan terbaca seperti titik.
 */
function segments(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ux: number,
  uy: number,
  span: number,
  gap: number,
) {
  const half = gap / 2;
  if (span - gap < 26) return [];
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return [
    [x1, y1, mx - ux * half, my - uy * half],
    [mx + ux * half, my + uy * half, x2, y2],
  ];
}

function Dimension({ line, active }: { line: MeasureLine; active: boolean }) {
  const { x1, y1, x2, y2 } = line;
  const span = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / span;
  const uy = (y2 - y1) / span;
  const nx = -uy;
  const ny = ux;
  const color = active ? ACCENT_ON : ACCENT;
  const width = active ? 3.6 : 2.4;

  const cap = (x: number, y: number, k: number) =>
    `M ${x - nx * k} ${y - ny * k} L ${x + nx * k} ${y + ny * k}`;
  const head = (x: number, y: number, dir: number) =>
    [
      `${x} ${y}`,
      `${x + ux * dir * 16 + nx * 5.5} ${y + uy * dir * 16 + ny * 5.5}`,
      `${x + ux * dir * 16 - nx * 5.5} ${y + uy * dir * 16 - ny * 5.5}`,
    ].join(" ");

  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const text = labelFor(line, span);

  // Offset label dihitung tegak lurus garis, supaya garis miring (lengan)
  // ikut benar, bukan cuma garis horizontal.
  const off = line.place === "above" ? -26 : line.place === "below" ? 32 : 0;
  const tx = mx + nx * off;
  const ty = my + ny * off;

  const parts =
    line.place === "on"
      ? segments(x1, y1, x2, y2, ux, uy, span, textW(text, LABEL_FS) + 22)
      : [[x1, y1, x2, y2]];

  return (
    <g>
      {line.leaders.map((d, i) => (
        <line
          key={i}
          x1={d[0]}
          y1={d[1]}
          x2={d[2]}
          y2={d[3]}
          stroke={LEADER}
          strokeWidth={1.6}
          strokeDasharray="6 8"
        />
      ))}
      {parts.map((s, i) => (
        <line
          key={i}
          x1={s[0]}
          y1={s[1]}
          x2={s[2]}
          y2={s[3]}
          stroke={color}
          strokeWidth={width}
        />
      ))}
      <path d={cap(x1, y1, 9)} stroke={color} strokeWidth={width} />
      <path d={cap(x2, y2, 9)} stroke={color} strokeWidth={width} />
      <polygon points={head(x1, y1, 1)} fill={color} />
      <polygon points={head(x2, y2, -1)} fill={color} />
      <text
        x={tx}
        y={ty}
        transform={line.rotate ? `rotate(${line.rotate} ${tx} ${ty})` : undefined}
        fill={color}
        fontFamily={FONT}
        fontSize={LABEL_FS}
        fontWeight={active ? 700 : 600}
        textAnchor="middle"
        dominantBaseline="central"
        stroke="#ffffff"
        strokeWidth={line.place === "on" ? 7 : 0}
        paintOrder="stroke"
      >
        {text}
      </text>
    </g>
  );
}

export default function ChartCanvas({
  garment,
  measurements,
  shownKeys,
  displayValues,
  modelName,
  activeKey,
  svgRef,
  className,
}: {
  garment: Garment;
  measurements: Measurements;
  /** Hanya ukuran yang benar-benar diisi yang digambar garis ukurnya. */
  shownKeys: string[];
  /**
   * Nilai yang ditulis di label garis ukur, kalau beda dari `measurements`.
   * Dipakai mode statis: bentuk digambar dari default, angka tetap punya user.
   */
  displayValues?: Measurements;
  modelName: string;
  activeKey?: string | null;
  svgRef?: React.Ref<SVGSVGElement>;
  className?: string;
}) {
  const sketch = buildSketch(garment.id, measurements);
  const lines = sketch.lines
    .filter((l) => shownKeys.includes(l.key))
    .map((l) =>
      displayValues?.[l.key] !== undefined
        ? { ...l, value: displayValues[l.key] }
        : l,
    );
  const title = modelName.trim() || garment.label;
  const subtitle = modelName.trim()
    ? `SIZE CHART · ${garment.label.toUpperCase()}`
    : "SIZE CHART";

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${CHART_W} ${CHART_H}`}
      width={CHART_W}
      height={CHART_H}
      className={className}
    >
      <rect x={0} y={0} width={CHART_W} height={CHART_H} fill="#ffffff" />
      <rect
        x={22}
        y={22}
        width={CHART_W - 44}
        height={CHART_H - 44}
        rx={26}
        fill="none"
        stroke="#e5e7eb"
        strokeWidth={2}
      />

      <text
        x={CX}
        y={108}
        fill={INK}
        fontFamily={FONT}
        fontSize={50}
        fontWeight={700}
        textAnchor="middle"
      >
        {title}
      </text>
      <text
        x={CX}
        y={155}
        fill={MUTED}
        fontFamily={FONT}
        fontSize={26}
        textAnchor="middle"
        letterSpacing={3}
      >
        {subtitle}
      </text>
      <line x1={90} y1={182} x2={CHART_W - 90} y2={182} stroke="#e5e7eb" strokeWidth={2} />

      <path
        d={sketch.outline}
        fill="#f8fafc"
        stroke={INK}
        strokeWidth={3.4}
        strokeLinejoin="round"
      />
      {sketch.details.map((d, i) => {
        const s = DETAIL_STYLE[d.kind];
        return (
          <path
            key={i}
            d={d.d}
            fill="none"
            stroke={s.stroke}
            strokeWidth={s.width}
            strokeDasharray={s.dash}
            strokeLinecap="round"
          />
        );
      })}
      {lines.map((l) => (
        <Dimension key={l.key} line={l} active={l.key === activeKey} />
      ))}
      {lines.length === 0 && (
        <text
          x={CX}
          y={1155}
          fill={MUTED}
          fontFamily={FONT}
          fontSize={26}
          textAnchor="middle"
        >
          Isi minimal satu ukuran untuk menampilkan garis ukur
        </text>
      )}

      <line
        x1={90}
        y1={CHART_H - 108}
        x2={CHART_W - 90}
        y2={CHART_H - 108}
        stroke="#e5e7eb"
        strokeWidth={2}
      />
      <text
        x={CX}
        y={CHART_H - 62}
        fill={MUTED}
        fontFamily={FONT}
        fontSize={24}
        textAnchor="middle"
      >
        Semua ukuran dalam cm · Diukur dibentang rata · Toleransi ±1 cm
      </text>
    </svg>
  );
}
