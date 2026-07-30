# Integration Provider Registry

## Patrón

Cada integración de terceros (Fireflies, Slack, WhatsApp) se registra como un provider con:
- Zod schema para config pública
- Zod schema para secrets cifrados
- `ping()` para validar credenciales
- `webhookUrl()` para generar URLs estables

```js
export const PROVIDERS = {
  fireflies: {
    configSchema: z.object({
      accountEmail: z.string().email(),
      taskMode: z.enum(['ask', 'auto']).default('ask'),
      deleteAfterProcessed: z.boolean().default(false),
      excludeAttendeeEmails: z.array(z.string().email()).max(100).default([]),
    }),
    secretsSchema: z.object({
      apiKey: z.string().min(1),
      webhookSecret: z.string().min(1),
    }),
    async ping(secrets) {
      const res = await fetch(FIREFLIES_GRAPHQL_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${secrets.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: '{ user { name email } }' }),
      });
      if (!res.ok) throw new ValidationError('Fireflies API key rejected');
    },
    webhookUrl(token) {
      return `${config.publicApiBaseUrl}/api/v1/fireflies/webhook/${token}`;
    },
  },
  slack: {
    configSchema: z.object({}),
    secretsSchema: z.object({
      botToken: z.string().trim().startsWith('xoxb-'),
      signingSecret: z.string().trim().min(8),
    }),
    async ping(secrets) { /* POST /api/auth.test con botToken */ },
    webhookUrl(token) {
      return `${config.publicApiBaseUrl}/api/v1/slack/webhook/${token}`;
    },
  },
  whatsapp: {
    configSchema: z.object({
      phoneNumber: z.string().regex(/^\+[1-9]\d{7,14}$/),
      unreadReminders: z.boolean().default(true),
    }),
    secretsSchema: z.object({}).strict(),
    async ping() { /* No test message needed — channel is shared */ },
  },
};
```

## Encrypted secrets at rest

Los secrets se cifran con AES-256-GCM antes de guardar y se descifran al leer:

```js
function assertKnownProvider(provider) {
  if (!PROVIDERS[provider]) throw new ValidationError(`Unknown provider: ${provider}`);
  return PROVIDERS[provider];
}

export async function createIntegration({ userId, provider, config: cfg, secrets }) {
  const p = assertKnownProvider(provider);
  const cfgParsed = p.configSchema.parse(cfg);
  const secretsParsed = p.secretsSchema.parse(secrets);
  await p.ping(secretsParsed);  // validate before save

  const secretsEnc = encrypt(JSON.stringify(secretsParsed));
  const webhookToken = generateWebhookToken();

  // Upsert — una integración por provider por usuario
  const existing = await prisma.userIntegration.findFirst({ where: { userId, provider } });
  if (existing) {
    return prisma.userIntegration.update({
      where: { id: existing.id },
      data: { config: cfgParsed, secretsEnc },  // webhookToken NO rota
    });
  }
  return prisma.userIntegration.create({ data: { ... } });
}
```

## Stable webhook URLs

El webhook token se genera una vez y nunca rota en updates. Si el usuario quiere renovarlo, debe disconnect + reconnect:

```js
// En update: no se toca webhookToken
const updated = await prisma.userIntegration.update({
  where: { id: existing.id },
  data: { config: cfgParsed, secretsEnc },  // webhookToken NO se pasa
});
```

## "Undecryptable" error pattern

Al buscar por webhook token, si el descifrado falla (ENCRYPTION_KEY distinta), se reporta explícitamente:

```js
export async function findByWebhookToken(token) {
  const row = await prisma.userIntegration.findFirst({
    where: { webhookToken: token }, include: { user: true },
  });
  if (!row || !row.user || row.user.deletedAt) return null;
  let decryptedSecrets;
  try {
    decryptedSecrets = JSON.parse(decrypt(row.secretsEnc));
  } catch {
    return { error: 'undecryptable', integration: row };
  }
  return { integration: row, decryptedSecrets };
}
```

## Prisma schema

```prisma
model UserIntegration {
  id              String   @id
  userId          String   @map("user_id")
  provider        String
  config          Json
  secretsEnc      String?  @map("secrets_enc") @db.Text
  webhookToken    String?  @unique @map("webhook_token") @db.VarChar(100)
  lastSeenAt      DateTime? @map("last_seen_at")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  @@unique([userId, provider])
  @@map("user_integrations")
}
```

## Cuándo usarlo

- Soporte para múltiples integraciones de terceros con schemas distintos
- Cuando las credenciales se almacenan cifradas y necesitan validación previa
- Cuando los webhooks deben tener URLs estables a través de actualizaciones de config
