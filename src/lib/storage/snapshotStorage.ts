export interface HistoryStorage {
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
}

/** A private directory. All names are generated here, never from stored content. */
export interface SnapshotFiles {
  list(): Promise<string[]>;
  read(name: string): Promise<string>;
  write(name: string, value: string): Promise<void>;
  move(from: string, to: string): Promise<void>;
  remove(name: string): Promise<void>;
}

const generation = (name: string) => {
  const match = /^history-(\d+)\.json$/.exec(name);
  const value = match ? Number(match[1]) : 0;
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
};

/**
 * Commit by renaming a fully written temp file to a NEW generation.
 * Never remove the last committed file before writing its replacement.
 * Always read the latest commit, even if corrupt: falling back could revive deletions.
 * The caller serializes operations; only one writer owns this app directory.
 */
export function createSnapshotStorage(files: SnapshotFiles): HistoryStorage {
  return {
    async read() {
      const names = (await files.list()).filter((name) => generation(name));
      names.sort((a, b) => generation(b) - generation(a));
      return names.length ? files.read(names[0]) : null;
    },
    async write(value) {
      const names = await files.list();
      const latest = names.reduce(
        (max, name) => Math.max(max, generation(name)),
        0,
      );
      if (latest >= Number.MAX_SAFE_INTEGER)
        throw new Error('Storage revision limit');
      const name = `history-${latest + 1}.json`;
      const temporary = `${name}.tmp`;
      await files.write(temporary, value);
      await files.move(temporary, name);
      // Removing old generations is part of success, particularly for user deletion.
      for (const old of names) {
        if (generation(old) || /^history-\d+\.json\.tmp$/.test(old)) {
          if (old !== temporary) await files.remove(old);
        }
      }
    },
  };
}
