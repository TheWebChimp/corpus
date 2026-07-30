# Configuración Turbo

## Estructura base

Ambos proyectos (`turbo.json`) comparten el schema oficial y una estructura de tasks común:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": { ... }
}
```

## Task: `dev`

```json
"dev": {
  "cache": false,
  "persistent": true
}
```

- `cache: false` — nunca cachear, siempre ejecutar.
- `persistent: true` — el proceso no termina (dev server). Turbo no esperará que termine.
- Idéntico en Scarlett y Jom.

## Task: `build`

```json
// Scarlett — paquete Nuxt (dashboard)
"build": {
  "dependsOn": ["^build"],
  "outputs": [".nuxt/**", ".output/**"]
}

// Jom — paquete API (Express/TypeScript)
"build": {
  "dependsOn": ["^build"],
  "outputs": ["dist/**"]
}
```

- `dependsOn: ["^build"]` — construir dependencias primero.
- `outputs` cambia según el tipo de paquete:
  - Nuxt: `.nuxt/**`, `.output/**`
  - API (Express/TypeScript compilado): `dist/**`

## Task: `test`

```json
// Scarlett
"test": {}

// Jom
"test": {
  "dependsOn": ["^build"]
}
```

- Scarlett: test no necesita build previo (vitest corre sobre TS directamente con tsx/transform).
- Jom: test requiere build previo porque hay dependencia entre paquetes.

## Task: `lint`

```json
// Solo en Scarlett
"lint": {}
```

- Sin dependencias, sin outputs.

## Task: `test:integration`

```json
// Solo en Jom
"test:integration": {
  "cache": false
}
```

- `cache: false` porque las integración tests dependen de estado externo (DB, red).

## Scripts raíz

```json
// Ambos proyectos
"dev": "turbo dev",
"build": "turbo build"
```

Turbo delega la ejecución a cada workspace según su propio `package.json`.
