import { useState, useEffect } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Plus, Trash2, ShoppingCart, Package } from 'lucide-react';

export default function Inventory() {
    const [ingredients, setIngredients] = useState([]);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
    const [isConsumeModalOpen, setIsConsumeModalOpen] = useState(false);
    const [selectedIngredient, setSelectedIngredient] = useState(null);

    const [newIngredient, setNewIngredient] = useState({ name: '', unit: 'kg', currentStock: 0, costPerUnit: 0, threshold: 0 });

    // Satın Alma State'leri
    const [purchaseType, setPurchaseType] = useState('unit'); // 'unit' veya 'case'
    const [purchaseData, setPurchaseData] = useState({
        quantity: '',
        unitPrice: '',
        cost: '',
        description: '',
        caseCount: '',
        itemsPerCase: '',
        casePrice: ''
    });

    // Tüketim (Ziyan) State'i
    const [consumeData, setConsumeData] = useState({ amount: '', reason: '' });

    useEffect(() => {
        fetchIngredients();
    }, []);

    const fetchIngredients = async () => {
        try {
            const res = await api.get('/inventory');
            setIngredients(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleAddIngredient = async (e) => {
        e.preventDefault();
        try {
            await api.post('/inventory', newIngredient);
            setIsAddModalOpen(false);
            setNewIngredient({ name: '', unit: 'kg', currentStock: 0, costPerUnit: 0, threshold: 0 });
            fetchIngredients();
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    const handlePurchase = async (e) => {
        e.preventDefault();
        try {
            let finalQuantity = purchaseData.quantity;
            let finalCost = purchaseData.cost;
            let finalDescription = purchaseData.description;

            if (purchaseType === 'case') {
                finalQuantity = Number(purchaseData.caseCount) * Number(purchaseData.itemsPerCase);
                finalCost = Number(purchaseData.caseCount) * Number(purchaseData.casePrice);
                finalDescription = purchaseData.description || `${purchaseData.caseCount} Koli (${purchaseData.itemsPerCase} adetli) ${selectedIngredient.name} Alımı`;
            }

            // YENİ: Direkt satın alma yerine Sipariş Oluştur
            await api.post('/supply-orders', {
                ingredientId: selectedIngredient._id,
                quantity: finalQuantity,
                cost: finalCost,
                description: finalDescription,
                supplier: 'Tedarikçi' // İleride formdan alınabilir
            });

            setIsPurchaseModalOpen(false);
            resetPurchaseForm();
            // fetchIngredients(); // Stok değişmediği için gerek yok ama taze kalsın
            alert('Sipariş oluşturuldu! Kasiyer "Gelecek Siparişler" ekranından onayladığında stoklara eklenecek.');
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    const handleConsume = async (e) => {
        e.preventDefault();
        try {
            // YENİ: Wastage endpointini kullan
            await api.post('/inventory/wastage', {
                ingredientId: selectedIngredient._id,
                amount: consumeData.amount,
                reason: consumeData.reason || 'Manuel Düşüm'
            });
            setIsConsumeModalOpen(false);
            setConsumeData({ amount: '', reason: '' });
            fetchIngredients();
            alert('Ziyan raporlandı ve stoktan düşüldü.');
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    const resetPurchaseForm = () => {
        setPurchaseData({
            quantity: '', unitPrice: '', cost: '', description: '',
            caseCount: '', itemsPerCase: '', casePrice: ''
        });
        setPurchaseType('unit');
    };

    const handleDelete = async (id) => {
        if (window.confirm('Bu hammaddeyi silmek istediğine emin misin?')) {
            try {
                await api.delete(`/inventory/${id}`);
                fetchIngredients();
            } catch (error) {
                alert('Hata: ' + error.message);
            }
        }
    };

    const openPurchaseModal = (ingredient) => {
        setSelectedIngredient(ingredient);
        resetPurchaseForm();
        setIsPurchaseModalOpen(true);
    };

    const openConsumeModal = (ingredient) => {
        setSelectedIngredient(ingredient);
        setConsumeData({ amount: '', reason: '' });
        setIsConsumeModalOpen(true);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Package className="text-primary" /> Depo & Stok Yönetimi
                </h1>
                <Button onClick={() => setIsAddModalOpen(true)}>
                    <Plus size={20} className="mr-2 inline" /> Yeni Hammadde
                </Button>
            </div>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                <Table headers={['Hammadde', 'Birim', 'Stok', 'Birim Maliyet', 'Kritik Seviye', 'İşlemler']}>
                    {ingredients.map(item => (
                        <tr key={item._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                            <td className="p-4 font-medium text-white">{item.name}</td>
                            <td className="p-4 text-slate-400">{item.unit}</td>
                            <td className={`p-4 font-bold ${item.currentStock <= item.threshold ? 'text-red-400' : 'text-slate-200'}`}>
                                {Number(item.currentStock).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} {item.unit}
                            </td>
                            <td className="p-4 text-slate-300">{item.costPerUnit} TL</td>
                            <td className="p-4 text-slate-300">{item.threshold} {item.unit}</td>
                            <td className="p-4 flex gap-2">
                                <button
                                    onClick={() => openPurchaseModal(item)}
                                    className="px-3 py-1 bg-green-500/10 text-green-400 rounded-lg hover:bg-green-500/20 text-sm font-medium flex items-center gap-1 transition-colors"
                                >
                                    <ShoppingCart size={16} /> Satın Al
                                </button>
                                <button
                                    onClick={() => openConsumeModal(item)}
                                    className="px-3 py-1 bg-orange-500/10 text-orange-400 rounded-lg hover:bg-orange-500/20 text-sm font-medium flex items-center gap-1 transition-colors"
                                >
                                    <Package size={16} /> Düş
                                </button>
                                <button onClick={() => handleDelete(item._id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded transition-colors">
                                    <Trash2 size={18} />
                                </button>
                            </td>
                        </tr>
                    ))}
                </Table>
                {ingredients.length === 0 && (
                    <div className="p-8 text-center text-slate-500">Henüz hammadde eklenmemiş.</div>
                )}
            </div>

            {/* Yeni Hammadde Modalı */}
            <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Yeni Hammadde Ekle">
                <form onSubmit={handleAddIngredient} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Adı</label>
                        <input
                            type="text" required
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            value={newIngredient.name}
                            onChange={e => setNewIngredient({ ...newIngredient, name: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Birim</label>
                        <select
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            value={newIngredient.unit}
                            onChange={e => setNewIngredient({ ...newIngredient, unit: e.target.value })}
                        >
                            <option value="kg">Kilogram (kg)</option>
                            <option value="gr">Gram (gr)</option>
                            <option value="lt">Litre (lt)</option>
                            <option value="ml">Mililitre (ml)</option>
                            <option value="adet">Adet</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Başlangıç Stoğu</label>
                            <input
                                type="number" min="0" step="0.01"
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                value={newIngredient.currentStock}
                                onChange={e => setNewIngredient({ ...newIngredient, currentStock: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Birim Maliyet (TL)</label>
                            <input
                                type="number" min="0" step="0.01"
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                value={newIngredient.costPerUnit}
                                onChange={e => setNewIngredient({ ...newIngredient, costPerUnit: e.target.value })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Kritik Stok Uyarısı</label>
                        <input
                            type="number" min="0" step="0.01"
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            value={newIngredient.threshold}
                            onChange={e => setNewIngredient({ ...newIngredient, threshold: e.target.value })}
                        />
                    </div>
                    <Button type="submit" className="w-full py-3">Kaydet</Button>
                </form>
            </Modal>

            {/* Satın Alma Modalı */}
            <Modal isOpen={isPurchaseModalOpen} onClose={() => setIsPurchaseModalOpen(false)} title={`${selectedIngredient?.name} Sipariş Oluştur`}>
                <form onSubmit={handlePurchase} className="space-y-4">

                    {/* Alım Tipi Seçimi */}
                    <div className="flex gap-4 mb-4">
                        <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                            <input
                                type="radio"
                                name="purchaseType"
                                value="unit"
                                checked={purchaseType === 'unit'}
                                onChange={() => setPurchaseType('unit')}
                                className="accent-primary"
                            />
                            <span>Birim Bazlı (kg, lt, adet)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                            <input
                                type="radio"
                                name="purchaseType"
                                value="case"
                                checked={purchaseType === 'case'}
                                onChange={() => setPurchaseType('case')}
                                className="accent-primary"
                            />
                            <span>Koli/Kasa Bazlı</span>
                        </label>
                    </div>

                    {purchaseType === 'unit' ? (
                        <>
                            <div>
                                <label className="block text-sm font-medium mb-1 text-slate-300">Miktar ({selectedIngredient?.unit})</label>
                                <input
                                    type="number" required min="0" step="0.01"
                                    className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                    value={purchaseData.quantity}
                                    onChange={e => {
                                        const qty = e.target.value;
                                        const price = purchaseData.unitPrice;
                                        setPurchaseData({
                                            ...purchaseData,
                                            quantity: qty,
                                            cost: (qty && price) ? (Number(qty) * Number(price)).toFixed(2) : purchaseData.cost
                                        });
                                    }}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-slate-300">Birim Fiyat (TL)</label>
                                    <input
                                        type="number" min="0" step="0.01"
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                        value={purchaseData.unitPrice}
                                        onChange={e => {
                                            const price = e.target.value;
                                            const qty = purchaseData.quantity;
                                            setPurchaseData({
                                                ...purchaseData,
                                                unitPrice: price,
                                                cost: (qty && price) ? (Number(qty) * Number(price)).toFixed(2) : ''
                                            });
                                        }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-slate-300">Toplam Maliyet (TL)</label>
                                    <input
                                        type="number" required min="0" step="0.01"
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                        value={purchaseData.cost}
                                        onChange={e => {
                                            const total = e.target.value;
                                            const qty = purchaseData.quantity;
                                            setPurchaseData({
                                                ...purchaseData,
                                                cost: total,
                                                unitPrice: (qty && Number(qty) > 0) ? (Number(total) / Number(qty)).toFixed(2) : purchaseData.unitPrice
                                            });
                                        }}
                                    />
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-slate-300">Koli Sayısı</label>
                                    <input
                                        type="number" required min="1"
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                        value={purchaseData.caseCount}
                                        onChange={e => setPurchaseData({ ...purchaseData, caseCount: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-slate-300">Koli İçi Adet/Miktar</label>
                                    <input
                                        type="number" required min="1" step="0.01"
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                        placeholder={`Örn: 24 ${selectedIngredient?.unit}`}
                                        value={purchaseData.itemsPerCase}
                                        onChange={e => setPurchaseData({ ...purchaseData, itemsPerCase: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1 text-slate-300">Koli Başına Fiyat (TL)</label>
                                <input
                                    type="number" required min="0" step="0.01"
                                    className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                    value={purchaseData.casePrice}
                                    onChange={e => setPurchaseData({ ...purchaseData, casePrice: e.target.value })}
                                />
                            </div>
                            <div className="bg-blue-500/10 p-3 rounded text-sm text-blue-400 border border-blue-500/20">
                                <strong>Özet:</strong> {purchaseData.caseCount || 0} koli x {purchaseData.itemsPerCase || 0} = <strong>{(purchaseData.caseCount * purchaseData.itemsPerCase) || 0} {selectedIngredient?.unit}</strong> eklenecek.
                                <br />
                                Toplam Maliyet: <strong>{(purchaseData.caseCount * purchaseData.casePrice) || 0} TL</strong>
                            </div>
                        </>
                    )}

                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Açıklama (Opsiyonel)</label>
                        <input
                            type="text"
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            placeholder="Örn: Migros Alışverişi"
                            value={purchaseData.description}
                            onChange={e => setPurchaseData({ ...purchaseData, description: e.target.value })}
                        />
                    </div>
                    <Button type="submit" className="w-full py-3">Sipariş Oluştur</Button>
                </form>
            </Modal>

            {/* Tüketim Modalı */}
            <Modal isOpen={isConsumeModalOpen} onClose={() => setIsConsumeModalOpen(false)} title={`${selectedIngredient?.name} Stok Düş`}>
                <form onSubmit={handleConsume} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Düşülecek Miktar ({selectedIngredient?.unit})</label>
                        <input
                            type="number" required min="0" step="0.01"
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            value={consumeData.amount}
                            onChange={e => setConsumeData({ ...consumeData, amount: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Sebep (Opsiyonel)</label>
                        <input
                            type="text"
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            placeholder="Örn: Döküldü, Zayi oldu, Kullanıldı"
                            value={consumeData.reason}
                            onChange={e => setConsumeData({ ...consumeData, reason: e.target.value })}
                        />
                    </div>
                    <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 py-3">Stoktan Düş</Button>
                </form>
            </Modal>
        </div>
    );
}
