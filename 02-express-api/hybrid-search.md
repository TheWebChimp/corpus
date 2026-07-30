# Hybrid Search: Fulltext + LIKE

## Patrón

Combina MySQL `MATCH...AGAINST IN BOOLEAN MODE` con `LIKE '%...%'` fallback. Fulltext da resultados rankeados por relevancia; LIKE captura términos cortos (<3 chars) y substrings que InnoDB fulltext ignora.

## Query tokenization + boolean query

```js
function tokenize(q) {
  if (!q || typeof q !== 'string') return [];
  return q.trim().split(/\s+/).filter((t) => t.length >= 2).slice(0, 8);
}

function buildBooleanQuery(tokens) {
  const safe = tokens.map((t) => t.replace(/[+\-<>~*"()]/g, '')).filter(Boolean);
  if (safe.length === 0) return '';
  return safe.map((t) => `+${t}*`).join(' ');
}
```

Cada token es prefijo obligatorio (`+término*`). Máximo 8 tokens.

## Fulltext queries

```js
async function ftProjects(boolQ, limit) {
  return prisma.$queryRawUnsafe(
    `SELECT id, name, description, status, updated_at,
      MATCH(name, description) AGAINST (? IN BOOLEAN MODE) AS score
    FROM projects
    WHERE deleted_at IS NULL
      AND MATCH(name, description) AGAINST (? IN BOOLEAN MODE)
    ORDER BY score DESC
    LIMIT ${Number(limit)}`,
    boolQ, boolQ,
  );
}
```

## LIKE fallback + merge

```js
async function likeFallback(q, limit) {
  const pattern = `%${sanitizeLikeParam(q)}%`;
  // Siempre corre: captura tokens cortos que fulltext ignora
  const [projects, tasks] = await Promise.all([
    prisma.$queryRawUnsafe(`SELECT ... FROM projects WHERE ... name LIKE ? ESCAPE '\\\\'`, pattern),
    prisma.$queryRawUnsafe(`SELECT ... FROM tasks WHERE ... title LIKE ? ESCAPE '\\\\'`, pattern),
  ]);
  return {
    projects: projects.map((p) => ({ ...p, score: 1.0 })),
    tasks: tasks.map((t) => ({ ...t, score: 1.0 })),
    comments: [],
  };
}

function mergeById(primary, extra) {
  const seen = new Set(primary.map((r) => r.id));
  return [...primary, ...extra.filter((r) => !seen.has(r.id))];
}
```

## Ranking con recency + status penalty

```js
function recencyBoost(updatedAt, now = new Date()) {
  if (!updatedAt) return 0;
  const daysAgo = (now - new Date(updatedAt)) / (1000 * 60 * 60 * 24);
  if (daysAgo <= 0) return 2.0;
  if (daysAgo >= 365) return 0;
  return 2.0 * (1 - daysAgo / 365);
}

function statusPenalty(status) {
  return status === 'DONE' || status === 'CANCELLED' ? 1.5 : 0;
}

// En rankTasks():
score: Number(r.score) + recencyBoost(r.updated_at) - statusPenalty(r.status),
```

## Snippet generation

```js
function buildSnippet(text, tokens, maxLen = 120) {
  if (!text) return null;
  const half = Math.floor(maxLen / 2);
  const lower = text.toLowerCase();
  let hitAt = -1;
  for (const t of tokens) {
    const idx = lower.indexOf(t.toLowerCase());
    if (idx >= 0 && (hitAt === -1 || idx < hitAt)) hitAt = idx;
  }
  if (hitAt === -1) return escapeHtml(text.slice(0, maxLen)) + (text.length > maxLen ? '…' : '');
  const start = Math.max(0, hitAt - half);
  const end = Math.min(text.length, hitAt + half);
  return (start > 0 ? '…' : '') + escapeHtml(text.slice(start, end)) + (end < text.length ? '…' : '');
}
```

## Prisma FULLTEXT index

```prisma
model Task {
  id          String   @id @default(cuid())
  title       String   @db.VarChar(500)
  description String?  @db.Text

  @@index([title], type: FullText)
  @@index([title, description], type: FullText)
}

model Project {
  id          String   @id @default(cuid())
  name        String   @db.VarChar(500)
  description String?  @db.Text

  @@index([name, description], type: FullText)
}
```

## Cuándo usarlo

- Search global sobre múltiples entidades (tasks, projects, comments)
- Proyectos donde ElasticSearch/MeiliSearch es overkill y MySQL rinde bien (<100k rows)
- Cuando necesitas ranking custom (recency, status) que un LIKE simple no da
