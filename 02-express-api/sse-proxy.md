# Backend SSE Proxy

Proxy genérico que abre un stream SSE upstream, parsea eventos y los reenvía idénticos al response de Express. Manejo de abort (client disconnect), timeout (3 min), y callback `onFinal` para persistencia post-stream.

```js
import { resolveUrl } from '../services/chimpclaw.service.js'

const TIMEOUT_MS = 180_000

export async function proxyAgentStream({
  req, res, target, text, sessionKey, asPeer, systemNote, images, onFinal,
}) {
  const apiKey = process.env.CHIMPCLAW_AGENT_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'chimpclaw_not_configured', reason: 'CHIMPCLAW_AGENT_API_KEY missing' })
  }
  let resolved
  try {
    resolved = resolveUrl(target)
  } catch (err) {
    return res.status(500).json({ error: 'chimpclaw_not_configured', reason: err.message })
  }
  const streamUrl = resolved.url.replace(/\/agent\/query(?:\/stream)?$/, '/agent/query/stream')

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders?.()

  const send = (event, data) => {
    res.write(`event: ${event}\n`)
    res.write(`data: ${JSON.stringify(data)}\n\n`)
    res.flush?.()
  }

  let aborted = false
  req.on('close', () => { aborted = true })

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const r = await fetch(streamUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
        'X-Agent-From': resolved.agentFrom,
        'Accept': 'text/event-stream',
      },
      body: JSON.stringify({ text, sessionKey, asPeer, ...(systemNote ? { systemNote } : {}), ...(images?.length ? { images } : {}) }),
      signal: controller.signal,
    })
    if (!r.ok || !r.body) {
      clearTimeout(timeoutId)
      const errBody = await r.text().catch(() => '')
      send('error', { error: 'chimpclaw_error', status: r.status, body: errBody.slice(0, 500) })
      res.end()
      return
    }
    const reader = r.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let finalPayload = null
    while (!aborted) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let idx
      while ((idx = buffer.indexOf('\n\n')) !== -1) {
        const rawEvent = buffer.slice(0, idx)
        buffer = buffer.slice(idx + 2)
        let eventName = 'message'
        const dataLines = []
        for (const line of rawEvent.split('\n')) {
          if (line.startsWith('event: ')) eventName = line.slice(7).trim()
          else if (line.startsWith('data: ')) dataLines.push(line.slice(6))
        }
        if (dataLines.length === 0) continue
        let payload
        try { payload = JSON.parse(dataLines.join('\n')) } catch { continue }
        send(eventName, payload)
        if (eventName === 'final') finalPayload = payload
        if (eventName === 'error') finalPayload = null
      }
    }
    clearTimeout(timeoutId)
    if (aborted) { res.end(); return }
    if (finalPayload && typeof onFinal === 'function') {
      try { await onFinal(finalPayload) } catch (e) {
        console.error('[proxyAgentStream] onFinal failed:', e?.message ?? e)
      }
    }
    res.end()
  } catch (err) {
    clearTimeout(timeoutId)
    if (!res.headersSent) {
      return res.status(502).json({ error: 'chimpclaw_unreachable', message: err.message })
    }
    send('error', { error: 'chimpclaw_unreachable', message: err.message })
    res.end()
  }
}
```

## Aspectos clave

- **0 dependencias** — solo `fetch` nativo + Web Streams API
- **Abort handling** — `req.on('close')` flag `aborted`, corta el upstream `fetch` solo vía `AbortController` (timeout)
- **SSE parsing manual** — buffer, split por `\n\n`, parseo de `event:` / `data:` líneas
- **`onFinal` callback** — se ejecuta post-stream para persistir resultado sin bloquear el SSE
- **502 on upstream unreachable** — si el upstream falla antes de headers sent, response JSON; si ya arrancó el stream, envía evento `error`

## Cuándo usarlo

- Proxy de streaming desde un servicio de agentes/LLM hacia el frontend vía Express
- Necesitás transformar o enriquecer eventos antes de reenviarlos
- Querés un callback post-stream (ej. guardar resultado final en DB) sin que el cliente espere
- El upstream no es confiable y necesitás timeout + abort handling
