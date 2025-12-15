export const printReceipt = (order, settings = {}) => {
  // Calculate Totals
  let grandTotal = 0;
  let totalVatAmount = 0;

  // Process items to calculate totals
  const processedItems = order.items.map(item => {
    // Assuming item.price is the BASE price (without VAT) as per previous logic:
    // const itemTotal = item.price * (1 + (item.vatRate || 0) / 100) * item.quantity;
    // However, in many simple retail systems, the stored price IS the shelf price (inclusive).
    // Let's stick to the existing logic: Price in DB is Base, we add VAT for display.

    // WAIT: If the user says "prices should be shown with VAT", let's ensure we use the same formula.
    // Logic: Item Total (Inc VAT) = Base * (1 + Rate) * Qty

    const vatRate = item.vatRate || 0;
    const baseTotal = item.price * item.quantity;
    const vatAmount = baseTotal * (vatRate / 100);
    const lineTotal = baseTotal + vatAmount;

    grandTotal += lineTotal;
    totalVatAmount += vatAmount;

    return {
      ...item,
      lineTotal
    };
  });

  // Use Order's stored total if available (usually preferred to avoid rounding diffs), 
  // but we calculated fresh ones for VAT breakdown. Let's use our calculated grandTotal for consistency 
  // OR rely on order.totalAmount and back-calculate? 
  // Safe bet: Use order.totalAmount as the truth for payment, and show our calculated breakdown.
  // Actually, usually order.totalAmount IS the inclusive price.

  // Correction: In the previous code `subTotal += basePrice * qty`. 
  // So `item.price` was treated as exclusive.

  const cssWidth = settings.printerWidth === '58mm' ? '200px' : '280px';
  const footerText = settings.receiptFooter || 'Tesekkurler...';

  const receiptContent = `
    <html>
      <head>
        <title>Fis</title>
        <style>
            @page { margin: 0; }
            body {
                font-family: 'Courier New', Courier, monospace;
                font-size: 12px;
                width: ${cssWidth};
                margin: 0;
                padding: 10px 5px;
                color: #000;
                background: #fff;
            }
            .center { text-align: center; }
            .right { text-align: right; }
            .left { text-align: left; }
            .bold { font-weight: bold; }
            .line { border-bottom: 1px dashed #000; margin: 5px 0; }
            .item-row { display: flex; justify-content: space-between; margin-bottom: 3px; }
            .totals-row { display: flex; justify-content: space-between; margin-top: 3px; }
            .big-total { font-size: 16px; font-weight: bold; margin-top: 10px; border-top: 2px solid #000; padding-top: 5px; }
        </style>
      </head>
      <body>
        <div class="center">
            <h3 style="margin:0;">${order.cafe?.name || 'CAFE'}</h3>
            <div style="font-size:10px;">${new Date().toLocaleString('tr-TR')}</div>
            <div style="font-size:10px;">Fis: #${order._id.slice(-6).toUpperCase()}</div>
        </div>

        <div class="line"></div>

        <div>
            ${processedItems.map(item => `
                <div class="item-row">
                    <span>${item.name}</span>
                    <span>x${item.quantity}</span>
                </div>
                <div class="right" style="margin-bottom:5px;">
                    ${item.lineTotal.toFixed(2)} TL
                </div>
            `).join('')}
        </div>

        <div class="line"></div>

        <div class="totals-row">
            <span>TOPLAM TUTAR:</span>
            <span class="bold">${grandTotal.toFixed(2)} TL</span>
        </div>
        
        <div class="totals-row" style="font-size:10px; color:#333;">
            <span>KDV Tutari:</span>
            <span>${totalVatAmount.toFixed(2)} TL</span>
        </div>

        <div class="center" style="margin-top:15px; font-size:10px;">
            ${footerText}<br/>
            Mali Degeri Yoktur
        </div>
      </body>
    </html>
  `;

  const printWindow = window.open('', '', 'height=600,width=400');
  printWindow.document.write(receiptContent);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 250);
};
