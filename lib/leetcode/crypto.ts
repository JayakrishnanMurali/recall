import "server-only"
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto"

/**
 * AES-256-GCM encryption for the stored LeetCode cookie (PRD §09). The key is
 * derived by SHA-256 of LC_COOKIE_ENC_KEY, so any key format (hex/base64/raw)
 * yields a valid 32-byte key. Output layout: base64(iv[12] | tag[16] | ct).
 */
function deriveKey(): Buffer {
  const secret = process.env.LC_COOKIE_ENC_KEY
  if (!secret) throw new Error("LC_COOKIE_ENC_KEY is not set")
  return createHash("sha256").update(secret).digest()
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", deriveKey(), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, ciphertext]).toString("base64")
}

export function decryptSecret(payload: string): string {
  const raw = Buffer.from(payload, "base64")
  const iv = raw.subarray(0, 12)
  const tag = raw.subarray(12, 28)
  const ciphertext = raw.subarray(28)
  const decipher = createDecipheriv("aes-256-gcm", deriveKey(), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8")
}
