import { useState, useEffect } from 'react';
import api from '../services/api';
import { Sparkles, Clock, TrendingUp, TrendingDown, AlertTriangle, Info, BrainCircuit, Star, BarChart3 } from 'lucide-react';

export default function AIInsights() {
    const [insights, setInsights] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchInsights();
    }, []);

    const fetchInsights = async () => {
        try {
            // Simulate AI "thinking" time for effect
            await new Promise(resolve => setTimeout(resolve, 1500));
            const res = await api.get('/insights');
            setInsights(res.data.data.insights);
        } catch (error) {
            console.error("Analiz hatası:", error);
        } finally {
            setLoading(false);
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'time': return <Clock className="text-blue-400" size={32} />;
            case 'pairing': return <TrendingUp className="text-purple-400" size={32} />;
            case 'stock': return <AlertTriangle className="text-red-400" size={32} />;
            case 'staff': return <Star className="text-yellow-400" size={32} />;
            case 'forecast': return <BarChart3 className="text-indigo-400" size={32} />;
            case 'success': return <TrendingUp className="text-green-400" size={32} />;
            case 'warning': return <TrendingDown className="text-orange-400" size={32} />;
            default: return <Info className="text-slate-400" size={32} />;
        }
    };

    const getBorderColor = (type) => {
        switch (type) {
            case 'time': return 'border-blue-500/30';
            case 'pairing': return 'border-purple-500/30';
            case 'stock': return 'border-red-500/30';
            case 'staff': return 'border-yellow-500/30';
            case 'forecast': return 'border-indigo-500/30';
            case 'success': return 'border-green-500/30';
            case 'warning': return 'border-orange-500/30';
            default: return 'border-slate-500/30';
        }
    };

    const renderMessage = (text) => {
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <span key={index} className="font-bold text-white">{part.slice(2, -2)}</span>;
            }
            return part;
        });
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6">
                <div className="relative">
                    <div className="absolute inset-0 bg-primary blur-xl opacity-20 animate-pulse"></div>
                    <BrainCircuit size={80} className="text-primary animate-bounce relative z-10" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-white mb-2">Yapay Zeka Verileri Analiz Ediyor...</h2>
                    <p className="text-slate-400">Sipariş geçmişi, stok durumu ve müşteri alışkanlıkları taranıyor.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <div className="p-3 bg-primary/10 rounded-xl">
                    <Sparkles className="text-primary" size={32} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">AI İşletme Asistanı</h1>
                    <p className="text-slate-400">İşletmenizi büyütmek için veriye dayalı akıllı öneriler.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {insights.map((insight, index) => (
                    <div
                        key={index}
                        className={`bg-dark-800 rounded-xl p-6 border-2 ${getBorderColor(insight.type)} shadow-lg hover:shadow-xl transition-all hover:-translate-y-1`}
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 bg-dark-700 rounded-xl">
                                {getIcon(insight.type)}
                            </div>
                            <span className="text-xs font-bold px-2 py-1 rounded bg-dark-700 text-slate-300 uppercase tracking-wider">
                                {insight.type === 'time' ? 'Zamanlama' :
                                    insight.type === 'pairing' ? 'Satış Fırsatı' :
                                        insight.type === 'staff' ? 'Performans' :
                                            insight.type === 'forecast' ? 'Tahmin' :
                                                insight.type === 'success' ? 'Büyüme' :
                                                    insight.type === 'stock' ? 'Stok Uyarısı' : 'Bilgi'}
                            </span>
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">{insight.title}</h3>
                        <p className="text-slate-300 leading-relaxed">
                            {renderMessage(insight.message)}
                        </p>
                    </div>
                ))}
            </div>

            {insights.length === 0 && (
                <div className="text-center py-20 bg-dark-800 rounded-xl border border-dark-700">
                    <Info size={48} className="mx-auto text-slate-500 mb-4" />
                    <p className="text-slate-400">Şu an için yeni bir öneri bulunamadı.</p>
                </div>
            )}
        </div>
    );
}
