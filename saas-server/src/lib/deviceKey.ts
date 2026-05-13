import { randomBytes, createHash, createCipheriv, createDecipheriv } from 'crypto';

/**
 * Returns a new random 64-char hex string (32 bytes / 256-bit).
 */
export function generateDeviceKey(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Derives a 32-byte AES key via SHA-256(provisioningSecret), then
 * encrypts `plaintext` with AES-256-CBC using a random IV.
 *
 * Returns `${ivHex}:${ciphertextHex}`.
 */
export function encryptDeviceKey(plaintext: string, provisioningSecret: string): string {
  const key = createHash('sha256').update(provisioningSecret).digest();
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-cbc', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Reverses encryptDeviceKey.
 * Throws if decryption fails (invalid key or tampered data).
 */
export function decryptDeviceKey(encrypted: string, provisioningSecret: string): string {
  const parts = encrypted.split(':');
  if (parts.length !== 2) {
    throw new Error('Invalid encrypted device key format');
  }

  const key = createHash('sha256').update(provisioningSecret).digest();
  const iv = Buffer.from(parts[0], 'hex');
  const ciphertext = Buffer.from(parts[1], 'hex');

  try {
    const decipher = createDecipheriv('aes-256-cbc', key, iv);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    throw new Error('Device key decryption failed — invalid secret or tampered data');
  }
}
