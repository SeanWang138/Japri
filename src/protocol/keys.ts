import { hkdf } from "@noble/hashes/hkdf.js";
import { scryptAsync } from "@noble/hashes/scrypt.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { hexToBytes, toHex, type Hex } from "viem";

const SCRYPT = { N: 16_384, r: 8, p: 1, dkLen: 32 };
const SALT = new TextEncoder().encode("japri/v1");
const MIN_SIGNATURE_BYTES = 64;

export const SEED_MESSAGE = "Japri Vault Seed v1";

const text = (value: string) => new TextEncoder().encode(value);

const expand = (material: Uint8Array, purpose: string): Hex =>
  toHex(hkdf(sha256, material, SALT, text(purpose), 32));

export const masterSeed = (signature: Uint8Array): Hex => {
  if (signature.length < MIN_SIGNATURE_BYTES) throw new Error("Signature is too short");
  return expand(signature, "seed");
};

export const cancelKey = (seed: Hex, index: number): Hex => {
  if (!Number.isInteger(index) || index < 0) throw new Error("Index must be a whole number");
  return expand(hexToBytes(seed), `cancel-${index}`);
};

export const claimKey = async (secret: string, answer: string | null): Promise<Hex> => {
  if (answer === null) return expand(text(secret), "claim");
  const locked = await scryptAsync(text(answer.trim().toLowerCase().normalize("NFKC")), text(secret), SCRYPT);
  return expand(locked, "claim-locked");
};
