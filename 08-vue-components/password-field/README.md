# PasswordField

Campo de contraseña con toggle mostrar/ocultar y método `focus()`. Encapsula la mecánica de reveal (icono ojo/eye-off) para no repetirla en cada login, register, reset o confirmación de contraseña.

## Dependencias

```
lucide-vue-next
```

Requiere el componente base shadcn-vue `ui-input` (auto-importado en Nuxt).

## Instalación

Copiar `PasswordField.vue` a `components/auth/PasswordField.vue` (o `components/ui/` si se quiere global).

## API

### Props

| Prop | Tipo | Default | Descripción |
|------|------|---------|-------------|
| `id` | `String` | `'password'` | Id del input (para `<label for>`) |
| `modelValue` | `String` | `''` | Valor de la contraseña (v-model) |
| `placeholder` | `String` | `''` | Placeholder |
| `autocomplete` | `String` | `'current-password'` | Valor de autocomplete. Usar `'new-password'` en flujos de creación/cambio de contraseña |
| `required` | `Boolean` | `false` | Marca el input como requerido |

### Emits

| Event | Payload | Descripción |
|-------|---------|-------------|
| `update:modelValue` | `String` | Emitido al escribir (para `v-model`) |

### Exposed methods

| Método | Descripción |
|--------|-------------|
| `focus()` | Foca el input interno (asíncrono: espera el `nextTick`). Útil para autofocus al mostrar un error |

## Uso

```vue
<template>
	<div class="form-field">
		<ui-label for="password">{{ $t('auth.password') }}</ui-label>
		<PasswordField
			id="password"
			v-model="password"
			:placeholder="$t('auth.password')"
			required
		/>
	</div>

	<div v-if="error" class="login-error">
		{{ $t('auth.error') }}
		<button type="button" @click="focusPassword">Reintentar</button>
	</div>
</template>

<script setup>
	import PasswordField from '~/components/auth/PasswordField.vue';

	const password = ref('');
	const passwordField = ref(null);

	function focusPassword() {
		passwordField.value?.focus();
	}
</script>
```

## Notas

- El toggle tiene `tabindex="-1"` para no ensuciar la navegación por teclado (el campo sigue siendo el único tab-stop).
- El padding derecho del input (`2.5rem`) deja espacio para el icono sin que el texto quede tapado.
- El método `focus()` resuelve el elemento interno a través de `$el` y `querySelector('input')`, así funciona tanto si `ui-input` tiene el input en su raíz como si está anidado.
