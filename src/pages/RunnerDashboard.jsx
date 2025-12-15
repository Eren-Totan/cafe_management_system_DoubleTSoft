import { useState, useEffect } from 'react';
import api from '../services/api';
import { Utensils, CheckSquare, Clock } from 'lucide-react';

export default function RunnerDashboard() {
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 10000);
        return () => clearInterval(interval);
    }, []);

    const fetchOrders = async () => {
        try {
            // Runner should see 'active' orders (approved by cashier)
            const res = await api.get('/orders?status=active');
            setOrders(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const markAsServed = async (id) => {
        if (window.confirm('Siparişin teslim edildiğini onaylıyor musun?')) {
            try {
                // In a real app, we might have a 'served' status or 'completed'
                // For now, let's mark as 'completed' which removes it from active list
                await api.put(`/orders/${id}/status`, { status: 'completed' });
                fetchOrders();
            } catch (error) {
                alert('Hata: ' + error.message);
            }
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Utensils className="text-primary" /> Runner Paneli
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {orders.map(order => (
                    <div key={order._id} className="bg-dark-800 rounded-xl p-6 border border-dark-700 shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 bg-primary text-dark-900 text-xs font-bold px-3 py-1 rounded-bl-xl">
                            {new Date(order.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                        </div>

                        <div className="mb-4">
                            <h2 className="text-2xl font-bold text-white mb-1">{order.table?.name || 'Masa ?'}</h2>
                            <p className="text-slate-400 text-sm">Sipariş #{order._id.slice(-4)}</p>
                        </div>

                        <div className="space-y-3 mb-6">
                            {order.items.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center border-b border-dark-700 pb-2 last:border-0">
                                    <div className="flex items-center gap-2">
                                        <span className="bg-dark-700 text-white w-6 h-6 flex items-center justify-center rounded text-sm font-bold">
                                            {item.quantity}
                                        </span>
                                        <div className="flex flex-col">
                                            <span className="text-slate-200">{item.name}</span>
                                            {item.optionText && <span className="text-xs text-amber-500">({item.optionText})</span>}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={() => markAsServed(order._id)}
                            className="w-full py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-colors"
                        >
                            <CheckSquare size={20} /> Teslim Edildi
                        </button>
                    </div>
                ))}
            </div>

            {orders.length === 0 && (
                <div className="flex flex-col items-center justify-center h-64 text-slate-500">
                    <Clock size={64} className="mb-4 opacity-20" />
                    <p className="text-xl">Şu an aktif sipariş yok.</p>
                </div>
            )}
        </div>
    );
}
