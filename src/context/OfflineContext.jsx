import { createContext, useState, useEffect, useContext } from 'react';
import { addToSyncQueue, getSyncQueue, clearSyncQueueItem } from '../services/db';
import api from '../services/api';

const OfflineContext = createContext();

export const OfflineProvider = ({ children }) => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [isSyncing, setIsSyncing] = useState(false);

    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            syncUpdates();
        };

        const handleOffline = () => {
            setIsOnline(false);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const syncUpdates = async () => {
        if (isSyncing) return;
        setIsSyncing(true);
        console.log('[Sync] Starting sync process...');

        try {
            const queue = await getSyncQueue();
            if (queue.length === 0) {
                console.log('[Sync] Queue is empty.');
                setIsSyncing(false);
                return;
            }

            console.log(`[Sync] Found ${queue.length} items to sync.`);

            for (const item of queue) {
                try {
                    // Replay the request
                    await api({
                        method: item.method,
                        url: item.url,
                        data: item.data,
                        // Avoid infinite loop if this fails again
                        headers: { ...item.headers, 'X-Is-Retry': 'true' }
                    });

                    // If successful, remove from queue
                    await clearSyncQueueItem(item.id);
                    console.log(`[Sync] Item ${item.id} synced successfully.`);
                } catch (error) {
                    console.error(`[Sync] Failed to sync item ${item.id}:`, error);
                    // Leave in queue to try again later? Or move to 'dead letter queue'?
                    // For now, leave it.
                }
            }
            // alert('Offline işlemler senkronize edildi!');
        } catch (error) {
            console.error('[Sync] Error during sync:', error);
        } finally {
            setIsSyncing(false);
        }
    };

    const addOfflineAction = async (method, url, data) => {
        try {
            await addToSyncQueue({ method, url, data });
            console.log('[Offline] Action queued:', { method, url });
        } catch (error) {
            console.error('[Offline] Failed to queue action:', error);
        }
    };

    return (
        <OfflineContext.Provider value={{ isOnline, isSyncing, addOfflineAction }}>
            {children}
            {!isOnline && (
                <div className="fixed bottom-4 left-4 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 animate-pulse">
                    İnternet bağlantısı yok. Çevrimdışı moddasınız.
                </div>
            )}
            {isSyncing && (
                <div className="fixed bottom-4 left-4 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Veriler senkronize ediliyor...
                </div>
            )}
        </OfflineContext.Provider>
    );
};

export const useOffline = () => useContext(OfflineContext);
