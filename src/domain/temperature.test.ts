import { describe, expect, it } from "vitest";
import { createTemperatureEntry } from "./temperature";

describe("createTemperatureEntry", () => {
  const validEntry = {
    id: "temp-1",
    childId: "child-1",
    valueCelsius: 38.2,
    method: "ear" as const,
    measuredAt: "2026-12-06T09:00:00.000Z",
  };

  it("preserves the original measurement method and value", () => {
    expect(createTemperatureEntry(validEntry)).toEqual(validEntry);
  });

  it("does not convert one measurement method into another", () => {
    const entry = createTemperatureEntry({ ...validEntry, method: "forehead" });
    expect(entry.method).toBe("forehead");
    expect(entry.valueCelsius).toBe(38.2);
  });

  it("rejects non-finite values", () => {
    expect(() =>
      createTemperatureEntry({ ...validEntry, valueCelsius: Number.NaN }),
    ).toThrow("Temperature must be a finite number.");
  });

  it("rejects invalid timestamps", () => {
    expect(() =>
      createTemperatureEntry({ ...validEntry, measuredAt: "not-a-date" }),
    ).toThrow("A valid measurement timestamp is required.");
  });
});
