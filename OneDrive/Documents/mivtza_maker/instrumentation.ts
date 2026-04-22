// Next.js 15.3.x ships a partial server-side localStorage polyfill (only
// `setItem`). Its own dev-overlay code checks `typeof localStorage !==
// "undefined"` — now TRUE on the server — then calls `localStorage.getItem`,
// which throws because the method is absent.
//
// This register() hook fills in the missing methods before any page renders.
export async function register() {
  const g = globalThis as Record<string, unknown>
  const ls = g.localStorage as Storage | undefined
  if (ls && typeof ls.getItem !== 'function') {
    const noop = {
      getItem: (_key: string) => null,
      removeItem: (_key: string) => {},
      clear: () => {},
      key: (_index: number) => null,
    }
    try {
      Object.defineProperty(g, 'localStorage', {
        value: Object.create(ls, {
          getItem:    { value: noop.getItem,    writable: true, configurable: true },
          removeItem: { value: noop.removeItem, writable: true, configurable: true },
          clear:      { value: noop.clear,      writable: true, configurable: true },
          key:        { value: noop.key,        writable: true, configurable: true },
        }),
        writable: true,
        configurable: true,
      })
    } catch {
      // Edge runtime or non-configurable property — best effort
    }
  }
}
