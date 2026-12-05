import type { Measurements } from "@/lib/types";
import {
  CX,
  SKETCH_H,
  SKETCH_TOP,
  clamp,
  edge,
  mx,
  p,
  pt,
  railLine,
  rib,
  seam,
  smoothClosed,
  stitch,
  val,
  type Detail,
  type MeasureLine,
  type Sketch,
} from "./shared";

/** Batas setengah lebar sketsa (px) supaya lengan tidak menabrak rail ukur. */
const MAX_HALF_W = 370;

type AtasanOpts = {
  /** Key field lebar kelim bawah — beda antara baju & jaket. */
  hemKey: string;
  hemLabel: string;
  hemShort: string;
  /** Gambar rib di pinggang & ujung lengan, kerah berdiri, dan resleting. */
  rib: boolean;
};

/**
 * Sketsa atasan tampak depan, dibentang rata. Dipakai baju dan jaket.
 * Ukuran digambar dalam satuan relatif terhadap panjang badan, lalu di-scale
 * agar muat tinggi DAN lebar area gambar — jadi lengan panjang tidak keluar kanvas.
 */
export function atasanSketch(m: Measurements, opts: AtasanOpts): Sketch {
  const bahu = val(m, "lebar_bahu", 42);
  const dada = val(m, "lebar_dada", 50);
  const pBadan = val(m, "panjang_badan", 68);
  const pLengan = val(m, "panjang_lengan", 22);
  const lLengan = val(m, "lebar_lengan", 18);
  const hem = val(m, opts.hemKey, dada);

  // --- satuan relatif: panjang badan = 1.0 ---
  const chestHalfU = clamp(dada / pBadan, 0.35, 1.1) / 2;
  const shoulderHalfU = chestHalfU * clamp(bahu / dada, 0.55, 1.02);
  const hemHalfU = chestHalfU * clamp(hem / dada, 0.5, 1.35);
  const sleeveU = clamp(pLengan / pBadan, 0.08, 0.95);
  const cuffU = clamp(lLengan / pBadan, 0.05, 0.32);
  // Lengan makin panjang makin menjuntai ke bawah, seperti flat lay asli.
  // Kuadratik: lengan pendek melandai (celah ketiak lega), lengan panjang tetap curam.
  const angle = 17 + 42 * sleeveU * sleeveU;
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);

  const reqHalfU = Math.max(chestHalfU, hemHalfU, shoulderHalfU + sleeveU * dx);
  const scale = Math.min(SKETCH_H, MAX_HALF_W / reqHalfU);

  const chestHalf = chestHalfU * scale;
  const shoulderHalf = shoulderHalfU * scale;
  const hemHalf = hemHalfU * scale;
  const sleeveLen = sleeveU * scale;
  const cuffW = cuffU * scale;
  const neckHalf = shoulderHalf * 0.32;
  const neckDepth = scale * (opts.rib ? 0.035 : 0.05);

  // Sketsa dipusatkan vertikal di area gambar.
  const yTop = SKETCH_TOP + (SKETCH_H - scale) / 2;
  const yBottom = yTop + scale;
  const yShoulder = yTop + scale * 0.045;
  const yArmpit = yTop + scale * 0.3;

  const sx = CX + shoulderHalf;
  const ax = sx + sleeveLen * dx;
  const ay = yShoulder + sleeveLen * dy;
  const bx = ax - cuffW * dy;
  const by = ay + cuffW * dx;
  const px = CX + chestHalf;
  const hx = CX + hemHalf;
  // Rib pinggang jatuhnya lurus; kaos dibiarkan sedikit melengkung.
  const hemDip = opts.rib ? 0 : 13;

  // Titik-titik perantara siluet — dipakai dua kali (kanan & cermin kiri).
  const neckApexY = yTop + neckDepth * 1.25;
  const neckMidX = CX + neckHalf * 0.6;
  const neckMidY = yTop + neckDepth * 0.8;
  const sleeveMidX = sx + dx * sleeveLen * 0.5 + dy * 4;
  const sleeveMidY = yShoulder + dy * sleeveLen * 0.5 - dx * 4;
  const cuffMidX = (ax + bx) / 2 + dx * 6;
  const cuffMidY = (ay + by) / 2 + dy * 6;
  const underMidX = bx + (px - bx) * 0.5;
  const underMidY = by + (yArmpit - by) * 0.55;
  const nip = chestHalf * 0.04;
  const waistX = (px + hx) / 2 - nip * 2;
  const waistY = yArmpit + (yBottom - yArmpit) * 0.52;

  // Siluet lewat smoothClosed: tangen kontinu di semua titik. Sudut lancip
  // hanya di titik yang memang notch garmen: tepi kerung leher, ujung manset,
  // ketiak, dan ujung kelim bawah.
  const outline = smoothClosed([
    pt(CX - neckHalf, yTop, true),
    // Kerung leher U: dua titik antara supaya turunnya curam lalu membulat
    pt(mx(neckMidX), neckMidY),
    pt(CX, neckApexY),
    pt(neckMidX, neckMidY),
    pt(CX + neckHalf, yTop, true),
    // Bahu mengalir mulus ke punggung lengan
    pt(sx, yShoulder, false, 0.9),
    pt(sleeveMidX, sleeveMidY),
    pt(ax, ay, true),
    // Kelim ujung lengan sedikit cembung
    pt(cuffMidX, cuffMidY),
    pt(bx, by, true),
    // Bawah lengan menuju ketiak
    pt(underMidX, underMidY),
    pt(px, yArmpit, true),
    // Jahitan samping, sedikit masuk di pinggang
    pt(waistX, waistY),
    pt(hx, yBottom, true),
    // Kelim bawah
    pt(CX, yBottom + hemDip),
    pt(mx(hx), yBottom, true),
    pt(mx(waistX), waistY),
    pt(mx(px), yArmpit, true),
    pt(mx(underMidX), underMidY),
    pt(mx(bx), by, true),
    pt(mx(cuffMidX), cuffMidY),
    pt(mx(ax), ay, true),
    pt(mx(sleeveMidX), sleeveMidY),
    pt(mx(sx), yShoulder, false, 0.9),
  ]);

  const ribN = neckDepth * 0.38;
  const details: Detail[] = [];
  if (!opts.rib) {
    // Rib leher kaos. Jaket tidak pakai ini karena sudah punya kerah berdiri.
    // Puncak kurva rib = puncak kerung leher + lebar rib, biar sejajar.
    const ribY0 = yTop + ribN * 0.7;
    details.push(
      seam(
        `M ${p(CX - neckHalf * 0.88, ribY0)} Q ${p(CX, 2 * (neckApexY + ribN) - ribY0)} ${p(CX + neckHalf * 0.88, ribY0)}`,
      ),
    );
  }

  // Jahitan kerung lengan, kanan lalu kiri.
  for (const dir of [1, -1] as const) {
    const s = CX + dir * shoulderHalf;
    const a = CX + dir * chestHalf;
    details.push(
      seam(
        `M ${p(s, yShoulder)} C ${p(s - dir * chestHalf * 0.07, yShoulder + (yArmpit - yShoulder) * 0.45)} ${p(a + dir * chestHalf * 0.05, yArmpit - (yArmpit - yShoulder) * 0.2)} ${p(a, yArmpit)}`,
      ),
    );
  }

  if (opts.rib) {
    const ribH = Math.min(scale * 0.085, (yBottom - yArmpit) * 0.34);
    const cuffRib = Math.min(cuffW * 0.5, scale * 0.055);
    const collarH = scale * 0.055;

    // Kerah berdiri: dua sisi tegak + puncak sedikit melengkung
    details.push(
      edge(
        `M ${p(CX - neckHalf, yTop)} L ${p(CX - neckHalf * 0.96, yTop - collarH)} Q ${p(CX, yTop - collarH - 7)} ${p(CX + neckHalf * 0.96, yTop - collarH)} L ${p(CX + neckHalf, yTop)}`,
      ),
    );

    // Rib pinggang + arsirnya
    details.push(edge(`M ${p(CX - hemHalf, yBottom - ribH)} L ${p(CX + hemHalf, yBottom - ribH)}`));
    const step = Math.max(14, (hemHalf * 2) / 26);
    for (let x = CX - hemHalf + step; x < CX + hemHalf - 1; x += step) {
      details.push(rib(`M ${p(x, yBottom - ribH + 5)} L ${p(x, yBottom - 5)}`));
    }

    // Rib ujung lengan + arsirnya, kanan lalu kiri
    for (const dir of [1, -1] as const) {
      const rax = dir === 1 ? ax : mx(ax);
      const rbx = dir === 1 ? bx : mx(bx);
      details.push(
        edge(
          `M ${p(rax - dir * cuffRib * dx, ay - cuffRib * dy)} L ${p(rbx - dir * cuffRib * dx, by - cuffRib * dy)}`,
        ),
      );
      for (let t = 0.18; t < 0.95; t += 0.22) {
        const px0 = rax + (rbx - rax) * t;
        const py0 = ay + (by - ay) * t;
        details.push(
          rib(
            `M ${p(px0 - dir * cuffRib * 0.82 * dx, py0 - cuffRib * 0.82 * dy)} L ${p(px0 - dir * 5 * dx, py0 - 5 * dy)}`,
          ),
        );
      }
    }

    // Resleting depan + giginya
    const zipTop = neckApexY;
    details.push(edge(`M ${p(CX, zipTop)} L ${p(CX, yBottom)}`));
    for (let y = zipTop + 12; y < yBottom - 6; y += 17) {
      details.push(rib(`M ${p(CX - 5, y)} L ${p(CX + 5, y)}`));
    }

    // Saku miring
    for (const dir of [1, -1] as const) {
      const yA = yBottom - ribH - (yBottom - yArmpit) * 0.3;
      const yB = yBottom - ribH - (yBottom - yArmpit) * 0.08;
      details.push(
        seam(
          `M ${p(CX + dir * chestHalf * 0.66, yA)} L ${p(CX + dir * chestHalf * 0.3, yB)}`,
        ),
      );
    }
  } else {
    // Kaos: topstitch kelim badan dan ujung lengan.
    // Kelim outline sekarang melengkung sedalam hemDip penuh (titik on-curve),
    // jadi kendali Q dikali dua supaya topstitch tetap sejajar 15px di atasnya.
    details.push(
      stitch(
        `M ${p(CX - hemHalf + 4, yBottom - 15)} Q ${p(CX, yBottom + 2 * hemDip - 15)} ${p(CX + hemHalf - 4, yBottom - 15)}`,
      ),
    );
    for (const dir of [1, -1] as const) {
      const rax = dir === 1 ? ax : mx(ax);
      const rbx = dir === 1 ? bx : mx(bx);
      details.push(
        stitch(
          `M ${p(rax - dir * 15 * dx, ay - 15 * dy)} L ${p(rbx - dir * 15 * dx, by - 15 * dy)}`,
        ),
      );
    }
  }

  // Garis ukur lengan digeser keluar, sejajar tepi atas lengan.
  const off = 30;
  const ox = dy * off;
  const oy = -dx * off;
  // Garis ukur ujung lengan digeser menjauhi badan, sejajar garis kelim lengan.
  const cx2 = dx * 32;
  const cy2 = dy * 32;

  const lines: MeasureLine[] = [
    {
      key: "lebar_bahu",
      x1: CX - shoulderHalf,
      y1: yShoulder - 58,
      x2: CX + shoulderHalf,
      y2: yShoulder - 58,
      label: "Lebar Bahu",
      short: "Bahu",
      value: bahu,
      unit: "cm",
      place: "above",
      rotate: 0,
      leaders: [
        [CX - shoulderHalf, yShoulder - 6, CX - shoulderHalf, yShoulder - 72],
        [CX + shoulderHalf, yShoulder - 6, CX + shoulderHalf, yShoulder - 72],
      ],
    },
    {
      key: "lebar_dada",
      x1: CX - chestHalf,
      y1: yArmpit,
      x2: CX + chestHalf,
      y2: yArmpit,
      label: "Lebar Dada",
      short: "Dada",
      value: dada,
      unit: "cm",
      place: "on",
      rotate: 0,
      leaders: [],
    },
    {
      key: "panjang_lengan",
      x1: sx + ox,
      y1: yShoulder + oy,
      x2: ax + ox,
      y2: ay + oy,
      label: "Panjang Lengan",
      short: "P. Lengan",
      value: pLengan,
      unit: "cm",
      place: "on",
      rotate: angle,
      leaders: [
        [sx, yShoulder, sx + ox * 1.35, yShoulder + oy * 1.35],
        [ax, ay, ax + ox * 1.35, ay + oy * 1.35],
      ],
    },
    {
      key: "lebar_lengan",
      x1: ax + cx2,
      y1: ay + cy2,
      x2: bx + cx2,
      y2: by + cy2,
      label: opts.rib ? "Lebar Rib Lengan" : "Lebar Ujung Lengan",
      short: opts.rib ? "Rib lengan" : "Ujung lengan",
      value: lLengan,
      unit: "cm",
      // Ujung lengan terlalu sempit untuk label di atas garis — didorong keluar.
      // Label dipendekkan supaya tidak keluar kanvas saat lengan panjang.
      place: "above",
      preferShort: true,
      rotate: angle - 90,
      leaders: [
        [ax, ay, ax + cx2 * 1.4, ay + cy2 * 1.4],
        [bx, by, bx + cx2 * 1.4, by + cy2 * 1.4],
      ],
    },
    {
      key: opts.hemKey,
      x1: CX - hemHalf,
      y1: yBottom + 44,
      x2: CX + hemHalf,
      y2: yBottom + 44,
      label: opts.hemLabel,
      short: opts.hemShort,
      value: hem,
      unit: "cm",
      place: "below",
      rotate: 0,
      leaders: [
        [CX - hemHalf, yBottom + 6, CX - hemHalf, yBottom + 58],
        [CX + hemHalf, yBottom + 6, CX + hemHalf, yBottom + 58],
      ],
    },
    railLine({
      key: "panjang_badan",
      label: "Panjang Badan",
      short: "P. Badan",
      value: pBadan,
      unit: "cm",
      side: "left",
      yTop,
      yBottom,
      anchorTopX: CX - shoulderHalf,
      anchorBottomX: CX - hemHalf,
    }),
  ];

  return { outline, details, lines };
}

export const bajuSketch = (m: Measurements): Sketch =>
  atasanSketch(m, {
    hemKey: "lebar_bawah",
    hemLabel: "Lebar Bawah",
    hemShort: "Bawah",
    rib: false,
  });

export const jaketSketch = (m: Measurements): Sketch =>
  atasanSketch(m, {
    hemKey: "lebar_rib_bawah",
    hemLabel: "Lebar Rib Bawah",
    hemShort: "Rib bawah",
    rib: true,
  });
