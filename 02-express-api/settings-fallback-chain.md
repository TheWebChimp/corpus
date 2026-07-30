# Settings Fallback Chain (Tenant-level Overrides)

## Patrón

Dos niveles de fallback para valores configurables: (1) DB-level con lookup del más específico al global, (2) env-level con defaults insertados cuando el valor row-level es null.

## Nivel 1: DB-level — office-specific → global

```js
async function findRule(transactionType, officeId) {
  // 1. Try office-specific rule
  const rule = await prisma.commissionRule.findFirst({
    where: { transactionType, officeId },
  })
  if (rule) return rule
  // 2. Fallback to global rule for that transaction type
  return prisma.commissionRule.findFirst({
    where: { transactionType, officeId: null },
  })
}

async function recalculateCommissions(deal) {
  const rule = await findRule(deal.transactionType, deal.officeId)
  if (!rule) throw new Error(`No commission rule found for ${deal.transactionType}`)
  // ... calculate and persist
}
```

## Nivel 2: env-level — DEFAULT_* cuando el campo es null

```js
const DEFAULTS = {
  gaPropertyId: process.env.DEFAULT_GA_PROPERTY_ID || null,
  googleAdsAccountId: process.env.DEFAULT_GOOGLE_ADS_ACCOUNT_ID || null,
  metaAdAccountId: process.env.DEFAULT_META_AD_ACCOUNT_ID || null,
}
for (const [field, value] of Object.entries(DEFAULTS)) {
  if (!value) continue
  await prisma.conversation.updateMany({
    where: { [field]: null },
    data: { [field]: value },
  })
}
```

## Combinación: multi-tenant overrides

```
Env DEFAULT_*       → Tenant-level null? → Usa default global
Office-specific row → Tenant-level set?   → Usa valor del tenant
```

## Cuándo usarlo

- Reglas de negocio con jerarquía (global → tenant → office → user)
- Backfill de defaults ambientaless cuando se crean tenants nuevos
- Configuración sensible que debe tener valor predecible incluso sin registro en DB
