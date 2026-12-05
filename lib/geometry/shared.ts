/**
 * Konstanta layout + tipe bersama untuk semua sketsa garment.
 * Semua fungsi di folder ini harus PURE (tanpa DOM/window) supaya bisa
 * dipakai ulang server-side saat integrasi bot WhatsApp nanti.
 */

export const CHART_W = 1080;
export const CHART_H = 1350;

/** Sumbu simetri sketsa. */
export const CX = CHART_W / 2;
/** Batas atas & bawah area gambar garment. */
export const SKETCH_TOP = 285;
export const SKETCH_H = 745;
export const SKETCH_BOTTOM = SKETCH_TOP + SKETCH_H;
/** Posisi x garis ukur vertikal di kiri & kanan sketsa. */
export const RAIL_LEFT = 150;
export const RAIL_RIGHT = 930;

export type LabelPlace = "above" | "below" | "on";

export type MeasureLine = {
  /** Sama dengan MeasureField.key, dipakai untuk highlight saat field difokus. */
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  /** Label pendek untuk ruang sempit. */
  short: string;
  value: number;
  unit: string;
  place: LabelPlace;
  /** Paksa pakai label pendek — untuk garis dekat tepi kanvas. */
  preferShort?: boolean;
  /** Derajat rotasi teks label. */
  rotate: number;
  /** Garis bantu putus-putus dari garment ke garis ukur. */
  leaders: Array<[number, number, number, number]>;
};

/**
 * Jenis garis detail di dalam siluet:
 * - `seam`   jahitan konstruksi (ban pinggang, armhole, saku)
 * - `stitch` topstitch / jahitan hias, digambar putus-putus
 * - `rib`    arsir rib pada jaket
 * - `edge`   detail yang setebal siluet (kerah, resleting)
 */
export type DetailKind = "seam" | "stitch" | "rib" | "edge";

export type Detail = { d: string; kind: DetailKind };

export type Sketch = {
  /** Path utama siluet garment. */
  outline: string;
  /** Path detail (ban pinggang, resleting, rib, dll). */
  details: Detail[];
  lines: MeasureLine[];
};

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** Ambil nilai ukuran; balik ke fallback kalau kosong / bukan angka positif. */
export const val = (m: Record<string, number>, key: string, fallback: number) => {
  const v = m[key];
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

/** Pembulatan biar path SVG tidak penuh angka desimal panjang. */
export const r1 = (n: number) => Math.round(n * 10) / 10;

export const p = (x: number, y: number) => `${r1(x)} ${r1(y)}`;

/** Cermin sebuah koordinat x terhadap sumbu simetri sketsa. */
export const mx = (x: number) => 2 * CX - x;

/** Titik jalur untuk smoothClosed. `corner` = sudut tajam, `t` = kekuatan lengkung. */
export type PathPt = { x: number; y: number; corner?: boolean; t?: number };

export const pt = (x: number, y: number, corner = false, t = 1): PathPt => ({
  x,
  y,
  corner,
  t,
});

/**
 * Path tertutup yang mulus melewati semua titik (Catmull-Rom → Bézier).
 * Tangen kontinu di tiap titik, jadi siluet bebas patahan; titik ber-`corner`
 * sengaja dibiarkan lancip (ujung kelim, ketiak, ujung manset).
 */
export function smoothClosed(pts: PathPt[]): string {
  const n = pts.length;
  const at = (i: number) => pts[((i % n) + n) % n];
  const d = [`M ${p(pts[0].x, pts[0].y)}`];
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const s1 = p1.corner ? 0 : (p1.t ?? 1) / 6;
    const s2 = p2.corner ? 0 : (p2.t ?? 1) / 6;
    d.push(
      `C ${p(p1.x + (p2.x - p0.x) * s1, p1.y + (p2.y - p0.y) * s1)} ${p(p2.x - (p3.x - p1.x) * s2, p2.y - (p3.y - p1.y) * s2)} ${p(p2.x, p2.y)}`,
    );
  }
  d.push("Z");
  return d.join(" ");
}

export const seam = (d: string): Detail => ({ d, kind: "seam" });
export const stitch = (d: string): Detail => ({ d, kind: "stitch" });
export const rib = (d: string): Detail => ({ d, kind: "rib" });
export const edge = (d: string): Detail => ({ d, kind: "edge" });

/** Garis ukur vertikal penuh tinggi sketsa di rail kiri / kanan. */
export function railLine(opts: {
  key: string;
  label: string;
  short: string;
  value: number;
  unit: string;
  side: "left" | "right";
  yTop: number;
  yBottom: number;
  anchorTopX: number;
  anchorBottomX: number;
}): MeasureLine {
  const x = opts.side === "left" ? RAIL_LEFT : RAIL_RIGHT;
  const pad = opts.side === "left" ? 10 : -10;
  return {
    key: opts.key,
    x1: x,
    y1: opts.yTop,
    x2: x,
    y2: opts.yBottom,
    label: opts.label,
    short: opts.short,
    value: opts.value,
    unit: opts.unit,
    place: "on",
    rotate: -90,
    leaders: [
      [x + pad, opts.yTop, opts.anchorTopX, opts.yTop],
      [x + pad, opts.yBottom, opts.anchorBottomX, opts.yBottom],
    ],
  };
}
