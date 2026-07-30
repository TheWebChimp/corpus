# Event Emitter

## Patrón Scarlett: EventEmitter wrapper con safeEmit

Scarlett envuelve el `EventEmitter` de Node.js con un patrón de logging y fail-open.

```js
import { EventEmitter } from 'node:events';
import logger from '../utils/logger.js';

const emitter = new EventEmitter();

emitter.on('error', (err) => {
  logger.error({ err }, 'Event emitter error');
});

function emit(event, data) {
  logger.info({ event, entityId: data?.id }, `Event: ${event}`);
  emitter.emit(event, data);
}

// Fail-open: un listener roto NUNCA debe romper el flujo principal
function safeEmit(event, data) {
  try {
    emit(event, data);
  } catch (err) {
    logger.warn({ err: err?.message, event }, `safeEmit failed (non-fatal): ${event}`);
  }
}

export { emitter, emit, safeEmit };
```

## Uso

```js
// Disparar evento
import { emit } from '../events/emitter.js';
emit('user.created', { id: userId, email });

// Escuchar evento
import { emitter } from '../events/emitter.js';
emitter.on('user.created', async (data) => {
  await sendWelcomeEmail(data.email);
});
```

## Recomendación

Usar `safeEmit` cuando el evento se dispara dentro del flujo principal de una request — un error en un listener nunca debe causar un 500. Usar `emit` directo cuando el evento es parte del flujo crítico y debe fallar si algo sale mal. Preferir `EventEmitter` nativo sobre dependencias externas a menos que se necesiten features avanzadas (colas, persistencia, etc.).
