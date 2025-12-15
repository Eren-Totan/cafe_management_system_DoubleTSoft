import { useState, useEffect } from 'react';
import api from '../services/api';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Plus, Edit, Trash2, FolderTree, ChevronRight } from 'lucide-react';

export default function CategoryManagement() {
    const [categories, setCategories] = useState([]);
    const [selectedL1, setSelectedL1] = useState(null);
    const [selectedL2, setSelectedL2] = useState(null);

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [formData, setFormData] = useState({ name: '', level: 0, parentId: null });

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const res = await api.get('/categories');
            setCategories(res.data);
        } catch (error) {
            console.error('Kategoriler yüklenemedi', error);
        }
    };

    // Filter categories by level and parent
    const level1Categories = categories.filter(c => c.level === 0);
    const level2Categories = selectedL1 ? categories.filter(c => c.parent === selectedL1._id) : [];
    const level3Categories = selectedL2 ? categories.filter(c => c.parent === selectedL2._id) : [];

    const openAdd = (level, parentId) => {
        setEditingCategory(null);
        setFormData({ name: '', level, parentId });
        setIsModalOpen(true);
    };

    const openEdit = (category) => {
        setEditingCategory(category);
        setFormData({ name: category.name, level: category.level, parentId: category.parent });
        setIsModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bu kategoriyi silmek istediğine emin misin? Alt kategorileri veya ürünleri varsa silinemez.')) return;
        try {
            await api.delete(`/categories/${id}`);
            fetchCategories();
            // Reset selection if deleted
            if (selectedL1?._id === id) setSelectedL1(null);
            if (selectedL2?._id === id) setSelectedL2(null);
        } catch (error) {
            alert(error.response?.data?.message || 'Silme hatası');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingCategory) {
                await api.put(`/categories/${editingCategory._id}`, formData);
            } else {
                await api.post('/categories', formData);
            }
            fetchCategories();
            setIsModalOpen(false);
        } catch (error) {
            alert(error.response?.data?.message || 'Kaydetme hatası');
        }
    };

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col gap-4">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <FolderTree className="text-primary" /> Kategori Yönetimi
            </h1>
            <p className="text-slate-400 text-sm">Menü yapısını buradan yönetebilirsin. Soldan sağa doğru detaylanır (Ana Kategori &gt; Alt Kategori &gt; Tür).</p>

            <div className="flex-1 grid grid-cols-3 gap-4 min-h-0">
                {/* LEVEL 1: ANA KATEGORİLER */}
                <div className="bg-dark-800 rounded-xl border border-dark-700 flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-dark-700 flex justify-between items-center bg-dark-900/50">
                        <span className="font-bold text-white">1. Ana Kategoriler</span>
                        <button onClick={() => openAdd(0, null)} className="p-1.5 bg-green-500/10 text-green-400 rounded-lg hover:bg-green-500/20"><Plus size={18} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {level1Categories.map(cat => (
                            <div
                                key={cat._id}
                                onClick={() => { setSelectedL1(cat); setSelectedL2(null); }}
                                className={`p-3 rounded-lg cursor-pointer flex justify-between items-center group transition-colors ${selectedL1?._id === cat._id ? 'bg-primary/20 text-white border border-primary/30' : 'text-slate-300 hover:bg-dark-700'}`}
                            >
                                <span className="font-medium">{cat.name}</span>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={(e) => { e.stopPropagation(); openEdit(cat); }} className="p-1.5 hover:bg-blue-500/20 text-blue-400 rounded"><Edit size={14} /></button>
                                    <button onClick={(e) => { e.stopPropagation(); handleDelete(cat._id); }} className="p-1.5 hover:bg-red-500/20 text-red-400 rounded"><Trash2 size={14} /></button>
                                    <ChevronRight size={16} className="text-slate-500 ml-1" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* LEVEL 2: ALT KATEGORİLER */}
                <div className={`bg-dark-800 rounded-xl border border-dark-700 flex flex-col overflow-hidden transition-opacity ${!selectedL1 ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                    <div className="p-4 border-b border-dark-700 flex justify-between items-center bg-dark-900/50">
                        <span className="font-bold text-white">2. Alt Kategoriler</span>
                        <button onClick={() => selectedL1 && openAdd(1, selectedL1._id)} className="p-1.5 bg-green-500/10 text-green-400 rounded-lg hover:bg-green-500/20"><Plus size={18} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {!selectedL1 ? (
                            <div className="text-center text-slate-600 mt-10">Önce Ana Kategori Seç</div>
                        ) : level2Categories.length === 0 ? (
                            <div className="text-center text-slate-600 mt-10">Alt kategori yok.</div>
                        ) : (
                            level2Categories.map(cat => (
                                <div
                                    key={cat._id}
                                    onClick={() => setSelectedL2(cat)}
                                    className={`p-3 rounded-lg cursor-pointer flex justify-between items-center group transition-colors ${selectedL2?._id === cat._id ? 'bg-primary/20 text-white border border-primary/30' : 'text-slate-300 hover:bg-dark-700'}`}
                                >
                                    <span className="font-medium">{cat.name}</span>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={(e) => { e.stopPropagation(); openEdit(cat); }} className="p-1.5 hover:bg-blue-500/20 text-blue-400 rounded"><Edit size={14} /></button>
                                        <button onClick={(e) => { e.stopPropagation(); handleDelete(cat._id); }} className="p-1.5 hover:bg-red-500/20 text-red-400 rounded"><Trash2 size={14} /></button>
                                        <ChevronRight size={16} className="text-slate-500 ml-1" />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* LEVEL 3: TÜRLER */}
                <div className={`bg-dark-800 rounded-xl border border-dark-700 flex flex-col overflow-hidden transition-opacity ${!selectedL2 ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                    <div className="p-4 border-b border-dark-700 flex justify-between items-center bg-dark-900/50">
                        <span className="font-bold text-white">3. Türler / Çeşitler</span>
                        <button onClick={() => selectedL2 && openAdd(2, selectedL2._id)} className="p-1.5 bg-green-500/10 text-green-400 rounded-lg hover:bg-green-500/20"><Plus size={18} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {!selectedL2 ? (
                            <div className="text-center text-slate-600 mt-10">Önce Alt Kategori Seç</div>
                        ) : level3Categories.length === 0 ? (
                            <div className="text-center text-slate-600 mt-10">Tür yok.</div>
                        ) : (
                            level3Categories.map(cat => (
                                <div
                                    key={cat._id}
                                    className="p-3 rounded-lg flex justify-between items-center group bg-dark-700/30 text-slate-300 hover:bg-dark-700"
                                >
                                    <span className="font-medium">{cat.name}</span>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => openEdit(cat)} className="p-1.5 hover:bg-blue-500/20 text-blue-400 rounded"><Edit size={14} /></button>
                                        <button onClick={() => handleDelete(cat._id)} className="p-1.5 hover:bg-red-500/20 text-red-400 rounded"><Trash2 size={14} /></button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingCategory ? 'Kategori Düzenle' : 'Yeni Kategori Ekle'}
            >
                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Kategori Adı</label>
                        <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            placeholder="Örn: Sıcak İçecekler"
                        />
                    </div>
                    <Button type="submit" className="w-full">
                        {editingCategory ? 'Güncelle' : 'Ekle'}
                    </Button>
                </form>
            </Modal>
        </div>
    );
}
