# Storage Adapter con Lazy SDK Init

API unificada `saveBuffer`/`deleteFile` con dos backends: S3-compatible (DigitalOcean Spaces) y local FS fallback. El SDK se importa lazy en el primer uso, sin costo en startup.

```js
import { promises as fs } from 'node:fs'
import path from 'node:path'

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads')
const SPACES_BUCKET = process.env.SPACES_BUCKET
const useSpaces = !!SPACES_BUCKET

let spacesClient = null
async function getSpacesClient() {
  if (spacesClient) return spacesClient
  const required = ['SPACES_REGION', 'SPACES_ENDPOINT', 'SPACES_KEY', 'SPACES_SECRET']
  for (const env of required) {
    if (!process.env[env]) throw new Error(`storage.service: SPACES_BUCKET set pero falta ${env}`)
  }
  const { S3Client } = await import('@aws-sdk/client-s3')
  spacesClient = new S3Client({
    endpoint: process.env.SPACES_ENDPOINT,
    region: process.env.SPACES_REGION,
    credentials: { accessKeyId: process.env.SPACES_KEY, secretAccessKey: process.env.SPACES_SECRET },
    forcePathStyle: false,
  })
  return spacesClient
}

function spacesObjectKey(filename) {
  const prefix = process.env.SPACES_PREFIX ?? 'artifacts'
  return `${prefix}/${filename}`
}

let ensured = false
async function ensureLocalDir() {
  if (ensured) return
  await fs.mkdir(UPLOADS_DIR, { recursive: true })
  ensured = true
}

export async function saveBuffer(buffer, filename, contentType = 'application/octet-stream') {
  if (useSpaces) {
    const client = await getSpacesClient()
    const { PutObjectCommand } = await import('@aws-sdk/client-s3')
    const key = spacesObjectKey(filename)
    await client.send(new PutObjectCommand({
      Bucket: SPACES_BUCKET, Key: key, Body: buffer, ContentType: contentType, ACL: 'public-read',
    }))
    return { key, url: `https://${process.env.SPACES_BUCKET}.${process.env.SPACES_REGION}.digitaloceanspaces.com/${key}`, filename }
  }
  await ensureLocalDir()
  const target = path.join(UPLOADS_DIR, filename)
  await fs.writeFile(target, buffer)
  return { url: `/uploads/${filename}`, absolutePath: target, filename }
}

export async function deleteFile(filenameOrKey) {
  if (!filenameOrKey) return
  if (useSpaces) {
    const client = await getSpacesClient()
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3')
    const key = filenameOrKey.includes('/') ? filenameOrKey : spacesObjectKey(filenameOrKey)
    await client.send(new DeleteObjectCommand({ Bucket: SPACES_BUCKET, Key: key }))
    return
  }
  try { await fs.unlink(path.join(UPLOADS_DIR, filenameOrKey)) } catch {}
}
```

## Decisiones de diseño

- **Switch por env var**: solo setear `SPACES_BUCKET` activa el backend Spaces. Sin la var, todo va a FS local.
- **Lazy import**: `@aws-sdk/client-s3` se importa dinámicamente en `getSpacesClient()` — nunca se carga si no se usa Spaces.
- **Singleton cache**: `spacesClient` se crea una vez y se reusa. Fallo de falta de env vars se lanza en primer uso, no al iniciar.
- **Local dir guard**: `ensureLocalDir()` con boolean `ensured` evita múltiples `fs.mkdir` llamadas.
- **`deleteFile` tolerant**: en FS local, `catch {}` es intencional — si el archivo no existe, es éxito.

## Cuándo usarlo

- App que deploya tanto con almacenamiento local (dev, preview) como S3-compatible (producción)
- Querés evitar el costo de importar el SDK de AWS si no se usa
- Necesitás una API simple de 2 funciones (`saveBuffer`, `deleteFile`) sin abstracciones sobrecargadas
- Subida de archivos de usuario (imágenes, PDFs, artifacts generados por agentes)
