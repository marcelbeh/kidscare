export type MedicationTimer = {
  lastTakenAt: string | null;
  earliestAt: number | null;
  remainingMs: number;
  progress: number;
  status: "waiting" | "ready" | "not-recorded" | "not-configured";
};

export function getMedicationTimer(lastTakenAt: string | null, minimumHours: number | null, now: number): MedicationTimer {
  if (minimumHours === null) return { lastTakenAt, earliestAt: null, remainingMs: 0, progress: 0, status: "not-configured" };
  if (!lastTakenAt) return { lastTakenAt: null, earliestAt: null, remainingMs: 0, progress: 0, status: "not-recorded" };

  const takenAt = new Date(lastTakenAt).getTime();
  const intervalMs = minimumHours * 3_600_000;
  if (!Number.isFinite(takenAt) || !Number.isFinite(intervalMs) || intervalMs <= 0) {
    return { lastTakenAt: null, earliestAt: null, remainingMs: 0, progress: 0, status: "not-recorded" };
  }

  const earliestAt = takenAt + intervalMs;
  const remainingMs = Math.max(0, earliestAt - now);
  return {
    lastTakenAt,
    earliestAt,
    remainingMs,
    progress: Math.max(0, Math.min(1, (now - takenAt) / intervalMs)),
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
