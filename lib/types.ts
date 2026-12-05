export type GarmentId = "celana" | "baju" | "jaket";

export type MeasureField = {
  /** Dipakai sebagai key di objek Measurements dan sebagai key payload bot WA. */
  key: string;
  label: string;
  note: string;
  unit: string;
  default: number;
  min: number;
  max: number;
};

export type Garment = {
  id: GarmentId;
  label: string;
  hint: string;
  /** Contoh nama model, dipakai sebagai placeholder input. */
  example: string;
  fields: MeasureField[];
};

/** Nilai ukuran dalam cm, key-nya mengikuti MeasureField.key */
export type Measurements = Record<string, number>;
