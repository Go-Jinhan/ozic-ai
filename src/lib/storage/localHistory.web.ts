import type { HistoryStorage } from './snapshotStorage';
export function createLocalHistoryStorage(): HistoryStorage {
  const key = 'ozic-local-history-v1';
  return {
    async read() {
      return localStorage.getItem(key);
    },
    async write(value) {
      localStorage.setItem(key, value);
    },
  };
}
