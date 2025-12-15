import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Key, Lock, CheckCircle, ShieldAlert } from 'lucide-react';

export default function LicenseActivation() {
    const [licenseKey, setLicenseKey] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();

    const handleActivate = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        try {
            const response = await api.post('/cafes/verify-license', { licenseKey });
            if (response.data.success) {
                setSuccess(response.data.message);
                setTimeout(() => {
                    navigate('/');
                }, 2000);
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Lisans doğrulama başarısız.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-dark-900 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-dark-800 rounded-2xl shadow-2xl border border-dark-700 overflow-hidden">
                <div className="bg-primary/10 p-6 flex flex-col items-center justify-center border-b border-dark-700">
                    <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mb-4 text-primary">
                        <Lock size={32} />
                    </div>
                    <h1 className="text-2xl font-bold text-white text-center">Lisans Aktivasyonu</h1>
                    <p className="text-slate-400 text-sm text-center mt-2">
                        Sistemi kullanmaya devam etmek için lütfen lisans anahtarınızı giriniz.
                    </p>
                </div>

                <div className="p-8">
                    <form onSubmit={handleActivate} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Lisans Anahtarı</label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                                    <Key size={18} />
                                </span>
                                <input
                                    type="text"
                                    value={licenseKey}
                                    onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
                                    placeholder="XXXXXXXX"
                                    className="w-full pl-10 pr-4 py-3 bg-dark-900 border border-dark-600 rounded-xl text-white placeholder-slate-600 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all font-mono text-center tracking-widest text-lg"
                                    maxLength={8}
                                    required
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-start gap-3">
                                <ShieldAlert className="text-red-500 shrink-0" size={20} />
                                <p className="text-red-400 text-sm">{error}</p>
                            </div>
                        )}

                        {success && (
                            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 flex items-start gap-3">
                                <CheckCircle className="text-green-500 shrink-0" size={20} />
                                <p className="text-green-400 text-sm">{success}</p>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-4 rounded-xl font-bold text-dark-900 transition-all ${loading
                                ? 'bg-slate-600 cursor-not-allowed'
                                : 'bg-primary hover:bg-primaryDark hover:shadow-lg hover:shadow-primary/20'
                                }`}
                        >
                            {loading ? 'Doğrulanıyor...' : 'Lisansı Doğrula'}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                localStorage.removeItem('token');
                                localStorage.removeItem('user');
                                window.location.hash = '#/login'; // Force hash redirect
                            }}
                            className="w-full py-3 rounded-xl font-medium text-slate-400 hover:text-white hover:bg-dark-700 transition-colors text-sm"
                        >
                            Farklı Bir Hesapla Giriş Yap (Çıkış)
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
