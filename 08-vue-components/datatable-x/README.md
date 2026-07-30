# DataTableX

Data table component extensible sobre `@tanstack/vue-table` v8 con soporte para selección, reordenamiento, redimensionamiento, densidad, column manager, paginación server-side/client-side, filas expandibles y persistencia en localStorage.

## Dependencias

```
@tanstack/vue-table ^8
vue-draggable-plus
lucide-vue-next
```

Además requiere componentes base shadcn-vue:

| Componente | Propósito |
|-----------|-----------|
| `ui-table`, `ui-table-header`, `ui-table-body`, `ui-table-row`, `ui-table-cell`, `ui-table-head` | Estructura de tabla |
| `ui-checkbox` | Checkboxes de selección y column manager |
| `ui-select`, `ui-select-trigger`, `ui-select-value`, `ui-select-content`, `ui-select-item` | Selector de page size |
| `ui-button` | Botones de toolbar |
| `ui-dropdown-menu`, `ui-dropdown-menu-trigger`, `ui-dropdown-menu-content`, `ui-dropdown-menu-item`, `ui-dropdown-menu-checkbox-item` | Menús de columnas y densidad |

## API

### Props

| Prop | Tipo | Default | Descripción |
|------|------|---------|-------------|
| `columns` | `ColumnDef[]` | required | Definiciones de columnas |
| `data` | `any[]` | required | Datos a renderizar |
| `storageKey` | `String` | `null` | Key para persistir preferencias en localStorage |
| `loading` | `Boolean` | `false` | Muestra loader |
| `manualPagination` | `Boolean` | `false` | Paginación server-side |
| `manualSorting` | `Boolean` | `false` | Ordenamiento server-side |
| `manualFiltering` | `Boolean` | `false` | Filtrado server-side |
| `rowCount` | `Number` | `null` | Total de filas (requerido si manualPagination) |
| `getRowId` | `Function` | `null` | `(row) => string` para identificar filas |
| `getSubRows` | `Function` | `null` | `(row) => row[]` para filas jerárquicas |
| `selectable` | `Boolean` | `false` | Muestra checkbox de selección |
| `stickyHeader` | `Boolean` | `true` | Header sticky |
| `density` | `String` | `'normal'` | `compact`, `normal`, `comfortable` |
| `showDensity` | `Boolean` | `false` | Muestra control de densidad en toolbar |
| `columnManager` | `Boolean` | `false` | Muestra column manager en toolbar |
| `reorderable` | `Boolean` | `false` | Drag & drop para reordenar columnas |
| `resizable` | `Boolean` | `false` | Permite redimensionar columnas |
| `expandable` | `Boolean` | `false` | Permite expandir filas con slot `#expanded` |
| `pageSizes` | `Number[]` | `[10,25,50,100]` | Opciones de page size |
| `pageSize` | `Number` | `10` | Page size inicial |
| `showPageInput` | `Boolean` | `true` | Muestra input "Go to page" |

### Emits

| Emit | Payload | Descripción |
|------|---------|-------------|
| `row-click` | `row` | Click en una fila |
| `update:rowSelection` | `row[]` | Cambio en selección (array de objetos, no IDs) |
| `update:pagination` | `{ pageIndex, pageSize }` | Cambio de página |
| `update:sorting` | `SortingState` | Cambio de ordenamiento |
| `update:globalFilter` | `string` | Cambio de filtro global |
| `update:expanded` | `ExpandedState` | Cambio de filas expandidas |

### Slots

| Slot | Bindings | Descripción |
|------|----------|-------------|
| `#filters` | `{ table }` | Filtros en toolbar (izquierda) |
| `#toolbar-left` | `{ table }` | Contenido extra en toolbar izquierdo |
| `#toolbar-right` | `{ table }` | Contenido extra en toolbar derecho |
| `#export` | `{ table, rows }` | Botón de exportación (toolbar derecho) |
| `#cell-<colId>` | `{ row, value, cell }` | Custom render para celda |
| `#header-<colId>` | `{ column }` | Custom render para header |
| `#expanded` | `{ row }` | Panel expandido debajo de una fila |
| `#empty` | — | Contenido cuando no hay resultados |

### Column definition

```js
{
  id: 'status',           // Requerido, único
  accessorKey: 'status',  // Key en la data, o usar accessorFn
  header: 'Estado',       // Título de columna
  sortable: false,        // Default: true si tiene accessor
  enableHiding: true,     // Default: true
  enableResizing: false,  // Default: igual que prop resizable
  size: 120,              // Ancho en px
  minSize: 80,
  maxSize: 400,
  align: 'center',        // left | center | right
  cell: ({ row }) => h('span', row.original.status),  // Renderer opcional (tanstack)
}
```

## Setup

1. Agregar dependencias: `@tanstack/vue-table`, `vue-draggable-plus`, `lucide-vue-next`
2. Tener componentes base shadcn-vue: `ui-table/*`, `ui-checkbox`, `ui-select/*`, `ui-button`, `ui-dropdown-menu/*`
3. Copiar `datatable-x/` completo al proyecto
4. Agregar traducciones i18n opcionales para `common.noResults`, `common.rowsPerPage`, `common.goToPage`, `dataTable.columns`, `dataTable.density.*`
