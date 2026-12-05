"use client";

import type { Garment } from "@/lib/types";

export default function MeasureForm({
  garment,
  values,
  onChange,
  onActive,
}: {
  garment: Garment;
  values: Record<string, string>;
  onChange: (key: string, raw: string) => void;
  onActive: (key: string | null) => void;
}) {
  return (
    <div className="space-y-3">
      {garment.fields.map((f) => {
        const raw = values[f.key] ?? "";
        const n = Number(raw);
        const invalid =
          raw !== "" && (!Number.isFinite(n) || n < f.min || n > f.max);

        return (
          <div key={f.key}>
            <label
              htmlFor={`f-${f.key}`}
              className="flex items-baseline justify-between gap-3"
            >
              <span className="text-sm font-semibold text-stone-800">
                {f.label}
              </span>
              <span className="text-right text-xs text-stone-400">{f.note}</span>
            </label>
            <div
              className={`mt-1.5 flex items-center rounded-lg border bg-white transition focus-within:ring-2 ${
                invalid
                  ? "border-red-400 focus-within:ring-red-100"
                  : "border-stone-200 focus-within:border-stone-400 focus-within:ring-stone-100"
              }`}
            >
              <input
                id={`f-${f.key}`}
                type="number"
                inputMode="decimal"
                step="0.5"
                min={f.min}
                max={f.max}
                value={raw}
                placeholder={`cth. ${f.default}`}
                onChange={(e) => onChange(f.key, e.target.value)}
                onFocus={() => onActive(f.key)}
                onBlur={() => onActive(null)}
                onMouseEnter={() => onActive(f.key)}
                onMouseLeave={() => onActive(null)}
                className="w-full bg-transparent px-3 py-2.5 text-base font-medium tabular-nums text-stone-900 outline-none"
              />
              <span className="pr-3 text-sm text-stone-400">{f.unit}</span>
            </div>
            {invalid && (
              <p className="mt-1 text-xs text-red-500">
                Isi antara {f.min}–{f.max} {f.unit}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
