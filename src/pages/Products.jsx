

import { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Plus, Edit, Trash2, X } from 'lucide-react';

export default function Products() {
    const [products, setProducts] = useState([]);
    const [ingredients, setIngredients] = useState([]);
    const [categories, setCategories] = useState([]);
    const [variationGroups, setVariationGroups] = useState([]); // [NEW]

    // Form Selection States
    const [selectedL1, setSelectedL1] = useState(''); // Ana Kategori ID
    const [selectedL2, setSelectedL2] = useState(''); // Alt Kategori ID

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        price: '',
        finalPrice: '',
        vatRate: 0,
        categoryId: '', // Level 3 (Tür) ID
        stock: 0,
        description: '',
        image: '',
        imageFile: null,
        recipe: [],
        variationGroups: [] // [NEW]ids
    });

    // Recipe Builder State
    const [selectedIngredient, setSelectedIngredient] = useState('');
    const [recipeAmount, setRecipeAmount] = useState('');

    useEffect(() => {
        fetchProducts();
        fetchIngredients();
        fetchCategories();
        fetchVariationGroups(); // [NEW]
    }, []);

    const fetchVariationGroups = async () => {
        try {
            const res = await api.get('/variations');
            setVariationGroups(res.data);
        } catch (error) {
            console.error("Variations fetch error", error);
        }
    };

    const fetchCategories = async () => {
        try {
            const res = await api.get('/categories');
            setCategories(res.data);
        } catch (error) {
            console.error("Categories fetch error:", error);
        }
    };

    const fetchProducts = async () => {
        const res = await api.get('/products');
        setProducts(res.data);
    };

    const fetchIngredients = async () => {
        try {
            const res = await api.get('/inventory');
            setIngredients(res.data);
        } catch (error) {
            console.error("Ingredients fetch error:", error);
        }
    };

    // Derived Categories for Selects
    const level1Categories = categories.filter(c => c.level === 0);
    const level2Categories = selectedL1 ? categories.filter(c => c.parent === selectedL1) : [];
    const level3Categories = selectedL2 ? categories.filter(c => c.parent === selectedL2) : [];

    const getCategoryName = (id) => {
        const cat = categories.find(c => c._id === id);
        return cat ? cat.name : 'Genel';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = new FormData();
            data.append('name', formData.name);
            data.append('price', formData.price);
            data.append('vatRate', formData.vatRate);
            data.append('categoryId', formData.categoryId); // New ID
            // Legacy support (optional, or send empty string/defaults)
            data.append('category', getCategoryName(formData.categoryId));

            data.append('stock', formData.stock);
            data.append('description', formData.description);

            if (formData.imageFile) {
                data.append('image', formData.imageFile);
            } else if (formData.image) {
                data.append('image', formData.image);
            }

            if (formData.recipe && formData.recipe.length > 0) {
                data.append('recipe', JSON.stringify(formData.recipe));
            }

            if (formData.variationGroups && formData.variationGroups.length > 0) {
                data.append('variationGroups', JSON.stringify(formData.variationGroups));
            }

            if (editingProduct) {
                await api.patch(`/products/${editingProduct._id}`, data, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            } else {
                await api.post('/products', data, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            }
            setIsModalOpen(false);
            setEditingProduct(null);
            resetForm();
            fetchProducts();
        } catch (error) {
            alert('Hata oluştu: ' + (error.response?.data?.message || 'Bilinmeyen hata'));
        }
    };

    const resetForm = () => {
        setFormData({ name: '', price: '', finalPrice: '', vatRate: 0, categoryId: '', stock: 0, description: '', image: '', imageFile: null, recipe: [], variationGroups: [] });
        setSelectedL1('');
        setSelectedL2('');
    };

    const addToRecipe = () => {
        if (!selectedIngredient || !recipeAmount) return;

        const ing = ingredients.find(i => i._id === selectedIngredient);
        if (!ing) return;

        setFormData({
            ...formData,
            recipe: [...(formData.recipe || []), { ingredient: selectedIngredient, amount: Number(recipeAmount), name: ing.name, unit: ing.unit }]
        });
        setSelectedIngredient('');
        setRecipeAmount('');
    };

    const removeFromRecipe = (index) => {
        const newRecipe = [...formData.recipe];
        newRecipe.splice(index, 1);
        setFormData({ ...formData, recipe: newRecipe });
    };

    const handleDelete = async (id) => {
        if (window.confirm('Bu ürünü silmek istediğine emin misin reis?')) {
            await api.delete(`/products/${id}`);
            fetchProducts();
        }
    };

    const openEdit = (product) => {
        setEditingProduct(product);

        // Find hierarchy from product.categoryId
        const pCat = categories.find(c => c._id === product.categoryId);
        let l1 = '', l2 = '', l3 = '';

        if (pCat) {
            l3 = pCat._id;
            const pParent = categories.find(c => c._id === pCat.parent);
            if (pParent) {
                l2 = pParent._id;
                const pGrandParent = categories.find(c => c._id === pParent.parent);
                if (pGrandParent) {
                    l1 = pGrandParent._id;
                }
            }
        }

        setSelectedL1(l1);
        setSelectedL2(l2);

        setFormData({
            name: product.name,
            price: product.price,
            finalPrice: (product.price * (1 + (product.vatRate || 0) / 100)).toFixed(2),
            vatRate: product.vatRate || 0,
            categoryId: l3,
            stock: product.stock,
            description: product.description || '',
            image: product.image || '',
            imageFile: null,
            recipe: product.recipe ? product.recipe
                .filter(r => r.ingredient) // Bozuk kayıtları filtrele
                .map(r => ({
                    ingredient: r.ingredient._id,
                    amount: r.amount,
                    name: r.ingredient.name,
                    unit: r.ingredient.unit
                })) : [],
            variationGroups: product.variationGroups ? product.variationGroups.map(v => typeof v === 'object' ? v._id : v) : []
        });
        setIsModalOpen(true);
    };

    const openNew = () => {
        setEditingProduct(null);
        resetForm();
        setIsModalOpen(true);
    };

    const handleFinalPriceChange = (e) => {
        const val = e.target.value;
        const vat = parseFloat(formData.vatRate) || 0;
        // Calculate Base Price from Final Price
        const basePrice = val ? (val / (1 + vat / 100)) : 0;
        setFormData({
            ...formData,
            finalPrice: val,
            price: basePrice.toFixed(4) // More precision for backend
        });
    };

    const handleVatChange = (e) => {
        const vat = parseFloat(e.target.value) || 0;
        const finalPrice = parseFloat(formData.finalPrice) || 0;
        // Recalculate Base Price keeping Final Price constant
        const basePrice = finalPrice ? (finalPrice / (1 + vat / 100)) : 0;
        setFormData({
            ...formData,
            vatRate: e.target.value,
            price: basePrice.toFixed(4)
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white">Ürün Yönetimi</h1>
                <Button onClick={openNew}>
                    <Plus size={20} className="mr-2 inline" /> Yeni Ürün
                </Button>
            </div>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                <Table headers={['Ürün Adı', 'Kategori', 'Fiyat', 'Stok', 'İşlemler']}>
                    {products.map(product => {
                        const catLine = (() => {
                            // Try to calculate category path from ID
                            const c3 = categories.find(c => c._id === product.categoryId);
                            if (!c3) return product.category || 'Atanmamış';
                            const c2 = categories.find(c => c._id === c3.parent);
                            const c1 = c2 ? categories.find(c => c._id === c2.parent) : null;
                            return [c1?.name, c2?.name, c3?.name].filter(Boolean).join(' > ');
                        })();

                        return (
                            <tr key={product._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                                <td className="p-4 font-medium text-slate-200">
                                    <div className="flex items-center gap-3">
                                        {product.image && (
                                            <img
                                                src={product.image.startsWith('http') ? product.image : `${api.defaults.baseURL.replace('/api', '')}${product.image}`}
                                                alt={product.name}
                                                className="w-10 h-10 rounded-full object-cover"
                                            />
                                        )}
                                        {product.name}
                                    </div>
                                </td>
                                <td className="p-4 text-slate-400 text-sm">{catLine}</td>
                                <td className="p-4">
                                    <div className="font-bold text-primary">
                                        {(product.price * (1 + (product.vatRate || 0) / 100)).toFixed(2)} ₺
                                    </div>
                                    <div className="text-xs text-slate-500">
                                        {product.price} ₺ + %{product.vatRate || 0} KDV
                                    </div>
                                </td>
                                <td className="p-4 text-slate-300">{product.stock}</td>
                                <td className="p-4 flex gap-2">
                                    <button onClick={() => openEdit(product)} className="p-2 text-blue-400 hover:bg-blue-500/10 rounded"><Edit size={18} /></button>
                                    <button onClick={() => handleDelete(product._id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded"><Trash2 size={18} /></button>
                                </td>
                            </tr>
                        );
                    })}
                </Table>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingProduct ? 'Ürün Düzenle' : 'Yeni Ürün Ekle'} maxWidth="max-w-4xl">
                <form onSubmit={handleSubmit} className="p-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Sol Kolon */}
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1 text-slate-300">Ürün Adı</label>
                                <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                            </div>

                            {/* [NEW] KATEGORİ SEÇİMİ (3 FAZLI) */}
                            <div className="grid grid-cols-3 gap-2">
                                <div>
                                    <label className="block text-xs font-medium mb-1 text-slate-400">1. Ana Kategori</label>
                                    <select
                                        value={selectedL1}
                                        onChange={e => { setSelectedL1(e.target.value); setSelectedL2(''); setFormData({ ...formData, categoryId: '' }); }}
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-2 text-white text-sm focus:ring-1 focus:ring-primary outline-none"
                                        required
                                    >
                                        <option value="">Seç...</option>
                                        {level1Categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium mb-1 text-slate-400">2. Alt Kategori</label>
                                    <select
                                        value={selectedL2}
                                        onChange={e => { setSelectedL2(e.target.value); setFormData({ ...formData, categoryId: '' }); }}
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-2 text-white text-sm focus:ring-1 focus:ring-primary outline-none"
                                        disabled={!selectedL1}
                                        required
                                    >
                                        <option value="">Seç...</option>
                                        {level2Categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium mb-1 text-slate-400">3. Tür</label>
                                    <select
                                        value={formData.categoryId}
                                        onChange={e => setFormData({ ...formData, categoryId: e.target.value })}
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-2 text-white text-sm focus:ring-1 focus:ring-primary outline-none"
                                        disabled={!selectedL2}
                                        required
                                    >
                                        <option value="">Seç...</option>
                                        {level3Categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Eski kategori uyarısı (Eğer ürün eski sistemse) */}
                            {editingProduct && !formData.categoryId && (
                                <div className="text-xs text-yellow-500 bg-yellow-500/10 p-2 rounded">
                                    Mevcut: "{editingProduct.mainCategory} &gt; {editingProduct.category}". Lütfen yeni sistemden seçim yapın.
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-slate-300">Satış Fiyatı (KDV'li)</label>
                                    <input type="number" required value={formData.finalPrice} onChange={handleFinalPriceChange} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-slate-300">KDV (%)</label>
                                    <select
                                        required
                                        value={formData.vatRate}
                                        onChange={handleVatChange}
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                    >
                                        <option value="0">%0</option>
                                        <option value="1">%1</option>
                                        <option value="8">%8</option>
                                        <option value="10">%10</option>
                                        <option value="20">%20</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-slate-300">Fiyat (Vergisiz - Otomatik)</label>
                                    <input
                                        type="number"
                                        value={formData.price}
                                        readOnly
                                        className="w-full bg-dark-800 border border-dark-700 rounded-lg p-3 text-slate-400 focus:ring-0 outline-none cursor-not-allowed"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-slate-300">Stok Adedi</label>
                                    <input
                                        type="number"
                                        required
                                        disabled={formData.recipe && formData.recipe.length > 0}
                                        value={formData.recipe && formData.recipe.length > 0 ? 0 : formData.stock}
                                        onChange={e => setFormData({ ...formData, stock: e.target.value })}
                                        className={`w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none ${formData.recipe && formData.recipe.length > 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    />
                                    {formData.recipe && formData.recipe.length > 0 && (
                                        <p className="text-xs text-yellow-500 mt-1">Stok, reçeteye göre otomatiktir.</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Sağ Kolon */}
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1 text-slate-300">Ürün Resmi</label>
                                <div className="space-y-2">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={e => setFormData({ ...formData, imageFile: e.target.files[0] })}
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-dark-900 hover:file:bg-primary/80"
                                    />
                                    <div className="text-center text-slate-500 text-xs">- VEYA -</div>
                                    <input
                                        type="text"
                                        placeholder="Resim URL (Opsiyonel)"
                                        value={formData.image}
                                        onChange={e => setFormData({ ...formData, image: e.target.value })}
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1 text-slate-300">İçerik Hakkında</label>
                                <textarea
                                    rows="4"
                                    placeholder="Ürün içeriği, malzemeler vb."
                                    value={formData.description}
                                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                                    className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none resize-none"
                                />
                            </div>

                            {/* [NEW] Varyasyon Grupları Seçimi */}
                            <div>
                                <label className="block text-sm font-medium mb-2 text-slate-300">Seçenek Grupları</label>
                                <div className="bg-dark-900 border border-dark-600 rounded-lg p-3 max-h-40 overflow-y-auto space-y-2">
                                    {variationGroups.map(group => (
                                        <label key={group._id} className="flex items-center gap-2 cursor-pointer hover:bg-dark-800 p-1 rounded">
                                            <input
                                                type="checkbox"
                                                checked={formData.variationGroups.includes(group._id)}
                                                onChange={e => {
                                                    const checked = e.target.checked;
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        variationGroups: checked
                                                            ? [...prev.variationGroups, group._id]
                                                            : prev.variationGroups.filter(id => id !== group._id)
                                                    }));
                                                }}
                                                className="w-4 h-4 rounded border-dark-500 bg-dark-700 text-primary focus:ring-primary"
                                            />
                                            <span className="text-slate-300 text-sm">{group.name}</span>
                                        </label>
                                    ))}
                                    {variationGroups.length === 0 && <span className="text-xs text-slate-500">Hiç grup yok. Önce Ayarlar'dan ekleyin.</span>}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Alt Kısım - Reçete (Tam Genişlik) */}
                    <div className="border-t border-dark-600 mt-6 pt-4">
                        <label className="block text-sm font-medium mb-2 text-slate-300 flex justify-between">
                            <span>Reçete / Malzemeler (Otomatik Stok Düşümü)</span>
                            <span className="text-xs text-slate-500 font-normal">Sipariş verildiğinde düşülecek miktar</span>
                        </label>
                        <div className="flex gap-2 mb-2">
                            <select
                                className="flex-1 bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                value={selectedIngredient}
                                onChange={e => setSelectedIngredient(e.target.value)}
                            >
                                <option value="">Hammadde Seç...</option>
                                {ingredients.map(ing => (
                                    <option key={ing._id} value={ing._id}>{ing.name} ({ing.unit})</option>
                                ))}
                            </select>
                            <input
                                type="number"
                                placeholder="Miktar"
                                className="w-32 bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                value={recipeAmount}
                                onChange={e => setRecipeAmount(e.target.value)}
                            />
                            <button type="button" onClick={addToRecipe} className="px-6 bg-primary text-dark-900 font-bold rounded-lg hover:bg-primary/90">+</button>
                        </div>

                        {formData.recipe && formData.recipe.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                                {formData.recipe.map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-sm text-slate-300 bg-dark-900 border border-dark-700 p-3 rounded-lg">
                                        <div className="flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-primary/50"></span>
                                            <span>{item.name || ingredients.find(i => i._id === item.ingredient)?.name}</span>
                                            <span className="text-slate-500">-</span>
                                            <span className="font-bold text-white">{item.amount} {item.unit || ingredients.find(i => i._id === item.ingredient)?.unit}</span>
                                        </div>
                                        <button type="button" onClick={() => removeFromRecipe(idx)} className="text-red-400 hover:text-red-300 p-1 hover:bg-red-500/10 rounded"><X size={16} /></button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="mt-8">
                        <Button type="submit" className="w-full py-3 text-lg font-semibold shadow-lg shadow-primary/20">Kaydet</Button>
                    </div>
                </form>
            </Modal>
        </div >
    );
}

