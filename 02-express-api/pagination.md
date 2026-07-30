# Pagination

## Patrón Scarlett: parsePagination + paginatedResponse

```js
function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { skip: (page - 1) * limit, take: limit };
}

function paginatedResponse(data, total, query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export { parsePagination, paginatedResponse };
```

Uso en un handler:

```js
import { parsePagination, paginatedResponse } from '../utils/pagination.js';

async function listUsers(req, res) {
  const { skip, take } = parsePagination(req.query);
  const [data, total] = await Promise.all([
    prisma.user.findMany({ skip, take }),
    prisma.user.count(),
  ]);
  res.json(paginatedResponse(data, total, req.query));
}
```

## Parámetros

- **page**: default 1, mínimo 1
- **limit**: default 20, mínimo 1, máximo 100
- **Response**: `{ data, pagination: { page, limit, total, totalPages } }`

## Recomendación

Centralizar `parsePagination` + `paginatedResponse` en un solo archivo utils. El límite máximo de 100 previene abusos. Usar `Promise.all` con `findMany` + `count` para queries en paralelo.
