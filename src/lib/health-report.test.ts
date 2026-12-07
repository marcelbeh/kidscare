import { describe, expect, it } from "vitest";
import { buildHealthReportHtml, getHealthReportData } from "./health-report";
import type { Tables } from "../integrations/supabase/database.types";

const child = { id: "c", family_id: "f", first_name: "Mia", last_name: "Muster", date_of_birth: "2021-02-03" } as Tables<"children">;
const illness = { id: "i", family_id: "f", child_id: "c", title: "Erkältung", started_at: "2026-01-01T08:00:00Z", ended_at: "2026-01-02T08:00:00Z" } as Tables<"illness_episodes">;
const reading = { id: "r", family_id: "f", child_id: "c", illness_id: "i", value_celsius: 38.4, measured_at: "2026-01-01T10:00:00Z", method: "ear" } as Tables<"temperature_entries">;
const meds = [
  { id: "p", family_id: "f", child_id: "c", name: "Paracetamol", active_ingredient: "Paracetamol" },
  { id: "b", family_id: "f", child_id: "c", name: "Ibuprofen", active_ingredient: "Ibuprofen" },
] as Tables<"medications">[];
const administrations = [
  { id: "a", family_id: "f", child_id: "c", illness_id: "i", medication_id: "p", administered_at: "2026-01-01T11:00:00Z", recorded_amount: 5, amount_unit: "ml" },
  { id: "b", family_id: "f", child_id: "c", illness_id: "i", medication_id: "b", administered_at: "2026-01-01T12:00:00Z", recorded_amount: 2, amount_unit: "ml" },
] as Tables<"medication_administrations">[];
const symptoms = [{ id: "s", family_id: "f", child_id: "c", illness_id: "i", symptom: "Husten & Fieber", severity: "moderate", observed_at: "2026-01-01T09:00:00Z", note: "Nachts" }] as Tables<"symptom_entries">[];
const notes = [{ id: "n", family_id: "f", child_id: "c", illness_id: "i", title: "Verlauf", body: "Ruhig geschlafen", recorded_at: "2026-01-01T10:00:00Z" }] as Tables<"care_notes">[];

describe("health PDF report", () => {
  it("uses one illness-scoped, chronological data set for both report views", () => {
    const report = getHealthReportData(child, illness, [reading], meds, administrations.slice().reverse(), symptoms, notes);
    expect(report.readings.map((row) => row.id)).toEqual(["r"]);
    expect(report.administrations.map((row) => row.id)).toEqual(["a", "b"]);
    expect(report.symptoms.map((row) => row.id)).toEqual(["s"]);
    expect(report.notes.map((row) => row.id)).toEqual(["n"]);
    expect(report.medications.map((row) => row.id)).toEqual(["p", "b"]);
  });

  it("includes child, illness, chronological tables, and separately colored medication markers", () => {
    const html = buildHealthReportHtml(child, illness, [reading], meds, administrations);
    expect(html).toContain("Mia Muster");
    expect(html).toContain("Geburtsdatum");
    expect(html).toContain("Erkältung");
    expect(html).toContain("38.4 °C");
    expect(html).toContain("Ohr");
    expect(html).toContain("5 ml");
    expect(html).toContain("#dc2626");
    expect(html).toContain("#2563eb");
    expect(html).toContain("window.print()");
  });

  it("includes illness symptoms and notes with escaped user text", () => {
    const html = buildHealthReportHtml(child, illness, [reading], meds, administrations, symptoms, notes);
    expect(html).toContain("Symptome");
    expect(html).toContain("Husten &amp; Fieber");
    expect(html).toContain("moderate");
    expect(html).toContain("Ruhig geschlafen");
  });
});
