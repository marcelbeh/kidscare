export type MedicationTimer = {
  lastTakenAt: string | null;
  earliestAt: number | null;
  remainingMs: number;
  progress: number;
  status: "waiting" | "ready" | "not-recorded";
};

export const MEDICATION_MINIMUM_INTERVAL_MS = 6 * 3_600_000;

export function getMedicationTimer(lastTakenAt: string | null, now: number): MedicationTimer {
  if (!lastTakenAt) return { lastTakenAt: null, earliestAt: null, remainingMs: 0, progress: 0, status: "not-recorded" };

  const takenAt = new Date(lastTakenAt).getTime();
  if (!Number.isFinite(takenAt)) {
    return { lastTakenAt: null, earliestAt: null, remainingMs: 0, progress: 0, status: "not-recorded" };
  }

  const earliestAt = takenAt + MEDICATION_MINIMUM_INTERVAL_MS;
  const remainingMs = Math.max(0, earliestAt - now);
  return {
    lastTakenAt,
    earliestAt,
    remainingMs,
    progress: Math.max(0, Math.min(1, (now - takenAt) / MEDICATION_MINIMUM_INTERVAL_MS)),
    status: remainingMs > 0 ? "waiting" : "ready",
  };
}

export function formatTimerCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}
