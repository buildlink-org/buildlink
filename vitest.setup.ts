import "@testing-library/jest-dom/vitest"

const storageValues = new Map<string, string>()
const memoryStorage: Storage = {
	clear: () => storageValues.clear(),
	getItem: (key) => storageValues.get(key) ?? null,
	key: (index) => Array.from(storageValues.keys())[index] ?? null,
	removeItem: (key) => storageValues.delete(key),
	setItem: (key, value) => storageValues.set(String(key), String(value)),
	get length() {
		return storageValues.size
	},
}

Object.defineProperty(globalThis, "localStorage", { configurable: true, value: memoryStorage })
Object.defineProperty(window, "localStorage", { configurable: true, value: memoryStorage })
