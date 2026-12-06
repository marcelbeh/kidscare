import { describe, expect, it } from "vitest";
import { formatTimerCountdown, getMedicationTimer } from "./medication-timer";

describe("medication timer", () => {
  const now = new Date("2026-12-06T12:00:00Z").getTime();

  it("calculates the live remaining time and progress from the saved administration timestamp", () => {
    const timer = getMedicationTimer("2026-12-06T10:30:00Z", 3, now);
    expect(timer).toMatchObject({ remainingMs: 5_400_000, progress: 0.5, status: "waiting", earliestAt: now + 5_400_000 });
    expect(formatTimerCountdown(timer.remainingMs)).toBe("01:30:00");
  });

  it("marks an elapsed timer ready without going below zero", () => {
    const timer = getMedicationTimer("2026-12-06T07:00:00Z", 3, now);
    expect(timer).toMatchObject({ remainingMs: 0, progress: 1, status: "ready" });
    expect(formatTimerCountdown(-1)).toBe("00:00:00");
  });

  it("keeps unrecorded and invalid timers neutral", () => {
    expect(getMedicationTimer(null, 3, now).status).toBe("not-recorded");
    expect(getMedicationTimer("bad-date", 3, now).status).toBe("not-recorded");
    expect(getMedicationTimer(null, null, now).status).toBe("not-configured");
  });
});
