const DB_NAME = 'ventra';
const DB_VERSION = 1;
const STORE = 'rundown_snapshots';
const LOCAL_PREFIX = 'rundown:';

function openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB unavailable'));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            const db = request.result;

            if (!db.objectStoreNames.contains(STORE)) {
                db.createObjectStore(STORE);
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
    });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
    });
}

export async function loadRundownCache<T>(key: string): Promise<T | null> {
    try {
        const db = await openDatabase();
        const transaction = db.transaction(STORE, 'readonly');
        const result = await requestResult<T | undefined>(transaction.objectStore(STORE).get(key));
        db.close();

        if (result !== undefined) {
            return result;
        }
    } catch {
        // fall through to localStorage
    }

    try {
        const raw = localStorage.getItem(LOCAL_PREFIX + key);

        return raw ? (JSON.parse(raw) as T) : null;
    } catch {
        return null;
    }
}

export async function saveRundownCache<T>(key: string, value: T): Promise<void> {
    try {
        const db = await openDatabase();
        const transaction = db.transaction(STORE, 'readwrite');
        await requestResult(transaction.objectStore(STORE).put(value, key));
        db.close();
    } catch {
        // fall through to localStorage
    }

    try {
        localStorage.setItem(LOCAL_PREFIX + key, JSON.stringify(value));
    } catch {
        // storage unavailable; offline cache is best effort
    }
}
