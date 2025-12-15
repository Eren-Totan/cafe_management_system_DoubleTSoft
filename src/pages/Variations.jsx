import { useState, useEffect } from 'react';
import api from '../services/api';
import { Plus, Edit2, Trash2, Save, X, Settings } from 'lucide-react';

export default function Variations() {
    const [groups, setGroups] = useState([]);
    const [ingredients, setIngredients] = useState([]); // [New] Store ingredients
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        type: 'SINGLE_SELECT',
        minSelection: 0,
        maxSelection: 1,
        options: [{ name: '', priceAdjustment: 0, recipe: { ingredient: '', amount: '' } }] // [Updated]
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [grpRes, ingRes] = await Promise.all([
                api.get('/variations'),
                api.get('/inventory') // Fetch ingredients
            ]);
            setGroups(grpRes.data);
            setIngredients(ingRes.data);
        } catch (error) {
            console.error("Veriler yüklenemedi", error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (group = null) => {
        if (group) {
            setEditingGroup(group);
            setFormData({
                name: group.name,
                type: group.type,
                minSelection: group.minSelection,
                maxSelection: group.maxSelection,
                options: group.options.length > 0 ? group.options.map(o => ({
                    ...o,
                    recipe: o.recipe || { ingredient: '', amount: '' }
                })) : [{ name: '', priceAdjustment: 0, recipe: { ingredient: '', amount: '' } }]
            });
        } else {
            setEditingGroup(null);
            setFormData({
                name: '',
                type: 'SINGLE_SELECT',
                minSelection: 0,
                maxSelection: 1,
                options: [{ name: '', priceAdjustment: 0, recipe: { ingredient: '', amount: '' } }]
            });
        }
        setIsModalOpen(true);
    };

    const handleOptionChange = (index, field, value) => {
        const newOptions = [...formData.options];
        if (field === 'recipeIngredient') {
            newOptions[index].recipe = { ...newOptions[index].recipe, ingredient: value };
        } else if (field === 'recipeAmount') {
            // [Fix] Comma/Dot handling
            const normalized = value.replace(',', '.');
            if (!isNaN(normalized) || normalized === '') {
                newOptions[index].recipe = { ...newOptions[index].recipe, amount: normalized };
            }
        } else {
            newOptions[index][field] = value;
        }
        setFormData({ ...formData, options: newOptions });
    };

    const addOption = () => {
        setFormData({ ...formData, options: [...formData.options, { name: '', priceAdjustment: 0, recipe: { ingredient: '', amount: '' } }] });
    };

    const removeOption = (index) => {
        const newOptions = formData.options.filter((_, i) => i !== index);
        setFormData({ ...formData, options: newOptions });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Basic validation
            if (!formData.name) return alert('Grup ismi gerekli');
            const validOptions = formData.options.filter(o => o.name.trim() !== '');
            if (validOptions.length === 0) return alert('En az bir seçenek eklemelisiniz');

            // Clean payload
            const cleanedOptions = validOptions.map(o => ({
                ...o,
                recipe: (o.recipe && o.recipe.ingredient && o.recipe.amount > 0) ? {
                    ingredient: o.recipe.ingredient,
                    amount: Number(o.recipe.amount)
                } : undefined
            }));

            const payload = { ...formData, options: cleanedOptions };

            if (editingGroup) {
                await api.put(`/variations/${editingGroup._id}`, payload);
            } else {
                await api.post('/variations', payload);
            }
            setIsModalOpen(false);
            fetchData();
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Bu grubu silmek istediğine emin misin?')) {
            try {
                await api.delete(`/variations/${id}`);
                fetchData();
            } catch (error) {
                alert('Silinemedi: ' + error.message);
            }
        }
    };

    if (loading) return <div className="p-8 text-white">Yükleniyor...</div>;

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <Settings className="text-primary" /> Seçenek Grupları (Varyasyonlar)
                </h1>
                <button
                    onClick={() => handleOpenModal()}
                    className="bg-primary text-dark-900 px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-primary-hover transition-colors"
                >
                    <Plus size={20} /> Yeni Grup Ekle
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {groups.map(group => (
                    <div key={group._id} className="bg-dark-800 p-6 rounded-xl border border-dark-700">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="font-bold text-white text-xl">{group.name}</h3>
                                <div className="flex gap-2 mt-1">
                                    <span className="text-xs bg-dark-700 text-slate-300 px-2 py-1 rounded">
                                        {group.type === 'SINGLE_SELECT' ? 'Tek Seçim' : 'Çoklu Seçim'}
                                    </span>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => handleOpenModal(group)} className="p-2 hover:bg-dark-700 rounded-lg text-blue-400">
                                    <Edit2 size={18} />
                                </button>
                                <button onClick={() => handleDelete(group._id)} className="p-2 hover:bg-dark-700 rounded-lg text-red-400">
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            {group.options.map((opt, idx) => (
                                <div key={idx} className="flex justify-between text-sm py-1 border-b border-dark-700/50 last:border-0">
                                    <span className="text-slate-300">
                                        {opt.name}
                                        {opt.recipe && opt.recipe.ingredient && (
                                            <span className="ml-2 text-xs text-slate-500 font-mono">
                                                (Depo: {opt.recipe.amount} Br)
                                            </span>
                                        )}
                                    </span>
                                    <span className="text-primary font-bold">
                                        {opt.priceAdjustment > 0 ? `+${opt.priceAdjustment} ₺` : 'Ücretsiz'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                    <div className="bg-dark-800 w-full max-w-4xl rounded-2xl shadow-2xl border border-dark-700 flex flex-col max-h-[90vh]">
                        <div className="flex justify-between items-center p-6 border-b border-dark-700">
                            <h2 className="text-xl font-bold text-white">
                                {editingGroup ? 'Grubu Düzenle' : 'Yeni Grup Ekle'}
                            </h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
                            <div>
                                <label className="block text-slate-400 mb-1">Grup İsmi (Örn: Süt Seçimi)</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-primary outline-none"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-slate-400 mb-1">Seçim Tipi</label>
                                    <select
                                        value={formData.type}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                        className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white outline-none"
                                    >
                                        <option value="SINGLE_SELECT">Tek Seçim (Radyo)</option>
                                        <option value="MULTI_SELECT">Çoklu Seçim (Checkbox)</option>
                                    </select>
                                </div>
                                {formData.type === 'MULTI_SELECT' && (
                                    <div>
                                        <label className="block text-slate-400 mb-1">Max Seçim Hakkı</label>
                                        <input
                                            type="number"
                                            value={formData.maxSelection}
                                            onChange={(e) => setFormData({ ...formData, maxSelection: parseInt(e.target.value) })}
                                            className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white outline-none"
                                        />
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-slate-400 mb-2">Seçenekler</label>
                                <div className="space-y-3">
                                    {formData.options.map((opt, idx) => (
                                        <div key={idx} className="flex gap-3 items-start flex-wrap lg:flex-nowrap p-3 bg-dark-900/50 rounded-lg border border-dark-700/50">
                                            <div className="flex-1 min-w-[200px]">
                                                <label className="text-xs text-slate-500 mb-1 block">Seçenek İsmi</label>
                                                <input
                                                    type="text"
                                                    placeholder="Örn: Yulaf Sütü"
                                                    value={opt.name}
                                                    onChange={(e) => handleOptionChange(idx, 'name', e.target.value)}
                                                    className="w-full bg-dark-900 border border-dark-700 rounded-lg p-2 text-white text-sm outline-none"
                                                />
                                            </div>
                                            <div className="w-24">
                                                <label className="text-xs text-slate-500 mb-1 block">Ek Fiyat</label>
                                                <input
                                                    type="number"
                                                    placeholder="+TL"
                                                    value={opt.priceAdjustment}
                                                    onChange={(e) => handleOptionChange(idx, 'priceAdjustment', parseFloat(e.target.value))}
                                                    className="w-full bg-dark-900 border border-dark-700 rounded-lg p-2 text-white text-sm outline-none"
                                                />
                                            </div>

                                            {/* Reçete Bağlama */}
                                            <div className="flex-1 min-w-[150px]">
                                                <label className="text-xs text-slate-500 mb-1 block">Kullanılacak Hammadde (Stoktan Düş)</label>
                                                <select
                                                    value={opt.recipe?.ingredient || ''}
                                                    onChange={(e) => handleOptionChange(idx, 'recipeIngredient', e.target.value)}
                                                    className="w-full bg-dark-900 border border-dark-700 rounded-lg p-2 text-white text-sm outline-none"
                                                >
                                                    <option value="">(Seçim Yok)</option>
                                                    {ingredients.map(ing => (
                                                        <option key={ing._id} value={ing._id}>{ing.name} ({ing.unit})</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="w-20">
                                                <label className="text-xs text-slate-500 mb-1 block">Miktar</label>
                                                <input
                                                    type="text"
                                                    placeholder="0.2"
                                                    value={opt.recipe?.amount || ''}
                                                    onChange={(e) => handleOptionChange(idx, 'recipeAmount', e.target.value)}
                                                    className="w-full bg-dark-900 border border-dark-700 rounded-lg p-2 text-white text-sm outline-none"
                                                />
                                            </div>

                                            {/* [NEW] Yerine Geçme (Bloklama) */}
                                            <div className="flex-1 min-w-[150px] border-l border-dark-700 pl-3 ml-3">
                                                <label className="text-xs text-red-400 mb-1 block" title="Bu seçenek seçilirse, ana üründen bu hammadde düşülmez.">
                                                    İptal Et (Ana Üründen Düşme)
                                                </label>
                                                <select
                                                    value={opt.blockedIngredient || ''}
                                                    onChange={(e) => handleOptionChange(idx, 'blockedIngredient', e.target.value)}
                                                    className="w-full bg-dark-900 border border-red-900/30 text-red-200 rounded-lg p-2 text-sm outline-none focus:border-red-500"
                                                >
                                                    <option value="">(Yok)</option>
                                                    {ingredients.map(ing => (
                                                        <option key={ing._id} value={ing._id}>{ing.name} ({ing.unit})</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <button type="button" onClick={() => removeOption(idx)} className="text-red-400 hover:text-red-300 mt-6 px-2">
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={addOption}
                                        className="text-primary text-sm font-bold flex items-center gap-1 hover:underline mt-2"
                                    >
                                        <Plus size={16} /> Seçenek Ekle
                                    </button>
                                </div>
                            </div>
                        </form>

                        <div className="p-6 border-t border-dark-700 bg-dark-800 rounded-b-2xl">
                            <button
                                onClick={handleSubmit}
                                className="w-full bg-primary text-dark-900 py-3 rounded-xl font-bold hover:bg-primary-hover transition-colors"
                            >
                                Kaydet
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
