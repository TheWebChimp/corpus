# RememberedUserCard

Tarjeta del usuario recordado en la pantalla de login (avatar/inicial + nombre + email). Muestra quién va a entrar cuando el flujo ya conoce la identidad (ej: un tenant viene con el usuario persistido), y de paso le da al browser un input de email oculto para autofill de contraseña.

## Dependencias

Sin dependencias externas. Usa variables CSS de shadcn (`--muted`, `--border`, `--primary`, `--primary-foreground`, `--foreground`).

## Instalación

Copiar `RememberedUserCard.vue` a `components/auth/RememberedUserCard.vue`.

## API

### Props

| Prop | Tipo | Default | Descripción |
|------|------|---------|-------------|
| `user` | `Object` | required | `{ name?, email, avatarUrl? }` del usuario recordado |

## Uso

```vue
<template>
	<RememberedUserCard v-if="rememberedUser" :user="rememberedUser" />
	<form v-else @submit.prevent="onSubmit">
		<!-- email + PasswordField -->
	</form>
</template>

<script setup>
	import RememberedUserCard from '~/components/auth/RememberedUserCard.vue';

	const rememberedUser = ref(null);
	// ... cargar desde localStorage/cookie al montar
</script>
```

## Notas

- El avatar muestra `avatarUrl` si existe; si no, la inicial de `name` (o del email) sobre un gradiente del color primario.
- El `input type="email"` oculto con `autocomplete="username"` es el truco para que el browser ofrezca la contraseña guardada para esa identidad, sin mostrar ningún campo de email editable.
- Los textos largos (nombre o email) se truncan con ellipsis.
