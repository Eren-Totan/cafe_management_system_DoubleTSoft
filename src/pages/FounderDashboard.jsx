import { useState, useEffect } from 'react';
import api from '../services/api';
import { Plus, Coffee, User, Building, XCircle, ShieldCheck, Ticket, Edit2 } from 'lucide-react'; // Edit2 eklendi

export default function FounderDashboard() {
    const [cafes, setCafes] = useState([]);
    const [founders, setFounders] = useState([]);
    const [stats, setStats] = useState({ totalCafes: 0, totalUsers: 0 });

    // Modals
    const [showCafeModal, setShowCafeModal] = useState(false);
    const [showAdminModal, setShowAdminModal] = useState(false);
    const [showFounderModal, setShowFounderModal] = useState(false);

    // Selected Items
    const [selectedCafe, setSelectedCafe] = useState(null);
    const [editingCafe, setEditingCafe] = useState(null); // Düzenlenen kafe

    // Form States
    const [cafeForm, setCafeForm] = useState({ name: '', address: '', contactNumber: '', serviceType: 'table_service', loyaltyEnabled: false });
    const [adminForm, setAdminForm] = useState({ username: '', password: '', fullName: '' });
    const [founderForm, setFounderForm] = useState({ username: '', password: '', fullName: '' });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [cafesRes, statsRes, foundersRes] = await Promise.all([
                api.get('/cafes'),
                api.get('/founder/stats'),
                api.get('/founder/list')
            ]);
            setCafes(cafesRes.data);
            setStats(statsRes.data);
            setFounders(foundersRes.data);
        } catch (error) {
            console.error('Veri çekme hatası:', error);
        }
    };

    // --- Cafe Logic ---
    const handleCafeModalOpen = (cafe = null) => {
        if (cafe) {
            setEditingCafe(cafe);
            setCafeForm({
                name: cafe.name,
                address: cafe.address,
                contactNumber: cafe.contactNumber || '',
                serviceType: cafe.serviceType || 'table_service',
                loyaltyEnabled: cafe.loyaltyEnabled || false
            });
        } else {
            setEditingCafe(null);
            setCafeForm({ name: '', address: '', contactNumber: '', serviceType: 'table_service', loyaltyEnabled: false });
        }
        setShowCafeModal(true);
    };

    const handleCreateOrUpdateCafe = async (e) => {
        e.preventDefault();
        try {
            if (editingCafe) {
                // Update
                await api.put(`/cafes/${editingCafe._id}`, cafeForm);
            } else {
                // Create
                await api.post('/cafes', cafeForm);
            }
            setShowCafeModal(false);
            setEditingCafe(null);
            setCafeForm({ name: '', address: '', contactNumber: '', serviceType: 'table_service', loyaltyEnabled: false });
            fetchData();
            alert(editingCafe ? 'Kafe güncellendi!' : 'Kafe oluşturuldu!');
        } catch (error) {
            alert('İşlem başarısız: ' + error.response?.data?.message);
        }
    };

    const handleDeleteCafe = async (id) => {
        if (window.confirm('DİKKAT! Bu kafeyi silmek istediğinize emin misiniz?')) {
            try {
                await api.delete(`/cafes/${id}`);
                fetchData();
            } catch (error) {
                alert('Hata: ' + error.message);
            }
        }
    };

    // --- Admin Logic ---
    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        if (!selectedCafe) return;
        try {
            await api.post('/auth/register', { ...adminForm, role: 'admin', cafeId: selectedCafe._id });
            setShowAdminModal(false);
            setAdminForm({ username: '', password: '', fullName: '' });
            alert('Admin başarıyla oluşturuldu!');
        } catch (error) {
            alert('Hata: ' + error.response?.data?.message);
        }
    };

    // --- Founder Logic ---
    const handleCreateFounder = async (e) => {
        e.preventDefault();
        try {
            await api.post('/founder/create-founder', founderForm);
            setShowFounderModal(false);
            setFounderForm({ username: '', password: '', fullName: '' });
            fetchData();
            alert('Yeni Kurucu eklendi!');
        } catch (error) {
            alert('Hata: ' + error.response?.data?.message);
        }
    };

    const handleDeleteFounder = async (id) => {
        if (window.confirm('Bu Kurucu hesabını silmek istediğinize emin misiniz?')) {
            try {
                await api.delete(`/founder/${id}`);
                fetchData();
            } catch (error) {
                alert('Hata: ' + error.response?.data?.message);
            }
        }
    };

    return (
        <div className="p-6 space-y-8 bg-dark-900 min-h-screen text-white">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Kurucu Paneli</h1>
                <div className="flex gap-4">
                    <div className="bg-dark-800 p-3 rounded-xl border border-dark-700 flex items-center gap-3">
                        <div className="bg-blue-500/20 p-2 rounded-lg text-blue-400"><Building size={20} /></div>
                        <div>
                            <p className="text-xs text-slate-400">Kafeler</p>
                            <p className="font-bold text-white">{stats.totalCafes}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* --- LEFT: CAFE LIST --- */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold flex items-center gap-2"><Coffee className="text-primary" /> Kafeler</h2>
                        <button onClick={() => handleCafeModalOpen()} className="btn-primary flex items-center gap-2 bg-primary text-black px-4 py-2 rounded-lg font-bold hover:bg-primary-dark transition">
                            <Plus size={18} /> Yeni Kafe
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {cafes.map(cafe => (
                            <div key={cafe._id} className="bg-dark-800 p-5 rounded-2xl border border-dark-700 hover:border-primary/30 transition-all group relative">
                                <div className="flex justify-between items-start">
                                    <h3 className="text-lg font-bold">{cafe.name}</h3>
                                    <div className="flex gap-2">
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${cafe.loyaltyEnabled ? 'bg-purple-500/20 text-purple-400' : 'bg-slate-700 text-slate-400'}`}>
                                            {cafe.loyaltyEnabled ? 'Loyalty Var' : 'Loyalty Yok'}
                                        </span>
                                        <button onClick={() => handleCafeModalOpen(cafe)} className="text-blue-400 hover:bg-blue-500/20 p-1 rounded transition">
                                            <Edit2 size={18} />
                                        </button>
                                        <button onClick={() => handleDeleteCafe(cafe._id)} className="text-red-400 hover:bg-red-500/20 p-1 rounded transition">
                                            <XCircle size={18} />
                                        </button>
                                    </div>
                                </div>
                                <p className="text-sm text-slate-400">{cafe.address || 'Adres yok'}</p>
                                <div className="mt-2 bg-black/30 p-2 rounded border border-dashed border-dark-600 flex justify-between items-center group/key">
                                    <span className="text-xs text-slate-500 font-mono">Lisans: {cafe.licenseKey || 'Yok'}</span>
                                    {cafe.licenseKey && (
                                        <button
                                            onClick={() => navigator.clipboard.writeText(cafe.licenseKey)}
                                            className="text-xs text-primary hover:text-white transition-colors opacity-0 group-hover/key:opacity-100"
                                        >
                                            Kopyala
                                        </button>
                                    )}
                                </div>
                                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                                    <span className="bg-dark-700 px-2 py-1 rounded">
                                        {cafe.serviceType === 'self_service' ? '🛒 Self Servis' : '🍽️ Masa Servisi'}
                                    </span>
                                    <button onClick={() => { setSelectedCafe(cafe); setShowAdminModal(true); }} className="text-primary hover:underline">
                                        + Admin Ekle
                                    </button>
                                </div>
                            </div>
                        ))}
                        {cafes.length === 0 && <div className="p-8 text-center text-slate-500 border border-dashed border-dark-700 rounded-2xl col-span-full">Henüz oluşturulmuş kafe yok.</div>}
                    </div>
                </div>

                {/* --- RIGHT: FOUNDER MANAGEMENT --- */}
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold flex items-center gap-2"><ShieldCheck className="text-green-400" /> Kurucular</h2>
                        <button onClick={() => setShowFounderModal(true)} className="bg-dark-700 hover:bg-dark-600 text-white px-3 py-1 rounded-lg text-sm flex items-center gap-1 transition">
                            <Plus size={14} /> Ekle
                        </button>
                    </div>

                    <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-hidden">
                        {founders.map(founder => (
                            <div key={founder._id} className="p-4 border-b border-dark-700 last:border-0 flex justify-between items-center hover:bg-dark-700/50 transition">
                                <div className="flex items-center gap-3">
                                    <div className="bg-green-500/10 p-2 rounded-full text-green-400">
                                        <User size={16} />
                                    </div>
                                    <div>
                                        <p className="font-bold text-sm">{founder.fullName}</p>
                                        <p className="text-xs text-slate-500">@{founder.username}</p>
                                    </div>
                                </div>
                                <button onClick={() => handleDeleteFounder(founder._id)} className="text-slate-500 hover:text-red-400 transition" title="Sil">
                                    <XCircle size={18} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* --- MODALS --- */}

            {/* 1. Cafe Modal */}
            {showCafeModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                    <div className="bg-dark-800 p-6 rounded-2xl w-full max-w-md border border-dark-700 shadow-2xl">
                        <h3 className="text-xl font-bold mb-4">{editingCafe ? 'Kafeyi Güncelle' : 'Yeni Kafe Kur'}</h3>
                        <form onSubmit={handleCreateOrUpdateCafe} className="space-y-4">
                            <input type="text" placeholder="Kafe Adı" className="input-field w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-primary" value={cafeForm.name} onChange={e => setCafeForm({ ...cafeForm, name: e.target.value })} required />
                            <input type="text" placeholder="Adres" className="input-field w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-primary" value={cafeForm.address} onChange={e => setCafeForm({ ...cafeForm, address: e.target.value })} />

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-slate-400 mb-1 block">Hizmet Türü</label>
                                    <select value={cafeForm.serviceType} onChange={e => setCafeForm({ ...cafeForm, serviceType: e.target.value })} className="w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-primary text-white">
                                        <option value="table_service">Masa Servisi</option>
                                        <option value="self_service">Self Servis</option>
                                    </select>
                                </div>
                                <div className="flex items-center justify-center bg-dark-900 border border-dark-600 rounded-lg px-2">
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input type="checkbox" checked={cafeForm.loyaltyEnabled} onChange={e => setCafeForm({ ...cafeForm, loyaltyEnabled: e.target.checked })} className="w-5 h-5 accent-primary" />
                                        <span className="text-sm font-bold text-white flex items-center gap-1"><Ticket size={16} /> Loyalty?</span>
                                    </label>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 mt-6">
                                <button type="button" onClick={() => setShowCafeModal(false)} className="text-slate-400 hover:text-white px-4 py-2">İptal</button>
                                <button type="submit" className="bg-primary text-dark-900 font-bold px-6 py-2 rounded-lg hover:bg-primary-dark">{editingCafe ? 'Güncelle' : 'Oluştur'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 2. Admin Modal */}
            {showAdminModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                    <div className="bg-dark-800 p-6 rounded-2xl w-full max-w-md border border-dark-700">
                        <h3 className="text-xl font-bold mb-2">Yönetici Ata</h3>
                        <p className="text-sm text-slate-400 mb-4">{selectedCafe?.name} için yetkili oluşturuluyor.</p>
                        <form onSubmit={handleCreateAdmin} className="space-y-4">
                            <input type="text" placeholder="Ad Soyad" className="w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-primary text-white" value={adminForm.fullName} onChange={e => setAdminForm({ ...adminForm, fullName: e.target.value })} required />
                            <input type="text" placeholder="Kullanıcı Adı" className="w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-primary text-white" value={adminForm.username} onChange={e => setAdminForm({ ...adminForm, username: e.target.value })} required />
                            <input type="password" placeholder="Şifre" className="w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-primary text-white" value={adminForm.password} onChange={e => setAdminForm({ ...adminForm, password: e.target.value })} required />
                            <div className="flex justify-end gap-2 mt-6">
                                <button type="button" onClick={() => setShowAdminModal(false)} className="text-slate-400 hover:text-white px-4 py-2">İptal</button>
                                <button type="submit" className="bg-primary text-dark-900 font-bold px-6 py-2 rounded-lg hover:bg-primary-dark">Ekle</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 3. Founder Modal */}
            {showFounderModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                    <div className="bg-dark-800 p-6 rounded-2xl w-full max-w-md border border-dark-700 border-l-4 border-l-green-500">
                        <h3 className="text-xl font-bold mb-2">Yeni Kurucu Ekle</h3>
                        <p className="text-sm text-slate-400 mb-4">DİKKAT: Bu kullanıcı sizinle EŞİT yetkilere sahip olacak.</p>
                        <form onSubmit={handleCreateFounder} className="space-y-4">
                            <input type="text" placeholder="Ad Soyad" className="w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-green-500 text-white" value={founderForm.fullName} onChange={e => setFounderForm({ ...founderForm, fullName: e.target.value })} required />
                            <input type="text" placeholder="Kullanıcı Adı" className="w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-green-500 text-white" value={founderForm.username} onChange={e => setFounderForm({ ...founderForm, username: e.target.value })} required />
                            <input type="password" placeholder="Şifre" className="w-full p-3 bg-dark-900 border border-dark-600 rounded-lg outline-none focus:border-green-500 text-white" value={founderForm.password} onChange={e => setFounderForm({ ...founderForm, password: e.target.value })} required />
                            <div className="flex justify-end gap-2 mt-6">
                                <button type="button" onClick={() => setShowFounderModal(false)} className="text-slate-400 hover:text-white px-4 py-2">İptal</button>
                                <button type="submit" className="bg-green-600 text-white font-bold px-6 py-2 rounded-lg hover:bg-green-700">Kurucu Yap</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
