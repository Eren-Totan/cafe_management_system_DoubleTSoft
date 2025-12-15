import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuth } from '../../context/AuthContext';
import { socket } from '../../services/socket';
import { ArrowLeft } from 'lucide-react';
import Button from '../ui/Button';

export default function Layout() {
    const { user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        if (user && user.cafeId) {
            socket.emit('join', user.cafeId);
            console.log(`[Socket] Joining room: ${user.cafeId}`);
        }
    }, [user]);

    return (
        <div className="min-h-screen bg-dark-900">
            <Sidebar />
            <Header />
            <main className="ml-64 pt-16 p-8">
                {location.pathname !== '/' && (
                    <div className="mb-6">
                        <Button
                            variant="secondary"
                            onClick={() => navigate(-1)}
                            className="flex items-center gap-2 text-sm py-2 px-4 bg-dark-800 border border-dark-700 hover:bg-dark-700 hover:text-white text-slate-400"
                        >
                            <ArrowLeft size={16} /> Geri Dön
                        </Button>
                    </div>
                )}
                <Outlet />
            </main>
        </div>
    );
}
