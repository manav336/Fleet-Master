import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice, Trip } from '../types';

// Helper to convert number to words
const numberToWords = (num: number): string => {
  const a = ['', 'one ', 'two ', 'three ', 'four ', 'five ', 'six ', 'seven ', 'eight ', 'nine ', 'ten ', 'eleven ', 'twelve ', 'thirteen ', 'fourteen ', 'fifteen ', 'sixteen ', 'seventeen ', 'eighteen ', 'nineteen '];
  const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  if ((num = num.toString() as any).length > 9) return 'overflow';
  
  const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return ''; 
  let str = '';
  str += (Number(n[1]) !== 0) ? (a[Number(n[1])] || b[n[1][0] as any] + ' ' + a[n[1][1] as any]) + 'crore ' : '';
  str += (Number(n[2]) !== 0) ? (a[Number(n[2])] || b[n[2][0] as any] + ' ' + a[n[2][1] as any]) + 'lakh ' : '';
  str += (Number(n[3]) !== 0) ? (a[Number(n[3])] || b[n[3][0] as any] + ' ' + a[n[3][1] as any]) + 'thousand ' : '';
  str += (Number(n[4]) !== 0) ? (a[Number(n[4])] || b[n[4][0] as any] + ' ' + a[n[4][1] as any]) + 'hundred ' : '';
  str += (Number(n[5]) !== 0) ? ((str !== '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0] as any] + ' ' + a[n[5][1] as any]) + 'only ' : '';
  return str.toUpperCase();
};

// --- EXCEL GENERATOR (Enhanced with Styles) ---
export const generateExcel = (invoice: Invoice, trips: Trip[]) => {
  const wb = XLSX.utils.book_new();
  const invoiceTrips = trips.filter(t => invoice.tripIds.includes(t.id));

  const wsData: any[][] = [];
  const merges: any[] = [];

  // Helper to add a row
  const addRow = (row: any[]) => {
    wsData.push(row);
    return wsData.length - 1;
  };

  // Cell Style Helper (Note: Styles only work with Pro builds or specific forks, but we add them for best effort)
  const centerBold = { font: { bold: true, sz: 14 }, alignment: { horizontal: "center", vertical: "center" } };
  const boldLeft = { font: { bold: true }, alignment: { horizontal: "left" } };
  const headerStyle = { font: { bold: true }, alignment: { horizontal: "center" }, fill: { fgColor: { rgb: "E0E0E0" } }, border: { bottom: { style: "thin" } } };
  const cellBorder = { border: { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } };

  // --- 1. TITLE ---
  // Merged across A-G (7 columns)
  // We explicitly create a cell object to attach the style
  let r = addRow([{ v: "TAX INVOICE", t: 's', s: centerBold }, "", "", "", "", "", ""]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 6 } });

  // --- 2. HEADER SECTION ---
  addRow([""]); // Spacer

  // Helper for key-value pairs
  const kvRow = (k1: string, v1: string, k2: string, v2: string) => {
     const row = [
         { v: k1, s: boldLeft }, "", "", "", // Left Key (Merged A-D)
         { v: k2, s: boldLeft }, // Right Key (F)
         { v: v2, s: { alignment: { horizontal: "right" } } }, // Right Value (G)
         "" 
     ];
     // Insert v1 after k1 effectively
     // Adjusting for actual structure
     // Layout: Col A: Key1, Col B-D: Spacer/Merge, Col E: Key2, Col F: Val2...
     // Let's stick to the previous layout but with styles
     
     // Correct Layout: 
     // A: Key1 (Company), E: Key2 (Inv No), F: Val2
     const rIndex = addRow([
         { v: k1, s: boldLeft }, "", "", "",
         { v: k2, s: boldLeft },
         { v: v2, s: { alignment: { horizontal: "left" } } },
         ""
     ]);
     merges.push({ s: { r: rIndex, c: 0 }, e: { r: rIndex, c: 3 } }); // Merge left info
     merges.push({ s: { r: rIndex, c: 5 }, e: { r: rIndex, c: 6 } }); // Merge right val
     return rIndex;
  };

  // Specific rows
  let rIdx = addRow([{ v: invoice.companyName.toUpperCase(), s: boldLeft }, "", "", "", {v: "Invoice No:", s: boldLeft}, {v: invoice.invoiceNumber}, ""]);
  merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: 3 } }); 
  merges.push({ s: { r: rIdx, c: 5 }, e: { r: rIdx, c: 6 } });

  const addressParts = invoice.companyAddress.split(',');
  rIdx = addRow([addressParts[0] || "", "", "", "", {v: "Date:", s: boldLeft}, invoice.date, ""]);
  merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: 3 } }); 
  merges.push({ s: { r: rIdx, c: 5 }, e: { r: rIdx, c: 6 } });

  rIdx = addRow([addressParts.slice(1).join(',') || "", "", "", "", {v: "Vehicle No:", s: boldLeft}, invoice.vehicleNumber, ""]);
  merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: 3 } }); 
  merges.push({ s: { r: rIdx, c: 5 }, e: { r: rIdx, c: 6 } });

  rIdx = addRow([`GSTIN: ${invoice.companyGstin || 'N/A'}`, "", "", "", {v: "Place:", s: boldLeft}, invoice.placeOfSupply, ""]);
  merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: 3 } }); 
  merges.push({ s: { r: rIdx, c: 5 }, e: { r: rIdx, c: 6 } });

  rIdx = addRow([`Contact: ${invoice.companyContact}`, "", "", "", "", "", ""]);
  merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: 3 } });

  // --- 3. BILL TO ---
  addRow([""]); 
  r = addRow([{ v: "BILL TO / CONSIGNEE", s: { font: { bold: true }, fill: { fgColor: { rgb: "F0F0F0" } } } }]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 6 } });

  r = addRow([{ v: invoice.partyName, s: boldLeft }]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 6 } });

  r = addRow([invoice.partyAddress]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 6 } });

  r = addRow([`GSTIN: ${invoice.partyGstin}  |  Mobile: ${invoice.partyMobile}`]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 6 } });

  addRow([""]);

  // --- 4. TABLE HEADERS ---
  const headerLabels = ["S.No", "Date", "Route", "HSN/SAC", "Qty", "Rate", "Amount"];
  addRow(headerLabels.map(h => ({ v: h, s: headerStyle })));

  // --- 5. TABLE DATA ---
  invoiceTrips.forEach((t, i) => {
    addRow([
      { v: i + 1, s: { alignment: { horizontal: "center" } } },
      { v: t.date, s: { alignment: { horizontal: "center" } } },
      t.fromLocation + ' to ' + t.toLocation,
      { v: "996511", s: { alignment: { horizontal: "center" } } },
      { v: t.quantity, s: { alignment: { horizontal: "center" } } },
      { v: (t.amount / (t.quantity || 1)).toFixed(2), s: { alignment: { horizontal: "right" } } },
      { v: t.amount, s: { alignment: { horizontal: "right" } } }
    ]);
  });

  addRow([""]); // Spacer

  // --- 6. CALCULATIONS ---
  const subTotal = invoice.totalAmount;
  const cgstAmt = subTotal * (invoice.cgstRate / 100);
  const sgstAmt = subTotal * (invoice.sgstRate / 100);
  const igstAmt = subTotal * (invoice.igstRate / 100);
  const grandTotal = subTotal + cgstAmt + sgstAmt + igstAmt;

  const totalLabelStyle = { font: { bold: true }, alignment: { horizontal: "right" } };
  const totalValueStyle = { alignment: { horizontal: "right" } };

  addRow(["", "", "", "", "", { v: "Sub Total", s: totalLabelStyle }, { v: subTotal.toFixed(2), s: totalValueStyle }]);
  
  if (invoice.taxType === 'IGST') {
    addRow(["", "", "", "", "", { v: `IGST (${invoice.igstRate}%)`, s: totalLabelStyle }, { v: igstAmt.toFixed(2), s: totalValueStyle }]);
  } else {
    addRow(["", "", "", "", "", { v: `CGST (${invoice.cgstRate}%)`, s: totalLabelStyle }, { v: cgstAmt.toFixed(2), s: totalValueStyle }]);
    addRow(["", "", "", "", "", { v: `SGST (${invoice.sgstRate}%)`, s: totalLabelStyle }, { v: sgstAmt.toFixed(2), s: totalValueStyle }]);
  }

  addRow(["", "", "", "", "", { v: "GRAND TOTAL", s: { font: { bold: true }, alignment: { horizontal: "right" } } }, { v: grandTotal.toFixed(2), s: { font: { bold: true }, alignment: { horizontal: "right" } } }]);

  // --- 7. FOOTER ---
  addRow([""]);
  r = addRow([{ v: "Amount in Words:", s: boldLeft }]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 4 } });

  r = addRow([numberToWords(Math.round(grandTotal))]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 6 } });

  addRow([""]);
  r = addRow([{ v: "Bank Details:", s: boldLeft }]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 4 } });
  
  // Use dynamic bank details from invoice object
  r = addRow([`Bank: ${invoice.companyBankName || ''}`]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 4 } });
  r = addRow([`A/C No: ${invoice.companyAccountNumber || ''}`]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 4 } });
  r = addRow([`IFSC: ${invoice.companyIfscCode || ''}`]);
  merges.push({ s: { r: r, c: 0 }, e: { r: r, c: 4 } });

  // --- 8. SIGNATURE ---
  addRow([""]);
  addRow([""]);
  r = addRow(["", "", "", "", "", { v: "Authorized Signatory", s: { alignment: { horizontal: "center" }, font: { bold: true } } }, ""]);
  merges.push({ s: { r: r, c: 5 }, e: { r: r, c: 6 } });

  // Create Sheet
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Apply Merges
  ws['!merges'] = merges;

  // Set Column Widths
  ws['!cols'] = [
    { wch: 6 },  // S.No
    { wch: 12 }, // Date
    { wch: 35 }, // Route
    { wch: 10 }, // HSN
    { wch: 8 },  // Qty
    { wch: 12 }, // Rate
    { wch: 15 }, // Amount
  ];

  XLSX.utils.book_append_sheet(wb, ws, "Invoice");
  XLSX.writeFile(wb, `${invoice.invoiceNumber}.xlsx`);
};

// --- PDF GENERATOR (STRICT PROFESSIONAL GRID) ---
export const generatePDF = (invoice: Invoice, trips: Trip[]) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10; // Tighter margin
  const contentWidth = pageWidth - (margin * 2);
  
  // -- UTILS --
  const drawBox = (x: number, y: number, w: number, h: number) => {
    doc.setDrawColor(0);
    doc.setLineWidth(0.1);
    doc.rect(x, y, w, h);
  };

  const drawLine = (x1: number, y1: number, x2: number, y2: number) => {
    doc.setDrawColor(0);
    doc.setLineWidth(0.1);
    doc.line(x1, y1, x2, y2);
  };

  // -- 1. HEADER (TITLE) --
  let cursorY = margin;
  drawBox(margin, cursorY, contentWidth, 10);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("TAX INVOICE", pageWidth / 2, cursorY + 7, { align: 'center' });
  
  cursorY += 10;

  // -- 2. SENDER & INVOICE META (Split 60% / 40%) --
  const headerHeight = 40;
  const splitX = margin + (contentWidth * 0.6); // Split position
  
  drawBox(margin, cursorY, contentWidth, headerHeight); // Outer box for this section
  drawLine(splitX, cursorY, splitX, cursorY + headerHeight); // Vertical divider

  // Left Side: Sender Details
  let leftY = cursorY + 6;
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(invoice.companyName.toUpperCase(), margin + 2, leftY);
  
  leftY += 6;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const addressLines = doc.splitTextToSize(invoice.companyAddress, (splitX - margin) - 4);
  doc.text(addressLines, margin + 2, leftY);
  leftY += (addressLines.length * 4) + 2;
  
  doc.setFont("helvetica", "bold");
  doc.text("GSTIN:", margin + 2, leftY);
  doc.setFont("helvetica", "normal");
  doc.text(invoice.companyGstin || 'N/A', margin + 15, leftY);
  
  leftY += 5;
  doc.setFont("helvetica", "bold");
  doc.text("Contact:", margin + 2, leftY);
  doc.setFont("helvetica", "normal");
  doc.text(invoice.companyContact, margin + 18, leftY);

  // Right Side: Invoice Meta
  let rightY = cursorY + 6;
  const rightLabelX = splitX + 2;
  const rightValX = splitX + 35;

  const metaRow = (label: string, value: string) => {
     doc.setFont("helvetica", "bold");
     doc.text(label, rightLabelX, rightY);
     doc.text(":", rightValX - 2, rightY);
     doc.setFont("helvetica", "normal");
     doc.text(value, rightValX, rightY);
     rightY += 6;
  };

  metaRow("Invoice No", invoice.invoiceNumber);
  metaRow("Date", invoice.date);
  metaRow("Vehicle No", invoice.vehicleNumber);
  metaRow("Place of Supply", invoice.placeOfSupply);
  
  cursorY += headerHeight;

  // -- 3. RECEIVER (BILL TO) --
  const billToHeight = 30;
  drawBox(margin, cursorY, contentWidth, billToHeight);
  
  // Header Strip
  doc.setFillColor(230, 230, 230);
  doc.rect(margin, cursorY, contentWidth, 6, 'F');
  doc.line(margin, cursorY + 6, pageWidth - margin, cursorY + 6);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("BILL TO / CONSIGNEE", margin + 2, cursorY + 4.5);

  // Details
  let billY = cursorY + 11;
  doc.setFontSize(10);
  doc.text(invoice.partyName, margin + 2, billY);
  
  billY += 5;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Address: ${invoice.partyAddress}`, margin + 2, billY);
  billY += 5;
  doc.text(`GSTIN: ${invoice.partyGstin}  |  Mobile: ${invoice.partyMobile}`, margin + 2, billY);

  cursorY += billToHeight;

  // -- 4. ITEMS TABLE (AutoTable with specific styling) --
  const invoiceTrips = trips.filter(t => invoice.tripIds.includes(t.id));
  const tableData = invoiceTrips.map((t, i) => [
    i + 1,
    t.date,
    `${t.fromLocation} to ${t.toLocation}`,
    "Transport Charges",
    t.quantity,
    (t.amount / (t.quantity || 1)).toFixed(2),
    t.amount.toFixed(2)
  ]);

  // Use explicit autoTable function call
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [["S.No", "Date", "Route / Description", "HSN/SAC", "Qty", "Rate", "Amount"]],
    body: tableData,
    theme: 'grid', // Draws borders around all cells
    styles: {
        fontSize: 9,
        cellPadding: 2,
        lineColor: [0, 0, 0],
        lineWidth: 0.1,
        textColor: [0, 0, 0]
    },
    headStyles: {
        fillColor: [240, 240, 240],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center'
    },
    columnStyles: {
        0: { halign: 'center', cellWidth: 12 }, // S.No
        1: { halign: 'center', cellWidth: 25 }, // Date
        // 2 (Route) takes remaining space
        3: { halign: 'center', cellWidth: 20 }, // HSN (Static 'Transport Charges' mapped here for now, or just leave empty)
        4: { halign: 'center', cellWidth: 15 }, // Qty
        5: { halign: 'right', cellWidth: 20 },  // Rate
        6: { halign: 'right', cellWidth: 25 }   // Amount
    },
    didParseCell: (data: any) => {
        // Fix HSN column content if needed
        if (data.section === 'body' && data.column.index === 3) {
            data.cell.text = ["996511"]; // Standard Transport SAC code
        }
    }
  });

  const finalY = (doc as any).lastAutoTable.finalY;
  
  // -- 5. TOTALS & FOOTER --
  // We need to keep the grid structure intact.
  
  // Calculate Totals
  const subTotal = invoice.totalAmount;
  const cgstAmt = subTotal * (invoice.cgstRate / 100);
  const sgstAmt = subTotal * (invoice.sgstRate / 100);
  const igstAmt = subTotal * (invoice.igstRate / 100);
  const grandTotal = subTotal + cgstAmt + sgstAmt + igstAmt;

  // Ensure we don't run off page
  let footerY = finalY;
  if (footerY > pageHeight - 60) {
      doc.addPage();
      footerY = margin;
  }

  // Draw box for totals section
  // Split: Left (Words, Bank) - Right (Calculations)
  // The Right calculation box should align with the "Amount" column of the table (approx 25mm + margin)
  // Actually, standard invoice aligns Amount column. 
  
  const rightColWidth = 55; // Enough for labels and values
  const leftColWidth = contentWidth - rightColWidth;
  const startXRight = margin + leftColWidth;
  
  // --- Right Side (Math) ---
  const lineHeight = 7;
  let currentRightY = footerY;
  
  const drawTotalRow = (label: string, value: string, bold = false) => {
      drawBox(startXRight, currentRightY, rightColWidth, lineHeight);
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(9);
      doc.text(label, startXRight + 2, currentRightY + 5);
      doc.text(value, pageWidth - margin - 2, currentRightY + 5, { align: 'right' });
      currentRightY += lineHeight;
  };

  drawTotalRow("Sub Total", subTotal.toFixed(2));
  if (invoice.taxType === 'IGST') {
      drawTotalRow(`IGST (${invoice.igstRate}%)`, igstAmt.toFixed(2));
  } else {
      drawTotalRow(`CGST (${invoice.cgstRate}%)`, cgstAmt.toFixed(2));
      drawTotalRow(`SGST (${invoice.sgstRate}%)`, sgstAmt.toFixed(2));
  }
  drawTotalRow("Grand Total", grandTotal.toFixed(2), true);

  const totalBlockHeight = currentRightY - footerY;

  // --- Left Side (Words & Terms) ---
  drawBox(margin, footerY, leftColWidth, totalBlockHeight);
  
  let leftContentY = footerY + 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Amount in Words:", margin + 2, leftContentY);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const words = numberToWords(Math.round(grandTotal));
  const splitWords = doc.splitTextToSize(words, leftColWidth - 5);
  doc.text(splitWords, margin + 2, leftContentY + 5);
  
  // Bank Details (Dynamic)
  const bankY = footerY + 15 + (splitWords.length * 4);
  if (bankY + 10 < currentRightY) {
      doc.setFont("helvetica", "bold");
      doc.text("Bank Details:", margin + 2, bankY);
      doc.setFont("helvetica", "normal");
      // Use dynamic bank info
      doc.text(`Bank: ${invoice.companyBankName || '-'}`, margin + 2, bankY + 4);
      doc.text(`A/C No: ${invoice.companyAccountNumber || '-'}`, margin + 2, bankY + 8);
      doc.text(`IFSC: ${invoice.companyIfscCode || '-'}`, margin + 2, bankY + 12);
  }

  // --- 6. SIGNATURE BLOCK ---
  const signHeight = 35;
  const signY = currentRightY; // Start below totals
  
  // Left: Terms
  drawBox(margin, signY, contentWidth * 0.6, signHeight);
  doc.setFont("helvetica", "bold");
  doc.text("Terms & Conditions:", margin + 2, signY + 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("1. E. & O.E.", margin + 2, signY + 10);
  doc.text("2. Subject to local jurisdiction.", margin + 2, signY + 14);

  // Right: Signature
  drawBox(margin + (contentWidth * 0.6), signY, contentWidth * 0.4, signHeight);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(`For ${invoice.companyName}`, pageWidth - margin - 2, signY + 5, { align: 'right' });
  
  doc.text("Authorized Signatory", pageWidth - margin - 2, signY + 30, { align: 'right' });

  doc.save(`${invoice.invoiceNumber}.pdf`);
};