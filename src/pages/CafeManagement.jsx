import { useState, useEffect } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Building2, UserPlus, Plus, XCircle } from 'lucide-react';

export default function CafeManagement() {
    const [cafes, setCafes] = useState([]);
    const [isCafeModalOpen, setIsCafeModalOpen] = useState(false);
    const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
    const [selectedCafe, setSelectedCafe] = useState(null);

    const [cafeForm, setCafeForm] = useState({ name: '', address: '', contactNumber: '' });
    const [adminForm, setAdminForm] = useState({ username: '', password: '', fullName: '' });

    useEffect(() => {
        fetchCafes();
    }, []);

    const fetchCafes = async () => {
        try {
            const res = await api.get('/cafes');
            setCafes(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleCreateCafe = async (e) => {
        e.preventDefault();
        try {
            await api.post('/cafes', cafeForm);
            setIsCafeModalOpen(false);
            setCafeForm({ name: '', address: '', contactNumber: '' });
            fetchCafes();
            alert('Kafe oluşturuldu! 🏢');
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    const handleDeleteCafe = async (id) => {
        if (window.confirm('DİKKAT! Bu kafeyi silmek istediğinize emin misiniz? Bu işlem geri alınamaz ve kafeye ait TÜM veriler (Kullanıcılar, Ürünler, Siparişler) silinecektir!')) {
            try {
                await api.delete(`/cafes/${id}`);
                fetchCafes();
                alert('Kafe ve ilişkili tüm veriler silindi.');
            } catch (error) {
                alert('Hata: ' + error.message);
            }
        }
    };

    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/cafes/${selectedCafe._id}/admin`, adminForm);
            setIsAdminModalOpen(false);
            setAdminForm({ username: '', password: '', fullName: '' });
            alert('Admin atandı! 👤');
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white">Kafe & Şube Yönetimi</h1>
                <Button onClick={() => setIsCafeModalOpen(true)}>
                    <Plus size={20} className="mr-2 inline" /> Yeni Kafe Ekle
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {cafes.map(cafe => (
                    <div key={cafe._id} className="bg-dark-800 rounded-xl shadow-sm border border-dark-700 p-6 flex flex-col gap-4">
                        <div className="flex items-start justify-between">
                            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
                                <Building2 size={32} />
                            </div>
                            <span className={`px-2 py-1 rounded text-xs font-bold ${cafe.subscriptionStatus === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                {cafe.subscriptionStatus === 'active' ? 'Aktif' : 'Pasif'}
                            </span>
                        </div>

                        <div>
                            <h3 className="font-bold text-lg text-white">{cafe.name}</h3>
                            <p className="text-sm text-slate-400">{cafe.address}</p>
                            <p className="text-sm text-slate-400">{cafe.contactNumber}</p>
                        </div>

                        <div className="flex justify-between items-center mt-auto">
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    setSelectedCafe(cafe);
                                    setIsAdminModalOpen(true);
                                }}
                            >
                                <UserPlus size={18} className="mr-2 inline" /> Admin Ata
                            </Button>
                            <button
                                onClick={() => handleDeleteCafe(cafe._id)}
                                className="p-2 text-red-400 hover:bg-red-500/10 rounded-full transition-colors flex items-center gap-1"
                                title="Kafeyi Sil"
                            >
                                <XCircle size={24} />
                                <span className="text-sm font-bold">SİL</span>
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Kafe Ekleme Modalı */}
            <Modal isOpen={isCafeModalOpen} onClose={() => setIsCafeModalOpen(false)} title="Yeni Kafe Oluştur">
                <form onSubmit={handleCreateCafe} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Kafe Adı</label>
                        <input type="text" required value={cafeForm.name} onChange={e => setCafeForm({ ...cafeForm, name: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Adres</label>
                        <textarea value={cafeForm.address} onChange={e => setCafeForm({ ...cafeForm, address: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">İletişim No</label>
                        <input type="text" value={cafeForm.contactNumber} onChange={e => setCafeForm({ ...cafeForm, contactNumber: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <Button type="submit" className="w-full py-3">Oluştur</Button>
                </form>
            </Modal>

            {/* Admin Atama Modalı */}
            <Modal isOpen={isAdminModalOpen} onClose={() => setIsAdminModalOpen(false)} title={`${selectedCafe?.name} İçin Admin Ata`}>
                <form onSubmit={handleCreateAdmin} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Ad Soyad</label>
                        <input type="text" required value={adminForm.fullName} onChange={e => setAdminForm({ ...adminForm, fullName: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Kullanıcı Adı</label>
                        <input type="text" required value={adminForm.username} onChange={e => setAdminForm({ ...adminForm, username: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Şifre</label>
                        <input type="password" required value={adminForm.password} onChange={e => setAdminForm({ ...adminForm, password: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <Button type="submit" className="w-full py-3">Admin Oluştur</Button>
                </form>
            </Modal>
        </div>
    );
}
