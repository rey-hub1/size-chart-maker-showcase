import type { Measurements } from "@/lib/types";
import {
  CX,
  SKETCH_BOTTOM,
  SKETCH_H,
  SKETCH_TOP,
  clamp,
  mx,
  p,
  pt,
  railLine,
  seam,
  smoothClosed,
  stitch,
  val,
  type Detail,
  type MeasureLine,
  type Sketch,
} from "./shared";

/**
 * Sketsa celana tampak depan, dibentang rata.
 * Bentuknya mengikuti angka yang diinput, tapi rasionya di-clamp supaya
 * angka ekstrem tetap tergambar sebagai celana. Nilai di label selalu
 * angka asli yang diinput, bukan angka hasil clamp.
 */
export function celanaSketch(m: Measurements): Sketch {
  const pinggang = val(m, "lebar_pinggang", 20);
  const pinggul = val(m, "lebar_pinggul", 30);
  const pDepan = val(m, "panjang_depan", 70);
  const pBelakang = val(m, "panjang_belakang", pDepan);
  const paha = val(m, "lebar_paha", pinggul * 0.55);
  const bawah = val(m, "lebar_bawah", paha * 0.7);

  const H = SKETCH_H;
  const yTop = SKETCH_TOP;
  const yBottom = SKETCH_BOTTOM;
  const yBand = yTop + H * 0.075;
  const yHip = yTop + H * 0.26;
  const yCrotch = yTop + H * 0.42;
  const yKnee = yTop + H * 0.68;

  // Semua lebar diturunkan dari rasio terhadap pinggul supaya bentuk stabil.
  const hipHalf = (clamp(pinggul / pDepan, 0.16, 0.65) * H) / 2;
  const waistHalf = hipHalf * clamp(pinggang / pinggul, 0.45, 1.15);
  // Tepi luar kaki di garis pesak. Rasionya sengaja rapat ke lebar pinggul:
  // titik pesak selalu di tengah, jadi celana tidak pernah menggelembung.
  const thigh = hipHalf * clamp(paha / (pinggul / 2), 0.72, 1.06);
  const hemHalf = (thigh * clamp(bawah / paha, 0.3, 1.5)) / 2;
  // Kaki digeser keluar kalau ujung kaki lebih lebar dari paha (model kulot).
  const legCx = Math.max(CX + thigh / 2, CX + hemHalf + 5);

  const hemOuter = legCx + hemHalf;
  const hemInner = legCx - hemHalf;
  const thighOuter = CX + thigh;
  // Lutut sedikit lebih rapat dari interpolasi lurus supaya kaki terlihat jatuh.
  const kneeOuter = thighOuter + (hemOuter - thighOuter) * 0.62;
  const kneeInner = CX + (hemInner - CX) * 0.58;

  // Siluet dirangkai lewat smoothClosed: tangen kontinu di semua titik,
  // sudut lancip hanya di tepi ban pinggang dan ujung kelim kaki.
  const outline = smoothClosed([
    pt(CX - waistHalf, yTop, true),
    // Tepi ban pinggang sedikit melengkung ke atas
    pt(CX, yTop - 4),
    pt(CX + waistHalf, yTop, true),
    pt(CX + hipHalf, yHip),
    pt(thighOuter, yCrotch),
    pt(kneeOuter, yKnee),
    pt(hemOuter, yBottom, true),
    pt(hemInner, yBottom, true),
    pt(kneeInner, yKnee),
    // Pesak dibulatkan, bukan sudut lancip
    pt(CX + 9, yCrotch + 14, false, 0.8),
    pt(CX, yCrotch - 2, false, 0.8),
    pt(CX - 9, yCrotch + 14, false, 0.8),
    pt(mx(kneeInner), yKnee),
    pt(mx(hemInner), yBottom, true),
    pt(mx(hemOuter), yBottom, true),
    pt(mx(kneeOuter), yKnee),
    pt(mx(thighOuter), yCrotch),
    pt(CX - hipHalf, yHip),
  ]);

  // Lebar siluet di ketinggian ban pinggang (interpolasi kasar pinggang→pinggul).
  const bandHalf = waistHalf + (hipHalf - waistHalf) * 0.28;
  const loopTop = yTop - 2;
  const loopBottom = yBand + 5;
  const loopAt = (x: number) =>
    seam(
      `M ${p(x - 5, loopTop)} L ${p(x - 5, loopBottom)} L ${p(x + 5, loopBottom)} L ${p(x + 5, loopTop)}`,
    );

  // Saku samping miring, dari ban pinggang ke jahitan samping.
  const pocket = (dir: 1 | -1) =>
    seam(
      `M ${p(CX + dir * bandHalf * 0.44, yBand + 3)} C ${p(CX + dir * bandHalf * 0.82, yBand + H * 0.045)} ${p(CX + dir * hipHalf * 0.99, yHip - H * 0.09)} ${p(CX + dir * hipHalf * 0.995, yHip - H * 0.035)}`,
    );

  const details: Detail[] = [
    // Ban pinggang + topstitch-nya
    seam(`M ${p(CX - bandHalf, yBand)} L ${p(CX + bandHalf, yBand)}`),
    stitch(
      `M ${p(CX - bandHalf * 0.98, yBand - 7)} L ${p(CX + bandHalf * 0.98, yBand - 7)}`,
    ),
    // Tali sabuk dijauhkan dari tengah supaya tidak menimpa golbi
    loopAt(CX - bandHalf * 0.34),
    loopAt(CX + bandHalf * 0.34),
    loopAt(CX - bandHalf * 0.74),
    loopAt(CX + bandHalf * 0.74),
    // Golbi (fly) berbentuk J, digeser ke kanan garis tengah
    stitch(
      `M ${p(CX + 19, yBand + 3)} C ${p(CX + 19, yBand + H * 0.1)} ${p(CX + 15, yCrotch - H * 0.1)} ${p(CX + 3, yCrotch - H * 0.06)}`,
    ),
    // Jahitan tengah depan, hanya potongan pendek di atas pesak
    seam(
      `M ${p(CX + 3, yCrotch - H * 0.06)} Q ${p(CX + 2, yCrotch - H * 0.03)} ${p(CX, yCrotch - 3)}`,
    ),
    pocket(1),
    pocket(-1),
    // Lipatan kelim tiap kaki
    stitch(`M ${p(hemInner + 3, yBottom - 16)} L ${p(hemOuter - 3, yBottom - 16)}`),
    stitch(
      `M ${p(mx(hemOuter) + 3, yBottom - 16)} L ${p(mx(hemInner) - 3, yBottom - 16)}`,
    ),
  ];

  // Tepi kaki kanan pada ketinggian garis ukur paha (sedikit di bawah pesak).
  const tPaha = 34 / (yBottom - yCrotch);
  const pahaInner = CX + 10 + (hemInner - CX) * tPaha;
  const pahaOuter = thighOuter + (hemOuter - thighOuter) * tPaha;

  const lines: MeasureLine[] = [
    {
      key: "lebar_pinggang",
      x1: CX - waistHalf,
      y1: yTop - 52,
      x2: CX + waistHalf,
      y2: yTop - 52,
      label: "Lebar Pinggang",
      short: "Pinggang",
      value: pinggang,
      unit: "cm",
      place: "above",
      rotate: 0,
      leaders: [
        [CX - waistHalf, yTop - 6, CX - waistHalf, yTop - 72],
        [CX + waistHalf, yTop - 6, CX + waistHalf, yTop - 72],
      ],
    },
    {
      key: "lebar_pinggul",
      x1: CX - hipHalf,
      y1: yHip,
      x2: CX + hipHalf,
      y2: yHip,
      label: "Lebar Pinggul",
      short: "Pinggul",
      value: pinggul,
      unit: "cm",
      place: "on",
      rotate: 0,
      leaders: [],
    },
    {
      key: "lebar_paha",
      x1: pahaInner,
      y1: yCrotch + 34,
      x2: pahaOuter,
      y2: yCrotch + 34,
      label: "Lebar Paha",
      short: "Paha",
      value: paha,
      unit: "cm",
      place: "on",
      rotate: 0,
      leaders: [],
    },
    {
      key: "lebar_bawah",
      x1: hemInner,
      y1: yBottom + 44,
      x2: hemOuter,
      y2: yBottom + 44,
      label: "Lebar Bawah Kaki",
      short: "Bawah kaki",
      value: bawah,
      unit: "cm",
      place: "below",
      rotate: 0,
      leaders: [
        [hemInner, yBottom + 6, hemInner, yBottom + 58],
        [hemOuter, yBottom + 6, hemOuter, yBottom + 58],
      ],
    },
    railLine({
      key: "panjang_depan",
      label: "Panjang Depan",
      short: "P. Depan",
      value: pDepan,
      unit: "cm",
      side: "left",
      yTop,
      yBottom,
      anchorTopX: CX - waistHalf,
      anchorBottomX: mx(hemOuter),
    }),
    railLine({
      key: "panjang_belakang",
      label: "Panjang Belakang",
      short: "P. Belakang",
      value: pBelakang,
      unit: "cm",
      side: "right",
      yTop,
      yBottom,
      anchorTopX: CX + waistHalf,
      anchorBottomX: hemOuter,
    }),
  ];

  return { outline, details, lines };
}
