# Nitro API Proxy (Nuxt → Express)

## Por qué proxy

En una arquitectura Nuxt + Express, el dashboard Nuxt no llama a la API Express directamente. Todas las peticiones pasan por un endpoint proxy de Nitro. Esto evita:

- **CORS**: El navegador ve solo el mismo origen (`/api/proxy/...`). No hay que configurar CORS en Express para el frontend.
- **Credenciales**: Los tokens JWT se manejan en el cliente (`Authorization` header) y el proxy los reenvía sin exponer la base URL de Express.
- **Multipart**: El proxy puede pasar `multipart/form-data` como raw body, cosa que un fetch directo desde el navegador al Express sí soportaría, pero centralizar el manejo permite auth y logging en un solo punto.
- **Misma URL en dev y prod**: El frontend siempre apunta a `/api/proxy/...`. En dev, Nitro redirige a `localhost:1337`; en prod, al servicio Express real.

## Catch-all `[...].js`

```js
// server/api/proxy/[...].js
import { proxyApiRequest } from '~~/server/utils/proxy';

export default defineEventHandler(async(event) => {
  const path = '/' + (event.context.params?._ || '');
  return proxyApiRequest(event, path);
});
```

Una ruta catch-all. Cualquier `GET /api/proxy/tasks/123` llega como `_ = 'tasks/123'` y se envía a `/api/v1/tasks/123`.

## proxyApiRequest: body, auth, errores

```js
export async function proxyApiRequest(event, path) {
  const baseUrl = config.apiBaseUrl || 'http://localhost:1337';
  const url = new URL(`/api/v1${path}`, baseUrl);

  // Forward query params
  const queryParams = getQuery(event);
  for (const [key, value] of Object.entries(queryParams)) {
    url.searchParams.set(key, value);
  }

  // Auth header passthrough
  const headers = { 'Accept': 'application/json' };
  const authHeader = getHeader(event, 'authorization');
  if (authHeader) headers['Authorization'] = authHeader;

  const method = event.method;
  const init = { method, headers };

  // Multipart: forward raw body
  // JSON: serialize
  if (['POST', 'PATCH', 'PUT'].includes(method)) {
    const contentType = getHeader(event, 'content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const rawBody = await readRawBody(event, false);
      init.body = rawBody;
      headers['Content-Type'] = contentType;
    } else {
      const body = await readBody(event);
      init.body = JSON.stringify(body);
      headers['Content-Type'] = 'application/json';
    }
  }

  const response = await fetch(url.toString(), init);

  // Error translation: Express errors → Nuxt createError
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw createError({
      statusCode: response.status,
      statusMessage: data?.error?.message || data?.message || response.statusText,
      data: data?.error?.details || undefined,
    });
  }

  if (response.status === 204) return null;
  return response.json();
}
```

### Non-JSON responses

La variante Scarlett agrega passthrough para respuestas no-JSON (avatares, binarios):

```js
const respType = response.headers.get('content-type') || '';
if (!respType.includes('application/json')) {
  setResponseStatus(event, response.status);
  if (respType) setResponseHeader(event, 'Content-Type', respType);
  const cacheControl = response.headers.get('cache-control');
  if (cacheControl) setResponseHeader(event, 'Cache-Control', cacheControl);
  return Buffer.from(await response.arrayBuffer());
}
```

Usar cuando el Express sirva imágenes, PDFs, o cualquier binario.

## SSE stream passthrough

Las rutas que necesitan SSE usan un handler separado que hace pipe del stream Node.js nativo:

```js
export async function proxyEventStream(event, path) {
  const upstream = await fetch(url.toString(), init);

  setResponseHeader(event, 'Content-Type', 'text/event-stream');
  setResponseHeader(event, 'Cache-Control', 'no-cache');
  setResponseHeader(event, 'Connection', 'keep-alive');
  setResponseHeader(event, 'X-Accel-Buffering', 'no');

  const reader = upstream.body.getReader();
  const res = event.node.res;

  // Cleanup on client disconnect
  event.node.req.on('close', () => {
    reader.cancel().catch(() => {});
  });

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    res.write(value);
  }
  res.end();
}
```

## Cuándo usarlo

- **Siempre** que el frontend Nuxt necesite llamar a un backend Express separado.
- No usar si Express y Nuxt son el mismo proceso (entonces se llama directo).
- Para GraphQL, mismo patrón pero con `Content-Type: application/json` siempre.
