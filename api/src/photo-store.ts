import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface PhotoBytes {
  width: number;
  bytes: Buffer;
}

export interface PhotoStore {
  put(key: string, variants: readonly PhotoBytes[]): Promise<void>;
  read(key: string, width: number): Promise<Buffer | undefined>;
  remove(key: string): Promise<void>;
}

function groupPath(root: string, key: string): string {
  if (!/^[a-z0-9-]{1,80}$/.test(key)) throw new Error("Invalid photo storage key");
  return join(root, key);
}

export function localPhotoStore(root: string): PhotoStore {
  return {
    async put(key, variants) {
      const directory = groupPath(root, key);
      await mkdir(root, { recursive: true });
      await mkdir(directory);
      for (const { width, bytes } of variants) {
        await writeFile(join(directory, `${width}.webp`), bytes, { flag: "wx" });
      }
    },
    async read(key, width) {
      try {
        return await readFile(join(groupPath(root, key), `${width}.webp`));
      } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
        throw error;
      }
    },
    async remove(key) {
      await rm(groupPath(root, key), { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    },
  };
}

export async function retirePhoto(store: PhotoStore, key: string): Promise<void> {
  try {
    await store.remove(key);
  } catch {
    // The database no longer references the group. Retry transient storage failures
    // without turning a committed deletion into an error for the owner.
    setTimeout(() => { void retirePhoto(store, key); }, 30_000).unref();
  }
}
