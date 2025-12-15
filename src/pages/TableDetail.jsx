import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { printReceipt } from '../utils/printReceipt';
import { openCashDrawer } from '../utils/openCashDrawer';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ProductModal from '../components/menu/ProductModal'; // [NEW]
import { Plus, Minus, Trash2, ArrowLeft, CreditCard, Banknote, CheckCircle } from 'lucide-react';

export default function TableDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [table, setTable] = useState(null);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [orderItems, setOrderItems] = useState([]);
    const [customers, setCustomers] = useState([]);

    // 3-Level Filter States
    const [selectedL1, setSelectedL1] = useState('all');
    const [selectedL2, setSelectedL2] = useState('all');
    const [selectedL3, setSelectedL3] = useState('all');
    const [paymentSuccess, setPaymentSuccess] = useState(null);

    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null); // [NEW] For Product Option Modal
    const [receivedAmount, setReceivedAmount] = useState('');
    const [tipAmount, setTipAmount] = useState('');
    const [loyaltyPhone, setLoyaltyPhone] = useState('');
    const [loyaltyName, setLoyaltyName] = useState('');
    const [isPartialPayment, setIsPartialPayment] = useState(false);
    const [selectedItemsMap, setSelectedItemsMap] = useState({});

    useEffect(() => {
        fetchTableData();
        fetchProducts();
        fetchCategories();
        fetchCustomers(); // [NEW]
    }, [id]);

    const fetchTableData = async () => {
        try {
            const res = await api.get(`/tables/${id}`);
            setTable(res.data);
            setSelectedItemsMap({}); // Reset selection when data refreshes
        } catch (error) {
            console.error("Masa verisi alınamadı", error);
        }
    };

    const fetchProducts = async () => {
        const res = await api.get('/products');
        setProducts(res.data);
    };

    const fetchCategories = async () => {
        try {
            const res = await api.get('/categories');
            setCategories(res.data);
        } catch (error) {
            console.error("Kategoriler yüklenemedi", error);
        }
    };

    const fetchCustomers = async () => {
        try {
            const res = await api.get('/loyalty');
            setCustomers(res.data);
        } catch (error) {
            console.error("Müşteriler yüklenemedi", error);
        }
    };

    const handleProductClick = (product) => {
        setSelectedProduct(product);
    };

    const addToOrder = (productWithDetails) => {
        setOrderItems(prev => {
            // Check for identical item (same product ID + same options)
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
        setSelectedProduct(null); // Close modal
    };

    const removeFromOrder = (productId) => {
        setOrderItems(prev => prev.filter(item => item.product !== productId));
    };

    const updateQuantity = (productId, delta) => {
        setOrderItems(prev => prev.map(item => {
            if (item.product === productId) {
                const newQty = Math.max(1, item.quantity + delta);
                return { ...item, quantity: newQty };
            }
            return item;
        }));
    };

    const submitOrder = async () => {
        if (orderItems.length === 0) return;
        try {
            await api.post(`/tables/${id}/order`, {
                items: orderItems,
                cashier: user.id
            });
            setOrderItems([]);
            fetchTableData();
            alert('Sipariş masaya işlendi! 📝');
        } catch (error) {
            alert('Hata: ' + (error.response?.data?.message || error.message));
        }
    };

    const handleRemoveSubmittedItem = async (itemId) => {
        if (!window.confirm('Bu ürünü siparişten silmek istediğine emin misin? Stok geri yüklenecek.')) return;
        try {
            await api.delete(`/tables/${id}/order/items/${itemId}`);
            fetchTableData();
            alert('Ürün silindi.');
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    const updatePaymentQuantity = (itemId, delta, maxQty) => {
        setSelectedItemsMap(prev => {
            const currentQty = prev[itemId] || 0;
            const newQty = Math.min(maxQty, Math.max(0, currentQty + delta));

            if (newQty === 0) {
                const { [itemId]: removed, ...rest } = prev;
                return rest;
            }
            return { ...prev, [itemId]: newQty };
        });
    };

    const closeTable = async (method) => {
        const rawTotal = isPartialPayment ? selectedTotal : grandTotal;
        // Fix: Round total to 2 decimals to match user input precision
        const total = parseFloat(rawTotal.toFixed(2));

        const paid = parseFloat(receivedAmount.toString().replace(',', '.')) || total;
        const tip = parseFloat(tipAmount.toString().replace(',', '.')) || 0;

        // Allow 0.01 margin of error for floating point
        if (paid < total - 0.01) {
            alert(`Eksik tutar girdiniz! (Gereken: ${total}, Girilen: ${paid})`);
            return;
        }

        if (isPartialPayment && Object.keys(selectedItemsMap).length === 0) {
            alert('Lütfen ödenecek ürünleri seçin.');
            return;
        }

        if (!window.confirm(isPartialPayment ? 'Seçili ürünlerin ödemesini almak istiyor musun?' : 'Masayı kapatıp ödemeyi almak istiyor musun?')) return;

        try {
            let res;
            if (isPartialPayment) {
                const itemsToPay = Object.entries(selectedItemsMap).map(([itemId, quantity]) => ({ itemId, quantity }));

                res = await api.post(`/tables/${id}/pay-partial`, {
                    itemsToPay,
                    paymentMethod: method,
                    receivedAmount: paid,
                    tipAmount: tip,
                    loyaltyPhone, // [NEW]
                    loyaltyName   // [NEW]
                });
            } else {
                res = await api.post(`/tables/${id}/close`, {
                    paymentMethod: method,
                    receivedAmount: paid,
                    tipAmount: tip,
                    loyaltyPhone, // [NEW]
                    loyaltyName   // [NEW]
                });
            }

            if (method === 'cash') openCashDrawer();

            // Auto Print Receipt once
            printReceipt(res.data.order);

            // Calculate success data
            const savedTip = res.data.tip || 0;
            const change = paid - total;

            let message = 'İşlem Başarılı! ✅';
            if (change > 0) message += `\nPara Üstü: ${change.toFixed(2)} ₺`;
            if (savedTip > 0) message += `\nBahşiş: ${savedTip.toFixed(2)} ₺`;

            // SUCCESS STATE - DO NOT CLOSE MODAL IMMEDIATELY
            setPaymentSuccess({
                order: res.data.order,
                change: change,
                tip: savedTip,
                loyaltyPoints: res.data.loyaltyPointsEarned,
                message: message
            });

            // Clear inputs background
            setReceivedAmount('');
            setTipAmount('');
            setLoyaltyPhone('');
            setLoyaltyName('');
            setIsPartialPayment(false);
            setSelectedItemsMap({});

            if (res.data.tableStatus === 'empty') {
                // If table is empty, we must eventually navigate away, but user wants to see receipt.
                // We can delay navigation or let user click "Finish".
            } else {
                fetchTableData();
            }
        } catch (error) {
            alert('Hata: ' + error.message);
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
            // Priority: L3 -> L2 -> L1
            // If new category system (categoryId exists)
            if (p.categoryId) {
                if (selectedL3 !== 'all') return p.categoryId === selectedL3;
                if (selectedL2 !== 'all') return isCategoryMatch(p.categoryId, selectedL2);
                if (selectedL1 !== 'all') return isCategoryMatch(p.categoryId, selectedL1);
            } else {
                // Fallback for old products
                if (selectedL1 === 'all') return true;
                return false;
            }
            return true;
        });
    }, [products, selectedL1, selectedL2, selectedL3, categories]);


    if (!table) return <div>Yükleniyor...</div>;

    const currentOrderTotal = table.currentOrder?.items.reduce((acc, item) => acc + (item.price * (1 + (item.vatRate || 0) / 100) * item.quantity), 0) || 0;
    const newItemsTotal = orderItems.reduce((acc, item) => acc + (item.price * (1 + (item.vatRate || 0) / 100) * item.quantity), 0);
    const grandTotal = currentOrderTotal + newItemsTotal;

    // Parçalı ödeme için seçili toplam
    const selectedTotal = table.currentOrder?.items.reduce((acc, item) => {
        const payQty = selectedItemsMap[item._id] || 0;
        return acc + (item.price * (1 + (item.vatRate || 0) / 100) * payQty);
    }, 0) || 0;

    const displayTotal = isPartialPayment ? selectedTotal : grandTotal;
    const changeAmount = (parseFloat(receivedAmount.toString().replace(',', '.')) || 0) - displayTotal - (parseFloat(tipAmount.toString().replace(',', '.')) || 0);

    return (
        <div className="flex flex-col lg:flex-row h-[calc(100vh-100px)] gap-6 overflow-hidden">
            <div className="flex-1 flex flex-col gap-4 min-h-0">
                <div className="flex items-center gap-4 mb-2">
                    <button onClick={() => navigate('/tables')} className="p-2 hover:bg-dark-700 rounded-full text-slate-300 hover:text-white transition-colors">
                        <ArrowLeft size={24} />
                    </button>
                    <h1 className="text-2xl font-bold text-white">{table.name} Detayı</h1>
                </div>

                {/* Filtreler */}
                <div className="bg-dark-800 p-3 rounded-xl shadow-sm flex flex-col gap-2 border border-dark-700">
                    {/* LEVEL 1 Bar */}
                    <div className="flex gap-2 overflow-x-auto pb-1 border-b border-dark-700">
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
                        <div className="flex gap-2 overflow-x-auto pb-1 border-b border-dark-700/50">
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

                <div className="flex-1 overflow-y-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pb-4 min-h-0">
                    {filteredProducts.map(product => (
                        <button
                            key={product._id}
                            onClick={() => handleProductClick(product)}
                            className="bg-dark-800 p-3 rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col items-center justify-center gap-1 h-28 border border-dark-700 hover:border-primary active:scale-95 group"
                        >
                            <span className="font-semibold text-center text-sm line-clamp-2 text-slate-200 group-hover:text-white">{product.name}</span>
                            <span className="text-primary font-bold">{(product.price * (1 + (product.vatRate || 0) / 100)).toFixed(2)} ₺</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="w-full lg:w-96 bg-dark-800 rounded-xl shadow-lg flex flex-col border border-dark-700 shrink-0 h-1/3 lg:h-auto">
                <div className="p-4 border-b border-dark-700 bg-dark-900/50 rounded-t-xl">
                    <h2 className="font-bold text-lg text-white">Adisyon</h2>
                    <div className="text-xs text-slate-400">Durum: {table.status === 'occupied' ? 'Açık' : 'Boş'}</div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {table.currentOrder && (
                        <div className="space-y-2">
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Mevcut Siparişler</div>
                            {table.currentOrder.items.map((item, idx) => (
                                <div key={item._id || idx} className="flex justify-between items-center text-slate-300 text-sm py-2 border-b border-dark-700 group">
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleRemoveSubmittedItem(item._id)}
                                            className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="Ürünü İptal Et"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                        <div className="flex flex-col">
                                            <span>{item.name} x{item.quantity}</span>
                                            {item.optionText && <span className="text-xs text-slate-500">{item.optionText}</span>}
                                        </div>
                                    </div>
                                    <span>{(item.price * (1 + (item.vatRate || 0) / 100) * item.quantity).toFixed(2)} ₺</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {orderItems.length > 0 && (
                        <div className="space-y-2">
                            <div className="text-xs font-bold text-green-400 uppercase tracking-wider">Yeni Eklenecekler</div>
                            {orderItems.map(item => (
                                <div key={item.product} className="flex items-center justify-between bg-green-500/10 p-2 rounded-lg border border-green-500/20">
                                    <div className="flex-1">
                                        <p className="font-medium text-white text-sm">{item.name}</p>
                                        {item.optionText && <p className="text-xs text-slate-300 italic">{item.optionText}</p>}
                                        {/* Display Inclusive Unit Price */}
                                        <p className="text-xs text-slate-400">{(item.price * (1 + (item.vatRate || 0) / 100)).toFixed(2)} ₺</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => updateQuantity(item.product, -1)} className="p-1 hover:bg-green-500/20 rounded text-slate-300"><Minus size={14} /></button>
                                        <span className="font-bold w-4 text-center text-sm text-white">{item.quantity}</span>
                                        <button onClick={() => updateQuantity(item.product, 1)} className="p-1 hover:bg-green-500/20 rounded text-slate-300"><Plus size={14} /></button>
                                        <button onClick={() => removeFromOrder(item.product)} className="p-1 text-red-400 hover:bg-red-500/10 rounded"><Trash2 size={14} /></button>
                                    </div>
                                </div>
                            ))}
                            <Button onClick={submitOrder} variant="success" className="w-full mt-2 py-2 text-sm">
                                Siparişi Masaya İşle
                            </Button>
                        </div>
                    )}
                </div>

                <div className="p-4 bg-dark-900/50 border-t border-dark-700 rounded-b-xl">
                    <div className="flex justify-between items-center mb-4 text-xl font-bold text-white">
                        <span>Toplam:</span>
                        <span className="text-primary">{grandTotal.toFixed(2)} ₺</span>
                    </div>

                    <Button
                        className="w-full py-4 text-lg"
                        disabled={table.status === 'empty' && orderItems.length === 0}
                        onClick={() => {
                            setReceivedAmount(grandTotal.toFixed(2));
                            setTipAmount('');
                            setIsPaymentModalOpen(true);
                        }}
                    >
                        HESABI KAPAT
                    </Button>
                </div>
            </div>


            <Modal
                isOpen={isPaymentModalOpen}
                onClose={() => {
                    if (paymentSuccess && table.status !== 'occupied' && !paymentSuccess.order.items.length) {
                        setIsPaymentModalOpen(false);
                        navigate('/tables');
                    } else {
                        setIsPaymentModalOpen(false);
                        setPaymentSuccess(null);
                    }
                }}
                title={paymentSuccess ? "Ödeme Başarılı! ✅" : "Ödeme Al"}
            >
                {paymentSuccess ? (
                    <div className="flex flex-col gap-6 items-center text-center p-4">
                        <div className="bg-green-500/10 p-4 rounded-full text-green-400">
                            <CheckCircle size={64} />
                        </div>

                        <div className="space-y-2">
                            <p className="text-xl text-white font-bold">Ödeme Alındı</p>
                            {paymentSuccess.change > 0 && (
                                <p className="text-lg text-slate-300">Para Üstü: <span className="text-white font-bold">{paymentSuccess.change.toFixed(2)} ₺</span></p>
                            )}
                            {paymentSuccess.tip > 0 && (
                                <p className="text-sm text-slate-400">Bahşiş: {paymentSuccess.tip.toFixed(2)} ₺</p>
                            )}
                            {paymentSuccess.loyaltyPoints > 0 && (
                                <p className="text-sm text-amber-400">🎁 {paymentSuccess.loyaltyPoints} Puan Kazanıldı</p>
                            )}
                        </div>

                        <div className="flex gap-4 w-full mt-4">
                            <Button className="flex-1 bg-dark-700 hover:bg-dark-600" onClick={() => printReceipt(paymentSuccess.order)}>
                                🖨️ Tekrar Yazdır
                            </Button>
                            <Button className="flex-1" onClick={() => {
                                setIsPaymentModalOpen(false);
                                if (table.currentOrder) {
                                    setPaymentSuccess(null);
                                } else {
                                    navigate('/tables');
                                }
                            }}>
                                Tamamla
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="bg-dark-900 p-4 rounded-lg text-center border border-dark-700">
                            <p className="text-sm text-slate-400">{isPartialPayment ? 'Seçili Tutar' : 'Toplam Tutar'}</p>
                            <p className="text-3xl font-bold text-primary">{displayTotal.toFixed(2)} ₺</p>
                        </div>

                        <div className="flex items-center justify-between bg-dark-800 p-3 rounded-lg border border-dark-600">
                            <span className="text-white font-medium">Parçalı Ödeme / Ürün Seç</span>
                            <button
                                onClick={() => {
                                    setIsPartialPayment(!isPartialPayment);
                                    setReceivedAmount('');
                                    setTipAmount('');
                                    setLoyaltyPhone('');
                                    setLoyaltyName('');
                                    setSelectedItemsMap({});
                                }}
                                className={`w-12 h-6 rounded-full transition-colors relative ${isPartialPayment ? 'bg-primary' : 'bg-dark-600'}`}
                            >
                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isPartialPayment ? 'left-7' : 'left-1'}`} />
                            </button>
                        </div>

                        {isPartialPayment && table.currentOrder && (
                            <div className="max-h-64 overflow-y-auto space-y-2 bg-dark-900/50 p-2 rounded border border-dark-700">
                                {table.currentOrder.items.map(item => {
                                    const currentQty = selectedItemsMap[item._id] || 0;
                                    const maxQty = item.quantity;
                                    const isSelected = currentQty > 0;

                                    return (
                                        <div
                                            key={item._id}
                                            className={`flex items-center justify-between p-3 rounded border transition-colors ${isSelected
                                                ? 'bg-primary/10 border-primary/40'
                                                : 'bg-dark-800 border-dark-700'
                                                }`}
                                        >
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-sm font-medium ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                                                        {item.name}
                                                    </span>
                                                    <span className="text-xs text-slate-500">
                                                        (Toplam: {maxQty})
                                                    </span>
                                                </div>
                                                <div className="text-xs text-primary font-bold mt-0.5">
                                                    {item.price} ₺ / ad.
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 bg-dark-900 rounded-lg p-1 border border-dark-600">
                                                <button
                                                    onClick={() => updatePaymentQuantity(item._id, -1, maxQty)}
                                                    disabled={currentQty === 0}
                                                    className="w-8 h-8 flex items-center justify-center rounded bg-dark-700 text-slate-300 hover:bg-dark-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    <Minus size={14} />
                                                </button>

                                                <div className="w-8 text-center font-bold text-white">
                                                    {currentQty}
                                                </div>

                                                <button
                                                    onClick={() => updatePaymentQuantity(item._id, 1, maxQty)}
                                                    disabled={currentQty >= maxQty}
                                                    className="w-8 h-8 flex items-center justify-center rounded bg-dark-700 text-slate-300 hover:bg-dark-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    <Plus size={14} />
                                                </button>
                                            </div>

                                            <div className="w-20 text-right font-bold text-primary text-sm">
                                                {(item.price * currentQty).toFixed(2)} ₺
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Alınan Tutar</label>
                            <input
                                type="text"
                                value={receivedAmount}
                                onChange={e => setReceivedAmount(e.target.value)}
                                className="w-full bg-dark-900 border-2 border-dark-600 rounded-xl p-4 text-2xl font-bold text-center text-white focus:border-primary outline-none"
                                placeholder="0.00"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Bahşiş Tutarı (Opsiyonel)</label>
                            <input
                                type="number"
                                value={tipAmount}
                                onChange={e => setTipAmount(e.target.value)}
                                className="w-full bg-dark-900 border-2 border-dark-600 rounded-xl p-4 text-xl font-bold text-center text-green-400 focus:border-green-500 outline-none"
                                placeholder="0.00"
                            />
                        </div>

                        {/* Loyalty Section */}
                        <div className="bg-dark-800 p-3 rounded-lg border border-dark-600 space-y-2 relative">
                            <div className="flex justify-between items-center">
                                <label className="block text-sm font-medium text-slate-300">Sadakat / Müşteri</label>
                                {loyaltyPhone && (
                                    <span className="text-xs text-green-400 font-bold">
                                        +{Math.floor(displayTotal * 0.05)} Puan
                                    </span>
                                )}
                            </div>

                            <div className="flex gap-2 relative">
                                <div className="flex-1 relative">
                                    <input
                                        type="text"
                                        list="customer-list" // [NEW] Link to datalist
                                        value={loyaltyPhone}
                                        onChange={e => {
                                            const newVal = e.target.value;
                                            setLoyaltyPhone(newVal);

                                            // Auto-Select Logic
                                            const match = customers.find(c => c.phoneNumber === newVal);
                                            if (match) {
                                                setLoyaltyName(match.fullName);
                                            }
                                        }}
                                        className="w-full bg-dark-900 border border-dark-600 rounded-lg p-2 text-white focus:border-primary outline-none text-sm placeholder-slate-500"
                                        placeholder="Tel: 555..."
                                    />
                                    <datalist id="customer-list">
                                        {customers.map(c => (
                                            <option key={c._id} value={c.phoneNumber}>
                                                {c.fullName} ({c.points} P)
                                            </option>
                                        ))}
                                    </datalist>
                                </div>
                                <input
                                    type="text"
                                    value={loyaltyName}
                                    onChange={e => setLoyaltyName(e.target.value)}
                                    className="flex-1 bg-dark-900 border border-dark-600 rounded-lg p-2 text-white focus:border-primary outline-none text-sm placeholder-slate-500"
                                    placeholder="İsim (Opsiyonel)"
                                />
                            </div>
                        </div>

                        {changeAmount > 0 && (
                            <div className="bg-blue-500/10 p-3 rounded-lg flex justify-between items-center text-blue-400 border border-blue-500/20">
                                <span className="font-medium">Para Üstü:</span>
                                <span className="font-bold text-xl">{changeAmount.toFixed(2)} ₺</span>
                            </div>
                        )}

                        {changeAmount < -0.01 && (
                            <div className="bg-red-500/10 p-3 rounded-lg flex justify-between items-center text-red-400 border border-red-500/20">
                                <span className="font-medium">Eksik:</span>
                                <span className="font-bold text-xl">{Math.abs(changeAmount).toFixed(2)} ₺</span>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4 mt-4">
                            <button onClick={() => closeTable('cash')} className="p-4 bg-green-500/10 text-green-400 rounded-xl hover:bg-green-500/20 border-2 border-transparent hover:border-green-500/30 flex flex-col items-center gap-2 transition-colors">
                                <Banknote size={24} /> <span className="font-bold">NAKİT</span>
                            </button>
                            <button onClick={() => closeTable('credit_card')} className="p-4 bg-orange-500/10 text-orange-400 rounded-xl hover:bg-orange-500/20 border-2 border-transparent hover:border-orange-500/30 flex flex-col items-center gap-2 transition-colors">
                                <CreditCard size={24} /> <span className="font-bold">KART</span>
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
            {selectedProduct && (
                <ProductModal
                    product={selectedProduct}
                    onClose={() => setSelectedProduct(null)}
                    onAddToCart={addToOrder}
                />
            )}
        </div>
    );
}
