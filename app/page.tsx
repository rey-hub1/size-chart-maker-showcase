"use client";

import { useMemo, useRef, useState } from "react";
import ChartCanvas from "@/components/ChartCanvas";
import GarmentPicker from "@/components/GarmentPicker";
import MeasureForm from "@/components/MeasureForm";
import { exportChartPng } from "@/lib/exportPng";
import { defaultMeasurements, getGarment } from "@/lib/garments";
import type { GarmentId, Measurements } from "@/lib/types";

/** Semua field mulai kosong — ukuran bersifat opsional. */
const emptyValues = (id: GarmentId): Record<string, string> =>
  Object.fromEntries(getGarment(id).fields.map((f) => [f.key, ""]));

/**
 * Mode sketsa:
 * - `responsive` bentuk sketsa ikut angka yang diinput;
 * - `static` bentuk sketsa tetap (proporsi default), input hanya
 *   menambahkan garis ukur dan angkanya.
 */
type SketchMode = "responsive" | "static";

const MODES: Array<{ id: SketchMode; label: string }> = [
  { id: "responsive", label: "Responsif" },
  { id: "static", label: "Statis" },
];

export default function Home() {
  const [garmentId, setGarmentId] = useState<GarmentId>("celana");
  const [mode, setMode] = useState<SketchMode>("responsive");
  const [modelName, setModelName] = useState("");
  const [values, setValues] = useState<Record<string, string>>(() =>
    emptyValues("celana"),
  );
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const garment = getGarment(garmentId);

  // Bentuk sketsa selalu butuh angka, jadi field kosong dipinjami nilai default.
  // Yang kosong hanya tidak ikut ditampilkan garis ukurnya (lihat shownKeys).
  const { measurements, shownKeys } = useMemo(() => {
    const out: Measurements = {};
    const shown: string[] = [];
    for (const f of garment.fields) {
      const raw = values[f.key] ?? "";
      const n = Number(raw);
      const filled = raw.trim() !== "" && Number.isFinite(n) && n > 0;
      out[f.key] = filled ? n : f.default;
      if (filled) shown.push(f.key);
    }
    return { measurements: out, shownKeys: shown };
  }, [garment, values]);

  // Mode statis: bentuk digambar dari proporsi default, angka user hanya
  // dipakai sebagai label garis ukur (lewat displayValues di ChartCanvas).
  const shapeMeasurements =
    mode === "static" ? defaultMeasurements(garmentId) : measurements;

  function pickGarment(id: GarmentId) {
    setGarmentId(id);
    setValues(emptyValues(id));
    setActiveKey(null);
  }

  async function download() {
    if (!svgRef.current) return;
    setBusy(true);
    setError(null);
    try {
      const name = modelName.trim() || garment.label;
      await exportChartPng(svgRef.current, `size-chart-${name}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengekspor PNG");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 lg:py-12">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Size Chart Maker
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Isi ukuran, sketsa langsung ikut berubah, lalu unduh PNG siap kirim ke
          pelanggan.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <section className="space-y-5">
          <GarmentPicker value={garmentId} onChange={pickGarment} />

          <div>
            <span className="text-sm font-semibold text-stone-800">
              Mode Sketsa
            </span>
            <div className="mt-1.5 flex gap-2 rounded-xl bg-stone-100 p-1.5">
              {MODES.map((m) => {
                const active = m.id === mode;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    aria-pressed={active}
                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                      active
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-stone-500">
              {mode === "responsive"
                ? "Bentuk sketsa ikut menyesuaikan angka yang diisi."
                : "Bentuk sketsa tetap — angka hanya muncul sebagai garis ukur."}
            </p>
          </div>

          <div>
            <label
              htmlFor="model-name"
              className="text-sm font-semibold text-stone-800"
            >
              Nama Model
            </label>
            <input
              id="model-name"
              type="text"
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              placeholder={`Contoh: ${garment.example}`}
              className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-base text-stone-900 outline-none transition focus:border-stone-400 focus:ring-2 focus:ring-stone-100"
            />
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="mb-4 text-xs text-stone-500">
              {garment.hint} Semua ukuran opsional — hanya yang diisi yang
              muncul di chart.
            </p>
            <MeasureForm
              garment={garment}
              values={values}
              onChange={(key, raw) => setValues((v) => ({ ...v, [key]: raw }))}
              onActive={setActiveKey}
            />
          </div>

          <div>
            <button
              type="button"
              onClick={download}
              disabled={busy}
              className="w-full rounded-lg bg-stone-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:opacity-50"
            >
              {busy ? "Menyiapkan…" : "Unduh PNG"}
            </button>
            {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
          </div>
        </section>

        <section className="lg:sticky lg:top-8 lg:self-start">
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <ChartCanvas
              svgRef={svgRef}
              garment={garment}
              measurements={shapeMeasurements}
              shownKeys={shownKeys}
              displayValues={measurements}
              modelName={modelName}
              activeKey={activeKey}
              className="block h-auto w-full"
            />
          </div>
          <p className="mt-2 text-center text-xs text-stone-400">
            Pratinjau 1080 × 1350 px — rasio siap kirim di WhatsApp
          </p>
        </section>
      </div>
    </main>
  );
}
