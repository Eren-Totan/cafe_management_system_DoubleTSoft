import { useState, useEffect } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import { Coins, Wallet, ArrowRightLeft } from 'lucide-react';

export default function Tips() {
    const [users, setUsers] = useState([]);
    const [totalTips, setTotalTips] = useState(0);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [userRes, tipRes] = await Promise.all([
                api.get('/users'),
                api.get('/reports/tips')
            ]);
            setUsers(userRes.data);
            setTotalTips(tipRes.data.totalTips);
        } catch (error) {
            console.error(error);
        }
    };

    const handleTransferToExpenses = async () => {
        if (totalTips <= 0) return;
        if (!window.confirm(`${totalTips} ₺ tutarındaki bahşişi personele dağıtmak istiyor musunuz?`)) return;

        setLoading(true);
        try {
            const res = await api.post('/reports/tips/distribute');

            const { totalTips: distributedTotal, userCount, sharePerPerson } = res.data;
            alert(`İşlem Başarılı! 🎉\n\nToplam Dağıtılan: ${distributedTotal} ₺\nPersonel Sayısı: ${userCount}\nKişi Başı Düşen: ${sharePerPerson.toFixed(2)} ₺`);

            fetchData(); // Verileri yenile (Bahşiş sıfırlanmalı)
        } catch (error) {
            console.error(error);
            alert('Hata: ' + (error.response?.data?.message || error.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Finans & Maaş Yönetimi</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Bahşiş Kutusu */}
                <div className="bg-gradient-to-br from-yellow-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg border border-yellow-500/20 relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 bg-white/20 rounded-xl">
                                <Coins size={32} />
                            </div>
                            <div>
                                <p className="text-yellow-100 font-medium">Toplam Biriken Bahşiş</p>
                                <h2 className="text-3xl font-bold">{totalTips.toLocaleString()} ₺</h2>
                            </div>
                        </div>
                        <p className="text-sm text-white/80 mb-4">Bu ay biriken toplam bahşiş havuzu.</p>

                        <button
                            onClick={handleTransferToExpenses}
                            disabled={loading || totalTips <= 0}
                            className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ArrowRightLeft size={18} />
                            <span>Bahşişleri Maaşlara Dağıt</span>
                        </button>
                    </div>
                    <Coins className="absolute -bottom-8 -right-8 text-white/10" size={150} />
                </div>

                {/* Toplam Maaş Yükü */}
                <div className="bg-dark-800 rounded-2xl p-6 shadow-sm border border-dark-700">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
                            <Wallet size={32} />
                        </div>
                        <div>
                            <p className="text-slate-400 font-medium">Tahmini Aylık Maaş Yükü</p>
                            <h2 className="text-3xl font-bold text-white">
                                {users.reduce((acc, user) => acc + (user.salaryType === 'monthly' ? user.salaryAmount : user.salaryAmount * (user.monthlyHours || 160)), 0).toLocaleString()} ₺
                            </h2>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500">*Saatlik çalışanlar için aylık 160 saat baz alınmıştır.</p>
                </div>
            </div>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                <div className="p-4 border-b border-dark-700">
                    <h3 className="font-bold text-lg text-white">Personel Maaş Listesi</h3>
                </div>
                <Table headers={['Personel', 'Rol', 'Maaş Tipi', 'Birim Ücret', 'Tahmini Aylık']}>
                    {users.map(user => (
                        <tr key={user._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                            <td className="p-4 font-medium text-slate-200">{user.fullName}</td>
                            <td className="p-4 capitalize text-slate-400">{user.role}</td>
                            <td className="p-4 capitalize">
                                <span className={`px-2 py-1 rounded text-xs font-bold ${user.salaryType === 'monthly' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>
                                    {user.salaryType === 'hourly' ? 'Saatlik' : 'Aylık'}
                                </span>
                            </td>
                            <td className="p-4 font-bold text-white">{user.salaryAmount} ₺</td>
                            <td className="p-4 text-slate-300">
                                {user.salaryType === 'monthly' ? user.salaryAmount : user.salaryAmount * (user.monthlyHours || 160)} ₺
                            </td>
                        </tr>
                    ))}
                </Table>
            </div>
        </div>
    );
}
