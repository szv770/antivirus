import { createHmac } from 'crypto';

/**
 * Returns a hex HMAC-SHA256 of `message` using `key`.
 */
export function signHmac(key: string, message: string): string {
  return createHmac('sha256', key).update(message).digest('hex');
}

interface VerifyParams {
  deviceKey: string;  // plaintext identity key
  deviceId: string;
  timestamp: number;  // Unix seconds
  hmac: string;       // from request
}

/**
 * Returns true when:
 *   - timestamp is within ±300 s of now
 *   - HMAC matches signHmac(deviceKey, `${deviceId}:${timestamp}`)
 */
export function verifyDeviceRequest(params: VerifyParams): boolean {
  const { deviceKey, deviceId, timestamp, hmac } = params;

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - timestamp) > 300) {
    return false;
  }

  const expected = signHmac(deviceKey, `${deviceId}:${timestamp}`);

  // Constant-time comparison to mitigate timing attacks
  if (expected.length !== hmac.length) {
    return false;
  }

  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ hmac.charCodeAt(i);
  }

  return diff === 0;
}
