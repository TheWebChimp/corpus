export function getPageNumbers(pageCount, pageIndex) {
	const total = pageCount;
	if (total <= 0) return [];
	const current = pageIndex + 1;
	if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
	const pages = [1];
	if (current > 3) pages.push('...');
	for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
	if (current < total - 2) pages.push('...');
	pages.push(total);
	return pages;
}

export function clampPageInput(raw, pageCount) {
	const str = String(raw).trim();
	if (!/^-?\d+$/.test(str)) return null;
	const n = parseInt(str, 10);
	const oneBased = Math.min(Math.max(n, 1), Math.max(pageCount, 1));
	return oneBased - 1;
}

export function getShowingRange(pageIndex, pageSize, total) {
	if (total === 0) return { from: 0, to: 0 };
	const from = pageIndex * pageSize + 1;
	const to = Math.min((pageIndex + 1) * pageSize, total);
	return { from, to };
}
