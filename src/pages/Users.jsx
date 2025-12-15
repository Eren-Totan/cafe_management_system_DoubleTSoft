import { useState, useEffect } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Trash2, UserPlus, Pencil } from 'lucide-react';

export default function Users() {
    const [users, setUsers] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null); // Düzenlenen kullanıcı
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        fullName: '',
        role: 'cashier',
        salaryType: 'monthly',
        salaryAmount: 0
    });

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        const res = await api.get('/users');
        setUsers(res.data);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingUser) {
                // Güncelleme
                await api.put(`/users/${editingUser._id}`, formData);
                alert('Kullanıcı güncellendi.');
            } else {
                // Yeni Ekleme
                await api.post('/users', formData);
                alert('Kullanıcı oluşturuldu.');
            }

            setIsModalOpen(false);
            setEditingUser(null);
            setFormData({ username: '', password: '', fullName: '', role: 'cashier', salaryType: 'monthly', salaryAmount: 0 });
            fetchUsers();
        } catch (error) {
            alert('Hata: ' + (error.response?.data?.message || error.message));
        }
    };

    const handleEdit = (user) => {
        setEditingUser(user);
        setFormData({
            username: user.username,
            password: '', // Şifre boş gelir, değiştirilmek istenirse doldurulur
            fullName: user.fullName,
            role: user.role,
            salaryType: user.salaryType || 'monthly',
            salaryAmount: user.salaryAmount || 0
        });
        setIsModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Kullanıcıyı silmek istediğine emin misin?')) {
            try {
                await api.delete(`/users/${id}`);
                fetchUsers();
            } catch (error) {
                alert('Hata: ' + (error.response?.data?.message || error.message));
            }
        }
    };

    const openNewUserModal = () => {
        setEditingUser(null);
        setFormData({ username: '', password: '', fullName: '', role: 'cashier', salaryType: 'monthly', salaryAmount: 0 });
        setIsModalOpen(true);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white">Kullanıcı Yönetimi</h1>
                <Button onClick={openNewUserModal}>
                    <UserPlus size={20} className="mr-2 inline" /> Yeni Kullanıcı
                </Button>
            </div>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                <Table headers={['Ad Soyad', 'Kullanıcı Adı', 'Rol', 'Maaş Tipi', 'Ücret', 'İşlem']}>
                    {users.map(user => (
                        <tr key={user._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                            <td className="p-4 font-medium text-slate-200">{user.fullName}</td>
                            <td className="p-4 text-slate-400">{user.username}</td>
                            <td className="p-4 capitalize text-slate-300">
                                {user.role === 'waiter' ? 'Garson' : user.role === 'cashier' ? 'Kasiyer' : user.role === 'runner' ? 'Runner' : user.role === 'manager' ? 'Müdür' : 'Admin'}
                            </td>
                            <td className="p-4 capitalize text-slate-300">
                                {user.salaryType === 'hourly' ? 'Saatlik' : 'Aylık'}
                            </td>
                            <td className="p-4 font-bold text-primary">
                                {user.salaryAmount} ₺
                            </td>
                            <td className="p-4 flex gap-2">
                                <button onClick={() => handleEdit(user)} className="text-blue-400 hover:bg-blue-500/10 p-2 rounded transition-colors">
                                    <Pencil size={18} />
                                </button>
                                <button onClick={() => handleDelete(user._id)} className="text-red-400 hover:bg-red-500/10 p-2 rounded transition-colors">
                                    <Trash2 size={18} />
                                </button>
                            </td>
                        </tr>
                    ))}
                </Table>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingUser ? "Kullanıcıyı Düzenle" : "Yeni Kullanıcı Ekle"}>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Ad Soyad</label>
                        <input type="text" required value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Kullanıcı Adı</label>
                        <input type="text" required value={formData.username} onChange={e => setFormData({ ...formData, username: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Şifre {editingUser && <span className="text-xs text-slate-500">(Değiştirmek istemiyorsanız boş bırakın)</span>}</label>
                        <input type="password" required={!editingUser} value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-300">Rol</label>
                        <select value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none">
                            <option value="cashier">Kasiyer</option>
                            <option value="waiter">Garson</option>
                            <option value="runner">Runner</option>
                            <option value="manager">Müdür</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>

                    {/* Maaş Bilgileri */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Maaş Tipi</label>
                            <select value={formData.salaryType} onChange={e => setFormData({ ...formData, salaryType: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none">
                                <option value="monthly">Aylık Maaş</option>
                                <option value="hourly">Saatlik Ücret</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 text-slate-300">Tutar (₺)</label>
                            <input type="number" required value={formData.salaryAmount} onChange={e => setFormData({ ...formData, salaryAmount: e.target.value })} className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none" />
                        </div>
                        {formData.salaryType === 'hourly' && (
                            <div className="col-span-2">
                                <label className="block text-sm font-medium mb-1 text-slate-300">Aylık Çalışma Saati</label>
                                <input
                                    type="number"
                                    value={formData.monthlyHours}
                                    onChange={(e) => setFormData({ ...formData, monthlyHours: parseFloat(e.target.value) })}
                                    className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary outline-none"
                                    placeholder="Örn: 160"
                                />
                            </div>
                        )}
                    </div>

                    <Button type="submit" className="w-full py-3">{editingUser ? 'Güncelle' : 'Kaydet'}</Button>
                </form>
            </Modal>
        </div>
    );
}
