"use client";

import { GARMENTS } from "@/lib/garments";
import type { GarmentId } from "@/lib/types";

export default function GarmentPicker({
  value,
  onChange,
}: {
  value: GarmentId;
  onChange: (id: GarmentId) => void;
}) {
  return (
    <div className="flex gap-2 rounded-xl bg-stone-100 p-1.5">
      {GARMENTS.map((g) => {
        const active = g.id === value;
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => onChange(g.id)}
            aria-pressed={active}
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-white text-stone-900 shadow-sm"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            {g.label}
          </button>
        );
      })}
    </div>
  );
}
