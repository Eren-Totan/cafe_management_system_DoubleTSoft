import { useState, useEffect } from 'react';
import { X, Utensils, Plus, Minus } from 'lucide-react';

export default function ProductModal({ product, onClose, onAddToCart }) {
    const [selectedOptions, setSelectedOptions] = useState({}); // { groupId: [optionId, optionId] }
    const [totalPrice, setTotalPrice] = useState(product.price);
    const [quantity, setQuantity] = useState(1);

    useEffect(() => {
        calculateTotal();
    }, [selectedOptions, quantity]);

    const calculateTotal = () => {
        let optionsTotal = 0;

        // Iterate through all groups and selected options to add adjustments
        if (product.variationGroups && Array.isArray(product.variationGroups)) {
            product.variationGroups.forEach(group => {
                if (!group || !group.options) return; // Skip if group is not populated
                const selectedIds = selectedOptions[group._id] || [];
                selectedIds.forEach(optId => {
                    const opt = group.options.find(o => o._id === optId);
                    if (opt) {
                        optionsTotal += opt.priceAdjustment;
                    }
                });
            });
        }

        // Apply VAT only to the base product price
        const basePriceWithVat = product.price * (1 + (product.vatRate || 0) / 100);

        // Add options directly (treating them as tax-inclusive or flat fees)
        setTotalPrice((basePriceWithVat + optionsTotal) * quantity);
    };

    const handleOptionToggle = (group, optionId) => {
        setSelectedOptions(prev => {
            const current = prev[group._id] || [];

            if (group.type === 'SINGLE_SELECT') {
                // Radio behavior: replace selection
                return { ...prev, [group._id]: [optionId] };
            } else {
                // Checkbox behavior
                if (current.includes(optionId)) {
                    // Remove
                    return { ...prev, [group._id]: current.filter(id => id !== optionId) };
                } else {
                    // Add (Check maxSelection)
                    if (group.maxSelection && current.length >= group.maxSelection) {
                        alert(`En fazla ${group.maxSelection} seçim yapabilirsiniz.`);
                        return prev;
                    }
                    return { ...prev, [group._id]: [...current, optionId] };
                }
            }
        });
    };

    const handleAddToCart = () => {
        // Validate Min Selections
        if (product.variationGroups) {
            for (const group of product.variationGroups) {
                const current = selectedOptions[group._id] || [];
                if (group.minSelection && current.length < group.minSelection) {
                    alert(`${group.name} için en az ${group.minSelection} seçim yapmalısınız.`);
                    return;
                }
            }
        }

        // Prepare selected options summary text
        const optionTextParts = [];
        if (product.variationGroups) {
            product.variationGroups.forEach(group => {
                const selectedIds = selectedOptions[group._id] || [];
                selectedIds.forEach(optId => {
                    const opt = group.options.find(o => o._id === optId);
                    if (opt) optionTextParts.push(opt.name);
                });
            });
        }

        onAddToCart({
            ...product,
            vatRate: product.vatRate || 0, // [FIX] Explicitly pass vatRate
            selectedOptions,
            optionText: optionTextParts.join(', '),
            finalPrice: totalPrice / quantity / (1 + (product.vatRate || 0) / 100)
        });
    };

    // Calculate Unit Base Price with Options
    const getUnitBasePrice = () => {
        let price = product.price;
        if (product.variationGroups && Array.isArray(product.variationGroups)) {
            product.variationGroups.forEach(group => {
                if (!group?.options) return;
                const selectedIds = selectedOptions[group._id] || [];
                selectedIds.forEach(optId => {
                    const opt = group.options.find(o => o._id === optId);
                    if (opt) price += opt.priceAdjustment;
                });
            });
        }
        return price;
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in">
            <div className="bg-dark-800 w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom flex flex-col max-h-[90vh]">

                {/* Scrollable Content */}
                <div className="overflow-y-auto custom-scrollbar flex-1 pb-32">
                    <div className="relative h-72 shrink-0">
                        {product.image ? (
                            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-gradient-to-br from-dark-800 to-dark-900 flex items-center justify-center text-dark-600">
                                <Utensils size={80} className="opacity-20" />
                            </div>
                        )}
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 bg-black/40 text-white p-3 rounded-full backdrop-blur-md hover:bg-black/60 transition-colors shadow-lg z-10"
                        >
                            <X size={24} />
                        </button>
                        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-dark-900 via-dark-900/80 to-transparent"></div>

                        <div className="absolute bottom-0 left-0 right-0 p-6">
                            <h2 className="text-3xl font-bold text-white mb-1 shadow-black drop-shadow-lg leading-tight">{product.name}</h2>
                            {product.description && <p className="text-slate-300 text-sm line-clamp-2 shadow-black drop-shadow-md">{product.description}</p>}
                        </div>
                    </div>

                    <div className="p-6 pt-2 space-y-8">
                        {/* Variations */}
                        {product.variationGroups && Array.isArray(product.variationGroups) && product.variationGroups
                            .filter(g => g && g.options && Array.isArray(g.options))
                            .map(group => (
                                <div key={group._id} className="animate-in slide-in-from-bottom-2 duration-500">
                                    <div className="flex justify-between items-baseline mb-3">
                                        <h3 className="font-bold text-white text-lg tracking-tight">{group.name}</h3>
                                        {group.minSelection > 0 && (
                                            <span className="text-[10px] font-bold uppercase tracking-wider bg-red-500/20 text-red-400 px-2 py-1 rounded-md border border-red-500/20">
                                                Zorunlu
                                            </span>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                        {group.options.map(opt => {
                                            const isSelected = (selectedOptions[group._id] || []).includes(opt._id);
                                            return (
                                                <div
                                                    key={opt._id}
                                                    onClick={() => handleOptionToggle(group, opt._id)}
                                                    className={`
                                                        relative flex justify-between items-center p-4 rounded-2xl cursor-pointer transition-all duration-200 border
                                                        ${isSelected
                                                            ? 'bg-primary/10 border-primary shadow-[0_0_15px_-3px_rgba(234,179,8,0.3)]'
                                                            : 'bg-dark-800 border-dark-700 hover:border-dark-600 active:scale-[0.98]'
                                                        }
                                                    `}
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className={`
                                                            w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors px-1
                                                            ${isSelected ? 'border-primary bg-primary text-dark-900' : 'border-slate-600 bg-transparent'}
                                                        `}>
                                                            {isSelected && <div className="w-2.5 h-2.5 bg-current rounded-full" />}
                                                        </div>
                                                        <span className={`font-medium text-base ${isSelected ? 'text-white' : 'text-slate-300'}`}>{opt.name}</span>
                                                    </div>

                                                    {opt.priceAdjustment > 0 && (
                                                        <span className={`text-sm font-bold ${isSelected ? 'text-primary' : 'text-slate-500'}`}>
                                                            +{opt.priceAdjustment}₺
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>

                {/* Fixed Bottom Action Bar */}
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-dark-900/95 backdrop-blur-xl border-t border-dark-700/50 safe-area-bottom z-20">
                    <div className="flex items-center gap-4 max-w-md mx-auto">
                        <div className="flex items-center bg-dark-800 rounded-2xl p-1.5 border border-dark-700 shadow-inner">
                            <button
                                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                                className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-dark-700 rounded-xl transition-colors active:scale-90"
                            >
                                <Minus size={20} />
                            </button>
                            <span className="w-12 text-center font-bold text-white text-xl">{quantity}</span>
                            <button
                                onClick={() => setQuantity(q => q + 1)}
                                className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-dark-700 rounded-xl transition-colors active:scale-90"
                            >
                                <Plus size={20} />
                            </button>
                        </div>

                        <button
                            onClick={handleAddToCart}
                            disabled={!product.stock && product.stock !== undefined && product.stock <= 0}
                            className="flex-1 bg-primary text-dark-900 h-14 rounded-2xl font-bold text-lg hover:bg-primary-hover transition-all shadow-[0_4px_20px_-4px_rgba(234,179,8,0.4)] active:scale-[0.98] active:shadow-none flex items-center justify-between px-6 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                        >
                            <span>{product.stock <= 0 ? 'Tükendi' : 'Sepete Ekle'}</span>
                            <span className="bg-black/10 px-3 py-1 rounded-lg text-base">
                                {totalPrice.toFixed(2)}₺
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
