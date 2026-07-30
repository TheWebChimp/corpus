export const PREFS_VERSION = 1;
export const DENSITIES = ['compact', 'normal', 'comfortable'];

export function serializePrefs(state) {
	return JSON.stringify({
		v: PREFS_VERSION,
		columnOrder: state.columnOrder,
		columnVisibility: state.columnVisibility,
		columnSizing: state.columnSizing,
		density: state.density,
		pageSize: state.pageSize,
	});
}

function pickValid(obj, validIds) {
	const out = {};
	for (const k of Object.keys(obj || {})) {
		if (validIds.includes(k)) out[k] = obj[k];
	}
	return out;
}

export function deserializePrefs(raw, validColumnIds) {
	if (raw == null) return {};
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return {};
	}
	if (!parsed || parsed.v !== PREFS_VERSION) return {};

	const out = {};
	if (Array.isArray(parsed.columnOrder)) {
		out.columnOrder = parsed.columnOrder.filter(id => validColumnIds.includes(id));
	}
	if (parsed.columnVisibility && typeof parsed.columnVisibility === 'object') {
		out.columnVisibility = pickValid(parsed.columnVisibility, validColumnIds);
	}
	if (parsed.columnSizing && typeof parsed.columnSizing === 'object') {
		out.columnSizing = pickValid(parsed.columnSizing, validColumnIds);
	}
	if (DENSITIES.includes(parsed.density)) {
		out.density = parsed.density;
	}
	if (typeof parsed.pageSize === 'number' && Number.isFinite(parsed.pageSize)) {
		out.pageSize = parsed.pageSize;
	}
	return out;
}
