import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Plus, Trash2, QrCode, ArrowRightLeft } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import QrGenerator from '../components/tables/QrGenerator';

export default function Tables() {
    const [tables, setTables] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newTableName, setNewTableName] = useState('');
    const [qrModalOpen, setQrModalOpen] = useState(false);
    const [selectedTableForQr, setSelectedTableForQr] = useState(null);
    const navigate = useNavigate();
    const { user } = useAuth();

    useEffect(() => {
        fetchTables();
    }, []);

    const fetchTables = async () => {
        try {
            const res = await api.get('/tables');
            setTables(res.data);
        } catch (error) {
            console.error("Masalar yüklenemedi", error);
        }
    };

    const createTable = async (e) => {
        e.preventDefault();
        try {
            await api.post('/tables', { name: newTableName });
            setNewTableName('');
            setIsModalOpen(false);
            fetchTables();
        } catch (error) {
            alert('Masa oluşturulurken hata: ' + error.message);
        }
    };

    const deleteTable = async (e, id) => {
        e.stopPropagation(); // Masaya tıklamayı engelle
        if (window.confirm('Bu masayı silmek istediğine emin misin?')) {
            try {
                await api.delete(`/tables/${id}`);
                fetchTables();
            } catch (error) {
                alert('Silme hatası: ' + error.message);
            }
        }
    };

    const [moveModalOpen, setMoveModalOpen] = useState(false);
    const [selectedTableForMove, setSelectedTableForMove] = useState(null);
    const [targetTableId, setTargetTableId] = useState('');

    const handleMoveClick = (e, table) => {
        e.stopPropagation();
        setSelectedTableForMove(table);
        setMoveModalOpen(true);
    };

    const handleMoveSubmit = async (e) => {
        e.preventDefault();
        if (!selectedTableForMove || !targetTableId) return;

        const targetTable = tables.find(t => t._id === targetTableId);
        const isMerge = targetTable.status !== 'empty';
        const endpoint = isMerge ? 'merge' : 'move';
        const actionName = isMerge ? 'Birleştirme' : 'Taşıma';

        if (window.confirm(`${selectedTableForMove.name} -> ${targetTable.name} ${actionName} işlemini onaylıyor musunuz?`)) {
            try {
                await api.post(`/tables/${selectedTableForMove._id}/${endpoint}`, { targetTableId });
                alert(`Masa başarıyla ${isMerge ? 'birleştirildi' : 'taşındı'}.`);
                setMoveModalOpen(false);
                setTargetTableId('');
                fetchTables();
            } catch (error) {
                alert('İşlem hatası: ' + error.response?.data?.message || error.message);
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h1 className="text-2xl font-bold text-white">Masa Yönetimi</h1>
                {['admin', 'manager'].includes(user?.role) && (
                    <Button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto">
                        <Plus size={20} className="sm:mr-2 inline" /> <span className="inline">Yeni Masa Ekle</span>
                    </Button>
                )}
            </div>

            {['admin', 'founder'].includes(user?.role) && (
                <QrGenerator tables={tables} />
            )}

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {tables.map(table => (
                    <div
                        key={table._id}
                        onClick={() => navigate(`/tables/${table._id}`)}
                        className={`
              relative p-6 rounded-2xl shadow-sm border-2 cursor-pointer transition-all hover:shadow-md active:scale-95
              flex flex-col items-center justify-center gap-3 h-40
              ${table.status === 'occupied'
                                ? 'bg-red-500/10 border-red-500/30 text-red-400'
                                : 'bg-dark-800 border-dark-600 text-slate-300 hover:border-primary/50'}
            `}
                    >
                        <span className="text-2xl font-bold text-white">{table.name}</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${table.status === 'occupied' ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                            }`}>
                            {table.status === 'occupied' ? 'DOLU' : 'BOŞ'}
                        </span>

                        {['admin', 'manager'].includes(user?.role) && (
                            <button
                                onClick={(e) => deleteTable(e, table._id)}
                                className="absolute top-2 right-2 p-2 text-slate-500 hover:text-red-400 hover:bg-dark-700 rounded-full transition-colors"
                            >
                                <Trash2 size={16} />
                            </button>
                        )}

                        <div className="absolute bottom-2 right-2 flex gap-1">
                            {table.status === 'occupied' && (
                                <button
                                    onClick={(e) => handleMoveClick(e, table)}
                                    className="p-2 text-slate-500 hover:text-accent hover:bg-dark-700 rounded-full transition-colors"
                                    title="Taşı / Birleştir"
                                >
                                    <ArrowRightLeft size={16} />
                                </button>
                            )}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedTableForQr(table);
                                    setQrModalOpen(true);
                                }}
                                className="p-2 text-slate-500 hover:text-primary hover:bg-dark-700 rounded-full transition-colors"
                            >
                                <QrCode size={16} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Yeni Masa Oluştur">
                <form onSubmit={createTable} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Masa Adı / No</label>
                        <input
                            type="text"
                            required
                            value={newTableName}
                            onChange={e => setNewTableName(e.target.value)}
                            placeholder="Örn: Masa 5"
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                        />
                    </div>
                    <Button type="submit" className="w-full py-3">Oluştur</Button>
                </form>
            </Modal>

            <Modal isOpen={qrModalOpen} onClose={() => setQrModalOpen(false)} title="Masa QR Kodu">
                <div className="flex flex-col items-center justify-center space-y-6 p-4">
                    {selectedTableForQr && (
                        <>
                            <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-100" id="printable-qr">
                                <QRCodeSVG
                                    value={`https://cafe-management-system-doubletsoft.onrender.com/#/menu/${selectedTableForQr._id}`}
                                    size={200}
                                    level="H"
                                    includeMargin={true}
                                />
                                <p className="text-center font-bold mt-2 text-lg text-black">{selectedTableForQr.name}</p>
                            </div>
                            <p className="text-sm text-slate-400 text-center">
                                Bu QR kodu yazdırıp masaya yapıştırabilirsiniz.<br />
                                Müşteriler okuttuğunda menüye ulaşacaklar.
                            </p>
                            <Button onClick={() => window.print()} className="w-full">
                                Yazdır
                            </Button>
                        </>
                    )}
                </div>
            </Modal>

            {/* Taşıma/Birleştirme Modalı */}
            <Modal isOpen={moveModalOpen} onClose={() => setMoveModalOpen(false)} title="Masa İşlemleri">
                <form onSubmit={handleMoveSubmit} className="space-y-4">
                    <p className="text-sm text-slate-400">
                        <span className="font-bold text-white">{selectedTableForMove?.name}</span> masasındaki siparişi başka bir masaya taşıyabilir veya birleştirebilirsiniz.
                    </p>

                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Hedef Masa</label>
                        <select
                            required
                            value={targetTableId}
                            onChange={e => setTargetTableId(e.target.value)}
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                        >
                            <option value="">Seçiniz...</option>
                            {tables
                                .filter(t => t._id !== selectedTableForMove?._id)
                                .map(t => (
                                    <option key={t._id} value={t._id}>
                                        {t.name} ({t.status === 'occupied' ? 'DOLU - Birleştirilecek' : 'BOŞ - Taşınacak'})
                                    </option>
                                ))
                            }
                        </select>
                    </div>

                    <div className="bg-blue-500/10 p-3 rounded text-sm text-blue-400 border border-blue-500/20">
                        {targetTableId && tables.find(t => t._id === targetTableId)?.status === 'occupied'
                            ? '⚠️ Hedef masa dolu. Siparişler BİRLEŞTİRİLECEK.'
                            : 'ℹ️ Hedef masa boş. Sipariş TAŞINACAK.'}
                    </div>

                    <Button type="submit" className="w-full py-3">İşlemi Tamamla</Button>
                </form>
            </Modal>
        </div>
    );
}
