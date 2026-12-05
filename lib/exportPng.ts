import { CHART_H, CHART_W } from "./geometry/shared";
import { slugify } from "./slug";

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat sketsa untuk diekspor"));
    img.src = url;
  });
}

/** Render elemen SVG chart menjadi PNG lalu picu download di browser. */
export async function exportChartPng(svg: SVGSVGElement, filename: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(CHART_W));
  clone.setAttribute("height", String(CHART_H));
  clone.removeAttribute("class");

  const source = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(
    new Blob([source], { type: "image/svg+xml;charset=utf-8" }),
  );

  try {
    const img = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = CHART_W;
    canvas.height = CHART_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D tidak tersedia di browser ini");
    // Latar putih eksplisit — tanpa ini PNG jadi transparan dan jelek di WA.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CHART_W, CHART_H);
    ctx.drawImage(img, 0, 0, CHART_W, CHART_H);

    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/png"),
    );
    if (!blob) throw new Error("Gagal membuat file PNG");

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${slugify(filename)}.png`;
    link.click();
    URL.revokeObjectURL(link.href);
  } finally {
    URL.revokeObjectURL(url);
  }
}
