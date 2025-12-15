import { useState, useEffect } from 'react';
import api from '../services/api';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { Calendar, TrendingUp, PieChart as PieIcon, Activity } from 'lucide-react';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export default function Reports() {
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0]
    });
    const [categoryData, setCategoryData] = useState([]);
    const [bestSellers, setBestSellers] = useState([]);
    const [heatmapData, setHeatmapData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [dateRange]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const params = { startDate: dateRange.startDate, endDate: dateRange.endDate };

            const [catRes, bestRes, heatRes] = await Promise.all([
                api.get('/reports/category-sales', { params }),
                api.get('/reports/best-sellers', { params }),
                api.get('/reports/hourly-heatmap', { params })
            ]);

            setCategoryData(catRes.data);
            setBestSellers(bestRes.data);
            setHeatmapData(heatRes.data);
        } catch (error) {
            console.error("Raporlar yüklenemedi:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleDateChange = (e) => {
        setDateRange({ ...dateRange, [e.target.name]: e.target.value });
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Veriler analiz ediliyor...</div>;

    return (
        <div className="space-y-8 pb-10">
            {/* Header & Filters */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-dark-800 p-6 rounded-xl shadow-sm border border-dark-700">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                        <TrendingUp className="text-primary" /> Gelişmiş Raporlar
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">İşletmenizin performansını analiz edin.</p>
                </div>
                <div className="flex items-center gap-2 bg-dark-700 p-2 rounded-lg border border-dark-600">
                    <Calendar size={18} className="text-slate-400" />
                    <input
                        type="date"
                        name="startDate"
                        value={dateRange.startDate}
                        onChange={handleDateChange}
                        className="bg-transparent outline-none text-sm text-slate-300"
                    />
                    <span className="text-slate-500">-</span>
                    <input
                        type="date"
                        name="endDate"
                        value={dateRange.endDate}
                        onChange={handleDateChange}
                        className="bg-transparent outline-none text-sm text-slate-300"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Category Sales - Pie Chart */}
                <div className="bg-dark-800 p-6 rounded-xl shadow-sm border border-dark-700">
                    <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                        <PieIcon size={20} className="text-orange-500" /> Kategori Dağılımı
                    </h2>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={categoryData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="totalSales"
                                    nameKey="_id"
                                >
                                    {categoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(value) => `${value.toFixed(2)} ₺`}
                                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46', color: '#fff' }}
                                />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Hourly Heatmap - Area Chart */}
                <div className="bg-dark-800 p-6 rounded-xl shadow-sm border border-dark-700">
                    <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                        <Activity size={20} className="text-blue-500" /> Saatlik Yoğunluk
                    </h2>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={heatmapData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#3f3f46" />
                                <XAxis dataKey="_id" tickFormatter={(hour) => `${hour}:00`} stroke="#94a3b8" fontSize={12} />
                                <YAxis stroke="#94a3b8" fontSize={12} />
                                <Tooltip
                                    formatter={(value, name) => [value, name === 'orderCount' ? 'Sipariş Sayısı' : 'Ciro']}
                                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46', color: '#fff' }}
                                />
                                <Area type="monotone" dataKey="orderCount" stroke="#8884d8" fill="#8884d8" fillOpacity={0.1} name="Sipariş Sayısı" />
                                <Area type="monotone" dataKey="totalRevenue" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.1} name="Ciro (₺)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Best Sellers - Bar Chart */}
                <div className="col-span-1 lg:col-span-2 bg-dark-800 p-6 rounded-xl shadow-sm border border-dark-700">
                    <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                        <TrendingUp size={20} className="text-green-500" /> En Çok Satan Ürünler
                    </h2>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={bestSellers} layout="vertical" margin={{ left: 40 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#3f3f46" />
                                <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                                <YAxis dataKey="_id" type="category" width={150} stroke="#94a3b8" fontSize={12} fontWeight={500} />
                                <Tooltip
                                    cursor={{ fill: '#27272a' }}
                                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46', color: '#fff' }}
                                />
                                <Legend />
                                <Bar dataKey="totalQuantity" fill="#8884d8" name="Adet" radius={[0, 4, 4, 0]} barSize={20} />
                                <Bar dataKey="totalRevenue" fill="#82ca9d" name="Ciro (₺)" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}
