# Timezone-Safe Date System ("Fecha Lógica")

## El problema

`new Date('2026-07-29T00:00:00.000Z')` no representa "29 de julio". Representa un instante UTC. Al leer `.getDate()` en UTC-6, devuelve **28**. Esto se manifiesta como bugs "aparece un día antes" en cualquier TZ negativa.

Prisma + MySQL agrava el problema: `@db.Date` columnas guardan la fecha que Prisma calcula según la timezone del **proceso**, no del dato.

## La solución: fechas como strings YYYY-MM-DD

Toda fecha lógica se representa como string `YYYY-MM-DD`. Nunca como `Date`. Un string no lo reinterpreta el driver, Prisma, ni el navegador.

### Hoy en la zona del equipo

```js
// backend: businessDay.js
const TZ = process.env.TIMEZONE || 'America/Mexico_City';

export function todayKey(now = new Date(), tz = TZ) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
}
```

`en-CA` da formato ISO (`2026-07-29`) estable en todos los runtimes.

### Aritmética anclada en UTC

```js
export function addDaysKey(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10);
}

export function diffDays(a, b) {
  const toMs = (k) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return (toMs(a) - toMs(b)) / 86400000;
}

export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  return probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d;
}
```

`Date.UTC` no tiene DST, sumar días nunca introduce el salto de ±1h.

### Frontend-backend parity

```js
// app/utils/date.js — idéntica lógica
export function clientTodayKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function addDaysKey(key, n) {
  const idx = dayIndexFromKey(key);
  return new Date((idx + n) * 86400000).toISOString().slice(0, 10);
}
```

Las funciones puras son idénticas en concepto y firma.

### Client today como optimistic default

```js
export function clientTodayKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
```

El cliente calcula "hoy" con su reloj local. Sirve para defaults optimistas. La verdad de qué día es la dice el servidor vía `todayKey()`.

### Formatting sin Date

```js
export function formatDateKey(key) {
  const m = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  return `${Number(m[3])} ${MESES_CORTOS[Number(m[2]) - 1]}`;  // "29 jul"
}

export function formatDateKeyLong(key) {
  const m = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${DIAS_CORTOS[d.getUTCDay()]} ${formatDateKey(key)}`;  // "mie 29 jul"
}
```

Para el día de semana se usa `getUTCDay()` sobre un Date anclado en UTC: aritmética de calendario, no lectura de hora local.

## Reglas de oro

1. **Nunca guardes un Date en BD para una fecha lógica.** Usa `Char(10)` con formato `YYYY-MM-DD`.
2. **Nunca uses `.getDate()`, `.getMonth()`, `.getDay()`** sobre un Date que vino de un string ISO.
3. **Para comparar fechas, usa índices de día enteros** anclados en `Date.UTC`.
4. **Frontend y backend: las mismas funciones puras.** Si la lógica es idéntica, los bugs de timezone no pueden ocultarse en un solo lado.
5. **`today` se recibe siempre como parámetro**, nunca se calcula dentro de la función. Los tests no dependen del día en que se corren.
