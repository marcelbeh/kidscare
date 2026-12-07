import { z } from "zod";

export const temperatureMethodSchema = z.enum([
  "ear",
  "forehead",
  "rectal",
  "oral",
  "armpit",
  "other",
]);

export const childInputSchema = z.object({
  family_id: z.string().uuid(),
  first_name: z.string().trim().min(1).max(80),
  avatar_key: z.enum(["fox", "mouse", "dog", "cat", "rabbit", "bear", "lion", "penguin", "raccoon"]).nullable().optional(),
  last_name: z.string().trim().max(80).nullable().optional(),
  date_of_birth: z.string().date().nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
});

export const weightEntryInputSchema = z.object({
  family_id: z.string().uuid(),
  child_id: z.string().uuid(),
  weight_kg: z.number().positive().max(500),
  measured_at: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  note: z.string().max(1000).nullable().optional(),
});

export const temperatureEntryInputSchema = z.object({
  family_id: z.string().uuid(),
  child_id: z.string().uuid(),
  illness_id: z.string().uuid().nullable().optional(),
  value_celsius: z.number().min(25).max(45),
  method: temperatureMethodSchema,
  measured_at: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  note: z.string().max(1000).nullable().optional(),
});

export const illnessEpisodeInputSchema = z.object({
  family_id: z.string().uuid(),
  child_id: z.string().uuid(),
  title: z.string().trim().min(1).max(120),
  started_at: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  ended_at: z.string().refine((value) => !Number.isNaN(Date.parse(value))).nullable().optional(),
  notes: z.string().max(10000).nullable().optional(),
}).refine(
  (value) => !value.ended_at || Date.parse(value.ended_at) >= Date.parse(value.started_at),
  { message: "Das Enddatum darf nicht vor dem Startdatum liegen.", path: ["ended_at"] },
);

export const symptomEntryInputSchema = z.object({
  family_id: z.string().uuid(),
  child_id: z.string().uuid(),
  illness_id: z.string().uuid().nullable().optional(),
  symptom: z.string().trim().min(1).max(120),
  severity: z.enum(["mild", "moderate", "severe"]).nullable().optional(),
  observed_at: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  note: z.string().max(2000).nullable().optional(),
});

export const medicationInputSchema = z.object({
  family_id: z.string().uuid(),
  child_id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  active_ingredient: z.string().max(120).nullable().optional(),
  concentration: z.string().max(120).nullable().optional(),
  form: z.string().max(80).nullable().optional(),
  note: z.string().max(2000).nullable().optional(),
});

export const medicationAdministrationInputSchema = z.object({
  family_id: z.string().uuid(),
  child_id: z.string().uuid(),
  medication_id: z.string().uuid(),
  illness_id: z.string().uuid().nullable().optional(),
  administered_at: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  recorded_amount: z.number().positive().nullable().optional(),
  amount_unit: z.string().max(40).nullable().optional(),
  source_type: z.enum(["package", "doctor", "other"]).nullable().optional(),
  source_note: z.string().max(1000).nullable().optional(),
  note: z.string().max(2000).nullable().optional(),
});

export type ChildInput = z.infer<typeof childInputSchema>;
export type WeightEntryInput = z.infer<typeof weightEntryInputSchema>;
export type TemperatureEntryInput = z.infer<typeof temperatureEntryInputSchema>;
export type IllnessEpisodeInput = z.infer<typeof illnessEpisodeInputSchema>;
export type SymptomEntryInput = z.infer<typeof symptomEntryInputSchema>;
export type MedicationInput = z.infer<typeof medicationInputSchema>;
export type MedicationAdministrationInput = z.infer<typeof medicationAdministrationInputSchema>;

/**
 * KidsCare stores caregiver-entered observations only. These schemas validate
 * structure and ranges; they do not interpret symptoms or recommend treatment.
 */
