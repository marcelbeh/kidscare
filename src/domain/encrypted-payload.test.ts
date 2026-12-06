import { describe, expect, it } from "vitest";
import { createLocalEncryptionKey, decryptJson, encryptJson } from "./encrypted-payload";

describe("local payload encryption", () => {
  it("round-trips JSON while storing no plaintext fields", async () => {
    const key = await createLocalEncryptionKey();
    const value = { first_name: "Mila", date_of_birth: "2022-04-03", notes: "private" };
    const encrypted = await encryptJson(key, value);

    expect(JSON.stringify(encrypted)).not.toContain("Mila");
    expect(await decryptJson(key, encrypted)).toEqual(value);
  });

  it("rejects corrupted ciphertext and ciphertext encrypted by another key", async () => {
    const key = await createLocalEncryptionKey();
    const otherKey = await createLocalEncryptionKey();
    const encrypted = await encryptJson(key, { note: "private" });
    const corrupted = { ...encrypted, ciphertext: `${encrypted.ciphertext.slice(0, -2)}00` };

    await expect(decryptJson(key, corrupted)).rejects.toThrow();
    await expect(decryptJson(otherKey, encrypted)).rejects.toThrow();
  });
});
