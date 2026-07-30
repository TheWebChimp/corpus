# Country-Aware Labels + Label Registry

## Patrón: Label maps planos + resolver genérico

Los labels se definen como objetos planos exportados desde un archivo compartido (`@repo/constants/labels.js`), consumibles desde frontend y backend.

```js
// packages/shared/constants/labels.js
export const LISTING_TYPE_LABELS = {
  ForSale: 'En Venta',
  ForRent: 'En Renta',
  ForSaleOrRent: 'Venta o Renta',
  Sold: 'Vendido',
  Rented: 'Rentado',
}

export const PROPERTY_TYPE_LABELS = {
  'Single Family Detached': 'Casa',
  Condominium: 'Condominio',
  Apartment: 'Departamento',
  'Residential Lot': 'Terreno Residencial',
  Land: 'Terreno',
  Farm: 'Finca',
  Villa: 'Villa',
}

export const COUNTRY_LABELS = {
  MX: 'México',
  CR: 'Costa Rica',
}

export const ADDRESS_LABELS = {
  MX: { state: 'Estado', municipality: 'Municipio', colonia: 'Colonia' },
  CR: { state: 'Provincia', municipality: 'Cantón', colonia: 'Distrito' },
}

export const DEAL_STATUS_LABELS = {
  DRAFT: 'Borrador',
  PROSPECT: 'Prospecto',
  NEGOTIATION: 'Negociacion',
  CLOSED: 'Cerrado',
}

// Resolver genérico — un helper para todo
export function label(map, value) {
  return map[value] || value || '—'
}
```

## Uso en frontend

```vue
<script setup>
import { LISTING_TYPE_LABELS, PROPERTY_TYPE_LABELS, ADDRESS_LABELS, label } from '@repo/constants/labels'
const props = defineProps({ property: Object, country: String })
</script>

<template>
  <div>
    <span>{{ label(LISTING_TYPE_LABELS, property.listingType) }}</span>
    <span>{{ label(PROPERTY_TYPE_LABELS, property.propertyType) }}</span>
    <span>{{ ADDRESS_LABELS[country]?.state }}: {{ property.state }}</span>
    <span>{{ ADDRESS_LABELS[country]?.municipality }}: {{ property.municipality }}</span>
  </div>
</template>
```

## Uso en backend (toLocaleString)

```js
import { DEAL_STATUS_LABELS, label } from '@repo/constants/labels'

// Para respuestas de API que incluyen texto amigable
res.json(deal.map(d => ({
  ...d,
  statusLabel: label(DEAL_STATUS_LABELS, d.status),
})))
```

## Country awareness

`ADDRESS_LABELS` es un mapa de doble nivel: país → campo → label. Cada país tiene sus propias divisiones administrativas. México usa Estado/Municipio/Colonia; Costa Rica usa Provincia/Cantón/Distrito.

```js
function addressLabel(country, field) {
  return ADDRESS_LABELS[country]?.[field] || field
}
```

## Beneficios

- **Un solo archivo fuente de verdad** para labels — frontend y backend lo importan
- **Sin i18n library**: objetos planos + un helper `label(map, value)`
- **Fallback explícito**: `label(map, value)` devuelve el valor raw si no hay traducción, o `—` si es null/undefined
- **Country-aware**: los labels administrativos cambian por país sin lógica de conditional en el componente
- **Typeable**: los maps se pueden tipar fácilmente con `Record<string, string>`

## Cuándo usarlo

- Catálogos de traducción pequeños (< 50 entries por dominio)
- Labels que dependen del país (direcciones, moneda, unidades de medida)
- Cuando quieres evitar una dependencia pesada como `vue-i18n` para pocas traducciones
- Proyectos multi-país donde las divisiones administrativas cambian por región
