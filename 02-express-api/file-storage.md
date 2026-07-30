# File Storage (S3-compatible)

## Patrón Scarlett: AWS SDK + DigitalOcean Spaces

Scarlett usa `@aws-sdk/client-s3` con DigitalOcean Spaces (compatible S3).

```js
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import path from 'node:path';
import config from '../config/index.js';

const s3 = new S3Client({
  endpoint: `https://${config.spaces.region}.digitaloceanspaces.com`,
  region: config.spaces.region,
  credentials: {
    accessKeyId: config.spaces.key,
    secretAccessKey: config.spaces.secret,
  },
});

async function uploadFile(buffer, key, contentType) {
  await s3.send(new PutObjectCommand({
    Bucket: config.spaces.bucket,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    ACL: 'public-read',
  }));
  return `${config.spaces.cdnUrl}/${key}`;
}

async function deleteFile(url) {
  if (!url || !url.startsWith(config.spaces.cdnUrl)) return;
  const key = url.replace(`${config.spaces.cdnUrl}/`, '');
  await s3.send(new DeleteObjectCommand({
    Bucket: config.spaces.bucket,
    Key: key,
  }));
}

async function downloadFile(url) {
  if (!url || !url.startsWith(config.spaces.cdnUrl)) return null;
  const key = url.replace(`${config.spaces.cdnUrl}/`, '');
  const response = await s3.send(new GetObjectCommand({
    Bucket: config.spaces.bucket,
    Key: key,
  }));
  const chunks = [];
  for await (const chunk of response.Body) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
```

## Key builders

Helpers para generar keys consistentes por tipo de archivo:

```js
function buildBrandingKey(tenantId, field, originalName) {
  const ext = path.extname(originalName).toLowerCase() || '.png';
  return `branding/${tenantId}/${field}${ext}`;
}

function buildAvatarKey(userId, originalName, type = 'users') {
  const ext = path.extname(originalName).toLowerCase() || '.png';
  return `avatars/${type}/${userId}${ext}`;
}

function buildContextDocKey(tenantId, uniqueId, originalName) {
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `tenants/${tenantId}/context/${uniqueId}_${safeName}`;
}
```

## Config

```js
// config/index.js
spaces: {
  bucket: process.env.SPACES_BUCKET,
  region: process.env.SPACES_REGION || 'sfo3',
  key: process.env.SPACES_KEY,
  secret: process.env.SPACES_SECRET,
  cdnUrl: process.env.SPACES_CDN_URL,
},
```

## Recomendación

Usar `@aws-sdk/client-s3` — funciona con AWS S3, DigitalOcean Spaces, MinIO, o cualquier proveedor S3-compatible. Los key builders mantienen consistencia en el bucket. Validar URLs antes de delete/download previene directory traversal.
