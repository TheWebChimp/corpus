# M2M Auth (service-key y bot identity)

Dos capas de autenticación machine-to-machine. `requireServiceKey` valida un shared secret global. `requireBotFranquicia` agrega identidad de bot + scope de tenant contra una whitelist en env.

## requireServiceKey

```js
export function requireServiceKey(req, res, next) {
  const expected = process.env.CENTURION_SERVICE_KEY;
  if(!expected) {
    return res.status(500).json({ error: 'service_key_not_configured' });
  }
  const got = req.headers['x-service-key'];
  if(got !== expected) {
    return res.status(401).json({ error: 'invalid_service_key' });
  }
  next();
}
```

## requireBotFranquicia

```js
function parseWhitelist(raw) {
  const map = new Map()
  if (!raw) return map
  for (const entry of raw.split(',').map(s => s.trim()).filter(Boolean)) {
    const [ slug, fid ] = entry.split(':').map(s => s.trim())
    if (!slug || !fid) continue
    const prev = map.get(slug)
    if (fid === '*' || prev === '*') {
      map.set(slug, '*')
    } else {
      const set = prev ?? new Set()
      set.add(Number(fid))
      map.set(slug, set)
    }
  }
  return map
}

let cachedRaw = null
let cachedMap = null
function getWhitelist() {
  const raw = process.env.BOT_FRANQUICIA_WHITELIST ?? ''
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedMap = parseWhitelist(raw)
  }
  return cachedMap
}

export function validateBotScope(req) {
  const slug = req.headers['x-bot-slug']
  const fidRaw = req.headers['x-bot-franquicia-id']
  if (!slug) return { ok: false, error: { status: 400, body: { error: 'bot_slug_requerido' } } }
  if (!fidRaw) return { ok: false, error: { status: 400, body: { error: 'bot_franquicia_requerida' } } }
  const fid = Number(fidRaw)
  if (!Number.isInteger(fid) || fid <= 0) {
    return { ok: false, error: { status: 400, body: { error: 'bot_franquicia_invalida' } } }
  }
  const allowed = getWhitelist().get(slug)
  if (!allowed) return { ok: false, error: { status: 403, body: { error: 'bot_no_autorizado' } } }
  if (allowed !== '*' && !allowed.has(fid)) {
    return { ok: false, error: { status: 403, body: { error: 'bot_franquicia_no_autorizada' } } }
  }
  return { ok: true, slug, franquiciaId: fid }
}

export function requireBotFranquicia(req, res, next) {
  const r = validateBotScope(req)
  if (!r.ok) return res.status(r.error.status).json(r.error.body)
  req.botSlug = r.slug
  req.botFranquiciaId = r.franquiciaId
  next()
}
```

## Env whitelist format

```
BOT_FRANQUICIA_WHITELIST=webhook-fakturacion:5,scraper-prod:1,scraper-prod:2,super-bot:*
```

- `slug:franquiciaId` — bot específico accede a franquicia específica
- `slug:*` — bot accede a todas las franquicias
- `validateBotScope()` exportable como función (no middleware) para usar inline en handlers

## Cuándo usarlo

- Webhooks de servicios externos que necesitan operar como un bot con identidad fija
- Agentes automatizados (scrapers, importers, sync jobs) que actúan dentro de una franquicia específica
- Combinar con `requireServiceKey` como primera capa (M2M global) y `requireBotFranquicia` como segunda (identidad + tenant scope)
- Cuando necesitás `validateBotScope()` como función en lugar de middleware (ej. dentro de un service)
