import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';
import Table from '../components/ui/Table';
import { FileText, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function ZReport() {
    const { user } = useAuth();
    const [reports, setReports] = useState([]);
    const [monthlyStats, setMonthlyStats] = useState({ totalSales: 0, totalExpenses: 0, netProfit: 0 });

    useEffect(() => {
        fetchReports();
        fetchMonthlyStats();
    }, []);

    const fetchMonthlyStats = async () => {
        try {
            const res = await api.get('/reports/monthly-summary');
            setMonthlyStats(res.data);
        } catch (error) {
            console.error("Aylık istatistik hatası", error);
        }
    };

    const fetchReports = async () => {
        const res = await api.get('/reports/z-reports');
        setReports(res.data);
    };

    const generateZReport = async (type = 'daily') => {
        const labels = {
            daily: 'Günü kapatıp',
            monthly: 'Bu ayın',
            yearly: 'Bu yılın'
        };

        if (!window.confirm(`${labels[type]} Z Raporu'nu almak istiyor musun reis? Veriler o andan itibaren kümülatif toplanır.`)) return;

        try {
            await api.post('/reports/z-report', { generatedBy: user.id, type });
            alert('Z Raporu başarıyla oluşturuldu!');
            fetchReports();
        } catch (error) {
            alert('Hata: ' + error.message);
        }
    };

    const downloadPDF = async (report) => {
        // Create invisible container
        const reportElement = document.createElement('div');
        reportElement.className = 'fixed left-0 top-0 w-[800px] bg-white text-black p-8 font-sans';
        // Hide it off-screen but make it visible for rendering
        reportElement.style.visibility = 'hidden';
        reportElement.style.zIndex = '-1000';
        document.body.appendChild(reportElement);

        // Render Report Content
        // Logo / Header
        const headerHTML = `
            <div class="flex justify-between items-center border-b-4 border-slate-800 pb-6 mb-6">
                <div>
                     <h1 class="text-4xl font-extrabold text-slate-900 tracking-tight">Z Raporu</h1>
                     <p class="text-slate-500 mt-1 text-lg">Finansal Özet</p>
                </div>
                 <div class="text-right">
                    <p class="text-2xl font-bold text-primary">${user?.cafe?.name || 'Cafe Management System'}</p>
                    <p class="text-slate-500 text-sm mt-1">${new Date().toLocaleDateString('tr-TR')}</p>
                 </div>
            </div>
        `;

        // Meta Info Container
        const metaHTML = `
            <div class="grid grid-cols-2 gap-8 mb-8">
                <div class="bg-slate-50 p-6 rounded-xl border border-slate-200">
                    <h3 class="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Rapor Bilgileri</h3>
                    <div class="space-y-3">
                        <div class="flex justify-between">
                            <span class="text-slate-600">Rapor Tarihi:</span>
                            <span class="font-semibold text-slate-900">${new Date(report.createdAt).toLocaleString('tr-TR')}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-slate-600">Periyot:</span>
                            <span class="font-semibold text-slate-900 uppercase">${report.period === 'daily' ? 'Günlük' : report.period === 'monthly' ? 'Aylık' : 'Yıllık'}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-slate-600">Oluşturan:</span>
                            <span class="font-semibold text-slate-900">${report.generatedBy?.fullName || 'Sistem'}</span>
                        </div>
                    </div>
                </div>
                
                 <div class="bg-primary/5 p-6 rounded-xl border border-primary/10">
                    <h3 class="text-sm font-bold text-primary uppercase tracking-wider mb-4">Finansal Özet</h3>
                     <div class="space-y-3">
                        <div class="flex justify-between items-center">
                            <span class="text-slate-600">Toplam Satış:</span>
                            <span class="text-xl font-bold text-primary">${report.totalSales.toFixed(2)} ₺</span>
                        </div>
                        <div class="flex justify-between border-t border-primary/10 pt-2">
                             <span class="text-slate-600">Nakit:</span>
                             <span class="font-medium text-green-600">${report.cashSales.toFixed(2)} ₺</span>
                        </div>
                         <div class="flex justify-between">
                             <span class="text-slate-600">Kredi Kartı:</span>
                             <span class="font-medium text-orange-600">${report.creditCardSales.toFixed(2)} ₺</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Products Table
        let tableRows = '';
        if (report.productBreakdown && report.productBreakdown.length > 0) {
            tableRows = report.productBreakdown.map((p, index) => `
                <tr class="${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} border-b border-slate-100">
                    <td class="py-3 px-4 text-slate-800 font-medium">${p.name}</td>
                    <td class="py-3 px-4 text-center text-slate-600">${p.quantity}</td>
                    <td class="py-3 px-4 text-right text-slate-900 font-bold">${p.revenue.toFixed(2)} ₺</td>
                </tr>
            `).join('');
        } else {
            tableRows = `<tr><td colspan="3" class="py-8 text-center text-slate-400 italic">Ürün detay verisi bulunamadı.</td></tr>`;
        }

        const tableHTML = `
            <div class="mb-8">
                 <h3 class="text-lg font-bold text-slate-900 mb-4 border-l-4 border-primary pl-3">Ürün Satış Detayları</h3>
                 <table class="w-full text-sm">
                    <thead>
                        <tr class="bg-slate-900 text-white">
                            <th class="py-3 px-4 text-left rounded-tl-lg">Ürün Adı</th>
                             <th class="py-3 px-4 text-center">Adet</th>
                              <th class="py-3 px-4 text-right rounded-tr-lg">Toplam Tutar</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                 </table>
            </div>
        `;

        const footerHTML = `
            <div class="mt-auto pt-8 border-t border-slate-200 text-center">
                <p class="text-slate-400 text-sm">Bu rapor Cafe Management System tarafından otomatik olarak oluşturulmuştur.</p>
            </div>
        `;

        reportElement.innerHTML = `
            <div class="min-h-full flex flex-col">
                ${headerHTML}
                ${metaHTML}
                ${tableHTML}
                ${footerHTML}
            </div>
        `;

        try {
            // Wait for styles/images
            await new Promise(resolve => setTimeout(resolve, 500));
            // Show temporally for capture
            reportElement.style.visibility = 'visible';

            const canvas = await html2canvas(reportElement, {
                scale: 2, // High resolution
                logging: false,
                useCORS: true,
                backgroundColor: '#ffffff'
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`z_raporu_${new Date(report.createdAt).toISOString().slice(0, 10)}.pdf`);
        } catch (err) {
            console.error(err);
            alert("PDF oluşturulurken hata oluştu.");
        } finally {
            document.body.removeChild(reportElement);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h1 className="text-2xl font-bold text-white">Z Raporları</h1>
                <div className="flex gap-2">
                    <Button onClick={() => generateZReport('daily')} variant="danger">
                        <FileText size={20} className="mr-2 inline" /> Günlük Alt (Kapat)
                    </Button>
                    <Button onClick={() => generateZReport('monthly')} variant="secondary">
                        <FileText size={20} className="mr-2 inline" /> Aylık Rapor
                    </Button>
                    <Button onClick={() => generateZReport('yearly')} variant="secondary">
                        <FileText size={20} className="mr-2 inline" /> Yıllık Rapor
                    </Button>
                </div>
            </div>

            <div className="bg-dark-800 rounded-xl shadow-sm border border-dark-700 overflow-x-auto">
                <Table headers={['Tarih', 'Periyot', 'Toplam Satış', 'Nakit', 'Kredi Kartı', 'İşlem Sayısı', 'Oluşturan', 'İşlem']}>
                    {reports.map(report => (
                        <tr key={report._id} className="hover:bg-dark-700 transition-colors border-b border-dark-700 last:border-0">
                            <td className="p-4 text-sm text-slate-300">{new Date(report.createdAt).toLocaleString('tr-TR')}</td>
                            <td className="p-4 text-sm font-medium text-primary uppercase">{report.period === 'daily' ? 'Günlük' : report.period === 'monthly' ? 'Aylık' : 'Yıllık'}</td>
                            <td className="p-4 font-bold text-white">{report.totalSales.toFixed(2)} ₺</td>
                            <td className="p-4 text-green-400">{report.cashSales.toFixed(2)} ₺</td>
                            <td className="p-4 text-orange-400">{report.creditCardSales.toFixed(2)} ₺</td>
                            <td className="p-4 text-slate-300">{report.totalOrders}</td>
                            <td className="p-4 text-sm text-slate-400">{report.generatedBy?.fullName}</td>
                            <td className="p-4">
                                <Button onClick={() => downloadPDF(report)} className="p-2 bg-slate-700 hover:bg-slate-600" title="PDF İndir">
                                    <Download size={18} />
                                </Button>
                            </td>
                        </tr>
                    ))}
                </Table>
            </div>

            {/* Monthly Financial Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="bg-gradient-to-br from-dark-800 to-dark-900 p-6 rounded-2xl border border-dark-700 shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-green-500/20 transition-all duration-500"></div>
                    <h3 className="text-slate-400 font-medium mb-2 uppercase tracking-wide text-xs">Bu Ay Toplam Gelir</h3>
                    <p className="text-3xl font-extrabold text-green-400">
                        {monthlyStats.totalSales.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                    </p>
                    <div className="mt-4 h-1 w-full bg-dark-700 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 w-full animate-pulse"></div>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-dark-800 to-dark-900 p-6 rounded-2xl border border-dark-700 shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-red-500/20 transition-all duration-500"></div>
                    <h3 className="text-slate-400 font-medium mb-2 uppercase tracking-wide text-xs">Bu Ay Toplam Gider</h3>
                    <p className="text-3xl font-extrabold text-red-400">
                        {monthlyStats.totalExpenses.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                    </p>
                    <div className="mt-4 h-1 w-full bg-dark-700 rounded-full overflow-hidden">
                        <div className="h-full bg-red-500 w-[70%]"></div>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-dark-800 to-dark-900 p-6 rounded-2xl border border-dark-700 shadow-lg relative overflow-hidden group">
                    <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl -mr-16 -mt-16 transition-all duration-500 ${monthlyStats.netProfit >= 0 ? 'bg-primary/10 group-hover:bg-primary/20' : 'bg-red-500/10 group-hover:bg-red-500/20'}`}></div>
                    <h3 className="text-slate-400 font-medium mb-2 uppercase tracking-wide text-xs">Bu Ay Net Kâr</h3>
                    <p className={`text-3xl font-extrabold ${monthlyStats.netProfit >= 0 ? 'text-primary' : 'text-red-500'}`}>
                        {monthlyStats.netProfit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                    </p>
                    <div className="mt-4 h-1 w-full bg-dark-700 rounded-full overflow-hidden">
                        <div className={`h-full ${monthlyStats.netProfit >= 0 ? 'bg-primary' : 'bg-red-500'} w-[85%]`}></div>
                    </div>
                </div>
            </div>
        </div>
    );
}
