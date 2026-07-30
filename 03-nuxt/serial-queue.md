# Promise-Chain Serial Queue

## Cuándo usarla

Cuando necesitas ejecutar tareas asíncronas **una a la vez** sin dependencias externas. En lugar de BullMQ / Redis / RabbitMQ, usas una cadena de Promises en memoria.

Casos reales:
- Cola de generación de código (un proceso de IA a la vez para no saturar CPU ni rate-limit).
- Procesamiento secuencial de webhooks.
- Operaciones de archivo que compiten por el mismo recurso (worktrees de git).

## Implementación

```js
// queue.js — 19 líneas, cero dependencias
export function createQueue() {
  let chain = Promise.resolve();
  let size = 0;

  function enqueue(fn) {
    size++;
    const p = chain.then(() => fn()).finally(() => { size--; });
    // no dejar que un error rompa la cadena de la cola
    chain = p.catch(() => {});
    return p;
  }

  return {
    enqueue,
    get size() { return size; },
  };
}
```

## Cómo funciona

1. `chain` empieza como una Promise resuelta.
2. Cada `enqueue(fn)` encadena `.then(() => fn())` — la fn no se ejecuta hasta que la anterior termine.
3. `.finally(() => size--)` decrementa el contador cuando la tarea termina (éxito o error).
4. `chain = p.catch(() => {})` atrapa errores para que **no corten la cadena**. Sin esto, una tarea que rechaza impediría que las siguientes se ejecuten.
5. `return p` devuelve la Promise de la tarea individual para que el caller pueda await el resultado o manejar su error específico.

## Uso

```js
const queue = createQueue();

// El caller recibe la promise de su tarea individual
const result = await queue.enqueue(async () => {
  const code = await generateCode(prompt);
  await applyPatch(code);
  return code;
});
// Si esta tarea falla, el error se propaga acá pero la cola sigue

queue.size  // cuantas tareas están pendientes
```

## Limitaciones

- **Sin persistencia**: si el proceso muere, la cola se pierde.
- **Sin prioridad**: FIFO estricto. Para prioridades, usa múltiples queues o BullMQ.
- **Sin timeouts**: la tarea puede colgarse para siempre. Agregar un timeout con `Promise.race` si es necesario.

## Comparación con BullMQ

| Aspecto | Promise-chain Queue | BullMQ |
|---------|-------------------|--------|
| Dependencias | 0 | Redis |
| Persistencia | No | Sí (Redis) |
| Prioridades | No | Sí |
| Concurrencia | 1 tarea | N workers |
| Schedule futuro | No | Sí (delayed jobs) |
| Observabilidad | size getter | UI, eventos, metrics |
| Setup | 19 líneas | Redis + worker + conexión |

Usar promise-chain cuando la cola es small, en-proceso, y efímera. Migrar a BullMQ cuando necesites persistencia, workers separados, o scheduling.
