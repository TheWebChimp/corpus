# DataTableX

Tabla de listados sobre `@tanstack/vue-table` v8 + `vue-draggable-plus`, con los
componentes shadcn-vue del proyecto (`<ui-table>`, `<ui-checkbox>`, `<ui-select>`,
`<ui-dropdown-menu>`). Versión canónica (dic 2026): base de `scarlett-pm` con sus arreglos de nov 2026 (ids desde
`accessorKey`, labels del gestor, reorden estable, buscador), portada a Tailwind/CSS sin SASS
ni i18n. Props, eventos, slots y columnas son **idénticos** a las copias de scarlett-pm, jom y
promohabitat-crm. En uso en Centurion (`apps/web/components/ui/datatable-x/`).

## Uso

Se auto-importa vía shadcn-nuxt (el `index.js` exporta `DataTableX`): en los
templates es **`<ui-data-table-x>`**. No importarlo a mano (regla `ui-import-manual`).
Los sub-componentes (toolbar, paginación, etc.) son privados: no se registran.

Cada página con `storage-key` propio (`dtx:` + key en localStorage) para que
orden/visibilidad/ancho de columnas, densidad y tamaño de página persistan.

### Cliente (todo en memoria)

```vue
<template>
	<div class="flex flex-col gap-4">
		<ui-data-table-x
			:columns="columns"
			:data="rows"
			storage-key="admin-users"
			searchable
			selectable
			column-manager
			show-density
			@row-click="abrir"
			@update:row-selection="seleccion = $event"
		>
			<template #cell-rol="{ value }">
				<ui-badge variant="outline">{{ value }}</ui-badge>
			</template>
			<template #toolbar-right>
				<ui-button size="sm" class="h-8" @click="nuevo">Nuevo</ui-button>
			</template>
		</ui-data-table-x>
	</div>
</template>

<script setup>
const columns = [
	{ accessorKey: 'nombre', header: 'Nombre' },
	{ accessorKey: 'email', header: 'Email' },
	{ accessorKey: 'rol', header: 'Rol', align: 'center' },
	{ id: 'acciones', header: '', enableHiding: false },
];
</script>
```

### Servidor (paginación/orden/búsqueda en la API)

```vue
<template>
	<div class="flex flex-col gap-4">
		<ui-data-table-x
			ref="tabla"
			:columns="columns"
			:data="data?.items ?? []"
			:row-count="data?.total ?? 0"
			:loading="pending"
			:page-size="25"
			manual-pagination
			manual-sorting
			manual-filtering
			searchable
			search-placeholder="Buscar contacto…"
			storage-key="crm-contacts"
			@update:pagination="pagina = $event"
			@update:sorting="orden = $event"
			@update:global-filter="busqueda = $event"
		/>
	</div>
</template>

<script setup>
import { refDebounced } from '@vueuse/core';

const { apiFetch } = useApi();
const pagina = ref({ pageIndex: 0, pageSize: 25 });
const orden = ref([]);
const busqueda = ref('');
const q = refDebounced(busqueda, 300);
const tabla = ref(null);
// El estado de paginación vive en la tabla: para volver a la página 1 se le pide
// a ella (emite update:pagination y eso dispara el refetch).
watch(q, () => tabla.value?.table.setPageIndex(0));

const { data, pending } = await useAsyncData('contacts', () => apiFetch('/contacts', {
	query: {
		page: pagina.value.pageIndex + 1,
		limit: pagina.value.pageSize,
		sort: orden.value[0]?.id,
		dir: orden.value[0]?.desc ? 'desc' : 'asc',
		q: q.value || undefined,
	},
}), { watch: [ pagina, orden, q ] });
</script>
```

Con `manual-pagination` hay que pasar `row-count` (total del servidor); sin él la
paginación cae a conteos de cliente (en dev se avisa por consola). Si el
`page-size` guardado en prefs difiere del default, el primer `update:pagination`
lo trae; conviene leer el estado inicial con `ref` al componente
(`tablaRef.value.table.getState().pagination`).

## Props

| Prop | Tipo | Default | Descripción |
|---|---|---|---|
| `columns` | `Array` | — (requerido) | Definición de columnas (ver abajo). |
| `data` | `Array` | — (requerido) | Filas. |
| `storage-key` | `String` | `null` | Persiste prefs en localStorage (`dtx:<key>`). Sin key no persiste. |
| `loading` | `Boolean` | `false` | Muestra spinner en el cuerpo. |
| `manual-pagination` | `Boolean` | `false` | Paginación en servidor (usar con `row-count`). |
| `manual-sorting` | `Boolean` | `false` | Orden en servidor: solo emite `update:sorting`. |
| `manual-filtering` | `Boolean` | `false` | Búsqueda en servidor: solo emite `update:globalFilter`. |
| `row-count` | `Number` | `null` | Total de filas en modo servidor. |
| `get-row-id` | `Function` | `null` | `(row) => id` estable (selección entre páginas). |
| `get-sub-rows` | `Function` | `null` | `(row) => row.children` para sub-filas; activa la columna de expandir. |
| `selectable` | `Boolean` | `false` | Columna de checkboxes (página actual en el header). |
| `fill` | `Boolean` | `true` | Ocupa el alto que queda del scroller de la app (`.app-content`) y scrollea el cuerpo de la tabla (toolbar y paginación siempre visibles). En mobile (<768px) se apaga. `false` para tablas secundarias en cards o con contenido debajo. |
| `fill-min-height` | `Number` | `360` | Alto mínimo en px con `fill`. |
| `sticky-header` | `Boolean` | `true` | Header pegado arriba (dentro del scroll de la tabla con `fill`; sin `fill`, contra `.app-content`). |
| `density` | `String` | `'normal'` | `compact` \| `normal` \| `comfortable` (valor inicial). |
| `show-density` | `Boolean` | `false` | Selector de densidad en el toolbar. |
| `column-manager` | `Boolean` | `false` | Menú "Columnas" para ocultar/mostrar. |
| `reorderable` | `Boolean` | `false` | Arrastrar headers (y en el gestor) para reordenar. |
| `resizable` | `Boolean` | `false` | Redimensionar columnas (doble clic en el borde = reset). |
| `expandable` | `Boolean` | `false` | Columna de expandir + slot `#expanded`. |
| `page-sizes` | `Array` | `[10, 25, 50, 100]` | Opciones de "Filas por página". |
| `page-size` | `Number` | `10` | Tamaño inicial (las prefs lo pisan). |
| `show-page-input` | `Boolean` | `true` | Campo "Ir a página". |
| `searchable` | `Boolean` | `false` | Buscador global en el toolbar. |
| `search-placeholder` | `String` | `null` | Placeholder del buscador (default "Buscar…"). |

## Eventos

| Evento | Payload |
|---|---|
| `row-click` | `row.original` (el cursor pointer solo aparece si hay listener) |
| `update:rowSelection` | array de `row.original` seleccionados |
| `update:pagination` | `{ pageIndex, pageSize }` |
| `update:sorting` | `[{ id, desc }]` |
| `update:globalFilter` | `string` |
| `update:expanded` | estado de expansión de tanstack |

`defineExpose({ table })`: con `ref` se accede a la instancia de tanstack.

## Slots

| Slot | Props | Uso |
|---|---|---|
| `#cell-<id>` | `{ row, value, cell }` | Celda custom de la columna `<id>`. |
| `#header-<id>` | `{ column }` | Header custom (reemplaza el sort por defecto). |
| `#filters` | `{ table }` | Filtros a la izquierda del toolbar. |
| `#toolbar-left` / `#toolbar-right` | `{ table }` | Contenido extra del toolbar. |
| `#export` | `{ table, rows }` | `rows` = filas filtradas (`original`). |
| `#expanded` | `{ row }` | Detalle de fila expandida (si no tiene sub-filas). |
| `#empty` | — | Estado vacío (default "Sin resultados"). |

## Columnas

```js
{
	id: 'nombre',            // opcional: si falta se deriva de accessorKey ('a.b' → 'a_b') o del header string
	accessorKey: 'nombre',   // o accessorFn: row => ...
	header: 'Nombre',        // string o función (render de tanstack)
	label: 'Nombre',         // texto para el gestor de columnas si header es función/vacío
	align: 'left',           // left | center | right
	sortable: true,          // default: true si tiene accessor (alias: enableSorting)
	enableHiding: true,
	enableResizing: true,    // default: valor de la prop resizable
	size: 200, minSize: 80, maxSize: 400,
	cell: ctx => ...,        // render de tanstack (el slot #cell-<id> gana)
	meta: {},
	// passthrough a tanstack: sortingFn, sortUndefined, sortDescFirst, filterFn, enableGlobalFilter
}
```

## Instalación

1. Dependencias: `yarn add @tanstack/vue-table@^8.21.3 vue-draggable-plus@^0.6.1` (+ `lucide-vue-next`).
2. Copiar esta carpeta (sin `shadcn/`) a `components/ui/datatable-x/`. Con shadcn-nuxt queda
   registrada como `<ui-data-table-x>` vía `index.js`; los sub-componentes se importan por
   ruta relativa y no se registran.
3. shadcn base: `ui-table/*`, `ui-checkbox`, `ui-select/*`, `ui-button`, `ui-dropdown-menu/*`.
   En `shadcn/` van dos piezas que el shadcn-vue estándar (reka-ui 2.x) no trae o trae
   distinto: `Checkbox.vue` acepta `model-value` (incl. `'indeterminate'`) además de
   `:checked`, y `DropdownMenuCheckboxItem.vue` (gestor de columnas). Copiarlas a
   `components/ui/checkbox/` y `components/ui/dropdown-menu/` (exportar en su `index.js`).
   Ojo: con reka-ui 2.x, `v-model:checked` en el checkbox de shadcn **no funciona**; usar
   `v-model` / `model-value`.
4. Tests: incluir `components/**/*.test.js` en el `include` de vitest.

## Notas de implementación

- Textos en español literales (sin i18n). Si el proyecto usa `@nuxtjs/i18n`, cambiar los
  literales por `t('common.search')`, `t('common.noResults')`, etc.
- Estilos en CSS scoped con tokens shadcn como tripletas HSL (`hsl(var(--border))`). Si el
  proyecto define los tokens como colores completos (Tailwind 4 con `oklch`), quitar el `hsl()`.
- Spinner: `Loader2` de lucide con `animate-spin`.
- **Scroll propio con `fill`** (default): la raíz mide con `ResizeObserver` el alto que queda
  desde su tope hasta el borde inferior del scroller de la app (`.app-content`; ajustar el
  selector si el layout usa otro), descontando lo que haya debajo dentro del page, y el
  wrapper scrollea en ambos ejes con el header sticky adentro. Sin `fill` (o en mobile)
  crece con la página: header sticky contra el scroller (wrapper `overflow: clip`) o, con
  `:sticky-header="false"`, scroll solo horizontal.

## Tests

`lib/*.test.js` (modelo de columnas, paginación, prefs) con vitest.
