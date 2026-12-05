import type { GarmentId, Measurements } from "@/lib/types";
import { bajuSketch, jaketSketch } from "./atasan";
import { celanaSketch } from "./celana";
import type { Sketch } from "./shared";

const BUILDERS: Record<GarmentId, (m: Measurements) => Sketch> = {
  celana: celanaSketch,
  baju: bajuSketch,
  jaket: jaketSketch,
};

/** Bangun sketsa + garis ukur untuk satu tipe garment. Pure, aman di server. */
export function buildSketch(id: GarmentId, m: Measurements): Sketch {
  return BUILDERS[id](m);
}

export * from "./shared";
