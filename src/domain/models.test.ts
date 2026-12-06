import { describe, expect, it } from "vitest";
import {
  illnessEpisodeInputSchema,
  temperatureEntryInputSchema,
} from "./models";

describe("temperatureEntryInputSchema", () => {
  const validEntry = {
    family_id: "00000000-0000-4000-8000-000000000001",
    child_id: "00000000-0000-4000-8000-000000000002",
    value_celsius: 38.2,
    method: "ear" as const,
    measured_at: "2026-12-06T09:00:00.000Z",
  };

  it("preserves the selected method without conversion", () => {
    const parsed = temperatureEntryInputSchema.parse(validEntry);
    expect(parsed.method).toBe("ear");
    expect(parsed.value_celsius).toBe(38.2);
  });

  it("rejects unknown measurement methods", () => {
    expect(temperatureEntryInputSchema.safeParse({
      ...validEntry,
      method: "guess",
    }).success).toBe(false);
  });

  it("rejects values outside the recording range", () => {
    expect(temperatureEntryInputSchema.safeParse({
      ...validEntry,
      value_celsius: 99,
    }).success).toBe(false);
  });
});

describe("illnessEpisodeInputSchema", () => {
  it("rejects an end timestamp before the start timestamp", () => {
    const parsed = illnessEpisodeInputSchema.safeParse({
      family_id: "00000000-0000-4000-8000-000000000001",
      child_id: "00000000-0000-4000-8000-000000000002",
      title: "Dokumentation",
      started_at: "2026-12-06T10:00:00.000Z",
      ended_at: "2026-12-05T10:00:00.000Z",
    });
    expect(parsed.success).toBe(false);
  });
});
