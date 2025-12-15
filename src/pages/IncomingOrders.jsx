import { useState, useEffect } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import { Truck, CheckCircle, XCircle, Clock } from 'lucide-react';

export default function IncomingOrders() {
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const res = await api.get('/supply-orders?status=pending');
            setOrders(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleReceive = async (id) => {
        if (window.confirm('Bu siparişin geldiğini ve stoklara ekleneceğini onaylıyor musun?')) {
            try {
                await api.put(`/supply-orders/${id}/receive`);
                fetchOrders();
                alert('Sipariş onaylandı, stok ve gider işlendi.');
            } catch (error) {
                alert('Hata: ' + error.message);
            }
        }
    };

    const handleCancel = async (id) => {
        if (window.confirm('Bu siparişi iptal etmek istediğine emin misin?')) {
            try {
                await api.put(`/supply-orders/${id}/cancel`);
                fetchOrders();
            } catch (error) {
                alert('Hata: ' + error.message);
            }
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Truck className="text-primary" /> Gelecek Siparişler
            </h1>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                <Table headers={['Hammadde', 'Miktar', 'Tedarikçi', 'Sipariş Veren', 'Tarih', 'İşlemler']}>
                    {orders.map(order => (
                        <tr key={order._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                            <td className="p-4 font-medium text-white">{order.ingredient?.name}</td>
                            <td className="p-4 font-bold text-slate-200">{order.quantity} {order.ingredient?.unit}</td>
                            <td className="p-4 text-slate-400">{order.supplier || '-'}</td>
                            <td className="p-4 text-sm text-slate-300">{order.orderedBy?.fullName}</td>
                            <td className="p-4 text-sm text-slate-500">
                                {new Date(order.createdAt).toLocaleDateString('tr-TR')}
                            </td>
                            <td className="p-4 flex gap-2">
                                <button
                                    onClick={() => handleReceive(order._id)}
                                    className="px-3 py-1 bg-green-500/10 text-green-400 rounded-lg hover:bg-green-500/20 text-sm font-medium flex items-center gap-1 transition-colors"
                                >
                                    <CheckCircle size={16} /> Geldi
                                </button>
                                <button
                                    onClick={() => handleCancel(order._id)}
                                    className="px-3 py-1 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 text-sm font-medium flex items-center gap-1 transition-colors"
                                >
                                    <XCircle size={16} /> İptal
                                </button>
                            </td>
                        </tr>
                    ))}
                </Table>
                {orders.length === 0 && (
                    <div className="p-8 text-center text-slate-500 flex flex-col items-center gap-2">
                        <Clock size={48} className="text-slate-600 opacity-20" />
                        <p>Bekleyen sipariş yok.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
