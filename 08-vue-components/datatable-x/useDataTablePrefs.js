import { unref } from 'vue';
import { serializePrefs, deserializePrefs } from './lib/prefs.js';

const KEY_PREFIX = 'dtx:';

export function useDataTablePrefs(storageKey, validColumnIdsRef) {
	let timer = null;

	function key() {
		return KEY_PREFIX + storageKey;
	}

	function loadInitial() {
		if (!storageKey || typeof window === 'undefined') return {};
		const raw = window.localStorage.getItem(key());
		return deserializePrefs(raw, unref(validColumnIdsRef) || []);
	}

	function persist(state) {
		if (!storageKey || typeof window === 'undefined') return;
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => {
			try {
				window.localStorage.setItem(key(), serializePrefs(state));
			} catch {
				// storage full / disabled — ignore, prefs are best-effort
			}
		}, 200);
	}

	return { loadInitial, persist };
}
