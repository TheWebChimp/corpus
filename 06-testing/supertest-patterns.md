# Supertest patterns

## 1. Direct import (Jom)

```js
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/utils/prisma.js';
import { issueTokens } from '../src/services/authService.js';

function signAccessToken(admin) {
  return issueTokens(admin).accessToken;
}

async function makeAdmin() {
  const admin = await prisma.admin.create({
    data: { email: `pgr-${Date.now()}@t.mp`, passwordHash: 'x', role: 'ADMIN' },
  });
  const token = signAccessToken(admin);
  return { admin, auth: `Bearer ${token}` };
}

describe('playground routes — sessions CRUD', () => {
  afterAll(async () => { await prisma.$disconnect(); });

  it('POST /api/playground/sessions creates a session', async () => {
    const { auth } = await makeAdmin();
    const r = await request(app)
      .post('/api/playground/sessions')
      .set('Authorization', auth)
      .send({ fullName: 'Ana', seedDomain: 'hipotecario' });
    expect(r.status).toBe(201);
    expect(r.body.session.title).toBe('Ana');
  });

  it('requires auth', async () => {
    const r = await request(app).get('/api/playground/sessions');
    expect(r.status).toBe(401);
  });
});
```

## 2. Build app (Centurion) — mocked auth

```js
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import express from 'express'
import request from 'supertest'

vi.mock('../middleware/service-key.js', () => ({
  requireServiceKey: (_req, _res, next) => next(),
}))

const { default: agentRoutes } = await import('./agent.js')
const { default: prisma } = await import('../lib/prisma.js')

function makeApp() {
  const app = express()
  app.use(express.json())
  app.use('/api/agent', agentRoutes)
  return app
}

function botPost(app, path) {
  return request(app).post(path)
    .set('x-bot-slug', 'mariana')
    .set('x-bot-franquicia-id', '8801')
}

beforeEach(async () => {
  await prisma.interaction.deleteMany({})
  await prisma.deal.deleteMany({})
  await prisma.contact.deleteMany({})
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('POST /api/agent/leads', () => {
  it('creates Contact + Deal', async () => {
    const app = makeApp()
    const res = await botPost(app, '/api/agent/leads').send({
      contact: { nombre: 'Bot Lead', telefono: '+5215511112222', source: 'whatsapp_sales_bot' },
      deal: { propertyExternalId: null },
    })
    expect(res.status).toBe(201)
    expect(res.body.contact.id).toBeTruthy()
  })

  it('sin headers de bot → 400', async () => {
    const app = makeApp()
    const res = await request(app).post('/api/agent/leads').send({
      contact: { nombre: 'X', telefono: '+5215588889999', source: 'whatsapp_sales_bot' },
    })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('bot_slug_requerido')
  })
})
```

## 3. Mock-heavy (Scarlett) — all deps `vi.mocked()`

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFirst = vi.fn();
const mockWhere = vi.fn();
const mockQueryBuilder = {
  where: mockWhere,
  first: mockFirst,
  orderBy: vi.fn().mockReturnThis(),
  insert: vi.fn().mockResolvedValue(undefined),
  update: vi.fn().mockResolvedValue(undefined),
};
mockWhere.mockReturnValue(mockQueryBuilder);
const mockKnex = vi.fn(() => mockQueryBuilder);

vi.mock('../../packages/api/src/modules/knex.js', () => ({
  getKnex: () => mockKnex,
  buildTableName: vi.fn((prefix, name) => `${prefix}_${name}`),
}));

vi.mock('../../packages/api/src/utils/prisma.js', () => ({
  default: {
    agent: { findFirst: vi.fn() },
    tenantModule: { findFirst: vi.fn() },
  },
}));

vi.mock('../../packages/api/src/middleware/authenticateClaw.js', () => ({
  authenticateClaw: (req, _res, next) => {
    req.claw = { id: 'claw_1' };
    next();
  },
}));

const { collectEnrichers } = await import('../../packages/api/src/modules/moduleProvisioner.js');
const prisma = (await import('../../packages/api/src/utils/prisma.js')).default;

async function buildApp() {
  const express = (await import('express')).default;
  const clawWebhookRouter = (await import('../../packages/api/src/routes/clawWebhook.js')).default;

  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.log = { warn: vi.fn() };
    next();
  });
  app.use('/', clawWebhookRouter);
  app.use((err, req, res, _next) => {
    res.status(err.statusCode || 500).json({ error: err.message });
  });

  return app;
}

describe('clawWebhook GET /peers/:peerId', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns enriched contact data', async () => {
    collectEnrichers.mockResolvedValueOnce([
      async () => ({ open_leads: [{ id: 'lead_1', title: 'App librería', stage_id: 'stg_a' }] }),
    ]);

    const supertest = (await import('supertest')).default;
    const app = await buildApp();

    const res = await supertest(app)
      .get('/peers/%2B5215529618183?channel=whatsapp&agentSlug=agent-test');

    expect(res.status).toBe(200);
    expect(res.body.open_leads).toHaveLength(1);
  });
});
```

## Auth header pattern

```js
// Jom-style: real tokens
const { issueTokens } = await import('../src/services/authService.js');
const token = issueTokens(admin).accessToken;
await request(app).get('/api/playground/sessions').set('Authorization', `Bearer ${token}`);

// Centurion-style: mocked middleware
vi.mock('../middleware/service-key.js', () => ({
  requireServiceKey: (_req, _res, next) => next(),
}));

// Scarlett-style: bypass
vi.mock('../../packages/api/src/middleware/authenticateClaw.js', () => ({
  authenticateClaw: (req, _res, next) => { req.claw = { id: 'claw_1' }; next(); },
}));
```

## Unauthenticated test (expect 401)

```js
it('requires auth', async () => {
  const r = await request(app).get('/api/playground/sessions');
  expect(r.status).toBe(401);
});
```
