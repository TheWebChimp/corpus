# WebSocket Server

## Patrón Scarlett: ws + HTTP upgrade + auth con bootstrap key

Scarlett usa `ws` con `noServer: true` para montar WebSockets sobre el mismo servidor HTTP, con autenticación via bootstrap key.

```js
import { WebSocketServer } from 'ws';
import prisma from '../utils/prisma.js';
import logger from '../utils/logger.js';

const WS_PATH = '/internal/claws/connect';
const HEARTBEAT_INTERVAL_MS = 30_000;

function send(ws, obj) {
  if (ws.readyState !== 1) return;
  try { ws.send(JSON.stringify(obj)); } catch {}
}

async function validateHello({ clawId, bootstrapKey }) {
  if (!clawId || !bootstrapKey) return { error: 'missing clawId or bootstrapKey' };
  const claw = await prisma.claw.findUnique({ where: { id: clawId } });
  if (!claw) return { error: 'claw not found' };
  if (claw.apiKey !== bootstrapKey) return { error: 'bootstrap key mismatch' };
  return { ok: true, clawId };
}

function setupSocket(ws) {
  let authedId = null;
  let alive = true;
  let queue = Promise.resolve();

  const pingTimer = setInterval(() => {
    if (!alive) { try { ws.terminate(); } catch {} return; }
    alive = false;
    try { ws.ping(); } catch {}
  }, HEARTBEAT_INTERVAL_MS);

  ws.on('pong', () => { alive = true; });

  ws.on('message', async (raw) => {
    // Serializar mensajes para evitar race conditions
    queue = queue.then(async () => {
      if (!authedId) {
        // Primer mensaje debe ser un hello
        let msg;
        try { msg = JSON.parse(raw); } catch { return ws.close(4002, 'invalid JSON'); }
        if (msg.type !== 'hello') return ws.close(4002, 'expected hello');
        const result = await validateHello({ clawId: msg.clawId, bootstrapKey: msg.bootstrapKey });
        if (result.error) return ws.close(4003, result.error);
        authedId = result.clawId;
        logger.info({ clawId: authedId }, '[ws] connected');
        send(ws, { type: 'welcome', clawId: authedId });
        return;
      }
      // Mensajes autenticados
      handleMessage(ws, authedId, raw);
    });
  });

  ws.on('close', () => {
    clearInterval(pingTimer);
    if (authedId) logger.info({ clawId: authedId }, '[ws] disconnected');
  });

  ws.on('error', (err) => {
    logger.warn({ clawId: authedId, err: err?.message }, '[ws] socket error');
  });
}

// Montar sobre el servidor HTTP existente
export function attachWebSocket(httpServer) {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname !== WS_PATH) return; // dejar pasar a otros handlers
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', setupSocket);
  return wss;
}
```

## server.js

```js
// En server.js
import { createServer } from 'node:http';
import app from './app.js';
import { attachWebSocket } from './ws/server.js';

const server = createServer(app);
attachWebSocket(server);

server.listen(config.port, () => {
  logger.info({ port: config.port }, 'Server started');
});
```

## Características

- **noServer: true** — no bloquea el resto del HTTP
- **Hello + auth** — primer mensaje debe autenticarse
- **Heartbeat** — ping/pong cada 30s para detectar conexiones muertas
- **Queue serial** — los mensajes se procesan en serie por socket para evitar race conditions

## Recomendación

Usar `ws` con `noServer: true` en lugar de servidores WebSocket separados. El patrón de `hello` + validación inicial permite autenticar sin depender de cookies/tokens HTTP. El heartbeat evita conexiones zombi.
