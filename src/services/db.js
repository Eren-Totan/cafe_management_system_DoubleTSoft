import { openDB } from 'idb';

const DB_NAME = 'CafePOS_DB';
const DB_VERSION = 1;

export const initDB = async () => {
    return openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
            // Store for offline write operations (failed POST/PUT requests)
            if (!db.objectStoreNames.contains('syncQueue')) {
                db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
            }
            // Store for caching critical data (products, categories, users)
            if (!db.objectStoreNames.contains('products')) {
                db.createObjectStore('products', { keyPath: '_id' });
            }
            if (!db.objectStoreNames.contains('categories')) {
                db.createObjectStore('categories', { keyPath: '_id' });
            }
            if (!db.objectStoreNames.contains('tables')) {
                db.createObjectStore('tables', { keyPath: '_id' });
            }
        },
    });
};

export const addToSyncQueue = async (request) => {
    const db = await initDB();
    const tx = db.transaction('syncQueue', 'readwrite');
    await tx.store.add({
        ...request,
        timestamp: Date.now()
    });
    await tx.done;
};

export const getSyncQueue = async () => {
    const db = await initDB();
    return db.getAll('syncQueue');
};

export const clearSyncQueueItem = async (id) => {
    const db = await initDB();
    await db.delete('syncQueue', id);
};

// Generic cache helpers
export const cacheData = async (storeName, data) => {
    const db = await initDB();
    const tx = db.transaction(storeName, 'readwrite');
    await Promise.all(data.map(item => tx.store.put(item)));
    await tx.done;
};

export const getCachedData = async (storeName) => {
    const db = await initDB();
    return db.getAll(storeName);
};
