import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

const SECRET = process.env.TOKEN_ENCRYPTION_SECRET;
if (!SECRET) {
  console.warn('[crypto] TOKEN_ENCRYPTION_SECRET not set — using dev fallback (INSECURE)');
}

const KEY = scryptSync(SECRET || 'postdump-dev-secret-32-chars!!', 'postdump-salt', 32);

export function encrypt(text: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-gcm', KEY, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decrypt(encrypted: string): string {
  const [ivHex, authTagHex, dataHex] = encrypted.split(':');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    KEY,
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  return decipher.update(dataHex, 'hex') + decipher.final('utf8');
}
