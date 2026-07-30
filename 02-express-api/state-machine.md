# State Machine: Table-Driven Pure State Machine

## Patrón

Una state machine pura (sin side effects) que dado `{ prevState, signal, ... }` devuelve `{ nextState, actions[] }`. El caller ejecuta las acciones.

```js
const HANDLERS = {
  [STATES.HEALTHY]: {
    tick_received: ({ snapshot }) =>
      isSnapshotHealthy(snapshot)
        ? { nextState: STATES.HEALTHY, actions: [] }
        : { nextState: STATES.DEGRADED, actions: [] },
    tick_missed: () => ({ nextState: STATES.DOWN, actions: [] }),
    crash_reported: () => ({ nextState: STATES.DOWN, actions: [] }),
    channel_lost: ({ waPairingExpected }) =>
      waPairingExpected === false
        ? noop(STATES.HEALTHY)
        : { nextState: STATES.CHANNEL_BROKEN, actions: [{ type: 'notify', kind: 'channel-broken' }] },
    drain_requested: () => ({ nextState: STATES.DRAINING, actions: [{ type: 'send-drain', gracePeriodMs: 90000 }] }),
  },
  [STATES.DOWN]: {
    restart_requested: ({ budget }) => resolveRestart(budget),
    tick_received: ({ snapshot }) =>
      isSnapshotHealthy(snapshot)
        ? { nextState: STATES.HEALTHY, actions: [] }
        : { nextState: STATES.DEGRADED, actions: [] },
  },
  [STATES.STUCK]: {
    restart_requested: ({ budget }) => resolveRestart(budget),
  },
};

export function transition({ prevState, signal, snapshot, budget, waPairingExpected = true }) {
  if (signal?.type === 'boot_ok') return resolveBootOk(signal, waPairingExpected);
  const handler = HANDLERS[prevState]?.[signal?.type];
  if (!handler) return noop(prevState);
  return handler({ signal, snapshot, budget, waPairingExpected });
}
```

## Características clave

- **Side-effect free:** `transition()` nunca escribe DB, envía HTTP, ni muta nada. Devuelve `actions[]` que el caller ejecuta.
- **`boot_ok` bypass:** Ciertas señales (como `boot_ok`) bypassan la tabla para converger desde cualquier estado (útil en restarts rápidos donde no hubo `tick_missed`).
- **Guard conditions:** `isSnapshotHealthy()`, `isChannelLinked()`, `waPairingExpected` modifican la transición según contexto.
- **Noop default:** Transiciones no definidas devuelven `{ nextState: prevState, actions: [] }`.

## Budget-aware restart limiting

```js
function resolveRestart(budget) {
  const inWindow = budget?.restartsInWindow ?? 0;
  const max = budget?.maxRestartsInWindow ?? 3;
  if (inWindow >= max) {
    return { nextState: STATES.STUCK, actions: [{ type: 'notify', kind: 'stuck' }] };
  }
  return { nextState: STATES.RESTARTING, actions: [{ type: 'request-restart' }] };
}
```

## Cuándo usarlo

| Situación | Recomendación |
|-----------|---------------|
| 3-9 estados con transiciones condicionales | State machine pura |
| 2 estados (on/off, active/inactive) | Booleano simple |
| Estados con side effects en la transición | State machine + dispatcher |
| Muchas transiciones condicionales (guard + budget + recovey) | State machine pura |

Usar state machine pura cuando la lógica de estado tiene múltiples condiciones (health checks, budgets, auto-recovery). Si solo necesitas un flag booleano, no la uses.
