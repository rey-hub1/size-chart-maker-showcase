import raw from "@/data/garments.json";
import type { Garment, GarmentId, Measurements } from "./types";

export const GARMENTS = raw.garments as Garment[];

export function getGarment(id: GarmentId): Garment {
  const found = GARMENTS.find((g) => g.id === id);
  if (!found) throw new Error(`Garment tidak dikenal: ${id}`);
  return found;
}

export function defaultMeasurements(id: GarmentId): Measurements {
  return Object.fromEntries(
    getGarment(id).fields.map((f) => [f.key, f.default]),
  );
}
