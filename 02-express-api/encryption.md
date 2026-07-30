# Encryption

## Patrón Scarlett: AES-256-GCM

Scarlett usa `crypto` nativo de Node.js con AES-256-GCM para encryptar datos sensibles (API keys, tokens).

```js
import crypto from 'node:crypto';
import config from '../config/index.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;

function getKey() {
  return Buffer.from(config.encryption.key, 'hex');
}

function encrypt(text) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

function decrypt(encryptedText) {
  const [ivHex, authTagHex, ciphertext] = encryptedText.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export { encrypt, decrypt };
```

## Config

```js
// config/index.js
encryption: {
  key: process.env.ENCRYPTION_KEY,  // hex string de 64 chars (32 bytes)
}
```

## Recomendación

Usar AES-256-GCM con `crypto` nativo — no requiere dependencias externas. El IV se genera aleatoriamente por llamada y se almacena junto al ciphertext (formato `iv:authTag:encrypted`). La clave de encryptación va en `.env` como hex string.
