import { describe, expect, it } from "vitest";
import { formatTimerCountdown, getMedicationTimer, MEDICATION_MINIMUM_INTERVAL_MS } from "./medication-timer";

describe("medication timer", () => {
  const now = new Date("2026-12-06T12:00:00Z").getTime();

  it("calculates the live remaining time and progress from the saved administration timestamp", () => {
    const timer = getMedicationTimer("2026-12-06T10:30:00Z", now);
    expect(timer).toMatchObject({ remainingMs: 16_200_000, progress: 0.25, status: "waiting", earliestAt: now + 16_200_000 });
    expect(MEDICATION_MINIMUM_INTERVAL_MS).toBe(21_600_000);
    expect(formatTimerCountdown(timer.remainingMs)).toBe("04:30:00");
  });

  it("marks an elapsed timer ready without going below zero", () => {
    const timer = getMedicationTimer("2026-12-06T06:00:00Z", now);
    expect(timer).toMatchObject({ remainingMs: 0, progress: 1, status: "ready" });
    expect(formatTimerCountdown(-1)).toBe("00:00:00");
  });

  it("keeps unrecorded and invalid timers neutral", () => {
    expect(getMedicationTimer(null, now).status).toBe("not-recorded");
    expect(getMedicationTimer("bad-date", now).status).toBe("not-recorded");
  });
});
