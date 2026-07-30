# Dual-Schema Validation para Drafts (strict + loose)

## Patrón: Tres esquemas por entidad

| Esquema | Uso | Comportamiento |
|---------|-----|----------------|
| `createDealSchema` | POST endpoints | Valida todo. Campos requeridos con `.min()`, `.email()`, `.positive()` |
| `updateDealSchema` | PATCH endpoints | `dealBaseSchema.partial()` — campos opcionales, pero si vienen se validan con reglas strict |
| `draftDealSchema` | Drafts / autoguardado | Todo opcional, `.passthrough()`, sin constraints de formato |

```js
import { z } from 'zod'

// STRICT: validación completa para creación
const dealBaseSchema = z.object({
  transactionType: z.enum(TRANSACTION_TYPE_LIST),
  exclusivity: z.enum(['EXCLUSIVE', 'OPEN']),
  closingMonth: z.string().datetime(),
  location: z.string().nullable().optional(),
  propertyType: z.string().nullable().optional(),
  price: z.number().positive().nullable().optional(),
  commissionPct: z.number().min(0).max(1).nullable().optional(),
  incomeType: z.enum(INCOME_TYPE_LIST),
  sides: z.enum(['LISTING', 'BUYER', 'BOTH']),
  hasRefer: z.boolean().default(false),
  advisors: z.array(z.object({
    advisorDashId: z.string().nullable().optional(),
    name: z.string().min(1),
    email: z.union([z.string().email(), z.literal(''), z.null()]).optional(),
    side: z.enum(['LISTING', 'BUYER']),
  })).default([]),
  officeId: z.string().min(1),
})

export const createDealSchema = dealBaseSchema.refine(
  (data) => (data.advisors?.length ?? 0) >= 1,
  { message: 'At least one advisor is required' }
)

export const updateDealSchema = dealBaseSchema.partial().refine(...)

// LOOSE: acepta cualquier campo, sin constraints
const looseString = z.string().optional()
const looseNumber = z.number().optional()

const looseDealSchema = z.object({
  transactionType: z.enum(TRANSACTION_TYPE_LIST).optional(),
  exclusivity: z.enum(['EXCLUSIVE', 'OPEN']).optional(),
  closingMonth: z.string().optional(),
  location: looseString,
  propertyType: looseString,
  price: looseNumber,
  commissionPct: looseNumber,
  incomeType: z.enum(INCOME_TYPE_LIST).optional(),
  sides: z.enum(['LISTING', 'BUYER', 'BOTH']).optional(),
  hasRefer: z.boolean().optional(),
  advisors: z.array(z.object({
    advisorDashId: looseString,
    name: looseString,
    email: looseString,
    side: z.enum(['LISTING', 'BUYER']).optional(),
  }).passthrough()).optional(),
  officeId: looseString,
}).passthrough()

export const draftDealSchema = z.preprocess(
  (input) => {
    if (typeof input !== 'object' || input === null) return input
    const cleaned = {}
    for (const [k, v] of Object.entries(input)) {
      if (v === '' || v === null) cleaned[k] = undefined
      else if (Array.isArray(v)) {
        cleaned[k] = v.map((item) => {
          if (typeof item !== 'object' || item === null) return item
          const inner = {}
          for (const [ik, iv] of Object.entries(item)) {
            inner[ik] = iv === '' || iv === null ? undefined : iv
          }
          return inner
        })
      } else {
        cleaned[k] = v
      }
    }
    return cleaned
  },
  looseDealSchema,
)
```

## Detalles clave

- **`z.preprocess`** convierte `''` y `null` → `undefined` antes de que Zod valide, permitiendo que los `.optional()` funcionen correctamente
- **`.passthrough()`** en el schema loose y en los advisors permite campos desconocidos sin error (esencial para drafts que guardan todo el form state)
- **Loose variants** usan `z.string().optional()` en lugar de `.min()`, `.email()`, `.positive()` — no rechazan datos incompletos
- El schema strict se reusa para update vía `.partial()`, evitando duplicar definiciones

## Uso en ruta

```js
// POST /deals — validación strict
router.post('/deals', validate(createDealSchema), createHandler)

// PATCH /deals/:id — partial pero strict sobre lo que llega
router.patch('/deals/:id', validate(updateDealSchema), updateHandler)

// PUT /deals/:id/draft — acepta cualquier cosa
router.put('/deals/:id/draft', validate(draftDealSchema), saveDraftHandler)
```

## Cuándo usarlo

- Drafts con autoguardado donde el usuario completa el formulario gradualmente
- Cuando CREATE y UPDATE deben validar fuerte pero el borrador debe aceptar datos incompletos
- Para evitar duplicar definiciones: el schema strict es la fuente de verdad, el loose se declara aparte con reglas minimalistas
