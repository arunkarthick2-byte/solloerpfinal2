// ==========================================
// SOLLO ERP - UTILITY, EXPORT & PDF ENGINE (v5.1 Enterprise)
// ==========================================

const Utils = {
    // ==========================================
    // 1. CORE UTILITIES & STRICT MATH
    // ==========================================
    generateId: () => 'sollo-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now(),

    // ARCHITECTURE FIX: Local Timezone Generator
    // Prevents invoices generated at night from slipping into the previous day (UTC bug)
    getLocalDate: () => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },

    // FIXED: Strict 2-decimal rounding to prevent JavaScript floating point errors in B2B GST compliance
    calculateRowTotal: (qty, rate, gstPercent) => {
        let baseAmount = Math.round(((parseFloat(qty) || 0) * (parseFloat(rate) || 0)) * 100) / 100;
        let gstAmount = Math.round((baseAmount * ((parseFloat(gstPercent) || 0) / 100)) * 100) / 100;
        let finalTotal = Math.round((baseAmount + gstAmount) * 100) / 100;
        return { baseAmount, gstAmount, finalTotal };
    },

    downloadFile: (content, filename, contentType) => {
        const a = document.createElement("a");
        const file = new Blob([content], { type: contentType });
        a.href = URL.createObjectURL(file);
        a.download = filename;
        a.click();
        URL.revokeObjectURL(a.href);
    },

    // ADDED: Missing helper function to format phone numbers for WhatsApp
    formatWhatsAppNumber: (phone) => {
        // FIXED: Forces 'phone' to a String to prevent TypeErrors if IndexedDB returns a numeric type
        let clean = String(phone || '').replace(/\D/g, ''); 
        if (clean.length === 10) clean = '91' + clean; 
        return clean;
    },
    
    shareOverdueReminder: (phone, customerName, balanceAmount, invoiceNo) => {
        if (!phone) return alert("No phone number saved for this customer.");
        const cleanPhone = Utils.formatWhatsAppNumber(phone);
        
        // BUG FIX: Replaced literal Rupee with \u20B9 to fix Android WebView encoding glitch
        const message = `🚨 *Payment Reminder* 🚨\n\nDear ${customerName},\nThis is a gentle reminder that a balance of *\u20B9${parseFloat(balanceAmount).toFixed(2)}* is currently overdue against Invoice *#${invoiceNo}*.\n\nPlease clear the dues at your earliest convenience to avoid any interruptions.\n\nThank you!`;
        const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    },

    // ==========================================
    // 3. DATABASE BACKUP (EXPORT/IMPORT) ENGINE
    // ==========================================
    exportData: async () => {
        try {
            if (typeof exportDatabase !== 'function') return alert("Database export not ready.");
            const data = await exportDatabase();
            const json = JSON.stringify(data, null, 2);
            Utils.downloadFile(json, `SOLLO_Backup_${Utils.getLocalDate()}.json`, 'application/json');
        } catch (e) {
            console.error(e);
            alert("Export failed.");
        }
    },

    importData: async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (typeof importDatabase === 'function') {
                    await importDatabase(data);
                    alert("Database imported successfully! Reloading app...");
                    window.location.reload();
                }
            } catch (err) {
                console.error(err);
                alert("Invalid backup file. Make sure it is a valid SOLLO JSON backup.");
            }
        };
        reader.readAsText(file);
        
        // UX POLISH: Reset the input so the user can select the same file again if needed
        event.target.value = ''; 
    },

    // ==========================================
    // 4. ASYNCHRONOUS PDF EXPORT
    // ==========================================
    processPDFExport: async (elementId, filename) => {
        const element = document.getElementById(elementId);
        if (!element) return;

        const opt = {
            margin: [10, 10, 10, 10], // Top, Left, Bottom, Right
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            // ADDED: Forces the PDF engine to push elements to the next page rather than slicing them in half
            pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.avoid-break'] } 
        };
        try {
            // AWAIT fixes the bug where the DOM cleared before the PDF engine finished rendering
            const pdfWorker = html2pdf().set(opt).from(element);
            
            if (navigator.canShare) {
                // FIXED: Corrected the html2pdf API method to accurately return a Blob for mobile sharing
                const blob = await pdfWorker.output('blob');
                const file = new File([blob], filename, { type: 'application/pdf' });
                if (navigator.canShare({ files: [file] })) {
                    await navigator.share({ title: filename, files: [file] });
                } else {
                    // UX POLISH: Download the blob directly instead of making the PDF engine re-render
                    Utils.downloadFile(blob, filename, 'application/pdf');
                }
            } else {
                await pdfWorker.save();
            }
        } catch (err) {
            console.error("PDF Generation/Share Failed", err);
            alert("Failed to generate or share PDF.");
        } finally {
            // Safely wipe the DOM ONLY after generation is complete
            const printArea = document.getElementById('print-area');
            if (printArea) printArea.innerHTML = ''; 
        }
    },

    // ==========================================
    // 5. PRINT & TEMPLATE ENGINE
    // ==========================================
    
    // BUG FIX: Renamed to generateInvoicePDF and mapped the 'party' object 
    // to properly fetch Customer/Supplier Address & GSTIN.
    generateInvoicePDF: (doc, biz, party, type) => {
        const isSales = type === 'sales';
        // CRITICAL FIX: Ensure party.name actually exists, otherwise fallback to the document name
        const partyName = (party && party.name) ? party.name : (isSales ? doc.customerName : doc.supplierName);

        // Address & GST come from the party Ledger, not the invoice doc payload
        const partyAddress = party ? (party.address || '') : '';
        const partyGst = party ? (party.gst || '') : '';
        
        const isNonGST = doc.invoiceType === 'Non-GST';
        const isReturn = doc.documentType === 'return';
        
        // Document Title Logic
        let title = isSales ? 'TAX INVOICE' : 'PURCHASE RECORD';
        if (isNonGST && !isReturn) title = isSales ? 'BILL OF SUPPLY' : 'PURCHASE RECORD';
        if (isReturn) title = isSales ? 'CREDIT NOTE' : 'DEBIT NOTE';

        // 1. Generate Rows (FIXED: Added fallback to prevent crash if items array is missing)
        let itemsHtml = '';
        (doc.items || []).forEach((item, index) => {
            const rowTotal = Utils.calculateRowTotal(item.qty, item.rate, item.gstPercent).finalTotal;
            itemsHtml += `
                <tr>
                    <td style="padding: 8px; border: 1px solid #ccc; text-align:center;">${index + 1}</td>
                    <td style="padding: 8px; border: 1px solid #ccc; font-weight: 500;">${item.name}</td>
                    ${!isNonGST ? `<td style="padding: 8px; border: 1px solid #ccc; text-align:center;">${item.hsn || '-'}</td>` : ''}
                    <td style="padding: 8px; border: 1px solid #ccc; text-align:center;">${item.qty} ${item.uom}</td>
                    <td style="padding: 8px; border: 1px solid #ccc; text-align:right;">${parseFloat(item.rate).toFixed(2)}</td>
                    ${!isNonGST ? `<td style="padding: 8px; border: 1px solid #ccc; text-align:center;">${item.gstPercent}%</td>` : ''}
                    <td style="padding: 8px; border: 1px solid #ccc; text-align:right; font-weight:bold;">${rowTotal.toFixed(2)}</td>
                </tr>
            `;
        });

        const safeDocNo = doc.invoiceNo || doc.poNo || 'DRAFT';

        // 2. Generate Wrapper HTML
        const html = `
            <div id="pdf-invoice-wrapper" style="padding: 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1c1e; background: #ffffff; width: 100%; box-sizing: border-box;">
                
                <style>
                    #pdf-invoice-wrapper table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; page-break-inside: auto; }
                    #pdf-invoice-wrapper tr { page-break-inside: avoid; page-break-after: auto; break-inside: avoid; }
                    #pdf-invoice-wrapper thead { display: table-header-group; }
                    #pdf-invoice-wrapper tfoot { display: table-footer-group; }
                </style>

                <div style="text-align: center; border-bottom: 2px solid #0061a4; padding-bottom: 15px; margin-bottom: 20px;">
                    ${biz.logo ? `<img src="${biz.logo}" style="max-height: 80px; margin-bottom: 10px;" />` : ''}
                    <h1 style="margin: 0; font-size: 26px; color: #0061a4; text-transform: uppercase;">${biz.name || 'Company Name'}</h1>
                    <p style="margin: 4px 0; font-size: 14px;">${biz.address || ''} | Ph: ${biz.phone || ''}</p>
                    <p style="margin: 4px 0; font-size: 14px; font-weight: bold;">GSTIN: ${biz.gst || 'N/A'}</p>
                </div>
                
                <h2 style="text-align: center; margin: 0 0 20px 0; font-size: 18px; text-decoration: underline;">${title}</h2>
                
                <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                    <div style="width: 48%; border: 1px solid #c3c7cf; padding: 12px; border-radius: 4px;">
                        <p style="margin: 0 0 6px 0; font-size: 12px; color: #73777f;">Billed To:</p>
                        <p style="margin: 0; font-size: 16px; font-weight: bold;">${partyName}</p>
                        ${partyAddress ? `<p style="margin: 4px 0; font-size: 14px; white-space: pre-wrap;">${partyAddress}</p>` : ''}
                        ${!isNonGST && partyGst ? `<p style="margin: 4px 0; font-size: 14px; font-weight: bold;">GSTIN: ${partyGst}</p>` : ''}
                    </div>
                    <div style="width: 48%; border: 1px solid #c3c7cf; padding: 12px; border-radius: 4px;">
                        <table style="width: 100%; font-size: 14px; margin-bottom:0; border: none;">
                            <tr><td style="color: #73777f; padding: 2px; border:none;">Doc No:</td><td style="font-weight: bold; text-align:right; padding: 2px; border:none;">${safeDocNo}</td></tr>
                            <tr><td style="color: #73777f; padding: 2px; border:none;">Date:</td><td style="font-weight: bold; text-align:right; padding: 2px; border:none;">${doc.date}</td></tr>
                            ${doc.orderNo ? `<tr><td style="color: #73777f; padding: 2px; border:none;">Order No:</td><td style="font-weight: bold; text-align:right; padding: 2px; border:none;">${doc.orderNo}</td></tr>` : ''}
                            ${doc.orderDate ? `<tr><td style="color: #73777f; padding: 2px; border:none;">Order Date:</td><td style="font-weight: bold; text-align:right; padding: 2px; border:none;">${doc.orderDate}</td></tr>` : ''}
                            <tr><td style="color: #73777f; padding: 2px; border:none;">Status:</td><td style="font-weight: bold; text-align:right; padding: 2px; border:none;">${doc.status}</td></tr>
                        </table>
                    </div>
                </div>

                <table>
                    <thead>
                        <tr style="background-color: #fdfcff; color: #43474e;">
                            <th style="padding: 10px 8px; border: 1px solid #c3c7cf; border-bottom: 2px solid #0061a4;">#</th>
                            <th style="padding: 10px 8px; border: 1px solid #c3c7cf; border-bottom: 2px solid #0061a4; text-align:left;">Item Description</th>
                            ${!isNonGST ? `<th style="padding: 10px 8px; border: 1px solid #c3c7cf; border-bottom: 2px solid #0061a4;">HSN</th>` : ''}
                            <th style="padding: 10px 8px; border: 1px solid #c3c7cf; border-bottom: 2px solid #0061a4;">Qty</th>
                            <th style="padding: 10px 8px; border: 1px solid #c3c7cf; border-bottom: 2px solid #0061a4; text-align:right;">Rate</th>
                            ${!isNonGST ? `<th style="padding: 10px 8px; border: 1px solid #c3c7cf; border-bottom: 2px solid #0061a4;">GST</th>` : ''}
                            <th style="padding: 10px 8px; border: 1px solid #c3c7cf; border-bottom: 2px solid #0061a4; text-align:right;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>

                <div class="avoid-break" style="display: flex; justify-content: flex-end; page-break-inside: avoid;">
                    <table style="width: 55%;">
                        <tr><td style="padding: 6px; border: 1px solid #c3c7cf;">Subtotal:</td><td style="padding: 6px; border: 1px solid #c3c7cf; text-align:right;">&#8377;${(parseFloat(doc.subtotal) || 0).toFixed(2)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #c3c7cf;">Discount:</td><td style="padding: 6px; border: 1px solid #c3c7cf; text-align:right;">-&#8377;${(parseFloat(doc.discount) || 0).toFixed(2)}</td></tr>
                        ${!isNonGST ? `<tr><td style="padding: 6px; border: 1px solid #c3c7cf;">Total GST:</td><td style="padding: 6px; border: 1px solid #c3c7cf; text-align:right;">&#8377;${(parseFloat(doc.totalGst) || 0).toFixed(2)}</td></tr>` : ''}
                        <tr><td style="padding: 6px; border: 1px solid #c3c7cf;">Freight/Shipping:</td><td style="padding: 6px; border: 1px solid #c3c7cf; text-align:right;">&#8377;${(parseFloat(doc.freightAmount) || 0).toFixed(2)}</td></tr>
                        <tr style="background-color: #fdfcff;"><td style="padding: 8px; border: 2px solid #0061a4; font-weight:bold; font-size: 16px; color: #0061a4;">Grand Total:</td><td style="padding: 8px; border: 2px solid #0061a4; text-align:right; font-size: 16px; font-weight:bold; color: #0061a4;">&#8377;${(parseFloat(doc.grandTotal) || 0).toFixed(2)}</td></tr>
                    </table>
                </div>
                
                <div class="avoid-break" style="margin-top: 40px; border-top: 1px solid #c3c7cf; padding-top: 15px; font-size: 12px; text-align: center; color: #73777f; page-break-inside: avoid;">
                    <p style="margin: 4px 0;"><strong>Bank Details:</strong> ${biz.bankDetails || 'N/A'}</p>
                    <p style="margin: 4px 0;">Subject to local jurisdiction. This is a computer-generated document.</p>
                    <p style="margin: 10px 0 0 0; font-weight:bold; color: #0061a4;">Thank you for your business!</p>
                </div>
            </div>
        `;
        
        // 3. Inject and Trigger
        const printArea = document.getElementById('print-area');
        if (printArea) {
            printArea.innerHTML = html;
            setTimeout(() => {
                // Sanitized safeDocNo to prevent slashes (e.g., "INV/001") from breaking the OS file save
                const safeFilenameDocNo = String(safeDocNo).replace(/[^a-zA-Z0-9_.-]/g, '-');
                Utils.processPDFExport('pdf-invoice-wrapper', `${title.replace(/ /g, '_')}_${safeFilenameDocNo}.pdf`);
            }, 100);
        }
    },

    printReceivablesReport: (reportData, grandTotal) => {
        let html = `
            <div id="pdf-rec-wrapper" style="padding: 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1c1e; background: #ffffff;">
                <style>
                    #pdf-rec-wrapper table { width: 100%; border-collapse: collapse; margin-top: 20px; page-break-inside: auto; }
                    #pdf-rec-wrapper tr { page-break-inside: avoid; page-break-after: auto; break-inside: avoid; }
                    #pdf-rec-wrapper thead { display: table-header-group; }
                </style>
                <h1 style="text-align: center; color: #0061a4; text-transform: uppercase;">Receivables Report</h1>
                <p style="text-align: center; color: #73777f;">Generated on: ${Utils.getLocalDate()}</p>
                <table>
                    <thead>
                        <tr style="background-color: #f3f3f3;">
                            <th style="border: 1px solid #ccc; padding: 10px; text-align: left;">Customer Name</th>
                            <th style="border: 1px solid #ccc; padding: 10px; text-align: left;">Contact</th>
                            <th style="border: 1px solid #ccc; padding: 10px; text-align: right;">Outstanding Balance (&#8377;)</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        reportData.forEach(row => {
            html += `
                <tr>
                    <td style="border: 1px solid #ccc; padding: 10px; font-weight: bold;">${row.name}</td>
                    <td style="border: 1px solid #ccc; padding: 10px;">${row.phone || 'N/A'}</td>
                    <td style="border: 1px solid #ccc; padding: 10px; text-align: right; color: #ba1a1a; font-weight: bold;">${parseFloat(row.balance || 0).toFixed(2)}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
                <div style="text-align: right; margin-top: 20px;">
                    <h2 style="color: #0061a4;">Total Market Receivables: &#8377;${parseFloat(grandTotal || 0).toFixed(2)}</h2>
                </div>
            </div>
        `;
        const printArea = document.getElementById('print-area');
        if (printArea) {
            printArea.innerHTML = html;
            setTimeout(() => {
                Utils.processPDFExport('pdf-rec-wrapper', `Receivables_${Utils.getLocalDate()}.pdf`);
            }, 100);
        }
    },

    downloadStatementPDF: () => {
        const nameEl = document.getElementById('report-party-name');
        const balanceEl = document.getElementById('report-party-balance');
        const timelineEl = document.getElementById('timeline-list');

        // FIXED: Safe null checks to prevent DOM crashing if the view isn't fully loaded
        if (!nameEl || !balanceEl || !timelineEl) {
            return alert("Report data not found. Please generate the statement first.");
        }

        const partyName = nameEl.innerText;
        const balanceText = balanceEl.innerText;
        const timelineHtml = timelineEl.innerHTML;

        if (!timelineHtml || timelineHtml.includes('Loading statement...')) {
            return alert("Statement is still loading or empty.");
        }

        const html = `
            <div id="pdf-statement-wrapper" style="padding: 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1c1e; background: #ffffff;">
                <div style="text-align: center; border-bottom: 2px solid #0061a4; padding-bottom: 15px; margin-bottom: 20px;">
                    <h2 style="margin: 0; color: #0061a4; text-transform: uppercase;">Ledger Statement</h2>
                    <h3 style="margin: 8px 0 4px 0; font-size: 20px;">${partyName}</h3>
                    <p style="margin: 0; font-weight: bold; font-size: 16px; color: #43474e;">${balanceText}</p>
                    <p style="margin: 4px 0 0 0; font-size: 12px; color: #73777f;">Generated on: ${Utils.getLocalDate()}</p>
                </div>
                
                <div style="background: #f4f6fa; padding: 10px; border-radius: 8px;">
                    ${timelineHtml}
                </div>
            </div>
        `;

        const printArea = document.getElementById('print-area');
        if (printArea) {
            printArea.innerHTML = html;
            
            const cards = printArea.querySelectorAll('.m3-card');
            cards.forEach(card => {
                card.style.boxShadow = 'none';
                card.style.border = '1px solid #c3c7cf';
                card.style.backgroundColor = '#ffffff';
            });

            setTimeout(() => {
                Utils.processPDFExport('pdf-statement-wrapper', `Statement_${partyName.replace(/\s+/g, '_')}.pdf`);
            }, 100);
        }
    }
};
