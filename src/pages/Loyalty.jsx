import { useState, useEffect } from 'react';
import api from '../services/api';
import { Ticket, Search, Plus, Trophy, History } from 'lucide-react';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';

export default function Loyalty() {
    const [customers, setCustomers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [stats, setStats] = useState({ totalCustomers: 0, totalPoints: 0 });

    // Modal
    const [selectedCustomer, setSelectedCustomer] = useState(null); // null ise manuel giriş
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [actionType, setActionType] = useState('earn'); // earn | redeem
    const [amount, setAmount] = useState('');

    // Manual Input State
    const [manualPhone, setManualPhone] = useState('');
    const [manualName, setManualName] = useState('');

    useEffect(() => {
        fetchCustomers();
    }, []);

    const fetchCustomers = async () => {
        try {
            const res = await api.get('/loyalty');
            setCustomers(res.data);

            // Hesaplamalar
            const totalPts = res.data.reduce((acc, curr) => acc + curr.points, 0);
            setStats({ totalCustomers: res.data.length, totalPoints: totalPts });
        } catch (error) {
            console.error("Müşteriler alınamadı", error);
        }
    };

    const handleTransaction = async (e) => {
        e.preventDefault();
        try {
            const phone = selectedCustomer ? selectedCustomer.phoneNumber : manualPhone;
            const name = selectedCustomer ? selectedCustomer.fullName : manualName;

            await api.post(`/loyalty/${actionType}`, {
                phoneNumber: phone,
                amount: Number(amount),
                fullName: name
            });
            setIsModalOpen(false);
            setAmount('');
            setManualPhone('');
            setManualName('');
            fetchCustomers();
            alert('İşlem başarılı!');
        } catch (error) {
            console.error(error);
            alert('Hata: ' + (error.response?.data?.message || error.message));
        }
    };

    const openManualTransaction = () => {
        setSelectedCustomer(null);
        setActionType('earn'); // Yeni müşteri için varsayılan earn
        setManualPhone('');
        setManualName('');
        setAmount('');
        setIsModalOpen(true);
    };

    const filteredCustomers = customers.filter(c =>
        c.phoneNumber.includes(searchTerm) || c.fullName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Ticket className="text-primary" /> Sadakat Sistemi
                </h1>
                <Button onClick={openManualTransaction} variant="primary" className="flex items-center gap-2">
                    <Plus size={18} /> Hızlı İşlem / Yeni Müşteri
                </Button>
            </div>

            {/* İstatistikler */}
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-dark-800 p-4 rounded-xl border border-dark-700">
                    <p className="text-slate-400 text-sm">Toplam Müşteri</p>
                    <p className="text-2xl font-bold text-white">{stats.totalCustomers}</p>
                </div>
                <div className="bg-dark-800 p-4 rounded-xl border border-dark-700">
                    <p className="text-slate-400 text-sm">Dağıtılan Puan</p>
                    <p className="text-2xl font-bold text-primary">{stats.totalPoints}</p>
                </div>
            </div>

            {/* Arama ve Liste */}
            <div className="bg-dark-800 p-6 rounded-xl border border-dark-700 min-h-[500px]">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-bold text-white">Müşteri Listesi</h2>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Tel No veya İsim..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-dark-900 border border-dark-600 pl-10 pr-4 py-2 rounded-lg text-white outline-none focus:border-primary w-64"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-slate-300">
                        <thead className="text-xs uppercase bg-dark-900 text-slate-500">
                            <tr>
                                <th className="p-3 rounded-l-lg">Sıra</th>
                                <th className="p-3">Müşteri</th>
                                <th className="p-3">Telefon</th>
                                <th className="p-3">Puan</th>
                                <th className="p-3 rounded-r-lg text-right">İşlemler</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-700">
                            {filteredCustomers.map((customer, index) => (
                                <tr key={customer._id} className="hover:bg-dark-700/50 transition">
                                    <td className="p-3 font-mono text-slate-500">#{index + 1}</td>
                                    <td className="p-3 font-bold text-white">{customer.fullName}</td>
                                    <td className="p-3 font-mono">{customer.phoneNumber}</td>
                                    <td className="p-3">
                                        <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-bold">
                                            {customer.points} P
                                        </span>
                                    </td>
                                    <td className="p-3 text-right">
                                        <button
                                            onClick={() => { setSelectedCustomer(customer); setActionType('earn'); setIsModalOpen(true); }}
                                            className="text-green-400 hover:bg-green-500/10 px-3 py-1 rounded mr-2 text-sm"
                                        >
                                            + Ekle
                                        </button>
                                        <button
                                            onClick={() => { setSelectedCustomer(customer); setActionType('redeem'); setIsModalOpen(true); }}
                                            className="text-red-400 hover:bg-red-500/10 px-3 py-1 rounded text-sm"
                                        >
                                            - Harca
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredCustomers.length === 0 && (
                        <div className="text-center py-12 text-slate-500">
                            Kayıt bulunamadı.
                        </div>
                    )}
                </div>
            </div>

            {/* İşlem Modalı */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={selectedCustomer ? (actionType === 'earn' ? 'Puan Yükle' : 'Puan Harca') : 'Yeni İşlem / Müşteri'}>
                <form onSubmit={handleTransaction} className="space-y-4">

                    {selectedCustomer ? (
                        <div className="bg-dark-900 p-4 rounded-lg border border-dark-600 text-center">
                            <p className="text-slate-400 text-sm">Müşteri</p>
                            <p className="font-bold text-white text-lg">{selectedCustomer.fullName}</p>
                            <p className="font-mono text-primary">{selectedCustomer.phoneNumber}</p>
                            <p className="mt-2 text-sm">Mevcut Puan: <span className="font-bold">{selectedCustomer.points}</span></p>
                        </div>
                    ) : (
                        <div className="space-y-4 bg-dark-900 p-4 rounded-lg border border-dark-600">
                            <div>
                                <label className="block text-sm font-medium mb-1 text-slate-400">Telefon Numarası</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="05..."
                                    value={manualPhone}
                                    onChange={(e) => setManualPhone(e.target.value)}
                                    className="w-full bg-dark-800 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1 text-slate-400">Ad Soyad (Opsiyonel)</label>
                                <input
                                    type="text"
                                    placeholder="Misafir"
                                    value={manualName}
                                    onChange={(e) => setManualName(e.target.value)}
                                    className="w-full bg-dark-800 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-400">
                            {actionType === 'earn' ? 'Yüklenecek Tutar (Puan)' : 'Harcatılacak Tutar (Puan)'}
                        </label>
                        <input
                            type="number"
                            required
                            min="1"
                            max={(actionType === 'redeem' && selectedCustomer) ? selectedCustomer.points : undefined}
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none font-bold text-lg"
                        />
                    </div>

                    <Button type="submit" variant={actionType === 'earn' ? 'primary' : 'danger'} className="w-full py-3">
                        {actionType === 'earn' ? 'Yükle / Oluştur' : 'Harca'}
                    </Button>
                </form>
            </Modal>
        </div>
    );
}
