import { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { printReceipt } from '../utils/printReceipt';
import { openCashDrawer } from '../utils/openCashDrawer';
import { Search, Trash2, Plus, Minus, CreditCard, Banknote, ShoppingBag } from 'lucide-react';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ProductModal from '../components/menu/ProductModal'; // [NEW]

export default function POS() {
    const { user } = useAuth();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [cart, setCart] = useState([]);

    // 3-Level Filter States
    const [selectedL1, setSelectedL1] = useState('all');
    const [selectedL2, setSelectedL2] = useState('all');
    const [selectedL3, setSelectedL3] = useState('all');

    const [search, setSearch] = useState('');
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null); // [NEW]
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const fetchProducts = async () => {
        try {
            const res = await api.get('/products');
            setProducts(res.data);
        } catch (error) {
            console.error("Ürünler yüklenemedi", error);
        }
    };

    const fetchCategories = async () => {
        try {
            const res = await api.get('/categories');
            setCategories(res.data);
        } catch (error) {
            console.error("Kategoriler yüklenemedi", error);
        }
    };

    const handleProductClick = (product) => {
        setSelectedProduct(product);
    };

    const addToCart = (productWithDetails) => {
        setCart(prev => {
            const existing = prev.find(item =>
                item.product === productWithDetails._id &&
                JSON.stringify(item.selectedOptions) === JSON.stringify(productWithDetails.selectedOptions || {})
            );

            if (existing) {
                return prev.map(item =>
                    (item.product === productWithDetails._id && JSON.stringify(item.selectedOptions) === JSON.stringify(productWithDetails.selectedOptions || {}))
                        ? { ...item, quantity: item.quantity + (productWithDetails.quantity || 1) }
                        : item
                );
            }
            return [...prev, {
                product: productWithDetails._id,
                name: productWithDetails.name,
                price: productWithDetails.finalPrice, // Use calculated price from modal
                vatRate: productWithDetails.vatRate || 0,
                quantity: productWithDetails.quantity || 1,
                selectedOptions: productWithDetails.selectedOptions || {},
                optionText: productWithDetails.optionText || ''
            }];
        });
        setSelectedProduct(null);
    };

    const removeFromCart = (productId) => {
        setCart(prev => prev.filter(item => item.product !== productId));
    };

    const updateQuantity = (productId, delta) => {
        setCart(prev => prev.map(item => {
            if (item.product === productId) {
                const newQty = Math.max(1, item.quantity + delta);
                return { ...item, quantity: newQty };
            }
            return item;
        }));
    };

    const cartTotal = cart.reduce((acc, item) => acc + (item.price * (1 + (item.vatRate || 0) / 100) * item.quantity), 0);

    const handlePayment = async (method) => {
        if (cart.length === 0) return;
        setLoading(true);

        try {
            if (method === 'credit_card') {
                alert('⏳ Lütfen POS Cihazını Kontrol Edin...\nTutar gönderiliyor...');
                await api.post('/pos/charge', { amount: cartTotal });
            }

            const orderData = {
                items: cart,
                totalAmount: cartTotal,
                paymentMethod: method,
                cashier: user.id
            };

            const res = await api.post('/orders', orderData);

            if (method === 'cash') {
                openCashDrawer();
            }

            printReceipt(res.data);

            setCart([]);
            setIsPaymentModalOpen(false);
            alert('✅ Satış Başarılı! Fiş yazdırılıyor.');
        } catch (error) {
            console.error('Ödeme Hatası:', error);
            alert('❌ Ödeme Hatası: ' + (error.response?.data?.message || error.message));
        } finally {
            setLoading(false);
        }
    };

    // --- Filtering Logic ---

    // Derived Category Listings
    const uniqueL1 = useMemo(() => categories.filter(c => c.level === 0).sort((a, b) => a.order - b.order), [categories]);

    const uniqueL2 = useMemo(() => {
        if (selectedL1 === 'all') return [];
        return categories.filter(c => c.parent === selectedL1).sort((a, b) => a.order - b.order);
    }, [categories, selectedL1]);

    const uniqueL3 = useMemo(() => {
        if (selectedL2 === 'all') return [];
        return categories.filter(c => c.parent === selectedL2).sort((a, b) => a.order - b.order);
    }, [categories, selectedL2]);

    // Recursive check for filtering
    const isCategoryMatch = (productCatId, targetId) => {
        if (!productCatId) return false;
        if (productCatId === targetId) return true;

        const parent = categories.find(c => c._id === productCatId)?.parent;
        // Check if parent (or parent's parent) matches targetId
        if (parent === targetId) return true;

        // One level deeper check (Grandchild)
        const grandParent = categories.find(c => c._id === parent)?.parent;
        if (grandParent === targetId) return true;

        return false;
    };

    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
            if (!matchSearch) return false;

            // Priority: L3 -> L2 -> L1
            // If new category system (categoryId exists)
            if (p.categoryId) {
                if (selectedL3 !== 'all') return p.categoryId === selectedL3;
                if (selectedL2 !== 'all') return isCategoryMatch(p.categoryId, selectedL2);
                if (selectedL1 !== 'all') return isCategoryMatch(p.categoryId, selectedL1);
            } else {
                // Fallback for old products (Legacy support)
                // This part is tricky as old products rely on string matching.
                // We can try to match string to category name roughly or just show them in "All".
                // Allow them if 'all' is selected everywhere.
                if (selectedL1 === 'all') return true;
                return false; // Old products hidden when filtering by new categories to encourage migration
            }

            return true;
        });
    }, [products, search, selectedL1, selectedL2, selectedL3, categories]);


    return (
        <div className="flex flex-col lg:flex-row h-[calc(100vh-100px)] gap-6 overflow-hidden">
            {/* Sol Taraf - Ürünler */}
            <div className="flex-1 flex flex-col gap-4 min-h-0">
                {/* Filtreler */}
                <div className="bg-dark-800 p-4 rounded-xl shadow-sm flex flex-col gap-4 border border-dark-700">
                    {/* LEVEL 1 Bar */}
                    <div className="flex gap-2 overflow-x-auto pb-2 border-b border-dark-700">
                        <button
                            onClick={() => { setSelectedL1('all'); setSelectedL2('all'); setSelectedL3('all'); }}
                            className={`px-4 py-2 rounded-lg whitespace-nowrap font-medium transition-colors ${selectedL1 === 'all'
                                ? 'bg-amber-500 text-dark-900 shadow-amber-500/20 shadow-lg'
                                : 'bg-dark-700 text-slate-300 hover:bg-dark-600'
                                }`}
                        >
                            Tümü
                        </button>
                        {uniqueL1.map(cat => (
                            <button
                                key={cat._id}
                                onClick={() => { setSelectedL1(cat._id); setSelectedL2('all'); setSelectedL3('all'); }}
                                className={`px-4 py-2 rounded-lg whitespace-nowrap font-medium transition-colors ${selectedL1 === cat._id
                                    ? 'bg-amber-500 text-dark-900 shadow-amber-500/20 shadow-lg'
                                    : 'bg-dark-700 text-slate-300 hover:bg-dark-600'
                                    }`}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>

                    {/* LEVEL 2 Bar */}
                    {uniqueL2.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-dark-700/50">
                            <button
                                onClick={() => { setSelectedL2('all'); setSelectedL3('all'); }}
                                className={`px-3 py-1.5 rounded-lg whitespace-nowrap text-sm font-medium transition-colors ${selectedL2 === 'all'
                                    ? 'bg-primary/20 text-primary border border-primary/50'
                                    : 'bg-dark-900 text-slate-400 hover:bg-dark-700'
                                    }`}
                            >
                                Tümü
                            </button>
                            {uniqueL2.map(cat => (
                                <button
                                    key={cat._id}
                                    onClick={() => { setSelectedL2(cat._id); setSelectedL3('all'); }}
                                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap text-sm font-medium transition-colors ${selectedL2 === cat._id
                                        ? 'bg-primary/20 text-primary border border-primary/50'
                                        : 'bg-dark-900 text-slate-400 hover:bg-dark-700'
                                        }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* LEVEL 3 Bar */}
                    {uniqueL3.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto">
                            <button
                                onClick={() => setSelectedL3('all')}
                                className={`px-3 py-1 rounded-lg whitespace-nowrap text-xs font-medium transition-colors ${selectedL3 === 'all'
                                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50'
                                    : 'bg-dark-900 text-slate-400 hover:bg-dark-700'
                                    }`}
                            >
                                Tümü
                            </button>
                            {uniqueL3.map(cat => (
                                <button
                                    key={cat._id}
                                    onClick={() => setSelectedL3(cat._id)}
                                    className={`px-3 py-1 rounded-lg whitespace-nowrap text-xs font-medium transition-colors ${selectedL3 === cat._id
                                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50'
                                        : 'bg-dark-900 text-slate-400 hover:bg-dark-700'
                                        }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Arama */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                    <input
                        type="text"
                        placeholder="Ürün ara..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-dark-700 bg-dark-800 text-white shadow-sm focus:ring-2 focus:ring-primary outline-none"
                    />
                </div>

                {/* Ürün Grid */}
                <div className="flex-1 overflow-y-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-4 min-h-0">
                    {filteredProducts.map(product => (
                        <button
                            key={product._id}
                            onClick={() => handleProductClick(product)}
                            className="bg-dark-800 p-4 rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col items-center justify-center gap-2 h-32 border border-dark-700 hover:border-primary active:scale-95 group"
                        >
                            <span className="font-semibold text-center text-slate-200 group-hover:text-white line-clamp-2">{product.name}</span>
                            <span className="text-primary font-bold">{(product.price * (1 + (product.vatRate || 0) / 100)).toFixed(2)} ₺</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Sağ Taraf - Sepet */}
            <div className="w-full lg:w-96 bg-dark-800 rounded-xl shadow-lg flex flex-col border border-dark-700 shrink-0 h-1/3 lg:h-auto">
                <div className="p-4 border-b border-dark-700 bg-dark-900/50 rounded-t-xl">
                    <h2 className="font-bold text-lg text-white">Sepet</h2>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {cart.length === 0 ? (
                        <div className="text-center text-slate-500 mt-10">
                            <ShoppingBag size={48} className="mx-auto mb-2 opacity-20" />
                            <p>Sepet boş reis.</p>
                        </div>
                    ) : (
                        cart.map(item => (
                            <div key={item.product} className="flex items-center justify-between bg-dark-700 p-3 rounded-lg border border-dark-600">
                                <div className="flex-1">
                                    <p className="font-medium text-white">{item.name}</p>
                                    <p className="text-sm text-slate-400">{(item.price * (1 + (item.vatRate || 0) / 100)).toFixed(2)} ₺</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button onClick={() => updateQuantity(item.product, -1)} className="p-1 hover:bg-dark-600 rounded text-slate-300">
                                        <Minus size={16} />
                                    </button>
                                    <span className="font-bold w-6 text-center text-white">{item.quantity}</span>
                                    <button onClick={() => updateQuantity(item.product, 1)} className="p-1 hover:bg-dark-600 rounded text-slate-300">
                                        <Plus size={16} />
                                    </button>
                                    <button onClick={() => removeFromCart(item.product)} className="p-1 text-red-400 hover:bg-red-500/10 rounded ml-1">
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-4 bg-dark-900/50 border-t border-dark-700 rounded-b-xl">
                    <div className="flex justify-between items-center mb-4 text-xl font-bold text-white">
                        <span>Toplam:</span>
                        <span className="text-primary">{cartTotal.toFixed(2)} ₺</span>
                    </div>

                    <Button
                        className="w-full py-4 text-lg"
                        disabled={cart.length === 0}
                        onClick={() => setIsPaymentModalOpen(true)}
                    >
                        ÖDEME AL
                    </Button>
                </div>
            </div>

            {/* Ödeme Modalı */}
            <Modal
                isOpen={isPaymentModalOpen}
                onClose={() => setIsPaymentModalOpen(false)}
                title="Ödeme Yöntemi Seç"
            >
                <div className="grid grid-cols-2 gap-4 mt-4">
                    <button
                        onClick={() => handlePayment('cash')}
                        disabled={loading}
                        className="flex flex-col items-center justify-center gap-3 p-6 bg-green-500/10 text-green-400 rounded-xl hover:bg-green-500/20 transition-colors border-2 border-transparent hover:border-green-500/30"
                    >
                        <Banknote size={48} />
                        <span className="font-bold text-lg">NAKİT</span>
                    </button>

                    <button
                        onClick={() => handlePayment('credit_card')}
                        disabled={loading}
                        className="flex flex-col items-center justify-center gap-3 p-6 bg-orange-500/10 text-orange-400 rounded-xl hover:bg-orange-500/20 transition-colors border-2 border-transparent hover:border-orange-500/30"
                    >
                        <CreditCard size={48} />
                        <span className="font-bold text-lg">KREDİ KARTI</span>
                    </button>
                </div>
            </Modal>

            {
                selectedProduct && (
                    <ProductModal
                        product={selectedProduct}
                        onClose={() => setSelectedProduct(null)}
                        onAddToCart={addToCart}
                    />
                )
            }
        </div >
    );
}
