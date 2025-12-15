import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Coffee, ShoppingCart, FileBarChart, Users, Package, LogOut, Wallet, Building2, Sparkles, Bell, Settings, ChevronRight, ChevronDown, FolderTree, Ticket, Utensils, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useState, useEffect } from 'react';
import api from '../../services/api';

export default function Sidebar({ isOpen, onClose }) {
    const location = useLocation();
    const { logout, user } = useAuth();
    const [expandedGroups, setExpandedGroups] = useState({});
    const [pendingCount, setPendingCount] = useState(0);

    // Close sidebar on route change (mobile)
    useEffect(() => {
        if (window.innerWidth < 768 && onClose) {
            onClose();
        }
    }, [location.pathname]);

    // ... (rest of the fetching logic)

    useEffect(() => {
        const fetchPendingOrders = async () => {
            try {
                const res = await api.get('/orders?status=pending');
                setPendingCount(res.data.length);
            } catch (error) {
                console.error("Bekleyen siparişler alınamadı", error);
            }
        };

        if (['admin', 'manager', 'cashier', 'waiter'].includes(user?.role)) {
            fetchPendingOrders();
            const interval = setInterval(fetchPendingOrders, 10000);
            return () => clearInterval(interval);
        }
    }, [user]);

    const toggleGroup = (label) => {
        setExpandedGroups(prev => ({ ...prev, [label]: !prev[label] }));
    };

    const allMenuItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'founder'] },
        // ... (Define items same as before)
        { path: '/hub/orders', icon: Bell, label: 'Siparişler', roles: ['admin', 'manager', 'cashier', 'waiter', 'runner', 'bar'], badge: pendingCount },
        { path: '/pos', icon: ShoppingCart, label: 'POS Satış', roles: ['admin', 'manager', 'cashier'] },
        { path: '/tables', icon: Utensils, label: 'Masalar', roles: ['admin', 'manager', 'waiter'] },
        {
            label: 'Menü Yönetimi',
            icon: Coffee,
            roles: ['admin', 'manager'],
            children: [
                { path: '/products', icon: Coffee, label: 'Ürünler' },
                { path: '/categories', icon: FolderTree, label: 'Kategoriler' },
                { path: '/variations', icon: Settings, label: 'Seçenekler' }
            ]
        },
        { path: '/hub/inventory', icon: Package, label: 'Depo', roles: ['admin', 'manager', 'cashier'] },
        { path: '/sales', icon: FileBarChart, label: 'Satışlar', roles: ['admin', 'manager'] },
        { path: '/hub/finance', icon: Wallet, label: 'Finans', roles: ['admin', 'manager'] },
        { path: '/loyalty', icon: Ticket, label: 'Sadakat (Yeni)', roles: ['admin', 'manager', 'cashier'] },
        { path: '/insights', icon: Sparkles, label: 'AI Asistanı', roles: ['admin', 'manager'] },
        { path: '/z-report', icon: FileBarChart, label: 'Z Raporu', roles: ['admin', 'manager'] },
        { path: '/users', icon: Users, label: 'Kullanıcılar', roles: ['admin', 'manager'] },
        { path: '/settings', icon: Settings, label: 'Ayarlar', roles: ['admin', 'manager'] },
        { path: '/cafes', icon: Building2, label: 'Kafe Yönetimi', roles: ['founder'] },
    ];

    const menuItems = allMenuItems.filter(item => {
        if (!item.roles.includes(user?.role)) return false;
        if (user?.cafe?.serviceType === 'self_service' && item.path === '/tables') return false;
        if (!user?.cafe?.loyaltyEnabled && item.path === '/loyalty') return false;
        return true;
    });

    return (
        <>
            {/* Backdrop for mobile */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
                    onClick={onClose}
                />
            )}

            <div className={`h-screen w-64 bg-dark-800 text-white flex flex-col fixed left-0 top-0 border-r border-dark-700 z-50 transition-transform duration-300
                ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 shadow-2xl md:shadow-none bg-dark-800`}
            >
                <div className="p-6 border-b border-dark-700 flex justify-between items-center">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <img src="/logo.jpg" alt="AUREX Logo" className="w-10 h-10 object-contain rounded-full" />
                            <h1 className="text-2xl font-bold text-primary">AUREX</h1>
                        </div>
                        <p className="text-xs text-slate-400">
                            {user?.role === 'admin' ? 'Yönetim Paneli' : user?.role === 'founder' ? 'Kurucu Paneli' : 'Personel Paneli'}
                        </p>
                    </div>
                    {/* Close Button Mobile */}
                    <button onClick={onClose} className="md:hidden text-slate-400 hover:text-white">
                        <X size={24} />
                    </button>
                </div>

                <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
                    {menuItems.map((item, index) => {
                        const Icon = item.icon;

                        if (item.children) {
                            const isExpanded = expandedGroups[item.label];
                            const hasActiveChild = item.children.some(child => location.pathname === child.path);

                            return (
                                <div key={item.label} className="space-y-1">
                                    <button
                                        onClick={() => toggleGroup(item.label)}
                                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors relative ${hasActiveChild ? 'text-white' : 'text-slate-400 hover:bg-dark-700 hover:text-white'}`}
                                    >
                                        <Icon size={20} className={hasActiveChild ? 'text-primary' : ''} />
                                        <span className="font-medium flex-1 text-left">{item.label}</span>
                                        {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                    </button>

                                    {isExpanded && (
                                        <div className="pl-4 space-y-1 animate-in slide-in-from-top-2 duration-200">
                                            {item.children.map(child => {
                                                const ChildIcon = child.icon;
                                                const isChildActive = location.pathname === child.path;
                                                return (
                                                    <Link
                                                        key={child.path}
                                                        to={child.path}
                                                        className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors text-sm ${isChildActive
                                                            ? 'bg-primary/10 text-primary border border-primary/20'
                                                            : 'text-slate-500 hover:text-white hover:bg-dark-700'
                                                            }`}
                                                    >
                                                        <ChildIcon size={18} />
                                                        <span>{child.label}</span>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        }

                        const isActive = location.pathname === item.path;

                        return (
                            <Link
                                key={item.path || item.label}
                                to={item.path || '#'}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors relative ${isActive
                                    ? 'bg-primary/10 text-primary border border-primary/20'
                                    : 'text-slate-400 hover:bg-dark-700 hover:text-white'
                                    }`}
                            >
                                <Icon size={20} />
                                <span className="font-medium flex-1">{item.label}</span>
                                {item.path && item.path.includes('/hub/') && <ChevronRight size={16} className="text-slate-500" />}
                                {item.badge > 0 && (
                                    <span className="absolute right-2 top-1/2 -translate-y-1/2 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full animate-pulse">
                                        {item.badge}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-dark-700">
                    <div className="mb-4 px-4">
                        <p className="text-sm font-medium text-white">{user?.fullName}</p>
                        <p className="text-xs text-slate-500 capitalize">{user?.role === 'waiter' ? 'Garson' : user?.role === 'cashier' ? 'Kasiyer' : user?.role === 'manager' ? 'Müdür' : user?.role === 'admin' ? 'Yönetici' : user?.role === 'runner' ? 'Runner' : 'Kurucu'}</p>
                    </div>
                    <button
                        onClick={logout}
                        className="flex items-center gap-3 px-4 py-3 w-full text-left text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                        <LogOut size={20} />
                        <span className="font-medium">Çıkış Yap</span>
                    </button>
                </div>
            </div>
        </>
    );
}
