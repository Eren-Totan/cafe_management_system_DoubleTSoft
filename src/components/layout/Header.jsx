import { useAuth } from '../../context/AuthContext';
import { UserCircle } from 'lucide-react';

export default function Header() {
    const { user } = useAuth();

    return (
        <header className="h-16 bg-dark-800 border-b border-dark-700 flex items-center justify-between px-8 fixed top-0 right-0 left-64 z-10">
            <h2 className="text-lg font-semibold text-white">
                Hoş Geldin, <span className="text-primary">{user?.fullName || 'Reis'}</span> 👋
            </h2>

            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm text-slate-300 bg-dark-700 px-3 py-1.5 rounded-full border border-dark-600">
                    <UserCircle size={18} />
                    <span className="capitalize">{user?.role || 'Kasiyer'}</span>
                </div>
            </div>
        </header>
    );
}
