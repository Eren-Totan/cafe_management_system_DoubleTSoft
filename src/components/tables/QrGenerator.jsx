import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import Button from '../ui/Button';
import { QrCode, Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function QrGenerator({ tables }) {
    const printRef = useRef();
    const { user } = useAuth();
    const SITE_URL = window.location.origin; // e.g. https://starcafe.vercel.app or localhost

    const handleDownload = async () => {
        if (!printRef.current) return;

        try {
            const canvas = await html2canvas(printRef.current, {
                scale: 2, // Higher resolution
                backgroundColor: '#ffffff',
                useCORS: true
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`${user?.cafe?.name || 'Cafe'}_QR_Menu.pdf`);
        } catch (error) {
            console.error('PDF Error:', error);
            alert('PDF oluşturulurken hata çıktı.');
        }
    };

    return (
        <div className="mb-8">
            <div className="bg-dark-800 p-6 rounded-xl border border-dark-700 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <QrCode className="text-primary" /> QR Menü Yönetimi
                    </h2>
                    <p className="text-slate-400 mt-1">
                        Tüm masalarınız için hazır QR etiketlerini buradan indirip yazdırabilirsiniz.
                    </p>
                </div>
                <Button onClick={handleDownload} className="py-3 px-6">
                    <Download className="mr-2" /> PDF İndir
                </Button>
            </div>

            {/* Hidden Print Area */}
            <div style={{ position: 'absolute', top: '-10000px', left: 0 }}>
                <div ref={printRef} className="w-[210mm] min-h-[297mm] bg-white p-8 grid grid-cols-2 gap-8 content-start">
                    {tables.map(table => (
                        <div key={table._id} className="border-4 border-black rounded-3xl p-6 flex flex-col items-center justify-center text-center aspect-[1/1.4] bg-white shadow-none">
                            {/* Header */}
                            <div className="mb-4">
                                <h2 className="text-3xl font-black text-black uppercase tracking-widest">{user?.cafe?.name || 'CAFE MENU'}</h2>
                                <p className="text-sm text-gray-500 font-medium">Lezzet Seni Bekliyor</p>
                            </div>

                            {/* QR Code */}
                            <div className="my-4 p-2 border-2 border-dashed border-gray-300 rounded-xl">
                                <QRCodeSVG
                                    value={`https://cafe-management-system-doubletsoft.onrender.com/#/menu/${table._id}`}
                                    size={200}
                                    level="H"
                                    includeMargin={true}
                                />
                            </div>

                            {/* Table Number */}
                            <div className="mt-4 text-5xl font-black bg-black text-white px-10 py-4 rounded-full flex items-center justify-center uppercase leading-none min-w-[200px]">
                                {table.name}
                            </div>
                            <p className="text-xl font-bold text-black mt-4">MASA NO</p>

                            {/* Footer */}
                            <div className="mt-8 text-sm text-gray-400 font-medium flex flex-col gap-1">
                                <span>Kameranızı okutarak</span>
                                <span>sipariş verebilirsiniz.</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
