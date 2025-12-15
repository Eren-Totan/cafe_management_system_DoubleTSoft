import { useState, useEffect } from 'react';
import api from '../services/api';
import { socket } from '../services/socket';
import { ChefHat, CheckCircle, Printer } from 'lucide-react';
import { printKitchenTicket } from '../utils/printKitchenTicket';

const STRICT_BAR_CATEGORIES = [
    'hot-drinks', 'cold-drinks', 'coffee', 'cocktail', 'hookah',
    'alcohol', 'beer', 'wine', 'vodka', 'gin', 'whiskey', 'raki',
    'meşrubat', 'alkol', 'nargile', 'bira', 'şarap', 'rakı', 'viski',
    'votka', 'cin', 'sıcak içecekler', 'soğuk içecekler', 'kahve', 'çay',
    'milkshake', 'smoothie', 'water', 'su', 'ice-cream', 'dondurma'
];

export default function Kitchen() {
    const [tables, setTables] = useState([]);

    useEffect(() => {
        fetchTables();

        socket.on('kitchenUpdate', () => {
            fetchTables();
        });

        return () => {
            socket.off('kitchenUpdate');
        };
    }, []);

    const fetchTables = async () => {
        try {
            const res = await api.get('/tables');
            // Sadece aktif siparişi olan, hazırlanacak MUTFAK ürünü olan ve durumu 'active' olan masaları filtrele
            const activeTables = res.data.filter(t =>
                t.currentOrder &&
                t.currentOrder &&
                t.currentOrder.kitchenStatus === 'active' &&
                t.currentOrder.items.some(i => i.quantity > i.preparedQuantity && !STRICT_BAR_CATEGORIES.includes(i.product?.category))
            );
            setTables(activeTables);
        } catch (error) {
            console.error(error);
        }
    };

    const handleReady = async (tableId, productId, quantity) => {
        // Optimistic UI Update
        const oldTables = [...tables];
        setTables(prevTables => {
            return prevTables.map(t => {
                if (t._id === tableId) {
                    const newOrder = { ...t.currentOrder };
                    newOrder.items = newOrder.items.map(item => {
                        if (item.product._id === productId) {
                            return { ...item, preparedQuantity: (item.preparedQuantity || 0) + quantity };
                        }
                        return item;
                    });
                    return { ...t, currentOrder: newOrder };
                }
                return t;
            }).filter(t => {
                // If all kitchen items for this table are done, remove the table from view immediately?
                // The current Filter logic in render is: if (pending <= 0) return null;
                // And if map returns all nulls, the table is still there but empty lines. 
                // However, fetchTables filters whole activeTables. 
                // Let's filter out tables if no pending items remain visible for kitchen.
                if (t._id === tableId) {
                    // Check if any kitchen items remain pending
                    const hasPending = t.currentOrder.items.some(i => {
                        // Logic from fetchTables:
                        const isKitchenItem = !STRICT_BAR_CATEGORIES.includes(i.product?.category);
                        if (!isKitchenItem) return false;
                        // Calculate NEW pending (we just updated this logic inside map, but doing it inside filter is tricky without the updated object)
                        // Actually, let's just use the map result.
                        return false; // See below
                    });
                }
                return true;
            });
        });

        // Simpler Optimistic Update: Just update the counts. The render logic handles hiding.
        // But if the user wants "instantly disappear", the render logic `if (pending <= 0)` handles it.
        // However, if the whole table becomes empty?

        try {
            // State update purely for fast feedback
            setTables(prev => prev.map(t => {
                if (t._id !== tableId) return t;
                return {
                    ...t,
                    currentOrder: {
                        ...t.currentOrder,
                        items: t.currentOrder.items.map(i =>
                            i.product._id === productId
                                ? { ...i, preparedQuantity: (i.preparedQuantity || 0) + quantity }
                                : i
                        )
                    }
                };
            }));

            await api.post(`/tables/${tableId}/order/ready`, { productId, quantity });
            // Socket update will trigger fetchTables, which syncs truth.
        } catch (error) {
            alert('Hata: ' + error.message);
            setTables(oldTables); // Revert on error
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <ChefHat className="text-primary" /> Mutfak Ekranı
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {tables.map(table => (
                    <div key={table._id} className="bg-dark-800 rounded-xl shadow-md border-l-4 border-primary overflow-hidden">
                        <div className="p-4 bg-dark-700 border-b border-dark-600 flex justify-between items-center">
                            <div>
                                <h2 className="font-bold text-lg text-white">{table.name || 'Kasa Satışı'}</h2>
                                <span className="text-xs font-mono bg-dark-600 text-slate-300 px-2 py-1 rounded">
                                    {new Date(table.currentOrder.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                            <button
                                onClick={() => printKitchenTicket(table.currentOrder, 'kitchen')}
                                className="text-slate-400 hover:text-white transition-colors"
                                title="Fiş Yazdır"
                            >
                                <Printer size={20} />
                            </button>
                        </div>
                        <div className="p-4 space-y-3">
                            {table.currentOrder.items.map((item, idx) => {
                                // Bar ürünlerini gizle
                                const category = item.product?.category;
                                if (STRICT_BAR_CATEGORIES.includes(category)) return null;

                                const pending = item.quantity - item.preparedQuantity;
                                if (pending <= 0) return null;

                                return (
                                    <div key={idx} className="flex justify-between items-center group border-b border-dark-700 last:border-0 pb-2 last:pb-0">
                                        <div>
                                            <div className="font-bold text-slate-200 text-lg">
                                                {item.name} <span className="text-primary">x{pending}</span>
                                            </div>
                                            {item.optionText && <div className="text-sm text-amber-400 italic">({item.optionText})</div>}
                                            {item.preparedQuantity > 0 && (
                                                <div className="text-xs text-green-400">
                                                    {item.preparedQuantity} hazırlandı
                                                </div>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => handleReady(table._id, item.product._id, 1)}
                                            className="p-2 bg-green-500/10 text-green-400 rounded-lg hover:bg-green-500/20 transition-colors"
                                            title="1 Adet Hazır"
                                        >
                                            <CheckCircle size={24} />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
                {tables.length === 0 && (
                    <div className="col-span-full text-center py-20 text-slate-500">
                        <ChefHat size={64} className="mx-auto mb-4 opacity-20" />
                        <p className="text-xl">Bekleyen sipariş yok.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
