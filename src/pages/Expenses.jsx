import { useState, useEffect } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Plus, Trash2, Wallet, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

export default function Expenses() {
    const [expenses, setExpenses] = useState([]);
    const [summary, setSummary] = useState({ totalSales: 0, totalExpenses: 0, netProfit: 0 }); // [NEW]
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        category: 'supplies',
        frequency: 'onetime' // [NEW]
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [expRes, sumRes] = await Promise.all([
                api.get('/expenses'),
                api.get('/reports/monthly-summary') // [NEW]
            ]);
            setExpenses(expRes.data);
            setSummary(sumRes.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/expenses', formData);
            setIsModalOpen(false);
            setFormData({ description: '', amount: '', category: 'supplies', frequency: 'onetime' });
            fetchData();
            alert('Gider eklendi.');
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Bu gideri silmek istediğinize emin misiniz?')) {
            try {
                await api.delete(`/expenses/${id}`);
                fetchData();
            } catch (error) {
                alert('Hata: ' + error.message);
            }
        }
    };

    const categoryLabels = {
        rent: 'Kira',
        bills: 'Fatura',
        salary: 'Maaş',
        supplies: 'Malzeme',
        other: 'Diğer',
        tip_distribution: 'Bahşiş Dağıtımı'
    };

    const frequencyLabels = {
        onetime: 'Tek Seferlik',
        daily: 'Günlük',
        weekly: 'Haftalık',
        monthly: 'Aylık',
        yearly: 'Yıllık'
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2 mb-6">
                <Wallet className="text-primary" /> Finans & Gider Yönetimi
            </h1>

            {/* [NEW] DASHBOARD CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Gelir Kartı */}
                <div className="bg-dark-800 p-6 rounded-xl border border-dark-700 relative overflow-hidden group hover:border-green-500/50 transition-colors">
                    <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <TrendingUp size={64} className="text-green-500" />
                    </div>
                    <p className="text-slate-400 text-sm font-medium">Bu Ayki Gelir</p>
                    <p className="text-3xl font-bold text-green-400 mt-1">
                        +{summary.totalSales.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                    </p>
                </div>

                {/* Gider Kartı */}
                <div className="bg-dark-800 p-6 rounded-xl border border-dark-700 relative overflow-hidden group hover:border-red-500/50 transition-colors">
                    <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <TrendingDown size={64} className="text-red-500" />
                    </div>
                    <p className="text-slate-400 text-sm font-medium">Bu Ayki Gider</p>
                    <p className="text-3xl font-bold text-red-400 mt-1">
                        -{summary.totalExpenses.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                    </p>
                </div>

                {/* Kazanç Kartı */}
                <div className="bg-dark-800 p-6 rounded-xl border border-dark-700 relative overflow-hidden group hover:border-blue-500/50 transition-colors">
                    <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <DollarSign size={64} className="text-blue-500" />
                    </div>
                    <p className="text-slate-400 text-sm font-medium">Net Cepte Kalan (Kazanç)</p>
                    <p className={`text-3xl font-bold mt-1 ${summary.netProfit >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
                        {summary.netProfit >= 0 ? '+' : ''}{summary.netProfit.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                    </p>
                </div>
            </div>

            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Gider Listesi</h2>
                <Button onClick={() => setIsModalOpen(true)}>
                    <Plus size={20} className="mr-2 inline" /> Yeni Gider Ekle
                </Button>
            </div>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                <Table headers={['Tarih', 'Açıklama', 'Kategori', 'Sıklık', 'Tutar', 'İşlem']}>
                    {expenses.map(expense => (
                        <tr key={expense._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                            <td className="p-4 text-sm text-slate-300">{new Date(expense.date).toLocaleDateString('tr-TR')}</td>
                            <td className="p-4 font-medium text-white">{expense.description}</td>
                            <td className="p-4">
                                <span className="px-2 py-1 rounded text-xs font-bold bg-dark-700 text-slate-300 border border-dark-600">
                                    {categoryLabels[expense.category] || expense.category}
                                </span>
                            </td>
                            <td className="p-4 text-sm text-slate-400">
                                {expense.frequency ? frequencyLabels[expense.frequency] : 'Tek Seferlik'}
                            </td>
                            <td className="p-4 font-bold text-red-400">-{expense.amount.toFixed(2)} ₺</td>
                            <td className="p-4">
                                <button
                                    onClick={() => handleDelete(expense._id)}
                                    className="p-2 text-red-400 hover:bg-red-500/10 rounded-full transition-colors"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </td>
                        </tr>
                    ))}
                </Table>
                {expenses.length === 0 && (
                    <div className="p-8 text-center text-slate-500">Henüz gider kaydı yok.</div>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Yeni Gider Ekle">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Açıklama</label>
                        <input
                            type="text"
                            required
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Tutar (TL)</label>
                        <input
                            type="number"
                            required
                            min="0"
                            step="0.01"
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            value={formData.amount}
                            onChange={e => setFormData({ ...formData, amount: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Kategori</label>
                        <select
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            value={formData.category}
                            onChange={e => setFormData({ ...formData, category: e.target.value })}
                        >
                            <option value="supplies">Malzeme</option>
                            <option value="bills">Fatura (Elektrik, Su, vb.)</option>
                            <option value="rent">Kira</option>
                            <option value="salary">Personel Maaşı</option>
                            <option value="other">Diğer</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Sıklık (Tekrar)</label>
                        <select
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            value={formData.frequency}
                            onChange={e => setFormData({ ...formData, frequency: e.target.value })}
                        >
                            <option value="onetime">Tek Seferlik</option>
                            <option value="daily">Günlük</option>
                            <option value="weekly">Haftalık</option>
                            <option value="monthly">Aylık</option>
                            <option value="yearly">Yıllık</option>
                        </select>
                    </div>
                    <Button type="submit" className="w-full py-3">Kaydet</Button>
                </form>
            </Modal>
        </div>
    );
}
