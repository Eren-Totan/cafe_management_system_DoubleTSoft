import { useState, useEffect } from 'react';
import api from '../services/api';
import Button from '../components/ui/Button';
import { Save, Server, Wifi } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function CafeSettings() {
    const { user } = useAuth();
    const [settings, setSettings] = useState({
        serviceType: 'table_service',
        posDeviceIp: '',
        posDevicePort: 8888,
        posDevicePassword: '',
        invoiceSettings: { // [NEW] Merge
            enabled: false,
            invoicePrefix: 'FAT',
            receiptPrefix: 'FIS',
            lastInvoiceNumber: 0,
            lastReceiptNumber: 0
        }
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            // Need an endpoint to get current cafe details
            // Re-using /cafes/my-cafe or similar implies we need that endpoint
            // For now, let's assume we can GET /cafes/:id if we are admin of it
            // OR create a new endpoint GET /api/cafes/settings

            // Let's use the list endpoint and filter for now, or assume user.cafe object has basic info
            // Better: GET /api/cafes/settings
            const res = await api.get('/cafes/settings');
            setSettings({
                serviceType: res.data.serviceType || 'table_service',
                posDeviceIp: res.data.posDeviceIp || '',
                posDevicePort: res.data.posDevicePort || 8888,
                posDevicePassword: res.data.posDevicePassword || '',
                invoiceSettings: {
                    enabled: res.data.invoiceSettings?.enabled || false,
                    invoicePrefix: res.data.invoiceSettings?.invoicePrefix || 'FAT',
                    receiptPrefix: res.data.invoiceSettings?.receiptPrefix || 'FIS',
                    lastInvoiceNumber: res.data.invoiceSettings?.lastInvoiceNumber || 0,
                    lastReceiptNumber: res.data.invoiceSettings?.lastReceiptNumber || 0
                }
            });
        } catch (error) {
            console.error("Ayarlar yüklenemedi", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.put('/cafes/settings', settings);
            alert('Ayarlar kaydedildi!');
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    if (loading) return <div className="text-white">Yükleniyor...</div>;

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <h1 className="text-2xl font-bold text-white mb-6">Kafe Ayarları</h1>

            <form onSubmit={handleSubmit} className="space-y-6">

                {/* Genel Ayarlar - Sadece Founder */}
                {user?.role === 'founder' && (
                    <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
                        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <Server className="text-primary" /> Genel Ayarlar
                        </h2>

                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Hizmet Türü</label>
                            <select
                                value={settings.serviceType}
                                onChange={(e) => setSettings({ ...settings, serviceType: e.target.value })}
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            >
                                <option value="table_service">Masaya Servis (Garson)</option>
                                <option value="self_service">Self Servis (Gel-Al)</option>
                            </select>
                        </div>
                    </div>
                )}

                {/* POS Entegrasyon Ayarları */}
                <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
                    <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                        <Wifi className="text-green-400" /> POS / ÖKC Entegrasyonu (GMP3)
                    </h2>
                    <p className="text-xs text-slate-400 mb-4">
                        Fiziksel POS cihazınızın (Beko, Ingenico vb.) ağ ayarlarını buradan yapılandırın.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Cihaz IP Adresi</label>
                            <input
                                type="text"
                                placeholder="192.168.1.100"
                                value={settings.posDeviceIp}
                                onChange={(e) => setSettings({ ...settings, posDeviceIp: e.target.value })}
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none font-mono"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Port</label>
                            <input
                                type="number"
                                placeholder="8888"
                                value={settings.posDevicePort}
                                onChange={(e) => setSettings({ ...settings, posDevicePort: e.target.value })}
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none font-mono"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium mb-1 text-slate-300">Cihaz Şifresi (Varsa)</label>
                            <input
                                type="password"
                                placeholder="****"
                                value={settings.posDevicePassword}
                                onChange={(e) => setSettings({ ...settings, posDevicePassword: e.target.value })}
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none font-mono"
                            />
                        </div>
                    </div>
                </div>

                {/* Printer / Adisyon Ayarları */}
                <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
                    <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                        <span className="text-yellow-400">🖨️</span> Yazıcı & Adisyon Ayarları
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Kağıt Genişliği</label>
                            <select
                                value={settings.printerWidth || '80mm'}
                                onChange={(e) => setSettings({ ...settings, printerWidth: e.target.value })}
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            >
                                <option value="80mm">80mm (Standart Termal)</option>
                                <option value="58mm">58mm (Dar Termal)</option>
                                <option value="a4">A4 (Standart Yazıcı)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Fiş Altı Notu</label>
                            <input
                                type="text"
                                placeholder="Bizi tercih ettiğiniz için teşekkürler!"
                                value={settings.receiptFooter || ''}
                                onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })}
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Fatura & Fiş Ayarları (Merged) */}
                <div className="bg-dark-800 p-6 rounded-xl border border-dark-700">
                    <div className="flex items-center justify-between border-b border-dark-700 pb-4 mb-4">
                        <h2 className="text-base md:text-lg font-bold text-white flex items-center gap-2 pr-2">
                            <span className="text-primary">#</span> Fatura & Fiş Numaralandırma
                        </h2>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={settings.invoiceSettings?.enabled}
                                onChange={e => setSettings({ ...settings, invoiceSettings: { ...settings.invoiceSettings, enabled: e.target.checked } })}
                                className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-dark-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                    </div>

                    <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 transition-opacity ${settings.invoiceSettings?.enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Fatura Öneki</label>
                            <input
                                type="text"
                                value={settings.invoiceSettings?.invoicePrefix}
                                onChange={e => setSettings({ ...settings, invoiceSettings: { ...settings.invoiceSettings, invoicePrefix: e.target.value } })}
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Fiş Öneki</label>
                            <input
                                type="text"
                                value={settings.invoiceSettings?.receiptPrefix}
                                onChange={e => setSettings({ ...settings, invoiceSettings: { ...settings.invoiceSettings, receiptPrefix: e.target.value } })}
                                className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                            />
                        </div>
                    </div>
                </div>

                <Button type="submit" className="w-full py-4 text-lg">
                    <Save className="mr-2" /> Ayarları Kaydet
                </Button>
            </form>
        </div>
    );
}
