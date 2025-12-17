import { useParams } from 'react-router-dom';
import { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import ProductModal from '../components/menu/ProductModal';
import { ShoppingCart, Utensils, Plus, Minus, X, ChevronLeft, ChevronRight, Info, ChefHat, Trash2, ArrowLeft } from 'lucide-react';

export default function PublicMenu() {
    const { tableId } = useParams();

    const [menu, setMenu] = useState({});
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [tableName, setTableName] = useState(''); // [NEW]

    // Navigation State
    // categoryHistory = array of category objects that represents the path
    // currentCategory = the last item in history, or null if at root
    const [categoryHistory, setCategoryHistory] = useState([]);

    const [loading, setLoading] = useState(true);
    const [cart, setCart] = useState([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [selectedOptions, setSelectedOptions] = useState({}); // { groupId: [optionId, optionId] }

    useEffect(() => {
        const fetchData = async () => {
            try {
                // [FIX] Single request to public endpoint getting both menu and categories
                const response = await api.get(`/menu/${tableId}`);

                setMenu(response.data.menu);
                setProducts(response.data.products || []);
                setTableName(response.data.tableName);
                setCategories(response.data.categories || []); // [FIX] Get categories from here
            } catch (error) {
                console.error("Menü verileri yüklenemedi", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [tableId]);

    // --- Navigation Logic ---

    const currentCategory = categoryHistory.length > 0 ? categoryHistory[categoryHistory.length - 1] : null;

    const handleCategoryClick = (category) => {
        setCategoryHistory(prev => [...prev, category]);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleBackInfo = () => {
        setCategoryHistory(prev => prev.slice(0, -1));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Filter Items for Current View
    const { itemsToShow, viewType } = useMemo(() => {
        if (!currentCategory) {
            // ROOT VIEW: Show only Level 0 Categories
            const rootCategories = categories
                .filter(c => c.level === 0)
                .sort((a, b) => a.order - b.order);
            return { itemsToShow: rootCategories, viewType: 'category' };
        }

        // Subcategory View
        // 1. Find children categories
        const childrenCategories = categories
            .filter(c => c.parent === currentCategory._id)
            .sort((a, b) => a.order - b.order);

        // 2. Find products in this SPECIFIC category
        const categoryProducts = products.filter(p => p.categoryId === currentCategory._id);

        // MIXED VIEW: Show both subcategories and products
        // Combine them into a single list. We might want to sort them?
        // Let's put Categories first, then Products suitable for a "Folder" structure.
        const mixedContent = [...childrenCategories, ...categoryProducts];

        // Type is 'mixed' but individual items will be identified by having 'finalPrice' (Product) or 'level' (Category)
        // Or we can rely on `renderCard` to check.
        // Let's return mixed content.

        return { itemsToShow: mixedContent, viewType: 'mixed' };

    }, [categories, products, currentCategory]);

    const addToCart = (product, e) => {
        if (e) e.stopPropagation();
        console.log("Add to Cart Triggered:", product);

        setCart(prev => {
            const existing = prev.find(item => item.product === product._id && JSON.stringify(item.selectedOptions) === JSON.stringify(product.selectedOptions || {}));

            if (existing) {
                return prev.map(item => item.product === product._id && JSON.stringify(item.selectedOptions) === JSON.stringify(product.selectedOptions || {})
                    ? { ...item, quantity: item.quantity + (product.quantity || 1) } // Use product.quantity if passed
                    : item);
            }

            const cartItem = {
                product: product._id,
                name: product.name,
                price: product.finalPrice,
                vatRate: product.vatRate || 0,
                quantity: product.quantity || 1, // Capture quantity!
                selectedOptions: product.selectedOptions || {},
                optionText: product.optionText || ''
            };
            console.log("New Cart Item Created:", cartItem);
            return [...prev, cartItem];
        });
    };

    const removeFromCart = (productId) => {
        setCart(prev => prev.filter(item => item.product !== productId));
    };

    const updateQuantity = (productId, delta) => {
        setCart(prev => {
            return prev.map(item => {
                if (item.product === productId) {
                    return { ...item, quantity: item.quantity + delta };
                }
                return item;
            }).filter(item => item.quantity > 0);
        });
    };

    const cartTotal = cart.reduce((acc, item) => acc + (item.price * (1 + (item.vatRate || 0) / 100) * item.quantity), 0).toFixed(2);
    const cartItemCount = cart.reduce((acc, item) => acc + item.quantity, 0);

    const placeOrder = async () => {
        if (cart.length === 0) return;
        console.log("Placing Order Payload:", { items: cart, tableId });
        try {
            await api.post('/orders/public', {
                items: cart,
                tableId
            });
            setOrderPlaced(true);
            setCart([]);
            setIsCartOpen(false);
        } catch (error) {
            alert('Sipariş verilirken hata oluştu: ' + (error.response?.data?.message || error.message));
        }
    };

    if (loading) return (
        <div className="flex flex-col justify-center items-center h-screen bg-dark-900 text-slate-400 gap-4">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p>Menü Yükleniyor...</p>
        </div>
    );

    if (orderPlaced) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-dark-900 text-center p-6 animate-in fade-in duration-500">
                <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mb-6 animate-bounce">
                    <Utensils size={48} className="text-green-500" />
                </div>
                <h1 className="text-3xl font-bold text-white mb-2">Siparişiniz Alındı!</h1>
                <p className="text-slate-400 mb-8 max-w-xs mx-auto">Mutfak ekibimiz siparişinizi hazırlamaya başladı. Afiyet olsun!</p>
                <button
                    onClick={() => setOrderPlaced(false)}
                    className="px-8 py-4 bg-primary text-dark-900 font-bold rounded-2xl shadow-lg shadow-primary/20 hover:scale-105 transition-transform"
                >
                    Menüye Dön
                </button>
            </div>
        );
    }

    // --- Render Helpers ---

    const renderCard = (item) => {
        // Determine type dynamically
        // Products have 'price', Categories don't (or have 'level')
        // Safer check: if item has 'finalPrice' or 'price' it is likely a product.
        // However, backend sends Mongoose objects.
        // Let's use `categoryId` check. Products have `categoryId`, categories have `parent`.
        // A simple way: check if it has `price` property.

        const isProduct = item.hasOwnProperty('price');
        const isCategory = !isProduct;

        const imageUrl = item.image;

        return (
            <div
                key={item._id}
                onClick={() => isCategory ? handleCategoryClick(item) : setSelectedProduct(item)}
                className="relative aspect-square w-full rounded-2xl overflow-hidden cursor-pointer group active:scale-95 transition-all duration-200 shadow-md bg-dark-800 border border-dark-700/50"
            >
                {/* Background Image / Placeholder */}
                {imageUrl ? (
                    <img src={imageUrl} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                    <div className="w-full h-full bg-dark-800 flex items-center justify-center">
                        {/* Placeholder Icon */}
                        {isCategory ? (
                            <Utensils size={48} className="text-dark-600 group-hover:text-primary/50 transition-colors" />
                        ) : (
                            <ChefHat size={48} className="text-dark-600 group-hover:text-primary/50 transition-colors" />
                        )}
                    </div>
                )}

                {/* Gradient Search Overlay - The "Magic" Part */}
                <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/95 via-black/70 to-transparent flex flex-col justify-end p-4">
                    <h3 className="font-bold text-white text-lg leading-tight shadow-black drop-shadow-md">
                        {item.name}
                    </h3>
                    {/* If product, show price */}
                    {isProduct && (
                        <span className="text-primary font-bold mt-1 shadow-black drop-shadow-md">
                            {(item.price * (1 + (item.vatRate || 0) / 100)).toFixed(2)} ₺
                        </span>
                    )}
                    {/* If category, maybe show subtle arrow or count? */}
                    {isCategory && (
                        <div className="h-1 w-10 bg-primary/50 rounded-full mt-2 group-hover:w-16 transition-all duration-300" />
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-dark-900 pb-32 relative font-sans">
            {/* Header / Navigation Bar */}
            <div className="bg-dark-900/95 sticky top-0 z-20 backdrop-blur-md border-b border-dark-700/50 transition-all">
                <div className="p-4 flex justify-between items-center">
                    {/* Left Side: Back button or Logo */}
                    <div className="flex items-center gap-3">
                        {currentCategory ? (
                            <button
                                onClick={handleBackInfo}
                                className="w-10 h-10 rounded-xl bg-dark-800 text-white flex items-center justify-center hover:bg-dark-700 transition-colors border border-dark-700"
                            >
                                <ArrowLeft size={20} />
                            </button>
                        ) : (
                            <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center">
                                <ChefHat size={20} />
                            </div>
                        )}

                        <div className="flex flex-col">
                            <h1 className="text-lg font-bold text-white leading-none">
                                {currentCategory ? currentCategory.name : 'Menü'}
                            </h1>
                            {/* Breadcrumbs (Simplified) */}
                            {currentCategory && (
                                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                                    <span className="opacity-50">Menü</span>
                                    {categoryHistory.map((cat, idx) => (
                                        <span key={cat._id} className="flex items-center">
                                            <ChevronRight size={10} className="mx-0.5 opacity-50" />
                                            <span className={idx === categoryHistory.length - 1 ? 'text-primary' : 'opacity-50'}>
                                                {cat.name}
                                            </span>
                                        </span>
                                    ))}
                                </p>
                            )}
                            {!currentCategory && <p className="text-xs text-slate-400 mt-1">Hoş Geldiniz, {tableName || `Masa ${tableId}`}</p>}
                        </div>
                    </div>

                    {/* Cart Icon */}
                    <button
                        onClick={() => setIsCartOpen(true)}
                        className="relative p-3 bg-dark-800 hover:bg-dark-700 rounded-xl text-white transition-all active:scale-95 border border-dark-700"
                    >
                        <ShoppingCart size={22} />
                        {cartItemCount > 0 && (
                            <span className="absolute -top-1 -right-1 bg-primary text-dark-900 text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-sm animate-in zoom-in">
                                {cartItemCount}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="p-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {itemsToShow.length === 0 ? (
                    // FALLBACK: If we are at root and have no categories but have products, show ALL products
                    (!currentCategory && products.length > 0) ? (
                        <div className="space-y-4">
                            <div className="bg-amber-500/10 text-amber-500 p-3 rounded-xl border border-amber-500/20 text-sm font-medium flex items-center gap-2">
                                <Info size={16} />
                                <span>Kategoriler bulunamadı, tüm ürünler listeleniyor.</span>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {products.map(item => renderCard(item))}
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                            <Info size={48} className="mb-4 opacity-30" />
                            <p>Burada henüz içerik yok.</p>
                            <p className="text-xs mt-2 opacity-50 font-mono">
                                (Ürün: {products.length}, Kategori: {categories.length})
                            </p>
                        </div>
                    )
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {itemsToShow.map(item => renderCard(item))}
                    </div>
                )}
            </div>

            {/* Floating Cart Button (Mobile) */}
            {cartItemCount > 0 && !isCartOpen && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-sm px-4">
                    <button
                        onClick={() => setIsCartOpen(true)}
                        className="w-full bg-primary text-dark-900 p-4 rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-between font-bold animate-in slide-in-from-bottom-4 active:scale-95 transition-transform"
                    >
                        <div className="flex items-center gap-3">
                            <div className="bg-dark-900/20 w-8 h-8 rounded-full flex items-center justify-center text-sm">
                                {cartItemCount}
                            </div>
                            <span>Sepeti Görüntüle</span>
                        </div>
                        <span className="text-lg">{cartTotal} ₺</span>
                    </button>
                </div>
            )}

            {/* Product Details Modal */}
            {selectedProduct && (
                <ProductModal
                    product={selectedProduct}
                    onClose={() => setSelectedProduct(null)}
                    onAddToCart={(p, qty) => {
                        setCart(prev => {
                            const existing = prev.find(item => item.product === p._id && JSON.stringify(item.selectedOptions) === JSON.stringify(p.selectedOptions || {}));
                            if (existing) {
                                return prev.map(item => item.product === p._id && JSON.stringify(item.selectedOptions) === JSON.stringify(p.selectedOptions || {})
                                    ? { ...item, quantity: item.quantity + (qty || 1) }
                                    : item);
                            }
                            return [...prev, {
                                product: p._id,
                                name: p.name,
                                price: p.finalPrice, // [FIX] Use calculated final price from modal
                                vatRate: p.vatRate || 0,
                                quantity: qty || 1,
                                selectedOptions: p.selectedOptions || {},
                                optionText: p.optionText || ''
                            }];
                        });
                        setSelectedProduct(null);
                    }}
                />
            )}

            {/* Cart Sidebar/Modal */}
            {isCartOpen && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end">
                    <div className="w-full max-w-md bg-dark-900 h-full flex flex-col animate-in slide-in-from-right duration-300 shadow-2xl">
                        <div className="p-5 border-b border-dark-800 flex justify-between items-center bg-dark-800">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                <ShoppingCart className="text-primary" /> Sepetim
                            </h2>
                            <button onClick={() => setIsCartOpen(false)} className="text-slate-400 hover:text-white p-2 hover:bg-dark-700 rounded-lg transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-4">
                            {cart.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4">
                                    <ShoppingCart size={64} className="text-dark-700" />
                                    <p>Sepetiniz henüz boş.</p>
                                    <button onClick={() => setIsCartOpen(false)} className="text-primary font-bold hover:underline">
                                        Menüye Göz At
                                    </button>
                                </div>
                            ) : (
                                cart.map(item => (
                                    <div key={item.product} className="flex justify-between items-center bg-dark-800 p-4 rounded-xl border border-dark-700 shadow-sm">
                                        <div>
                                            <h3 className="font-bold text-white text-lg">{item.name}</h3>
                                            {item.optionText && <p className="text-xs text-slate-400">{item.optionText}</p>}
                                            <p className="text-primary font-medium">{(item.price * (1 + (item.vatRate || 0) / 100)).toFixed(2)} ₺</p>
                                        </div>
                                        <div className="flex items-center gap-4 bg-dark-900 rounded-lg p-1.5 border border-dark-700">
                                            <button onClick={() => updateQuantity(item.product, -1)} className="p-1 text-slate-400 hover:text-white hover:bg-dark-700 rounded-md transition-colors">
                                                {item.quantity === 1 ? <Trash2 size={18} className="text-red-400" /> : <Minus size={18} />}
                                            </button>
                                            <span className="text-white font-bold w-6 text-center">{item.quantity}</span>
                                            <button onClick={() => updateQuantity(item.product, 1)} className="p-1 text-slate-400 hover:text-white hover:bg-dark-700 rounded-md transition-colors">
                                                <Plus size={18} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="p-6 bg-dark-800 border-t border-dark-700 safe-area-bottom">
                            <div className="flex justify-between items-center mb-6">
                                <span className="text-slate-400 font-medium">Toplam Tutar</span>
                                <span className="text-3xl font-bold text-white">{cartTotal} ₺</span>
                            </div>
                            <button
                                onClick={placeOrder}
                                disabled={cart.length === 0}
                                className="w-full py-4 bg-primary text-dark-900 font-bold rounded-xl text-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/10 transition-all active:scale-[0.98]"
                            >
                                Siparişi Tamamla
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
