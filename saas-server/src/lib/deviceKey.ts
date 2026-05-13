import { randomBytes, createHash, createCipheriv, createDecipheriv } from 'crypto';

function deriveKey(secret: string): Buffer {
  return createHash('sha256').update(secret).digest();
}

/**
 * Returns a new random 64-char hex string (32 bytes / 256-bit).
 */
export function generateDeviceKey(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Derives a 32-byte AES key via SHA-256(provisioningSecret), then
 * encrypts `plaintext` with AES-256-GCM using a random 96-bit IV.
 *
 * Returns `${ivHex}:${authTagHex}:${ciphertextHex}`.
 */
export function encryptDeviceKey(plaintext: string, provisioningSecret: string): string {
  const key = deriveKey(provisioningSecret);
  const iv = randomBytes(12); // 96-bit IV for GCM
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Reverses encryptDeviceKey (AES-256-GCM).
 * Throws if auth tag doesn't match (tampered data) or format is invalid.
 */
export function decryptDeviceKey(encrypted: string, provisioningSecret: string): string {
  const parts = encrypted.split(':');
  if (parts.length !== 3) throw new Error('Invalid encrypted key format');
  const [ivHex, authTagHex, ciphertextHex] = parts;
  const key = deriveKey(provisioningSecret);
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, 'hex')),
    decipher.final(), // throws if auth tag doesn't match
  ]);
  return decrypted.toString('utf8');
}
