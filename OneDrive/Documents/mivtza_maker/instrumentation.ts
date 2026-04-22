// Next.js 15.3.x ships a partial server-side localStorage polyfill that exposes
// only `setItem` as a Proxy with a restrictive `set` trap. Several Next.js
// internal modules (dev overlay, shadow-portal) check
// `typeof localStorage !== "undefined"` — now TRUE on the server — and then
// call `localStorage.getItem`, which throws because it's absent.
//
// Fix: replace the whole `localStorage` global with a compliant no-op object
// so server-side code that accidentally reads it gets `null` instead of a crash.
export function register() {
  if (process.env.NEXT_RUNTIME !== 'edge') {
    const g = globalThis as Record<string, unknown>
    const ls = g.localStorage as Storage | undefined
    if (ls && typeof ls.getItem !== 'function') {
      // Capture any `setItem` calls already wired up (Next.js internal) by
      // wrapping the original proxy for writes but providing no-op reads.
      const wrapped: Storage = {
        getItem: (_key: string) => null,
        setItem: (key: string, value: string) => {
          try { ls.setItem(key, value) } catch { /* ignore */ }
        },
        removeItem: (_key: string) => {},
        clear: () => {},
        key: (_index: number) => null,
        get length() { return 0 },
      }
      try {
        Object.defineProperty(g, 'localStorage', {
          value: wrapped,
          writable: true,
          configurable: true,
        })
      } catch {
        // If globalThis.localStorage is non-configurable we can't override it;
        // fall back to patching individual methods via the prototype chain.
        try {
          Object.defineProperty(Object.getPrototypeOf(ls), 'getItem', {
            value: () => null,
            writable: true,
            configurable: true,
          })
        } catch { /* best-effort */ }
      }
    }
  }
}
