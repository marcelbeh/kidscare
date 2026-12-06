/**
 * Temperature observations are records, not clinical interpretations.
 * Measurement methods are intentionally retained and never converted.
 */
export const TEMPERATURE_METHODS = [
  "ear",
  "forehead",
  "rectal",
  "oral",
  "armpit",
  "other",
] as const;

export type TemperatureMethod = (typeof TEMPERATURE_METHODS)[number];

export interface TemperatureEntry {
  id: string;
  childId: string;
  valueCelsius: number;
  method: TemperatureMethod;
  measuredAt: string;
  note?: string;
}

export function createTemperatureEntry(
  entry: TemperatureEntry,
): TemperatureEntry {
  if (!Number.isFinite(entry.valueCelsius)) {
    throw new Error("Temperature must be a finite number.");
  }
  if (!TEMPERATURE_METHODS.includes(entry.method)) {
    throw new Error("Unsupported temperature measurement method.");
  }
  if (Number.isNaN(Date.parse(entry.measuredAt))) {
    throw new Error("A valid measurement timestamp is required.");
  }

  return { ...entry };
}
