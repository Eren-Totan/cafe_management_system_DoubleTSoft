import { useState, useEffect } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import { XCircle, TrendingUp, TrendingDown, Wallet } from 'lucide-react';

export default function Sales() {
    const [orders, setOrders] = useState([]);
    const [stats, setStats] = useState({
        totalSales: 0,
        totalExpenses: 0,
        netProfit: 0
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const [ordersRes, statsRes] = await Promise.all([
            api.get('/orders/today'),
            api.get('/reports/stats')
        ]);
        setOrders(ordersRes.data);
        setStats(statsRes.data);
    };

    const handleCancel = async (id) => {
        if (window.confirm('Bu satışı iptal etmek istediğine emin misin? Stoklar geri yüklenecek.')) {
            await api.put(`/orders/${id}/cancel`);
            fetchData();
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Günlük Satışlar</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-dark-800 p-6 rounded-xl shadow-sm border border-dark-700">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-green-500/10 text-green-400 rounded-full">
                            <TrendingUp size={24} />
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Toplam Ciro</p>
                            <p className="text-2xl font-bold text-white">{stats.totalSales.toFixed(2)} ₺</p>
                        </div>
                    </div>
                </div>

                <div className="bg-dark-800 p-6 rounded-xl shadow-sm border border-dark-700">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-red-500/10 text-red-400 rounded-full">
                            <TrendingDown size={24} />
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Toplam Gider</p>
                            <p className="text-2xl font-bold text-red-400">-{stats.totalExpenses.toFixed(2)} ₺</p>
                        </div>
                    </div>
                </div>

                <div className="bg-dark-800 p-6 rounded-xl shadow-sm border border-dark-700">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-500/10 text-blue-400 rounded-full">
                            <Wallet size={24} />
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Net Kâr</p>
                            <p className={`text-2xl font-bold ${stats.netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {stats.netProfit.toFixed(2)} ₺
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                <Table headers={['Fiş No', 'Tarih', 'Kasiyer', 'Tutar', 'Ödeme', 'Durum', 'İşlem']}>
                    {orders.map(order => (
                        <tr key={order._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                            <td className="p-4 font-mono text-sm text-slate-400">#{order._id.slice(-6)}</td>
                            <td className="p-4 text-sm text-slate-300">{new Date(order.createdAt).toLocaleTimeString('tr-TR')}</td>
                            <td className="p-4 text-sm text-slate-300">{order.cashier?.fullName || 'Bilinmiyor'}</td>
                            <td className="p-4 font-bold text-white">{order.totalAmount.toFixed(2)} ₺</td>
                            <td className="p-4">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${order.paymentMethod === 'cash' ? 'bg-green-500/10 text-green-400' : 'bg-orange-500/10 text-orange-400'}`}>
                                    {order.paymentMethod === 'cash' ? 'Nakit' : 'Kredi Kartı'}
                                </span>
                            </td>
                            <td className="p-4">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${order.status === 'completed' ? 'bg-blue-500/10 text-blue-400' : 'bg-red-500/10 text-red-400'}`}>
                                    {order.status === 'completed' ? 'Tamamlandı' : 'İptal'}
                                </span>
                            </td>
                            <td className="p-4">
                                {order.status === 'completed' && (
                                    <button onClick={() => handleCancel(order._id)} className="text-red-400 hover:bg-red-500/10 p-2 rounded" title="İptal Et">
                                        <XCircle size={20} />
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                </Table>
            </div>
        </div>
    );
}
