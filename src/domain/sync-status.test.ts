import { describe, expect, it } from "vitest";
import { summarizeSyncStatuses } from "./sync-status";

describe("summarizeSyncStatuses", () => {
  it("counts pending, failed, and conflicted changes separately", () => {
    expect(summarizeSyncStatuses(["pending", "failed", "pending", "conflict"])).toEqual({
      pending: 2,
      failed: 1,
      conflicts: 1,
    });
  });

  it("returns zero counts for an empty queue", () => {
    expect(summarizeSyncStatuses([])).toEqual({ pending: 0, failed: 0, conflicts: 0 });
  });
});
