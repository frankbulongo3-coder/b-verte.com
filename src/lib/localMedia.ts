import { mediaKind } from './mediaLimits';

const DB_NAME = 'bverte-local-media';
const STORE_NAME = 'files';
const DB_VERSION = 1;

interface StoredMedia {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  created_at: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local media storage.'));
  });
}

/**
 * Guest/demo posts cannot put a video into localStorage. Store the actual
 * blob in IndexedDB and keep only a tiny idb:// reference in the post.
 */
export async function storeLocalMedia(file: File): Promise<string> {
  const id = crypto.randomUUID();
  const kind = mediaKind(file) === 'video' ? 'video' : 'image';
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        id,
        blob: file,
        name: file.name,
        type: file.type,
        created_at: new Date().toISOString(),
      } satisfies StoredMedia);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not store local media.'));
      tx.onabort = () => reject(tx.error ?? new Error('Local media storage was aborted.'));
    });
    return `idb://${kind}/${id}`;
  } finally {
    db.close();
  }
}

export async function resolveLocalMediaUrl(path: string): Promise<string | null> {
  if (!path.startsWith('idb://')) return null;
  const id = path.slice('idb://'.length).split('/')[1];
  if (!id) return null;
  const db = await openDb();
  try {
    const record = await new Promise<StoredMedia | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result as StoredMedia | undefined);
      request.onerror = () => reject(request.error ?? new Error('Could not read local media.'));
    });
    if (!record?.blob) return null;
    return URL.createObjectURL(record.blob);
  } finally {
    db.close();
  }
}

export function isLocalMediaPath(path: string | null | undefined): boolean {
  return Boolean(path?.startsWith('idb://'));
}
