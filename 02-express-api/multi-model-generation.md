# Abstracción Multi-Modelo para Generación (IA)

## Patrón

Data-driven format registry + multi-client image generation con lazy SDK init. El formato (`ig-post`, `ig-story`, etc.) define tanto el label de negocio como las dimensiones específicas de cada modelo.

## Registry de formatos

```js
export const ART_FORMATS = {
  'ig-post':       { width: 1080, height: 1080, openaiSize: '1024x1024', geminiAspectRatio: '1:1', label: 'Instagram Post' },
  'ig-story':      { width: 1080, height: 1920, openaiSize: '1024x1536', geminiAspectRatio: '9:16', label: 'Instagram Story' },
  'fb-post':       { width: 1200, height: 630,  openaiSize: '1536x1024', geminiAspectRatio: '16:9', label: 'Facebook Post' },
  'linkedin-post': { width: 1200, height: 627,  openaiSize: '1536x1024', geminiAspectRatio: '16:9', label: 'LinkedIn Post' },
  'x-post':        { width: 1600, height: 900,  openaiSize: '1536x1024', geminiAspectRatio: '16:9', label: 'X (Twitter) Post' },
}

export const IMAGE_MODELS = {
  'gpt-image-2': { label: 'OpenAI gpt-image-2', estimatedTime: '60-90s' },
  'nano-banana': { label: 'Gemini Nano Banana', estimatedTime: '~10s' },
}
```

## Multi-client generation con lazy init

```js
import OpenAI from 'openai'
import { GoogleGenAI } from '@google/genai'

let openaiClient = null
function getOpenAI() {
  if (openaiClient) return openaiClient
  const key = process.env.OPENAI_API_KEY
  if (!key) throw new Error('OPENAI_API_KEY no está configurado')
  openaiClient = new OpenAI({ apiKey: key })
  return openaiClient
}

let geminiClient = null
function getGemini() {
  if (geminiClient) return geminiClient
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY no está configurado')
  geminiClient = new GoogleGenAI({ apiKey: key })
  return geminiClient
}

export async function generateImage({ model, prompt, dim, inputImage, referenceImages = [] }) {
  const allImages = []
  if (inputImage) allImages.push(inputImage)
  if (referenceImages.length) allImages.push(...referenceImages)

  if (model === 'nano-banana') {
    const gemini = getGemini()
    const parts = [{ text: prompt }]
    for (const img of allImages) {
      parts.push({ inlineData: { mimeType: img.mime, data: img.buffer.toString('base64') } })
    }
    const contents = allImages.length ? parts : prompt
    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents,
      config: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: dim.geminiAspectRatio } },
    })
    const respParts = response.candidates?.[0]?.content?.parts ?? []
    const imagePart = respParts.find((p) => p.inlineData)
    if (!imagePart) throw new Error('gemini_no_image_data')
    return { buffer: Buffer.from(imagePart.inlineData.data, 'base64'), mime: imagePart.inlineData.mimeType || 'image/png' }
  }

  // default: gpt-image-2
  const openai = getOpenAI()
  const result = allImages.length
    ? await openai.images.edit({
        model: 'gpt-image-2', prompt, size: dim.openaiSize, quality: 'high', n: 1,
        image: await Promise.all(allImages.map((img, i) =>
          (await import('openai/uploads')).toFile(img.buffer, `input-${i}.png`, { type: img.mime })
        )),
      })
    : await openai.images.generate({
        model: 'gpt-image-2', prompt, size: dim.openaiSize, quality: 'high', n: 1,
      })
  const b64 = result.data?.[0]?.b64_json
  if (!b64) throw new Error('openai_no_image_data')
  return { buffer: Buffer.from(b64, 'base64'), mime: 'image/png' }
}
```

## Cuándo usarlo

- Múltiples proveedores de IA con dimensiones de imagen distintas por formato
- Cuando el frontend necesita un enum (`IMAGE_MODELS`) para dropdown y el backend resuelve el SDK
- Formatos de imagen que crecen sin modificar la lógica de generación — solo agregar entrada en `ART_FORMATS`
