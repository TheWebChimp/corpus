# Chimpclaw Bridge — dos paquetes, mismo nombre

Existen dos paquetes `@scarlett/chimpclaw-bridge` y `@jom/chimpclaw-bridge` que no comparten código pero resuelven problemas complementarios. Ambos se comunican con agentes Chimpclaw; la diferencia es quién inicia la comunicación.

## Scarlett: Tool catalog loader

`packages/chimpclaw-bridge/src/` — 3 archivos:

```
index.js      → buildTools(), tools singleton
loader.js     → fetchCatalog()
normalize.js  → normalizeSpec()
```

### flujo

1. `buildTools({ env })` se ejecuta al importar el módulo (top-level await).
2. `fetchCatalog()` hace GET a `{apiBase}/api/v1/claw/tools` con `Authorization: Bearer {token}` y `X-Agent-Slug: {agentSlug}`.
3. Cada spec se normaliza a una tool Anthropic-compatible via `normalizeSpec()`.
4. Las tools se registran en el runtime del agente.

### normalizeSpec()

Convierte el DSL interno de definición de módulos en tools compatibles con la API de Anthropic:

```js
export function normalizeSpec(spec, { apiClient, peerIdFromSessionKey }) {
  return defineApiTool({
    name: spec.name,
    description: spec.notes
      ? `${spec.description}\n\n${spec.notes}`
      : spec.description,
    params: buildParameters(spec),
    run: async (input, ctx) => {
      // Sustituye {peerId} en la URL si el spec lo requiere
      // Particiona input entre body y queryParams según el spec
      return await apiClient.request(spec.method, url, { body, query })
    },
  })
}
```

Mapea tipos DSL a JSON Schema válido (crítico: `enum` debe emitirse como `{ type: 'string', enum: [...] }` o Anthropic rechaza todo el request con 400). Types desconocidos caen a `string` para no bloquear el agente.

### Uso

```js
import { tools } from '@scarlett/chimpclaw-bridge'
// tools es un array de tool definitions listas para Anthropic SDK
```

## Jom: Host-agent HTTP client

`packages/chimpclaw-bridge/src/` — 3 archivos:

```
index.js   → re-exports
client.js  → createHostAgentClient()
errors.js  → HostAgentError jerarquía
```

### createHostAgentClient()

Devuelve un objeto con dos namespaces:

```js
const client = createHostAgentClient({
  url: process.env.CHIMPCLAW_API_URL,
  token: process.env.CHIMPCLAW_API_TOKEN,
})

// Gestión de instancias de agente
client.instances.create(payload)
client.instances.list()
client.instances.get(id)
client.instances.health(id)
client.instances.start(id)
client.instances.stop(id)
client.instances.restart(id)
client.instances.delete(id, { destroy: false })

// Mensajería
client.messages.send({ instanceUrl, apiKey, text, sessionKey, ... })
client.messages.stream({ instanceUrl, apiKey, text, sessionKey, ... })
//  → messages.stream() es async generator: for await (const evt of stream) { ... }
```

### Instancias

| Método | Ruta | Descripción |
|---|---|---|
| `create` | `POST /instances` | Crear nuevo agente |
| `list` | `GET /instances` | Listar agentes |
| `get` | `GET /instances/:id` | Obtener detalle |
| `health` | `GET /instances/:id/health` | Health check |
| `start` | `POST /instances/:id/start` | Iniciar agente |
| `stop` | `POST /instances/:id/stop` | Detener agente |
| `restart` | `POST /instances/:id/restart` | Reiniciar agente |
| `delete` | `DELETE /instances/:id[?destroy=true]` | Eliminar (o destruir) |

### Mensajería

El envío usa `POST /agent/query` contra la URL directa de la instancia (no contra la API central). El streaming usa `POST /agent/query/stream` y parsea Server-Sent Events.

### Errores

Jerarquía de errores para manejo granular:

```js
HostAgentError                    # base, status + body
  ├── HostAgentUnauthorizedError  # 401/403
  ├── HostAgentNotFoundError      # 404
  ├── HostAgentBadGatewayError    # 502/503/504
  └── NoStreamSupportedError      # 200 pero sin SSE
```

### Uso

```js
import { createHostAgentClient, HostAgentNotFoundError } from '@jom/chimpclaw-bridge'

const client = createHostAgentClient({
  url: process.env.CHIMPCLAW_API_URL,
  token: process.env.CHIMPCLAW_API_TOKEN,
})

try {
  const instances = await client.instances.list()
  const reply = await client.messages.send({
    instanceUrl: instances[0].url,
    apiKey: instances[0].apiKey,
    text: 'Hola',
    sessionKey: 'ses-123',
  })
} catch (err) {
  if (err instanceof HostAgentNotFoundError) { ... }
}
```

## Cuándo usar cada uno

| Situación | Paquete |
|---|---|
| El agente necesita registar tools desde el catálogo de Scarlett | `@scarlett/chimpclaw-bridge` |
| Un backend necesita gestionar instancias de agente y enviar/reicibir mensajes | `@jom/chimpclaw-bridge` |
| Ambos — por ejemplo, un servicio que orquesta agentes | Ambos paquetes conviven sin conflicto |
