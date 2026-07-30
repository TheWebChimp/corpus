# Pure Functions with Injectable Dependencies

## Estrategia 1: Funciones puras sin I/O

La lógica de negocio vive en funciones puras que reciben datos y devuelven resultados. Sin importar DB, sin mocks pesados.

```js
// contact-scoring.service.js
export const WEIGHTS = { budget: 0.30, authority: 0.15, need: 0.25, timeline: 0.30 }
export const TIER_THRESHOLDS = { cold: 40, warm: 70 }

function scoreBudget(c) {
  if (c.budgetMin == null || c.budgetMax == null) return 0
  if (!c.financingType || c.financingType === 'unknown') return 50
  if (c.prequalified === true) return 100
  return 80
}

function scoreAuthority(c) { /* ... */ }
function scoreNeed(c) { /* ... */ }
function scoreTimeline(c) { /* ... */ }

export function computeScore(contact) {
  const raw =
    scoreBudget(contact) * WEIGHTS.budget +
    scoreAuthority(contact) * WEIGHTS.authority +
    scoreNeed(contact) * WEIGHTS.need +
    scoreTimeline(contact) * WEIGHTS.timeline
  const score = Math.round(raw * 100) / 100
  return {
    score,
    tier: score <= TIER_THRESHOLDS.cold ? 'cold'
      : score <= TIER_THRESHOLDS.warm ? 'warm' : 'hot',
  }
}

// commission-calc.js (SirDashboard)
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

### Tests: tabla-driven, sin mocks

```js
describe('computeScore — Budget', () => {
  it('sin budget → 0', () => {
    expect(computeScore({}).score).toBe(0)
  })
  it('rango sin financing → 15', () => {
    expect(computeScore({ budgetMin: 100, budgetMax: 200 }).score).toBe(15)
  })
  it('rango + prequalified → 30', () => {
    expect(computeScore({
      budgetMin: 100, budgetMax: 200,
      financingType: 'infonavit', prequalified: true,
    }).score).toBe(30)
  })
})

describe('calculateCommission', () => {
  const rule = { commissionPct: 0.05, advisorPct: 0.7, referPct: 0.3,
    royaltiesPct: 0.1, agciPct: 0.02, officePct: 0.05, grcPct: 0.03, companyPct: 0.5, taxPct: 0.16 }

  it('sin refer', () => {
    const r = calculateCommission(1000000, rule, false)
    expect(r.grossCommission).toBe(50000)
    expect(r.referComm).toBe(0)
    expect(r.advisorComm).toBe(35000)
  })

  it('con refer', () => {
    const r = calculateCommission(1000000, rule, true)
    expect(r.referComm).toBe(10500)
    expect(r.advisorComm).toBe(24500)
  })
})
```

## Estrategia 2: Dependencias inyectables

Cuando necesitas consultar la DB, pasa la función de búsqueda como parámetro.

```js
// deal-routing.service.js
export async function pickAgentForDeal({ property }, findUserByAsesorId) {
  if (!property?.idAsesorExclusiva) return null
  const user = await findUserByAsesorId(property.idAsesorExclusiva)
  return user?.id ?? null
}

// Producer — conecta la función pura con Prisma en producción
export function makePrismaUserFinder(prisma) {
  return (c21AsesorId) =>
    prisma.user.findUnique({ where: { c21AsesorId }, select: { id: true } })
}
```

### Tests con vi.fn()

```js
it('returns user id when asesor matches', async () => {
  const mockFinder = vi.fn().mockResolvedValue({ id: 'user-1' })
  const result = await pickAgentForDeal(
    { property: { idAsesorExclusiva: 'asesor-1' } },
    mockFinder,
  )
  expect(result).toBe('user-1')
  expect(mockFinder).toHaveBeenCalledWith('asesor-1')
})

it('returns null when no asesor assigned', async () => {
  const mockFinder = vi.fn()
  const result = await pickAgentForDeal({ property: {} }, mockFinder)
  expect(result).toBeNull()
  expect(mockFinder).not.toHaveBeenCalled()
})
```

## Por qué funciona

- **Funciones puras**: cero setup, cero DB, cero mocks — solo inputs → output esperado
- **Pesos exportados**: `WEIGHTS` y `TIER_THRESHOLDS` se pueden sobreescribir en tests para probar bordes de tier
- **Inyección**: la lógica de negocio se prueba sin Prisma; `makePrismaUserFinder` es trivial (1 línea) y no necesita test propio
- **Sin mocking framework complejo**: `vi.fn()` es suficiente

## Cuándo usarlo

- Lógica de scoring, cálculos, reglas de negocio que transforman datos sin efecto secundario
- Funciones que llaman a la DB pero pueden parametrizar el accesso a datos
- Siempre que quieras tests rápidos (< 5ms) sin base de datos ni schema Prisma
