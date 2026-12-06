import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFamily } from "./family-repository";

const { rpc, getSession } = vi.hoisted(() => ({ rpc: vi.fn(), getSession: vi.fn() }));

vi.mock("./supabase", () => ({ supabase: { rpc, auth: { getSession } } }));

describe("createFamily", () => {
  beforeEach(() => {
    rpc.mockReset();
    getSession.mockReset().mockResolvedValue({ data: { session: { user: { id: "user-id" } } }, error: null });
  });

  it("calls the atomic RPC with the trimmed name and returns its id", async () => {
    rpc.mockResolvedValue({ data: "family-id", error: null });
    await expect(createFamily("  Familie  ")).resolves.toBe("family-id");
    expect(rpc).toHaveBeenCalledWith("create_family_with_owner", { family_name: "Familie" });
  });

  it("rejects empty and overlong names before making a request", async () => {
    await expect(createFamily("   ")).rejects.toMatchObject({ kind: "invalid" });
    await expect(createFamily("x".repeat(121))).rejects.toMatchObject({ kind: "invalid" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("maps authentication and permission errors to understandable messages", async () => {
    getSession.mockResolvedValueOnce({ data: { session: null }, error: null });
    await expect(createFamily("Familie")).rejects.toMatchObject({ kind: "auth" });
    rpc.mockResolvedValueOnce({ data: null, error: { code: "42501", message: "RLS detail" } });
    await expect(createFamily("Familie")).rejects.toMatchObject({ kind: "permission" });
  });

  it("separates network errors and logs only safe diagnostic fields", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: null, error: { code: "", message: "FetchError: Failed to fetch" } });
    await expect(createFamily("Familie")).rejects.toMatchObject({ kind: "network" });
    expect(log).toHaveBeenCalledWith("Family creation RPC failed", { code: "" });
    log.mockRestore();
  });
});
