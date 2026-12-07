import { describe, expect, it } from "vitest";
import { CHILD_AVATARS, childAvatarFor, defaultChildAvatar } from "./child-avatar";

describe("child avatars", () => {
  it("offers all nine animals", () => {
    expect(CHILD_AVATARS.map(({ key }) => key)).toEqual([
      "fox", "mouse", "dog", "cat", "rabbit", "bear", "lion", "penguin", "raccoon",
    ]);
  });

  it("keeps Emma and Leni defaults until a saved avatar is chosen", () => {
    expect(childAvatarFor({ first_name: "Emma", avatar_key: null })).toBe("fox");
    expect(childAvatarFor({ first_name: "Leni", avatar_key: null })).toBe("mouse");
    expect(childAvatarFor({ first_name: "Emma", avatar_key: "penguin" })).toBe("penguin");
    expect(defaultChildAvatar(" Leni ")).toBe("mouse");
  });

  it("falls back safely for unknown persisted values", () => {
    expect(childAvatarFor({ first_name: "Emma", avatar_key: "invalid" })).toBe("fox");
  });
});
