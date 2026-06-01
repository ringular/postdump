// Web storage adapter — uses localStorage for zustand persist.
// Metro's platform-specific resolver loads this file for web builds
// and storageAdapter.ts for native builds. AsyncStorage is NEVER in the web bundle.

interface StorageAdapter {
  getItem(name: string): string | null | Promise<string | null>;
  setItem(name: string, value: string): void | Promise<void>;
  removeItem(name: string): void | Promise<void>;
}

const storageAdapter: StorageAdapter = {
  getItem: (k) => {
    try { return localStorage.getItem(k); } catch { return null; }
  },
  setItem: (k, v) => {
    try { localStorage.setItem(k, v); } catch { /* ignore quota errors */ }
  },
  removeItem: (k) => {
    try { localStorage.removeItem(k); } catch { /* ignore */ }
  },
};

export default storageAdapter;
