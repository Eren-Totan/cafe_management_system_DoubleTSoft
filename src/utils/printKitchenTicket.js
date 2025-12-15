export const printKitchenTicket = (order, type = 'kitchen') => {
  // Types: 'kitchen' (Food) or 'bar' (Drinks) or 'all'
  // But usually kitchen wants all food, bar wants all drinks.
  // For simplicity, we print the whole order or filtered items if needed.

  const ticketTitle = type === 'bar' ? 'BAR FİŞİ' : 'MUTFAK FİŞİ';

  const ticketContent = `
    <html>
      <head>
        <title>${ticketTitle}</title>
        <style>
          @page { margin: 0; }
          body { 
            font-family: 'Courier New', monospace; 
            width: 80mm; /* Kitchen printers usually 80mm */
            margin: 0 auto; 
            padding: 10px;
            color: black;
            font-weight: bold;
          }
          .header { text-align: center; border-bottom: 3px solid black; padding-bottom: 10px; margin-bottom: 10px; }
          .title { font-size: 24px; font-weight: 900; }
          .meta { font-size: 16px; margin-top: 5px; }
          .table-no { font-size: 32px; font-weight: 900; margin: 10px 0; border: 2px solid black; display: inline-block; padding: 5px 15px; }
          
          .item { margin-bottom: 15px; border-bottom: 1px dashed #333; padding-bottom: 5px; }
          .item-name { font-size: 20px; font-weight: 800; }
          .item-qty { font-size: 22px; float: right; }
          .item-note { font-size: 16px; font-style: italic; margin-top: 2px; }
          
          .footer { text-align: center; margin-top: 20px; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">${ticketTitle}</div>
          <div class="meta">${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
          <div class="table-no">${order.table?.number ? `MASA ${order.table.number}` : 'KASA SATIŞ'}</div>
        </div>

        <div class="items">
          ${order.items.map(item => `
            <div class="item">
              <div>
                <span class="item-name">${item.name}</span>
                <span class="item-qty">x${item.quantity}</span>
              </div>
              ${item.note ? `<div class="item-note">⚠️ ${item.note}</div>` : ''}
              ${item.variant ? `<div class="item-note">• ${item.variant}</div>` : ''}
            </div>
          `).join('')}
        </div>

        <div class="footer">
           Garson: ${order.cashier?.username || 'Mobil'}
        </div>
      </body>
    </html>
  `;

  const printWindow = window.open('', '', 'height=600,width=400');
  printWindow.document.write(ticketContent);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 250);
};
