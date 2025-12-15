import { useState, useEffect } from 'react';
import api from '../services/api';
import Table from '../components/ui/Table';
import { AlertTriangle, CheckCircle } from 'lucide-react';

export default function Stock() {
    const [products, setProducts] = useState([]);

    useEffect(() => {
        const fetchProducts = async () => {
            const res = await api.get('/products');
            setProducts(res.data);
        };
        fetchProducts();
    }, []);

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Stok Takibi</h1>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700">
                <Table headers={['Ürün', 'Mevcut Stok', 'Durum']}>
                    {products.map(product => (
                        <tr key={product._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                            <td className="p-4 font-medium text-white">{product.name}</td>
                            <td className="p-4 font-bold text-lg text-slate-200">{product.stock}</td>
                            <td className="p-4">
                                {product.stock < 10 ? (
                                    <div className="flex items-center gap-2 text-red-400 font-medium">
                                        <AlertTriangle size={20} />
                                        <span>Kritik Seviye</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 text-green-400 font-medium">
                                        <CheckCircle size={20} />
                                        <span>Yeterli</span>
                                    </div>
                                )}
                            </td>
                        </tr>
                    ))}
                </Table>
            </div>
        </div>
    );
}
