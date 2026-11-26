import { Directory, File, Paths } from 'expo-file-system';

import { createSnapshotStorage } from './snapshotStorage';

/** Must match the native backup-exclusion plugin. Never use cache for retained history. */
export function createLocalHistoryStorage() {
  const directory = new Directory(Paths.document, 'ozic-history');
  return createSnapshotStorage({
    async list() {
      if (!directory.exists) return [];
      return directory.list().map((entry) => entry.name);
    },
    async read(name) {
      return new File(directory, name).text();
    },
    async write(name, value) {
      directory.create({ intermediates: true, idempotent: true });
      await new File(directory, name).write(value);
    },
    async move(from, to) {
      await new File(directory, from).move(new File(directory, to));
    },
    async remove(name) {
      const file = new File(directory, name);
      if (file.exists) file.delete();
    },
  });
}
