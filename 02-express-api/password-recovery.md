# Password Recovery

## Patrón

Recuperación de contraseña con **magic link** stateless: `POST /auth/forgot-password` envía un email con un link firmado (JWT de 15 min), y `POST /auth/reset-password` valida el token y actualiza el hash. Sin almacenamiento de tokens (no hace falta tabla de resets ni cron de limpieza). El email siempre responde `{ ok: true }` aunque el email no exista (anti-enumeración).

```js
// routes/auth.js
import * as emailService from '../services/emailService.js';
import logger from '../utils/logger.js';

const forgotPasswordSchema = z.object({
	email: z.string().email(),
});

const resetPasswordSchema = z.object({
	token: z.string().min(1),
	password: z.string().min(8),
});

router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), async(req, res) => {
	const { email } = req.body;
	const identity = await prisma.identity.findUnique({ where: { email } });
	if (identity) {
		const token = jwt.sign(
			{ identityId: identity.id, type: 'password-reset' },
			config.jwt.secret,
			{ expiresIn: '15m' },
		);
		const link = `${config.frontendUrl}/password-change?token=${token}`;
		await emailService.send({
			to: email,
			subject: 'Recuperá tu contraseña',
			text: `Hacé click en este link para cambiar tu contraseña:\n${link}`,
			html: `<p>Hacé click en este link para cambiar tu contraseña:</p><p><a href="${link}">${link}</a></p>`,
		}).catch((err) => logger.error({ err, email }, 'forgot-password.email.failed'));
	}
	res.json({ ok: true });
});

router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), async(req, res) => {
	let payload;
	try {
		payload = jwt.verify(req.body.token, config.jwt.secret);
	} catch {
		throw new UnauthorizedError('Invalid or expired reset token');
	}
	if (payload.type !== 'password-reset') throw new UnauthorizedError('Invalid or expired reset token');

	const passwordHash = await bcrypt.hash(req.body.password, 10);
	await prisma.identity.update({ where: { id: payload.identityId }, data: { passwordHash } });

	res.json({ ok: true });
});
```

Config requerida (`config.frontendUrl`): la URL pública del frontend para armar el link. El path del link debe coincidir con la página que monta `RecoverPassword` en mode `change`:

```js
// config/index.js
frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
```

El frontend correspondiente es [08-04 — RecoverPassword](../08-vue-components/recover-password/README.md): página `forgot-password` (state `request`) + página `password-change` (state `change`, lee `route.query.token`).

## Decisiones clave

| Decisión | Por qué |
|----------|---------|
| JWT stateless (`{ identityId, type: 'password-reset' }`, `jwt.secret`, exp 15 min) | Cero infraestructura extra; el tipo en el payload evita reusar tokens de otro propósito (mismo mecanismo que `accept-invite`) |
| Anti-enumeración: siempre `{ ok: true }` | No revela si un email está registrado |
| Email en `forgot-password` con `.catch` y log | El fallback del proveedor de email no debe tumbar el endpoint: si Mandrill falla, el endpoint sigue respondiendo `{ ok: true }` y el error queda en logs |
| `authLimiter` en ambos endpoints | Protege de spam de emails y de brute-force del token |
| Sin auto-login tras el cambio | El usuario recién cambió su secreto; redirigir a login para re-autenticarse con la nueva contraseña |

## Cuándo usarlo

- Cualquier API con identidad por email+password que necesite recuperación sin fricción
- **Requiere** un proveedor de email transaccional (`emailService.send`). Si no hay infra de email, el fallback es generar el link y devolverlo solo en entorno de desarrollo, o un token de un solo uso en DB con expiración
- **No usarlo** si la identidad no tiene password (login social-only): ahí el recovery no aplica
- Para sistemas con muchos tenants white-label, el link puede incluir el slug del tenant para redirigir a su página de login correspondiente

## Relaciones

- [02-03 — JWT Auth](auth.md): el `type` en el payload y `config.jwt.secret` siguen el mismo mecanismo que los tokens de acceso
- [02-05 — Validación con Zod](validation.md): schemas `forgotPasswordSchema` / `resetPasswordSchema`
- [02-08 — Rate limiting](rate-limiting.md): `authLimiter` compartido con login/register
- [08-04 — RecoverPassword](../08-vue-components/recover-password/README.md): componente frontend de los 2 estados
