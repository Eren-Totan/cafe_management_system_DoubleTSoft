import { useState, useEffect } from 'react';
import api from '../services/api';
import { socket } from '../services/socket';
import Table from '../components/ui/Table';
import { CheckCircle, XCircle, Clock, Bell, ChefHat, Wine } from 'lucide-react';

export default function CustomerOrders() {
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        fetchOrders();

        // Socket listener for new orders
        socket.on('newOrder', () => {
            fetchOrders();
        });

        // Polling as fallback (every 30 seconds instead of 10)
        const interval = setInterval(fetchOrders, 30000);

        return () => {
            clearInterval(interval);
            socket.off('newOrder');
        };
    }, []);

    const fetchOrders = async () => {
        try {
            const res = await api.get('/orders?status=pending,active');
            // Sadece pending olanları veya active olup henüz tamamlanmamış (hazırlanmamış) olanları gösterelim mi?
            // Kullanıcı "hazırlandı diye bildirim düşür" dediği için active olanları da çekmemiz lazım.
            // Ancak active olanlar çok fazla olabilir. Şimdilik sadece pending ve active olanları çekelim.
            // Backend'de status=pending,active desteği yoksa backend'i güncellememiz gerekebilir.
            // Şimdilik sadece pending çekiyor, bunu düzeltelim.
            setOrders(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleStatusChange = async (id, status, target = 'all') => {
        try {
            await api.put(`/orders/${id}/status`, { status, target });
            fetchOrders();
            // alert(status === 'active' ? 'Sipariş ilgili birimlere iletildi.' : 'Sipariş iptal edildi.');
        } catch (error) {
            alert('Hata: ' + (error.response?.data?.message || error.message));
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-100px)] overflow-hidden">
            {/* Sol Panel: Hazır Siparişler */}
            <div className="w-full lg:w-1/3 bg-dark-800 rounded-xl shadow-sm border border-dark-700 flex flex-col h-1/3 lg:h-auto order-2 lg:order-1">
                <div className="p-4 border-b border-dark-700 flex items-center gap-2 bg-green-500/10 shrink-0">
                    <CheckCircle className="text-green-400" />
                    <h2 className="font-bold text-white text-lg">Hazır Siparişler</h2>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {orders.filter(o => o.items.some(i => i.preparedQuantity > 0)).map(order => (
                        <div key={order._id} className="bg-dark-700 p-4 rounded-lg border border-dark-600">
                            <div className="flex justify-between items-start mb-2">
                                <span className="font-bold text-white text-lg">{order.table?.name}</span>
                                <span className="text-xs text-slate-400">{new Date(order.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <ul className="space-y-2">
                                {order.items.filter(i => i.preparedQuantity > 0).map((item, idx) => (
                                    <li key={idx} className="flex justify-between items-center text-sm">
                                        <span className="text-slate-200">{item.name}</span>
                                        <span className="bg-green-500/20 text-green-400 px-2 py-0.5 rounded text-xs font-bold">
                                            {item.preparedQuantity} Hazır
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                    {orders.filter(o => o.items.some(i => i.preparedQuantity > 0)).length === 0 && (
                        <div className="text-center text-slate-500 py-10">
                            <CheckCircle size={48} className="mx-auto mb-2 opacity-20" />
                            <p>Hazır sipariş yok.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Sağ Panel: Tüm Siparişler */}
            <div className="w-full lg:w-2/3 space-y-6 overflow-y-auto h-2/3 lg:h-auto order-1 lg:order-2">
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Bell className="text-primary" /> Müşteri Siparişleri (QR)
                </h1>

                <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                    <Table headers={['Masa', 'Ürünler', 'Tutar', 'Saat', 'İşlemler']}>
                        {orders.map(order => (
                            <tr key={order._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                                <td className="p-4 font-bold text-white text-lg">{order.table?.name || 'Bilinmeyen Masa'}</td>
                                <td className="p-4">
                                    <ul className="text-sm text-slate-300 space-y-1">
                                        {order.items.map((item, idx) => (
                                            <li key={idx}>
                                                <span className="font-bold text-primary">{item.quantity}x</span> {item.name}
                                                {item.optionText && <p className="text-xs text-slate-400 pl-5">{item.optionText}</p>}
                                            </li>
                                        ))}
                                    </ul>
                                </td>
                                <td className="p-4 font-bold text-white">
                                    {order.items.reduce((acc, item) => acc + (item.price * item.quantity * (1 + (item.vatRate || 0) / 100)), 0).toFixed(2)} ₺
                                </td>
                                <td className="p-4 text-sm text-slate-500">
                                    {new Date(order.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                                </td>
                                <td className="p-4 flex gap-2 items-start">
                                    {(() => {
                                        // Hazır olan ürünleri kontrol et
                                        const allItemsPrepared = order.items.every(i => i.preparedQuantity >= i.quantity);
                                        const someItemsPrepared = order.items.some(i => i.preparedQuantity > 0);

                                        if (allItemsPrepared) {
                                            return (
                                                <div className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg font-bold flex items-center gap-2 border border-green-500/30">
                                                    <CheckCircle size={18} /> Hazırlandı
                                                </div>
                                            );
                                        }

                                        const hasKitchenItems = order.items.some(i => {
                                            const cat = i.product?.category;
                                            return !cat || !['hot-drinks', 'cold-drinks', 'coffee', 'cocktail', 'hookah'].includes(cat);
                                        });
                                        const hasBarItems = order.items.some(i => {
                                            const cat = i.product?.category;
                                            return cat && ['hot-drinks', 'cold-drinks', 'coffee', 'cocktail', 'hookah'].includes(cat);
                                        });

                                        // Status Check
                                        const isKitchenActive = order.kitchenStatus === 'active';
                                        const isBarActive = order.barStatus === 'active';

                                        return (
                                            <div className="flex flex-col gap-2 w-full">
                                                {someItemsPrepared && (
                                                    <div className="text-xs text-green-400 font-medium mb-1 flex items-center gap-1">
                                                        <CheckCircle size={12} /> Bazı ürünler hazır
                                                    </div>
                                                )}

                                                {/* Mutfak Butonu / Durumu */}
                                                {isKitchenActive ? (
                                                    <div className="px-4 py-2 bg-orange-500/20 text-orange-400 rounded-lg font-bold flex items-center gap-2 border border-orange-500/30 justify-center text-sm">
                                                        <Clock size={16} /> Mutfak: Hazırlanıyor
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => handleStatusChange(order._id, 'active', 'kitchen')}
                                                        className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-bold flex items-center gap-2 transition-colors w-full justify-center text-sm"
                                                    >
                                                        <ChefHat size={18} /> Mutfağa İlet
                                                    </button>
                                                )}

                                                {/* Bar Butonu / Durumu */}
                                                {isBarActive ? (
                                                    <div className="px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg font-bold flex items-center gap-2 border border-purple-500/30 justify-center text-sm">
                                                        <Clock size={16} /> Bar: Hazırlanıyor
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => handleStatusChange(order._id, 'active', 'bar')}
                                                        className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 font-bold flex items-center gap-2 transition-colors w-full justify-center text-sm"
                                                    >
                                                        <Wine size={18} /> Bara İlet
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })()}
                                    <button
                                        onClick={() => handleStatusChange(order._id, 'cancelled')}
                                        className="px-4 py-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 font-medium flex items-center gap-1 transition-colors h-fit"
                                    >
                                        <XCircle size={18} /> Reddet
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </Table>
                    {orders.length === 0 && (
                        <div className="p-12 text-center text-slate-500 flex flex-col items-center gap-3">
                            <Clock size={48} className="text-slate-600 opacity-20" />
                            <p>Bekleyen yeni sipariş yok.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
