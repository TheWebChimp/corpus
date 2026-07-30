# SSE Real-Time a través de Nuxt Proxy

## Arquitectura

```
Express (SSE upstream) ← pipe → Nitro (proxy) ← EventSource → Cliente Nuxt
```

El servidor Express emite eventos SSE. Nitro los proxy con `proxyEventStream()`. El cliente Nuxt abre un `EventSource` contra el proxy y distribuye eventos a componentes via un `EventTarget` singleton.

## Nitro: pipe del stream

```js
// server/api/proxy/events/stream.get.js
export default defineEventHandler(async(event) => {
  const url = new URL(`${baseUrl}/api/v1/events/stream`);
  const client = url.protocol === 'https:' ? https : http;

  const headers = {
    'Authorization': `Bearer ${token}`,
    'Accept': 'text/event-stream',
  };

  setResponseHeaders(event, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });

  // Pipe Node.js response stream
  const req = client.request(url, { method: 'GET', headers }, (res) => {
    res.pipe(event.node.res);
    res.on('end', () => resolve());
  });

  // Client disconnect → kill upstream connection
  event.node.req.on('close', () => req.destroy());
  req.end();
});
```

No necesita `h3` SSE helpers. Usa `res.pipe()` de Node.js que maneja backpressure automáticamente.

## Cliente: EventTarget singleton

```js
// composables/useAdminRealtimeEvents.js
const bus = typeof window !== 'undefined' ? new EventTarget() : null;
const EVENTS = ['claw.runtime.notify', 'claw.runtime.transitioned'];

export function useAdminRealtimeBus() { return bus; }

export function useAdminRealtimeEvents() {
  let eventSource = null;

  function connect() {
    if (!bus) return;
    const url = `/api/proxy/admin/events/stream?token=${token}`;
    eventSource = new EventSource(url);

    EVENTS.forEach((event) => {
      eventSource.addEventListener(event, (e) => {
        const data = JSON.parse(e.data);
        bus.dispatchEvent(new CustomEvent(event, { detail: data }));
      });
    });

    eventSource.onerror = () => {
      disconnect();
      reconnectTimer = setTimeout(connect, 5000);
    };
  }

  function disconnect() {
    if (eventSource) { eventSource.close(); eventSource = null; }
  }

  return { connect, disconnect };
}
```

**Por qué EventTarget en vez de Pinia/reactividad**: los eventos llegan todo el tiempo y a muchos componentes distintos. Un bus de eventos evita que cada componente suscriba un store Pinia que cambie estado reactivo a cada evento. Componentes específicos hacen `bus.addEventListener(...)` y deciden si les importa.

## Conexión desde layout

```js
// layouts/admin.vue
const { connect, disconnect } = useAdminRealtimeEvents();
onMounted(() => connect());
onUnmounted(() => disconnect());
```

## Reconexión automática

- `EventSource` reconecta solo por defecto **si se cierra la conexión**.
- `onerror` se dispara también en timeouts. Acá se cierra explícitamente y se reintenta a los 5s.
- El `connect()` guarda el token al momento de conectar. Si el token expira, el SSE recibe 401 y el `onerror` reintenta. El layout podría reconectar después de refresh de token.

## SSE vs WebSocket

| Aspecto | SSE | WebSocket |
|---------|-----|-----------|
| Dirección | Server → cliente | Bidireccional |
| Reconexión automática | Nativa (`EventSource`) | Manual |
| Proxy con Express | HTTP simple (pipe) | Upgrade handshake, sticky sessions |
| Complejidad en el proxy | Pipe de stream | Socket.io o ws wrapper |
| Caso de uso | Notificaciones, eventos admin | Chat, edición colaborativa |

Usar SSE cuando el flujo es unidireccional (eventos del servidor). Usar WebSocket cuando el cliente también envía datos en tiempo real (chat, cursors).
