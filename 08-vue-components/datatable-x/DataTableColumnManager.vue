<template>
	<ui-dropdown-menu>
		<ui-dropdown-menu-trigger as-child>
			<ui-button variant="outline" size="sm" class="h-8 gap-1">
				<columns3 :size="14" />
				<span class="hidden sm:inline">Columnas</span>
			</ui-button>
		</ui-dropdown-menu-trigger>
		<ui-dropdown-menu-content align="end" class="w-56">
			<vue-draggable
				v-if="reorderable"
				v-model="dragList"
				:animation="180"
				handle=".dtx-col-grip"
				class="dtx-col-list"
			>
				<div v-for="id in dragList" :key="id" class="dtx-col-row">
					<grip-vertical :size="14" class="dtx-col-grip" />
					<label class="dtx-col-label">
						<ui-checkbox
							:model-value="table.getColumn(id)?.getIsVisible()"
							@update:model-value="table.getColumn(id)?.toggleVisibility(!!$event)"
						/>
						<span>{{ labelFor(table.getColumn(id)) }}</span>
					</label>
				</div>
			</vue-draggable>
			<template v-else>
				<ui-dropdown-menu-checkbox-item
					v-for="col in orderedColumns"
					:key="col.id"
					:model-value="col.getIsVisible()"
					@update:model-value="col.toggleVisibility(!!$event)"
					@select.prevent
				>
					{{ labelFor(col) }}
				</ui-dropdown-menu-checkbox-item>
			</template>
		</ui-dropdown-menu-content>
	</ui-dropdown-menu>
</template>

<script setup>
import { computed } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { Columns3, GripVertical } from 'lucide-vue-next';
import { SPECIAL_COL_IDS, columnLabel, mergeSubsetOrder } from './lib/column-model.js';

const props = defineProps({
	table: { type: Object, required: true },
	reorderable: { type: Boolean, default: false },
});

// Columnas ordenadas, no especiales y ocultables para la lista.
const orderedColumns = computed(() =>
	props.table.getAllLeafColumns().filter(c => !SPECIAL_COL_IDS.includes(c.id) && c.getCanHide()),
);

// Modelo local para reordenar arrastrando; se escribe de vuelta a columnOrder.
const dragList = computed({
	get() { return orderedColumns.value.map(c => c.id); },
	set(ids) {
		// Especiales al frente; las no ocultables (p. ej. acciones) conservan su lugar.
		const allIds = props.table.getAllLeafColumns().map(c => c.id);
		const specials = allIds.filter(id => SPECIAL_COL_IDS.includes(id));
		const users = allIds.filter(id => !SPECIAL_COL_IDS.includes(id));
		props.table.setColumnOrder([ ...specials, ...mergeSubsetOrder(users, ids) ]);
	},
});

// Si el header es una función, sin esto el gestor mostraba el id crudo.
const labelFor = columnLabel;
</script>

<style scoped>
.dtx-col-list {
	display: flex;
	flex-direction: column;
	gap: 2px;
	padding: 4px;
}

.dtx-col-row {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 4px 6px;
	border-radius: 6px;
}

.dtx-col-row:hover {
	background: hsl(var(--accent));
}

.dtx-col-grip {
	color: hsl(var(--muted-foreground));
	cursor: grab;
}

.dtx-col-label {
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 0.8125rem;
	cursor: pointer;
	flex: 1;
}
</style>
