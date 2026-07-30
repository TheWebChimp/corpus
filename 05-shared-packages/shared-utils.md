# Constantes, validators y utilidades

## Constants

Archivos planos que exportan mapas de constantes y listas derivadas:

```js
// constants/roles.js
export const ROLES = {
  ADMIN: 'ADMIN',
  USER: 'USER',
}
export const ROLE_LIST = Object.values(ROLES)
```

```js
// constants/deal-status.js
export const DEAL_STATUS = {
  DRAFT: 'DRAFT',
  PROSPECT: 'PROSPECT',
  NEGOTIATION: 'NEGOTIATION',
  CLOSED: 'CLOSED',
}
export const DEAL_STATUS_LIST = Object.values(DEAL_STATUS)
export const DEAL_STATUS_TRANSITIONS = {
  DRAFT: ['PROSPECT'],
  PROSPECT: ['NEGOTIATION'],
  NEGOTIATION: ['PROSPECT', 'CLOSED'],
  CLOSED: [],
}
```

```js
// constants/finance.js
export const ROYALTY_PCT = 0.11
export const ADVISOR_PCT = 0.65
export const TAX_PCT = 0.16
export const DEFAULT_LISTING_SIDE_PCT = 0.5
```

```js
// constants/labels.js — Mapas de código → etiqueta en español
export const TRANSACTION_TYPE_LABELS = {
  BUY: 'Compra',
  SELL: 'Venta',
  RENT: 'Renta',
}

export function label(map, value) {
  return map[value] || value || '—'
}
```

## Validators

Esquemas Zod que se usan tanto en API (validación de input) como en Web (validación de formularios):

```js
// validators/user.js
import { z } from 'zod'
import { ROLE_LIST } from '../constants/roles.js'

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
  role: z.enum(ROLE_LIST),
})

export const updateUserSchema = createUserSchema.partial()
  .omit({ password: true })
  .extend({ password: z.string().min(8).optional() })
```

Para formularios largos se separa en `create`, `update` y `draft`:

```js
// validators/deal.js
export const createDealSchema = baseSchema.refine(
  (data) => (data.advisors?.length ?? 0) >= 1,
  { message: 'At least one advisor is required' }
)

export const updateDealSchema = baseSchema.partial().refine(...)

export const draftDealSchema = z.preprocess(cleanEmpty, looseSchema)
```

El draft schema acepta cualquier campo parcial y limpia `''` / `null` → `undefined` para no fallar en validación mientras el usuario completa el formulario.

## Utils

Funciones puras sin efectos secundarios ni dependencias de infraestructura:

```js
// utils/commission-calc.js
export function calculateCommission(price, rule, hasRefer) {
  const gross = price * rule.commissionPct
  const referComm = hasRefer ? gross * rule.advisorPct * rule.referPct : 0
  const advisorComm = gross * rule.advisorPct - referComm
  return {
    grossCommission: gross,
    royalties: gross * rule.royaltiesPct,
    agci: gross * rule.agciPct,
    advisorComm,
    officeComm: gross * rule.officePct,
    grcComm: gross * rule.grcPct,
    companyComm: gross * rule.companyPct,
    tax: gross * rule.taxPct,
    referComm,
  }
}
```

SirDashboard tiene tests unitarios para `commission-calc.js` (Vitest):

```js
// utils/commission-calc.test.js
import { describe, it, expect } from 'vitest'
import { calculateCommission } from './commission-calc.js'
```

## Re-export desde index.js

```js
export * from './constants/roles.js'
export * from './constants/deal-status.js'
export * from './validators/user.js'
export * from './validators/deal.js'
export * from './utils/commission-calc.js'
```
