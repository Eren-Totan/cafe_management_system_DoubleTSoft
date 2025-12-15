import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Reports from './pages/Reports';
import CustomerOrders from './pages/CustomerOrders';
import RunnerDashboard from './pages/RunnerDashboard';
import IncomingOrders from './pages/IncomingOrders';
import Stock from './pages/Stock';
import Inventory from './pages/Inventory';
import Expenses from './pages/Expenses';
import Tips from './pages/Tips';
import ZReport from './pages/ZReport';
import AIInsights from './pages/AIInsights';
import Users from './pages/Users';
import FounderDashboard from './pages/FounderDashboard';
import PublicMenu from './pages/PublicMenu';
import Tables from './pages/Tables';
import TableDetail from './pages/TableDetail';
import Kitchen from './pages/Kitchen';
import Bar from './pages/Bar';
import CafeSettings from './pages/CafeSettings';
import CategoryManagement from './pages/CategoryManagement';
import Variations from './pages/Variations';
import Loyalty from './pages/Loyalty'; // [NEW]
import Hub from './pages/Hub'; // [NEW] Hub Page

// Genel koruma (Giriş yapmış mı?)
const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return <div className="flex items-center justify-center h-screen">Yükleniyor...</div>;
    if (!user) return <Navigate to="/login" />;

    return children;
};

// Sadece Admin koruması
const AdminRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return <div>Yükleniyor...</div>;
    if (!user || user.role !== 'admin') return <Navigate to="/" />;

    return children;
};

// Admin ve Manager koruması
const ManagerRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return <div>Yükleniyor...</div>;
    if (!user || !['admin', 'manager'].includes(user.role)) return <Navigate to="/" />;

    return children;
};

// Sadece Founder koruması
const FounderRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return <div>Yükleniyor...</div>;
    if (!user || user.role !== 'founder') return <Navigate to="/" />;

    return children;
};

// Runner koruması
const RunnerRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return <div>Yükleniyor...</div>;
    if (!user || user.role !== 'runner') return <Navigate to="/" />;

    return children;
};

import LicenseActivation from './pages/LicenseActivation';

// ... other code ...

function App() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/activate-license" element={<LicenseActivation />} />
            <Route path="/menu/:tableId" element={<PublicMenu />} />

            <Route path="/" element={
                <ProtectedRoute>
                    <Layout />
                </ProtectedRoute>
            }>
                {/* Herkesin erişebileceği sayfalar (Dashboard, Masalar) */}
                <Route index element={<Dashboard />} />
                <Route path="tables" element={<Tables />} />
                <Route path="tables/:id" element={<TableDetail />} />
                <Route path="kitchen" element={<Kitchen />} />
                <Route path="bar" element={<Bar />} />
                <Route path="pos" element={<POS />} />
                <Route path="customer-orders" element={<CustomerOrders />} />

                {/* Runner Sayfası */}
                <Route path="runner" element={<RunnerRoute><RunnerDashboard /></RunnerRoute>} />

                {/* Sadece Admin sayfaları */}
                <Route path="incoming-orders" element={<IncomingOrders />} />

                {/* Admin ve Manager Sayfaları */}
                <Route path="products" element={<ManagerRoute><Products /></ManagerRoute>} />
                <Route path="categories" element={<ManagerRoute><CategoryManagement /></ManagerRoute>} />
                <Route path="variations" element={<ManagerRoute><Variations /></ManagerRoute>} />
                <Route path="sales" element={<ManagerRoute><Sales /></ManagerRoute>} />
                <Route path="reports" element={<ManagerRoute><Reports /></ManagerRoute>} />
                <Route path="stock" element={<ManagerRoute><Stock /></ManagerRoute>} />
                <Route path="inventory" element={<ManagerRoute><Inventory /></ManagerRoute>} />
                <Route path="expenses" element={<ManagerRoute><Expenses /></ManagerRoute>} />
                <Route path="tips" element={<ManagerRoute><Tips /></ManagerRoute>} />
                <Route path="loyalty" element={<Loyalty />} /> {/* Sidebar controls visibility (Admin/Manager/Cashier) */}
                <Route path="z-report" element={<ManagerRoute><ZReport /></ManagerRoute>} />
                <Route path="z-report" element={<ManagerRoute><ZReport /></ManagerRoute>} />

                // ... other imports ...

                // ... inside App component ...
                <Route path="insights" element={<ManagerRoute><AIInsights /></ManagerRoute>} />
                <Route path="settings" element={<ManagerRoute><CafeSettings /></ManagerRoute>} />

                {/* HUB Pages */}
                <Route path="hub/orders" element={<ProtectedRoute><Hub type="orders" /></ProtectedRoute>} />
                <Route path="hub/inventory" element={<ManagerRoute><Hub type="inventory" /></ManagerRoute>} />
                <Route path="hub/finance" element={<ManagerRoute><Hub type="finance" /></ManagerRoute>} />

                {/* Sadece Admin Sayfaları */}
                <Route path="users" element={<AdminRoute><Users /></AdminRoute>} />

                {/* Founder Sayfaları */}
                <Route path="cafes" element={<FounderRoute><FounderDashboard /></FounderRoute>} />
            </Route>
        </Routes>
    );
}

export default App;
