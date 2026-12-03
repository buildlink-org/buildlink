type DateValue = string | number | null | undefined

const dateTimestamp = (value: DateValue): number | null => {
	if (value == null || value === "") return null
	if (typeof value === "number") {
		return Number.isFinite(value) ? Date.UTC(value, 11, 31) : null
	}

	const normalized = value.trim()
	if (!normalized) return null
	if (/present|current|ongoing/i.test(normalized)) return Number.MAX_SAFE_INTEGER
	if (/^\d{4}$/.test(normalized)) return Date.UTC(Number(normalized), 11, 31)

	const parsed = Date.parse(normalized)
	if (Number.isFinite(parsed)) return parsed

	const years = normalized.match(/\b(?:19|20)\d{2}\b/g)
	return years ? Date.UTC(Math.max(...years.map(Number)), 11, 31) : null
}

export const sortByMostRecent = <T,>(
	entries: T[],
	getDateValues: (entry: T) => DateValue[],
): T[] =>
	entries
		.map((entry, index) => ({
			entry,
			index,
			timestamp: Math.max(
				...(getDateValues(entry).map(dateTimestamp).filter((value): value is number => value !== null)),
			),
		}))
		.sort((a, b) => {
			const aTimestamp = Number.isFinite(a.timestamp) ? a.timestamp : null
			const bTimestamp = Number.isFinite(b.timestamp) ? b.timestamp : null
			if (aTimestamp === null && bTimestamp === null) return a.index - b.index
			if (aTimestamp === null) return 1
			if (bTimestamp === null) return -1
			return bTimestamp - aTimestamp || a.index - b.index
		})
		.map(({ entry }) => entry)
