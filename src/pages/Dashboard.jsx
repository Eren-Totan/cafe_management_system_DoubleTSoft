import { useEffect, useState } from 'react';
import api from '../services/api';
import Card from '../components/ui/Card';
import { DollarSign, ShoppingBag, CreditCard, Banknote } from 'lucide-react';

export default function Dashboard() {
    const [stats, setStats] = useState({
        totalSales: 0,
        orderCount: 0,
        cashSales: 0,
        creditCardSales: 0
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/reports/stats');
                setStats(res.data);
            } catch (error) {
                console.error("İstatistikler alınamadı:", error);
            }
        };
        fetchStats();
    }, []);

    const StatCard = ({ title, value, icon: Icon, color }) => (
        <Card className="flex items-center gap-4">
            <div className={`p-3 rounded-full ${color} text-white`}>
                <Icon size={24} />
            </div>
            <div>
                <p className="text-sm text-slate-400">{title}</p>
                <h3 className="text-2xl font-bold text-white">{value}</h3>
            </div>
        </Card>
    );

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Genel Bakış</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Bugünkü Ciro (KDV Dahil)"
                    value={`${(stats.totalSales || 0).toFixed(2)} ₺`}
                    icon={DollarSign}
                    color="bg-primary"
                />
                <StatCard
                    title="Toplam Sipariş"
                    value={stats.orderCount || 0}
                    icon={ShoppingBag}
                    color="bg-purple-500"
                />
                <StatCard
                    title="Nakit Satış"
                    value={`${(stats.cashSales || 0).toFixed(2)} ₺`}
                    icon={Banknote}
                    color="bg-green-500"
                />
                <StatCard
                    title="Kredi Kartı"
                    value={`${(stats.creditCardSales || 0).toFixed(2)} ₺`}
                    icon={CreditCard}
                    color="bg-orange-500"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Hızlı İşlemler">
                    <div className="grid grid-cols-2 gap-4">
                        <a href="/pos" className="p-4 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-lg text-center hover:bg-blue-500/20 transition-colors font-medium">
                            Yeni Satış Yap
                        </a>
                        <a href="/products" className="p-4 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded-lg text-center hover:bg-orange-500/20 transition-colors font-medium">
                            Ürün Ekle
                        </a>
                    </div>
                </Card>

                <Card title="Sistem Durumu">
                    <div className="space-y-2">
                        <div className="flex justify-between items-center p-2 bg-green-500/10 text-green-400 border border-green-500/20 rounded">
                            <span>Server Bağlantısı</span>
                            <span className="font-bold">Aktif</span>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded">
                            <span>Veritabanı</span>
                            <span className="font-bold">Bağlı</span>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}
