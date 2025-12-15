import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    Bell, Armchair, ChefHat, Wine, // Siparişler
    Truck, Coffee, Package, // Depo
    Wallet, DollarSign, Sparkles, // Finans
    LayoutDashboard
} from 'lucide-react';

export default function Hub({ type }) {
    const navigate = useNavigate();
    const { user } = useAuth();

    const hubs = {
        orders: {
            title: 'Sipariş Yönetimi',
            items: [
                { path: '/customer-orders', label: 'Masa Siparişleri', icon: Bell, roles: ['admin', 'manager', 'cashier', 'waiter'] },
                { path: '/tables', label: 'Masalar', icon: Armchair, roles: ['admin', 'manager', 'cashier', 'waiter', 'runner'] },
                { path: '/kitchen', label: 'Mutfak', icon: ChefHat, roles: ['admin', 'manager', 'waiter', 'cashier'] },
                { path: '/bar', label: 'Bar', icon: Wine, roles: ['admin', 'manager', 'waiter', 'bar', 'cashier'] }
            ]
        },
        inventory: {
            title: 'Depo ve Stok Yönetimi',
            items: [
                { path: '/incoming-orders', label: 'Gelecek Siparişler', icon: Truck, roles: ['admin', 'manager', 'cashier'] },
                { path: '/products', label: 'Ürünler', icon: Coffee, roles: ['admin', 'manager'] },
                { path: '/inventory', label: 'Depo Stok', icon: Package, roles: ['admin', 'manager'] },
                { path: '/stock', label: 'Ürün Stok', icon: Package, roles: ['admin', 'manager'] }
            ]
        },
        finance: {
            title: 'Finans ve Giderler',
            items: [
                { path: '/expenses', label: 'Giderler', icon: Wallet, roles: ['admin', 'manager'] },
                { path: '/tips', label: 'Finans & Maaş', icon: DollarSign, roles: ['admin', 'manager'] },
                { path: '/insights', label: 'AI Asistanı', icon: Sparkles, roles: ['admin', 'manager'] }
            ]
        }
    };

    const currentHub = hubs[type];

    if (!currentHub) return <div className="text-white">Hub bulunamadı.</div>;

    const allowedItems = currentHub.items.filter(item => {
        if (!item.roles.includes(user?.role)) return false;
        // Self-service cafe check
        if (user?.cafe?.serviceType === 'self_service' && item.path === '/tables') return false;
        return true;
    });

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold text-white mb-8 border-b border-dark-700 pb-4">{currentHub.title}</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {allowedItems.map((item, index) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={index}
                            onClick={() => navigate(item.path)}
                            className="bg-dark-800 hover:bg-dark-700 border border-dark-700 hover:border-primary/50 transition-all duration-300 rounded-2xl p-8 flex flex-col items-center justify-center gap-6 cursor-pointer group min-h-[16rem] h-auto"
                        >
                            <div className="p-4 bg-dark-900 rounded-full group-hover:scale-110 transition-transform duration-300 group-hover:bg-primary/20">
                                <Icon size={48} className="text-primary group-hover:text-white transition-colors" />
                            </div>
                            <span className="text-lg md:text-xl font-bold text-white text-center group-hover:text-primary transition-colors px-2">
                                {item.label}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
