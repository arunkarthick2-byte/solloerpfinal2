// ==========================================
// SOLLO ERP - MAIN APPLICATION CONTROLLER (v5.2 Enterprise)
// ==========================================

const app = {
    state: { currentEditId: null, currentReceiptId: null, currentDocType: 'invoice', firmId: 'firm1' },

    // ==========================================
    // 1. BOOT SEQUENCE & FIRM MANAGEMENT
    // ==========================================
    init: async () => {
        try {
            if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                    navigator.serviceWorker.register('sw.js')
                        .catch(err => console.warn('PWA Registration Failed', err));
                });
            }

            await initDB();
            await app.loadFirms();
            
            await app.loadAllData(); 
            app.setupForms();
            
            UI.renderDashboard();
            UI.applyFilters('sales');
            UI.applyFilters('purchases');
            UI.applyFilters('masters');
            UI.applyFilters('expenses');
            UI.applyFilters('cashbook');
            UI.applyFilters('timeline');
            
            UI.hideSplash();
        } catch (e) { 
            console.error(e);
            alert("Critical Error: Offline storage could not be accessed."); 
            UI.hideSplash();
        }
    },

    loadFirms: async () => {
        let firms = typeof getAllFirms === 'function' ? await getAllFirms() : [];
        
        // Auto-initialize a default firm if the database is completely empty
        if (!firms || firms.length === 0) {
            const defaultFirm = {
                id: 'firm1',
                name: 'Main Company',
                phone: '',
                email: '',
                gst: '',
                address: '',
                state: ''
            };
            await saveRecord('firms', defaultFirm);
            firms = [defaultFirm];
        }
        
        app.state.firmId = firms[0].id;
        
        const firmData = await getRecordById('businessProfile', app.state.firmId);
        if (firmData) {
            document.getElementById('profile-name').value = firmData.name || '';
            document.getElementById('profile-phone').value = firmData.phone || '';
            document.getElementById('profile-email').value = firmData.email || '';
            document.getElementById('profile-gst').value = firmData.gst || '';
            document.getElementById('profile-address').value = firmData.address || '';
            document.getElementById('profile-state').value = firmData.state || '';
            document.getElementById('profile-bank').value = firmData.bankDetails || '';
            document.getElementById('profile-terms').value = firmData.terms || '';
            
            if (firmData.logo) {
                const img = document.getElementById('profile-logo-preview');
                img.src = firmData.logo;
                img.classList.remove('hidden');
            }
            if (firmData.signature) {
                const img = document.getElementById('profile-signature-preview');
                img.src = firmData.signature;
                img.classList.remove('hidden');
            }
        }
    },

    // ==========================================
    // 2. DATA HYDRATION & STATE MANAGEMENT
    // ==========================================
    loadAllData: async () => {
        // Load core data specifically for the active firml
        const stripBloat = (arr) => arr.map(r => { const c = {...r}; delete c.image; delete c.attachment; return c; });
        UI.state.rawData.sales = (await getAllRecords('sales')).filter(r => r.firmId === app.state.firmId);
        UI.state.rawData.purchases = (await getAllRecords('purchases')).filter(r => r.firmId === app.state.firmId);
        UI.state.rawData.items = stripBloat((await getAllRecords('items')).filter(r => r.firmId === app.state.firmId));
        UI.state.rawData.ledgers = (await getAllRecords('ledgers')).filter(r => r.firmId === app.state.firmId);
        UI.state.rawData.expenses = stripBloat((await getAllRecords('expenses')).filter(r => r.firmId === app.state.firmId));
        UI.state.rawData.cashbook = (await getAllRecords('receipts')).filter(r => r.firmId === app.state.firmId);
        UI.state.rawData.timeline = typeof getGlobalTimeline === 'function' ? await getGlobalTimeline(app.state.firmId) : [];
        
        // Load Bank Accounts
        UI.state.rawData.accounts = (await getAllRecords('accounts')).filter(r => r.firmId === app.state.firmId);

        // Dynamic Account Dropdown Hydration
        const accountDropdowns = ['sales-account-id', 'purchase-account-id', 'expense-account-id', 'pay-in-account', 'pay-out-account'];
        let accountOptions = UI.state.rawData.accounts.map(acc => 
            `<option value="${acc.id}">${acc.name} (${acc.type})</option>`
        ).join('');

        // CRITICAL FIX: Always include the default Cash Drawer if a custom one doesn't exist
        if (!UI.state.rawData.accounts.some(acc => acc.id === 'cash')) {
            accountOptions = `<option value="cash">Default Cash Drawer</option>` + accountOptions;
        }

        accountDropdowns.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = accountOptions;
        });
    },

    refreshAll: async () => {
        await app.loadAllData();
        UI.applyFilters('sales');
        UI.applyFilters('purchases');
        UI.applyFilters('masters');
        UI.applyFilters('expenses');
        UI.applyFilters('cashbook');
        UI.applyFilters('timeline');
        UI.renderDashboard();
    },

    // ==========================================
    // 3. LEDGER & RETURNS ENGINE
    // ==========================================
    openPartyLedger: async (partyId, partyType, partyName) => {
        document.getElementById('report-party-name').innerText = partyName;
        const timelineContainer = document.getElementById('timeline-list');
        timelineContainer.innerHTML = '<p class="empty-state">Loading statement...</p>';
        
        // NEW: Bind the edit button to the currently open party
        const editBtn = document.getElementById('btn-edit-ledger');
        if(editBtn) editBtn.onclick = () => { app.openForm('ledger', partyId); };
        
        UI.openActivity('activity-report-viewer');

        try {
            const statement = await getKhataStatement(partyId, partyType);
            
            const balEl = document.getElementById('report-party-balance');
            let balText = '';
            let balColor = 'var(--md-text-muted)';
            const bal = statement.finalBalance;

            if (partyType === 'Customer') {
                if (bal > 0.01) { balText = `Closing Balance: \u20B9${bal.toFixed(2)} (To Receive)`; balColor = 'var(--md-error)'; }
                else if (bal < -0.01) { balText = `Closing Balance: \u20B9${Math.abs(bal).toFixed(2)} (Advance)`; balColor = 'var(--md-success)'; }
                else { balText = `Closing Balance: \u20B90.00`; balColor = 'var(--md-on-surface)'; }
            } else {
                if (bal > 0.01) { balText = `Closing Balance: \u20B9${bal.toFixed(2)} (To Pay)`; balColor = 'var(--md-error)'; }
                else if (bal < -0.01) { balText = `Closing Balance: \u20B9${Math.abs(bal).toFixed(2)} (Advance)`; balColor = 'var(--md-success)'; }
                else { balText = `Closing Balance: \u20B90.00`; balColor = 'var(--md-on-surface)'; }
            }
            
            balEl.innerText = balText;
            balEl.style.color = balColor;

            if (statement.timeline.length === 0) {
                timelineContainer.innerHTML = '<p class="empty-state">No transactions found for this party.</p>';
                return;
            }

            UI.state.rawData.timeline = statement.timeline;
            
            timelineContainer.innerHTML = statement.timeline.map(t => {
                const isPayment = !t.isInvoice && t.id !== 'open-bal';
                const icon = t.id === 'open-bal' ? 'account_balance' : (isPayment ? 'payments' : 'receipt_long');
                const iconBg = t.id === 'open-bal' ? '#e3f2fd' : (isPayment ? '#e8f5e9' : '#fff0f2');
                const iconColor = t.id === 'open-bal' ? '#0061a4' : (isPayment ? '#2e7d32' : '#ba1a1a');
                const amtColor = t.isInvoice ? 'var(--md-error)' : 'var(--md-success)';

                return `
                <div class="m3-card" style="display:flex; align-items:center; gap: 12px; padding: 12px; margin-bottom: 8px;">
                    <div class="icon-circle" style="background: ${iconBg}; color: ${iconColor}; width: 40px; height: 40px; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                        <span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span>
                    </div>
                    <div style="flex: 1;">
                        <strong class="large-text">${t.desc}</strong><br>
                        <small style="color: var(--md-text-muted);">${t.date}</small>
                    </div>
                    <div style="text-align:right;">
                        <strong style="font-size: 14px; color: ${amtColor};">${t.isInvoice ? '+' : '-'}\u20B9${(t.amount || 0).toFixed(2)}</strong><br>
                        <small style="color: var(--md-text-muted);">Bal: \u20B9${(t.runningBalance || 0).toFixed(2)}</small>
                    </div>
                </div>`;
            }).join('');

            const chips = document.querySelectorAll('#activity-report-viewer .filter-chips .chip');
            if(chips.length > 0) {
                chips.forEach(c => c.classList.remove('active'));
                chips[0].classList.add('active'); 
            }
            UI.state.activeFilters['timeline'] = 'All';

        } catch (error) {
            console.error("Error loading ledger:", error);
            timelineContainer.innerHTML = '<p class="empty-state" style="color:var(--md-error);">Failed to load statement.</p>';
        }
    },
        openAccountLedger: async (accountId) => {
        // Fetch Account Details
        let account = { name: 'Cash Drawer', openingBalance: 0 };
        if (accountId !== 'cash') {
            account = await getRecordById('accounts', accountId) || account;
        }

        document.getElementById('report-party-name').innerText = account.name;
        const timelineContainer = document.getElementById('timeline-list');
        timelineContainer.innerHTML = '<p class="empty-state">Loading statement...</p>';
        
        // Bind the Edit Button in the top right corner
        const editBtn = document.getElementById('btn-edit-ledger');
        if(editBtn) {
            if(accountId === 'cash') {
                editBtn.onclick = () => alert('The Default Cash Drawer is a system account and cannot be modified directly.');
            } else {
                editBtn.onclick = () => { app.openForm('account', accountId); };
            }
        }
        
        UI.openActivity('activity-report-viewer');

        try {
            let openingBalance = parseFloat(account.openingBalance) || 0;
            let timeline = [];

            if (openingBalance !== 0) {
                timeline.push({
                    id: 'open-bal',
                    date: 'Opening',
                    desc: 'Opening Balance',
                    amount: Math.abs(openingBalance),
                    impact: openingBalance,
                    isInvoice: false
                });
            }

            const receipts = await getAllRecords('receipts');
            const firmId = app.state.firmId;
            
            // Filter out only the transactions for this specific Bank/Cash account
            const accountReceipts = receipts.filter(r => {
                if (r.firmId !== firmId) return false;
                if (accountId === 'cash') return r.accountId === 'cash' || !r.accountId;
                return r.accountId === accountId;
            });

            accountReceipts.forEach(r => {
                const isMoneyIn = r.type === 'in';
                const impact = isMoneyIn ? parseFloat(r.amount) : -parseFloat(r.amount);
                timeline.push({
                    id: r.id,
                    date: r.date,
                    desc: r.desc || (isMoneyIn ? 'Money In' : 'Money Out'),
                    partyName: r.ledgerName || '',
                    amount: parseFloat(r.amount),
                    impact: impact,
                    isInvoice: false
                });
            });

            // Sort chronologically
            timeline.sort((a, b) => {
                if (a.id === 'open-bal') return -1;
                if (b.id === 'open-bal') return 1;
                return new Date(a.date) - new Date(b.date);
            });

            // Calculate Running Balance
            let runningBalance = 0;
            timeline.forEach(t => {
                runningBalance += t.impact;
                t.runningBalance = runningBalance;
            });

            const balEl = document.getElementById('report-party-balance');
            balEl.innerText = `Available Balance: \u20B9${runningBalance.toFixed(2)}`;
            balEl.style.color = runningBalance >= 0 ? 'var(--md-success)' : 'var(--md-error)';

            if (timeline.length === 0) {
                timelineContainer.innerHTML = '<p class="empty-state">No transactions found for this account.</p>';
                return;
            }

            UI.state.rawData.timeline = timeline; // Hooks into your existing PDF generator!
            
            // Render the timeline
            timelineContainer.innerHTML = timeline.map(t => {
                const isPaymentOut = t.impact < 0;
                const icon = t.id === 'open-bal' ? 'account_balance' : (isPaymentOut ? 'arrow_upward' : 'arrow_downward');
                const iconBg = t.id === 'open-bal' ? '#e3f2fd' : (isPaymentOut ? '#fff0f2' : '#e8f5e9');
                const iconColor = t.id === 'open-bal' ? '#0061a4' : (isPaymentOut ? '#ba1a1a' : '#2e7d32');
                const amtColor = isPaymentOut ? 'var(--md-error)' : 'var(--md-success)';
                const sign = isPaymentOut ? '-' : '+';

                return `
                <div class="m3-card" style="display:flex; align-items:center; gap: 12px; padding: 12px; margin-bottom: 8px;">
                    <div class="icon-circle" style="background: ${iconBg}; color: ${iconColor}; width: 40px; height: 40px; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                        <span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span>
                    </div>
                    <div style="flex: 1;">
                        <strong class="large-text">${t.desc}</strong><br>
                        <small style="color: var(--md-text-muted);">${t.date} ${t.partyName ? '| ' + t.partyName : ''}</small>
                    </div>
                    <div style="text-align:right;">
                        <strong style="font-size: 14px; color: ${amtColor};">${sign}\u20B9${Math.abs(t.amount || 0).toFixed(2)}</strong><br>
                        <small style="color: var(--md-text-muted);">Bal: \u20B9${(t.runningBalance || 0).toFixed(2)}</small>
                    </div>
                </div>`;
            }).join('');

            // Reset filters
            const chips = document.querySelectorAll('#activity-report-viewer .filter-chips .chip');
            if(chips.length > 0) {
                chips.forEach(c => c.classList.remove('active'));
                chips[0].classList.add('active'); 
            }
            UI.state.activeFilters['timeline'] = 'All';

        } catch (error) {
            console.error("Error loading account ledger:", error);
            timelineContainer.innerHTML = '<p class="empty-state" style="color:var(--md-error);">Failed to load statement.</p>';
        }
    },


    loadOriginalDocuments: (partyId, type) => {
        if (app.state.currentDocType !== 'return') return;

        const storeName = type === 'sales' ? 'sales' : 'purchases';
        const rawData = storeName === 'sales' ? UI.state.rawData.sales : UI.state.rawData.purchases;
        const partyKey = type === 'sales' ? 'customerId' : 'supplierId';

        const validInvoices = rawData.filter(doc => 
            doc[partyKey] === partyId && 
            doc.documentType !== 'return' && 
            doc.status !== 'Open'
        );

        const selectEl = document.getElementById(`${type}-original-ref`);
        if (selectEl) {
            const options = validInvoices.map(doc => 
                `<option value="${doc.id}">${doc.invoiceNo || doc.poNo} (${doc.date}) - \u20B9${doc.grandTotal}</option>`
            ).join('');
            selectEl.innerHTML = options ? `<option value="">Select Original Document...</option>` + options : `<option value="">No valid invoices found.</option>`;
        }
    },

    loadReturnItems: async (originalDocId, type) => {
        if (!originalDocId) return;
        
        const storeName = type === 'sales' ? 'sales' : 'purchases';
        const originalDoc = await getRecordById(storeName, originalDocId);
        if (!originalDoc) return;

        const allDocs = storeName === 'sales' ? UI.state.rawData.sales : UI.state.rawData.purchases;
        const previousReturns = allDocs.filter(d => d.documentType === 'return' && d.orderNo === originalDoc.invoiceNo);
        
        const returnedQtyMap = {};
        previousReturns.forEach(ret => {
            ret.items.forEach(item => {
                returnedQtyMap[item.itemId] = (returnedQtyMap[item.itemId] || 0) + parseFloat(item.qty);
            });
        });

        const tbody = document.getElementById(`${type}-items-body`);
        tbody.innerHTML = ''; 

        originalDoc.items.forEach(item => {
            const previouslyReturned = returnedQtyMap[item.itemId] || 0;
            const maxAllowable = parseFloat(item.qty) - previouslyReturned;

            if (maxAllowable > 0) {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>
                        <div style="font-weight:500;">${item.name}</div>
                        <small style="color:var(--md-text-muted);">Max Return: ${maxAllowable}</small>
                        <input type="hidden" class="row-item-id" value="${item.itemId}">
                        <input type="hidden" class="row-item-name" value="${item.name}">
                        <input type="hidden" class="row-item-buyprice" value="${item.buyPrice || 0}">
                    </td>
                    <td><input type="text" class="row-hsn" value="${item.hsn || ''}" readonly style="width:60px; text-align:center; padding:4px;"></td>
                    <td><input type="number" class="row-qty" value="0" min="0" max="${maxAllowable}" step="any" oninput="UI.calc${type.charAt(0).toUpperCase() + type.slice(1)}Totals()" style="width:60px; padding:4px; border-color:var(--md-error);"></td>
                    <td><input type="text" class="row-uom" value="${item.uom || ''}" readonly style="width:50px; padding:4px;"></td>
                    <td><input type="number" class="row-rate" value="${item.rate}" step="any" readonly style="width:80px; padding:4px; background:var(--md-surface-variant);"></td>
                    <td><input type="number" class="row-gst" value="${item.gstPercent || 0}" readonly style="width:50px; padding:4px;"></td>
                    <td class="row-total" style="font-weight:bold; text-align:right;">0.00</td>
                    <td style="text-align:center;"><span class="material-symbols-outlined tap-target" style="color:var(--md-error);" onclick="this.closest('tr').remove(); UI.calc${type.charAt(0).toUpperCase() + type.slice(1)}Totals()">cancel</span></td>
                `;
                tbody.appendChild(tr);
            }
        });
        
        const orderNoEl = document.getElementById(`${type}-order-no`);
        if (orderNoEl) orderNoEl.value = originalDoc.invoiceNo;
        
        type === 'sales' ? UI.calcSalesTotals() : UI.calcPurchaseTotals();
    },
            loadPendingInvoices: async (partyId, type) => {
        const isMoneyIn = type === 'in';
        const storeName = isMoneyIn ? 'sales' : 'purchases';
        const partyKey = isMoneyIn ? 'customerId' : 'supplierId';
        const selectId = isMoneyIn ? 'pay-in-invoice-ref' : 'pay-out-invoice-ref';
        
        const selectEl = document.getElementById(selectId);
        if (!selectEl) return;
        
        if (!partyId) {
            selectEl.innerHTML = '<option value="">On Account / Advance</option>';
            return;
        }

        const allDocs = await getAllRecords(storeName);
        const activeFirmId = app.state ? app.state.firmId : 'firm1';
        
        // Calculate true balance to only show genuinely unpaid invoices
        const receipts = await getAllRecords('receipts');
        const paymentMap = {};
        receipts.forEach(c => {
            // Added c.ledgerId === partyId check to isolate payments to this specific party
            if (c.firmId === activeFirmId && c.invoiceRef && c.ledgerId === partyId) {
                let amt = parseFloat(c.amount) || 0;
                if (storeName === 'sales') amt = c.type === 'in' ? amt : -amt;
                if (storeName === 'purchases') amt = c.type === 'out' ? amt : -amt;
                paymentMap[c.invoiceRef] = (paymentMap[c.invoiceRef] || 0) + amt;
            }
        });

        const pendingDocs = allDocs.filter(doc => {
            if (doc.firmId !== activeFirmId || doc[partyKey] !== partyId) return false;
            if (doc.status === 'Open' || doc.documentType === 'return') return false;
            
            const docNo = isMoneyIn ? doc.invoiceNo : (doc.poNo || doc.invoiceNo);
            const paid = paymentMap.hasOwnProperty(docNo) ? paymentMap[docNo] : (parseFloat(doc.amountPaid) || 0);
            const balance = (parseFloat(doc.grandTotal) || 0) - paid;
            
            return balance > 0.01; 
        });

        if (pendingDocs.length === 0) {
            selectEl.innerHTML = '<option value="">No pending invoices (On Account)</option>';
        } else {
            const options = pendingDocs.map(doc => {
                const docNo = isMoneyIn ? doc.invoiceNo : (doc.poNo || doc.invoiceNo);
                const paid = paymentMap.hasOwnProperty(docNo) ? paymentMap[docNo] : (parseFloat(doc.amountPaid) || 0);
                const balance = (parseFloat(doc.grandTotal) || 0) - paid;
                return `<option value="${docNo}" data-bal="${balance.toFixed(2)}">${docNo} (Due: \u20B9${balance.toFixed(2)})</option>`;
            }).join('');
            selectEl.innerHTML = '<option value="">On Account / Advance</option>' + options;
        }
    },

    // ==========================================
    // 4. FORM INITIALIZATION & ROUTING
    // ==========================================
    openForm: async (type, id = null, docType = 'invoice') => {
        UI.closeAllBottomSheets();
        app.state.currentEditId = id;
        app.state.currentDocType = docType;
        
        const form = document.getElementById(`form-${type}`);
        if(form) {
            form.reset();
            // Wipe ghost images from previous sessions
            form.querySelectorAll('img').forEach(img => {
                img.src = '';
                img.classList.add('hidden');
            });
        }
        
        // Hide delete buttons for new records
        UI.toggleDeleteButton(type, !!id);

        if (type === 'sales' || type === 'purchase') {
            document.getElementById(`${type}-items-body`).innerHTML = '';
            document.getElementById(`${type}-subtotal`).innerText = '\u20B90.00';
            document.getElementById(`${type}-gst-total`).innerText = '\u20B90.00';
            document.getElementById(`${type}-grand-total`).innerText = '\u20B90.00';
            document.getElementById(`${type}-${type === 'sales' ? 'customer' : 'supplier'}-display`).innerText = `Select ${type === 'sales' ? 'Customer' : 'Supplier'}...`;
            document.getElementById(`${type}-${type === 'sales' ? 'customer' : 'supplier'}-display`).style.color = 'var(--md-text-muted)';
            
            const titleEl = document.getElementById(`form-title-${type}`);
            const btnEl = document.getElementById(`btn-save-${type}`);
            const headerEl = document.getElementById(`activity-${type}-form`).querySelector('.activity-header');

            if (docType === 'return') {
                if (titleEl) titleEl.innerText = id ? `Edit ${type === 'sales' ? 'Credit Note' : 'Debit Note'}` : `New ${type === 'sales' ? 'Credit Note' : 'Debit Note'}`;
                if (btnEl) btnEl.innerText = `Save ${type === 'sales' ? 'Credit Note' : 'Debit Note'}`;
                if (headerEl) headerEl.style.backgroundColor = type === 'sales' ? '#fff0f2' : '#e8f5e9';
                
                const refGroup = document.getElementById(`${type}-return-ref-group`);
                if (refGroup) refGroup.classList.remove('hidden');
            } else {
                if (titleEl) titleEl.innerText = id ? `Edit ${type === 'sales' ? 'Sales Invoice' : 'Purchase Bill'}` : `New ${type === 'sales' ? 'Sales Invoice' : 'Purchase Bill'}`;
                if (btnEl) btnEl.innerText = `Save ${type === 'sales' ? 'Invoice' : 'Purchase'}`;
                if (headerEl) headerEl.style.backgroundColor = 'var(--md-surface)';
                
                const refGroup = document.getElementById(`${type}-return-ref-group`);
                if (refGroup) refGroup.classList.add('hidden');
            }
            
            UI.toggleDates(type);
        }

        if (id) {
            await app.populateEditForm(type, id);
        } else {
            const dateInput = document.getElementById(`${type}-date`);
            if(dateInput && typeof Utils !== 'undefined' && Utils.getLocalDate) dateInput.value = Utils.getLocalDate();
            
            // Injecting the Editable Auto-Numbering Engine
            if (type === 'sales' && typeof getNextDocumentNumber === 'function') {
                const prefix = docType === 'return' ? 'CN' : 'INV';
                document.getElementById('sales-invoice-no').value = await getNextDocumentNumber('sales', prefix);
            } else if (type === 'purchase' && typeof getNextDocumentNumber === 'function') {
                const prefix = docType === 'return' ? 'DN' : 'PO';
                document.getElementById('purchase-po-no').value = await getNextDocumentNumber('purchases', prefix);
            }
        }
        
        UI.openActivity(`activity-${type}-form`);
    },

    // ==========================================
    // 5. EDIT MODE HYDRATION
    // ==========================================
    populateEditForm: async (type, id) => {
        // FIXED: Added 'account': 'accounts' to ensure bank records can be retrieved for editing
        const storeMap = { 'product': 'items', 'ledger': 'ledgers', 'expense': 'expenses', 'sales': 'sales', 'purchase': 'purchases', 'account': 'accounts' };
        const record = await getRecordById(storeMap[type], id);
        if (!record) return;

        if (type === 'sales' || type === 'purchase') {
            document.getElementById(`${type}-date`).value = record.date || '';
            document.getElementById(`${type}-order-date`).value = record.orderDate || '';
            document.getElementById(`${type}-shipped-date`).value = record.shippedDate || '';
            document.getElementById(`${type}-completed-date`).value = record.completedDate || '';
            
            document.getElementById(`${type}-order-no`).value = record.orderNo || '';
            document.getElementById(`${type}-order-status`).value = record.status || 'Completed';
            document.getElementById(`${type}-freight`).value = record.freightAmount || 0;
            document.getElementById(`${type}-discount`).value = record.discount || 0;
            
            const discTypeEl = document.getElementById(`${type}-discount-type`);
            if (discTypeEl) discTypeEl.value = record.discountType || '\u20B9';
            
            const invTypeEl = document.getElementById(`${type}-invoice-type`);
            if (invTypeEl) invTypeEl.value = record.invoiceType || 'B2B';

            const partyKey = type === 'sales' ? 'customer' : 'supplier';
            const partyIdKey = type === 'sales' ? 'customerId' : 'supplierId';
            const partyNameKey = type === 'sales' ? 'customerName' : 'supplierName';
            
            document.getElementById(`${type}-${partyKey}-id`).value = record[partyIdKey] || '';
            document.getElementById(`${type}-${partyKey}-display`).innerText = record[partyNameKey] || `Select ${type === 'sales' ? 'Customer' : 'Supplier'}...`;
            document.getElementById(`${type}-${partyKey}-display`).style.color = 'var(--md-on-surface)';

            if (type === 'sales') {
                document.getElementById('sales-invoice-no').value = record.invoiceNo || '';
                document.getElementById('sales-payment-mode').value = record.paymentMode || 'Cash';
                document.getElementById('sales-amount-paid').value = record.amountPaid || 0;
                const accEl = document.getElementById('sales-account-id');
                if (accEl) accEl.value = record.accountId || 'cash';
            } else {
                document.getElementById('purchase-po-no').value = record.invoiceNo || record.poNo || '';
                document.getElementById('purchase-payment-mode').value = record.paymentMode || 'Cash';
                document.getElementById('purchase-amount-paid').value = record.amountPaid || 0;
                const accEl = document.getElementById('purchase-account-id');
                if (accEl) accEl.value = record.accountId || 'cash';
            }

            const tbody = document.getElementById(`${type}-items-body`);
            tbody.innerHTML = '';

            // --- FETCH RETURN MAX ALLOWABLE LOGIC ---
            let returnedQtyMap = {};
            let originalDoc = null;
            if (record.documentType === 'return' && record.orderNo) {
                const allDocs = storeMap[type] === 'sales' ? UI.state.rawData.sales : UI.state.rawData.purchases;
                originalDoc = allDocs.find(d => (d.invoiceNo === record.orderNo || d.poNo === record.orderNo) && d.documentType !== 'return');
                const previousReturns = allDocs.filter(d => d.documentType === 'return' && d.orderNo === record.orderNo && d.id !== record.id);
                previousReturns.forEach(ret => ret.items.forEach(i => returnedQtyMap[i.itemId] = (returnedQtyMap[i.itemId] || 0) + parseFloat(i.qty)));
            }
            (record.items || []).forEach(item => {
                let maxHtml = 'min="0.01" step="any"';
                let maxLabel = '';
                
                if (record.documentType === 'return' && originalDoc) {
                    const origItem = originalDoc.items.find(i => i.itemId === item.itemId);
                    if (origItem) {
                        const maxAllowable = parseFloat(origItem.qty) - (returnedQtyMap[item.itemId] || 0);
                        maxHtml = `min="0" max="${maxAllowable}" step="any"`;
                        maxLabel = `<br><small style="color:var(--md-text-muted);">Max Return: ${maxAllowable}</small>`;
                    }
                }

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>
                        <div style="font-weight:500;">${item.name}</div>
                        ${type === 'sales' && record.documentType !== 'return' ? `<small class="live-margin" style="font-size:10px;"></small>` : ''}
                        ${maxLabel}
                        <input type="hidden" class="row-item-id" value="${item.itemId}">
                        <input type="hidden" class="row-item-name" value="${item.name}">
                        <input type="hidden" class="row-item-buyprice" value="${item.buyPrice || 0}">
                    </td>
                    <td><input type="text" class="row-hsn" value="${item.hsn || ''}" readonly style="width:60px; text-align:center; padding:4px;"></td>
                    <td><input type="number" class="row-qty" value="${item.qty}" ${maxHtml} oninput="UI.calc${type.charAt(0).toUpperCase() + type.slice(1)}Totals()" style="width:60px; padding:4px; ${record.documentType === 'return' ? 'border-color:var(--md-error);' : ''}"></td>
                    <td><input type="text" class="row-uom" value="${item.uom || ''}" readonly style="width:50px; padding:4px;"></td>
                    <td><input type="number" class="row-rate" value="${item.rate}" step="any" ${record.documentType === 'return' ? 'readonly' : ''} oninput="UI.calc${type.charAt(0).toUpperCase() + type.slice(1)}Totals()" style="width:80px; padding:4px; ${record.documentType === 'return' ? 'background:var(--md-surface-variant);' : ''}"></td>
                    <td><input type="number" class="row-gst" value="${item.gstPercent || 0}" readonly style="width:50px; padding:4px;"></td>
                    <td class="row-total" style="font-weight:bold; text-align:right;">0.00</td>
                    <td style="text-align:center;"><span class="material-symbols-outlined tap-target" style="color:var(--md-error);" onclick="this.closest('tr').remove(); UI.calc${type.charAt(0).toUpperCase() + type.slice(1)}Totals()">cancel</span></td>
                `;
                tbody.appendChild(tr);
            });
            if (record.documentType === 'return') {
                const refEl = document.getElementById(`${type}-original-ref`);
                if (refEl) {
                    refEl.innerHTML = `<option value="">${record.orderNo || 'Linked Reference'}</option>`;
                    refEl.disabled = true; 
                }
            }

            type === 'sales' ? UI.calcSalesTotals() : UI.calcPurchaseTotals();
            UI.toggleDates(type);

        } else {
            const form = document.getElementById(`form-${type}`);
            if(!form) return;
            const elements = form.elements;
            for (let i = 0; i < elements.length; i++) {
                const el = elements[i];
                if (el.name && record[el.name] !== undefined) {
                    if (el.type === 'checkbox') el.checked = record[el.name];
                    else el.value = record[el.name];
                }
            }
            
            // Recover images so they aren't erased on save
            if (type === 'product' && record.image) {
                const img = document.getElementById('product-image-preview');
                if (img) { img.src = record.image; img.classList.remove('hidden'); }
            }
            if (type === 'expense' && record.attachment) {
                const img = document.getElementById('expense-attachment-preview');
                if (img) { img.src = record.attachment; img.classList.remove('hidden'); }
            }
        }
    },

    // ==========================================
    // 6. MASTER FORM SUBMISSIONS & EVENT LISTENERS
    // ==========================================
    setupForms: () => {
        // ------------------ SALES & PURCHASE SUBMISSIONS ------------------
        ['sales', 'purchase'].forEach(type => {
            const form = document.getElementById(`form-${type}`);
            if (form) {
                form.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    
                    // NEW: Lock the submit button to prevent duplicate entries
                    const submitBtn = document.getElementById(`btn-save-${type}`);
                    // FIXED: Capture the dynamic text (e.g., "Save Credit Note") before overriding it
                    const originalText = submitBtn ? submitBtn.innerText : `Save ${type === 'sales' ? 'Invoice' : 'Purchase'}`;
                    
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerText = "Saving...";
                        submitBtn.style.opacity = "0.7";
                    }

                    try {
                        const partyKey = type === 'sales' ? 'customer' : 'supplier';
                    const partyId = document.getElementById(`${type}-${partyKey}-id`).value;
                    if (!partyId) return alert(`Please select a ${partyKey}.`);

                    const items = [];
                    const rows = document.querySelectorAll(`#${type}-items-body tr`);
                    if (rows.length === 0) return alert("Please add at least one item.");

                    rows.forEach(tr => {
                        items.push({
                            itemId: tr.querySelector('.row-item-id').value,
                            name: tr.querySelector('.row-item-name').value,
                            hsn: tr.querySelector('.row-hsn').value,
                            qty: parseFloat(tr.querySelector('.row-qty').value) || 0,
                            uom: tr.querySelector('.row-uom').value,
                            rate: parseFloat(tr.querySelector('.row-rate').value) || 0,
                            gstPercent: parseFloat(tr.querySelector('.row-gst').value) || 0,
                            buyPrice: parseFloat(tr.querySelector('.row-item-buyprice').value) || 0
                        });
                    });

                    const isReturn = app.state.currentDocType === 'return';
                    const discTypeEl = document.getElementById(`${type}-discount-type`);
                    const accEl = document.getElementById(`${type}-account-id`);

                    // Negative Inventory Warning (With Edit Recovery Math & Purchase Returns)
                    const isReducingStock = (type === 'sales' && !isReturn) || (type === 'purchase' && isReturn);
                    if (isReducingStock) {
                        const allItems = await getAllRecords('items');
                        let existingInvoice = null;
                        if (app.state.currentEditId) {
                            existingInvoice = await getRecordById(type === 'sales' ? 'sales' : 'purchases', app.state.currentEditId);
                        }
                        
                        for (const row of items) {
                            const dbItem = allItems.find(i => i.id === row.itemId);
                            if (dbItem) {
                                let effectiveStock = parseFloat(dbItem.stock) || 0;
                                // If editing an already-completed invoice, temporarily add the old qty back to the pool
                                if (existingInvoice && existingInvoice.status !== 'Open') {
                                    const oldItem = existingInvoice.items.find(i => i.itemId === row.itemId);
                                    if (oldItem) effectiveStock += (parseFloat(oldItem.qty) || 0);
                                }
                                
                                if (effectiveStock < parseFloat(row.qty)) {
                                    if (!confirm(`Warning: You are trying to deduct ${row.qty} of "${row.name}", but your effective stock is only ${effectiveStock}. This will cause negative inventory. Continue anyway?`)) {
                                        return; 
                                    }
                                }
                            }
                        }
                    }

                    const data = {
                        id: app.state.currentEditId || Utils.generateId(),
                        firmId: app.state.firmId,
                        documentType: app.state.currentDocType,
                        date: document.getElementById(`${type}-date`).value,
                        orderDate: document.getElementById(`${type}-order-date`).value,
                        shippedDate: document.getElementById(`${type}-shipped-date`).value,
                        completedDate: document.getElementById(`${type}-completed-date`).value,
                        
                        [type === 'sales' ? 'customerId' : 'supplierId']: partyId,
                        [type === 'sales' ? 'customerName' : 'supplierName']: document.getElementById(`${type}-${partyKey}-display`).innerText,
                        
                        invoiceNo: type === 'sales' ? document.getElementById('sales-invoice-no').value : (document.getElementById('purchase-po-no').value), 
                        poNo: type === 'purchase' ? document.getElementById('purchase-po-no').value : '',
                        orderNo: document.getElementById(`${type}-order-no`).value,
                        status: document.getElementById(`${type}-order-status`).value,
                        freightAmount: parseFloat(document.getElementById(`${type}-freight`).value) || 0,
                        invoiceType: document.getElementById(`${type}-invoice-type`) ? document.getElementById(`${type}-invoice-type`).value : 'B2B',
                        
                        items: items,
                        
                        subtotal: parseFloat(document.getElementById(`${type}-subtotal`).innerText.replace(/[^\d.-]/g, '')) || 0,
                        discount: parseFloat(document.getElementById(`${type}-discount`).value) || 0,
                        discountType: discTypeEl ? discTypeEl.value : '\u20B9',
                        totalGst: parseFloat(document.getElementById(`${type}-gst-total`).innerText.replace(/[^\d.-]/g, '')) || 0,
                        grandTotal: parseFloat(document.getElementById(`${type}-grand-total`).innerText.replace(/[^\d.-]/g, '')) || 0,
                        
                        amountPaid: parseFloat(document.getElementById(`${type}-amount-paid`).value) || 0,
                        paymentMode: document.getElementById(`${type}-payment-mode`).value,
                        accountId: accEl ? accEl.value : 'cash'
                    };

                        const storeName = type === 'sales' ? 'sales' : 'purchases';
                        await saveInvoiceTransaction(storeName, data, isReturn);
                        
                        alert(`${type === 'sales' ? 'Sales Invoice' : 'Purchase Bill'} ${app.state.currentEditId ? 'Updated' : 'Saved'}!`);
                        UI.closeActivity(`activity-${type}-form`);
                        app.refreshAll();
                    } catch (error) {
                        console.error("Save failed:", error);
                        alert("An error occurred while saving. Please try again.");
                    } finally {
                        // NEW: Always unlock the button, even if the save fails
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.innerText = `Save ${type === 'sales' ? 'Invoice' : 'Purchase'}`;
                            submitBtn.style.opacity = "1";
                        }
                    }
                });
            }
        });

        // ------------------ GENERAL CRUD FORMS ------------------
        ['product', 'ledger', 'expense', 'account'].forEach(type => {
            const form = document.getElementById(`form-${type}`);
            if (!form) return;

            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const submitBtn = form.querySelector('button[type="submit"]');
                const originalText = submitBtn ? submitBtn.innerText : 'Save';
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerText = "Saving...";
                    submitBtn.style.opacity = "0.7";
                }

                try {
                    const formData = new FormData(form);
                    const data = { id: app.state.currentEditId || Utils.generateId(), firmId: app.state.firmId };
                formData.forEach((value, key) => { data[key] = value; });

                let storeName = `${type}s`;
                
                if (type === 'product') {
                    storeName = 'items';
                    data.sellPrice = parseFloat(data.sellPrice) || 0;
                    data.buyPrice = parseFloat(data.buyPrice) || 0;
                    data.stock = parseFloat(data.stock) || 0;
                    data.minStock = parseFloat(data.minStock) || 0;
                    data.gst = parseFloat(data.gst) || 0;
                    const img = document.getElementById('product-image-preview');
                    if (img && !img.classList.contains('hidden')) data.image = img.src;
                } 
                else if (type === 'ledger') {
                    data.openingBalance = parseFloat(data.openingBalance) || 0;
                } 
                else if (type === 'expense') {
                    data.amount = parseFloat(data.amount) || 0;
                    const accEl = document.getElementById('expense-account-id');
                    data.accountId = accEl ? accEl.value : 'cash';
                    const img = document.getElementById('expense-attachment-preview');
                    if (img && !img.classList.contains('hidden')) data.attachment = img.src;
                }
                else if (type === 'account') {
                    storeName = 'accounts';
                    data.openingBalance = parseFloat(data.openingBalance) || 0;
                }

                await saveRecord(storeName, data);

                // Automatically log Expenses as "Money Out" in the Cashbook
                if (type === 'expense') {
                    const expenseReceipt = {
                        id: 'exp-rec-' + data.id,
                        firmId: app.state.firmId,
                        date: data.date,
                        ledgerId: 'internal-expense',
                        ledgerName: 'Internal Expense',
                        type: 'out',
                        amount: data.amount,
                        mode: 'Expense',
                        accountId: data.accountId,
                        ref: '',
                        desc: `Expense: ${data.category}`,
                        isAutoGenerated: true,
                        invoiceRef: data.id 
                    };
                    await saveRecord('receipts', expenseReceipt);
                }
                
                UI.closeActivity(`activity-${type}-form`);
                app.refreshAll();
                
                } catch (error) {
                    console.error("Save failed:", error);
                    alert("An error occurred while saving. Please try again.");
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerText = originalText;
                        submitBtn.style.opacity = "1";
                    }
                }
            });
        });

        // ------------------ STOCK ADJUSTMENT SUBMISSION ------------------
                const adjForm = document.getElementById('form-stock-adjustment');
        if (adjForm) {
            adjForm.addEventListener('submit', async (e) => {
                e.preventDefault();

                // FIXED: Button locking implemented to prevent duplicate stock adjustments
                const submitBtn = adjForm.querySelector('button[type="submit"]');
                const originalText = submitBtn ? submitBtn.innerText : 'Save Adjustment';
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerText = "Saving...";
                    submitBtn.style.opacity = "0.7";
                }

                try {
                    const itemId = document.getElementById('adj-product-id').value;
                    if (!itemId) throw new Error("Please select a product.");
                    
                    const type = document.getElementById('adj-type').value;
                    const qty = parseFloat(document.getElementById('adj-qty').value) || 0;
                    
                    const item = await getRecordById('items', itemId);
                    if (!item) throw new Error("Product not found in database.");
                    
                    const currentStock = parseFloat(item.stock) || 0;
                    
                    if (type === 'reduce') {
                        if (currentStock - qty < 0) {
                            if (!confirm(`Warning: This adjustment will drop your stock below zero (Current: ${currentStock}). Continue anyway?`)) {
                                return; 
                            }
                        }
                    }
                    
                    const adjData = {
                        id: Utils.generateId(),
                        firmId: app.state.firmId,
                        itemId: itemId,
                        type: type,
                        qty: qty,
                        date: document.getElementById('adj-date').value,
                        notes: document.getElementById('adj-notes').value
                    };
                    
                    item.stock += type === 'add' ? qty : -qty;
                    
                    await saveRecord('adjustments', adjData);
                    await saveRecord('items', item);
                    
                    alert("Stock adjusted successfully!");
                    UI.closeBottomSheet('sheet-stock-adjustment');
                    app.refreshAll();
                } catch (error) {
                    alert(error.message || "An error occurred while saving.");
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerText = originalText;
                        submitBtn.style.opacity = "1";
                    }
                }
            });
        }

        // ------------------ BUSINESS PROFILE SUBMISSION ------------------
        const profileForm = document.getElementById('form-business-profile');
        if (profileForm) {
            profileForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const data = {
                    firmId: app.state.firmId,
                    name: document.getElementById('profile-name').value,
                    phone: document.getElementById('profile-phone').value,
                    email: document.getElementById('profile-email').value,
                    gst: document.getElementById('profile-gst').value,
                    address: document.getElementById('profile-address').value,
                    state: document.getElementById('profile-state').value,
                    bankDetails: document.getElementById('profile-bank').value,
                    terms: document.getElementById('profile-terms').value
                };

                const logoImg = document.getElementById('profile-logo-preview');
                if (logoImg && !logoImg.classList.contains('hidden')) data.logo = logoImg.src;

                const sigImg = document.getElementById('profile-signature-preview');
                if (sigImg && !sigImg.classList.contains('hidden')) data.signature = sigImg.src;

                await saveRecord('businessProfile', data);
                
                const firmRecord = await getRecordById('firms', app.state.firmId) || { id: app.state.firmId };
                firmRecord.name = data.name;
                firmRecord.phone = data.phone;
                firmRecord.email = data.email;
                firmRecord.gst = data.gst;
                firmRecord.address = data.address;
                firmRecord.state = data.state;
                await saveRecord('firms', firmRecord);

                alert("Business Profile Saved Successfully!");
                UI.closeActivity('activity-business-profile');
            });
        }

        // ------------------ MANUAL RECEIPT SUBMISSIONS ------------------
        ['in', 'out'].forEach(type => {
            const form = document.getElementById(`form-payment-${type}`);
            if (form) {
                form.addEventListener('submit', async (e) => {
                    e.preventDefault();

                    const submitBtn = form.querySelector('button[type="submit"]');
                    const originalText = submitBtn ? submitBtn.innerText : 'Save';
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerText = "Processing...";
                        submitBtn.style.opacity = "0.7";
                    }

                    try {
                        const targetPartyId = type === 'in' ? document.getElementById('pay-in-customer').value : document.getElementById('pay-out-supplier').value;
                        if (!targetPartyId) {
                            if (submitBtn) { submitBtn.disabled = false; submitBtn.innerText = originalText; submitBtn.style.opacity = "1"; }
                            return alert("Please select a party.");
                        }

                    const ledger = await getRecordById('ledgers', targetPartyId);
                    const accountId = document.getElementById(`pay-${type}-account`).value;

                    // NEW: Prioritize the dropdown selection over the manual text input
                    const invoiceRefEl = document.getElementById(`pay-${type}-invoice-ref`);
                    const selectedInvoiceRef = invoiceRefEl ? invoiceRefEl.value : '';
                    const manualRef = document.getElementById(`pay-${type}-ref`).value;

                    const data = {
                        id: app.state.currentReceiptId || Utils.generateId(),
                        firmId: app.state.firmId,
                        date: document.getElementById(`pay-${type}-date`).value,
                        ledgerId: targetPartyId,
                        ledgerName: ledger ? ledger.name : 'Unknown',
                        type: type,
                        amount: parseFloat(document.getElementById(`pay-${type}-amount`).value) || 0,
                        mode: document.getElementById(`pay-${type}-mode`).value,
                        accountId: accountId,
                        ref: manualRef, // FIXED: Captures the user's manual UTR/Cheque without polluting the system
                        invoiceRef: selectedInvoiceRef, // FIXED: Strictly bound to actual system invoices or left empty for advances
                        desc: document.getElementById(`pay-${type}-notes`).value || (type === 'in' ? 'Payment Received' : 'Payment Made'),
                        isAutoGenerated: false 
                    };

                        await saveRecord('receipts', data);
                        UI.closeBottomSheet(`sheet-payment-${type}`);
                        app.refreshAll();
                    } catch (error) {
                        console.error("Payment save failed:", error);
                        alert("An error occurred. Please try again.");
                    } finally {
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.innerText = originalText;
                            submitBtn.style.opacity = "1";
                        }
                    }
                });
            }
        });
    },

      openNewPayment: (type) => {
        app.state.currentReceiptId = null;
        const form = document.getElementById(`form-payment-${type}`);
        if (form) {
            form.reset();
            const dateInput = document.getElementById(`pay-${type}-date`);
            if (dateInput && typeof Utils !== 'undefined') dateInput.value = Utils.getLocalDate();
        }
        UI.toggleDeleteButton(`receipt-${type}`, false);
        UI.openBottomSheet(`sheet-payment-${type}`);
    },

    // ==========================================
    // CASHBOOK EDIT & DELETE ENGINE
    // ==========================================
    openReceipt: async (id, type) => {
        const record = await getRecordById('receipts', id);
        if (!record) return alert("Receipt not found.");

        // SAFEGUARD: Prevent tampering with invoice-linked auto-receipts
        if (record.isAutoGenerated) {
            return alert("This is an auto-generated receipt linked to a document. To modify or delete it, please edit the original invoice or bill.");
        }

        app.state.currentReceiptId = id;
        
        await UI.openBottomSheet(`sheet-payment-${type}`);
        
        setTimeout(async () => {
            document.getElementById(`pay-${type}-date`).value = record.date || '';
            
            const partyEl = document.getElementById(type === 'in' ? 'pay-in-customer' : 'pay-out-supplier');
            if (partyEl) {
                partyEl.value = record.ledgerId || '';
                
                // NEW: Load the pending invoices into the dropdown for the selected party
                await app.loadPendingInvoices(record.ledgerId, type);
                
                const invoiceRefEl = document.getElementById(`pay-${type}-invoice-ref`);
                if (invoiceRefEl && record.invoiceRef) {
                    // Try to set the dropdown to the previously saved invoice reference
                    invoiceRefEl.value = record.invoiceRef;
                    
                    // Fallback: If the invoice was fully paid and disappeared from the "Pending" list, 
                    // inject it back into the dropdown temporarily so the user sees what it was linked to
                    if (!invoiceRefEl.value) {
                        invoiceRefEl.innerHTML += `<option value="${record.invoiceRef}" selected>${record.invoiceRef} (Fully Paid)</option>`;
                        // FIXED: Explicitly force the browser to select the newly injected option
                        invoiceRefEl.value = record.invoiceRef;
                    }
                }
            }
            
            document.getElementById(`pay-${type}-amount`).value = record.amount || 0;
            document.getElementById(`pay-${type}-mode`).value = record.mode || 'Cash';
            
            const accEl = document.getElementById(`pay-${type}-account`);
            if (accEl) accEl.value = record.accountId || 'cash';
            
            document.getElementById(`pay-${type}-ref`).value = record.ref || '';
            document.getElementById(`pay-${type}-notes`).value = record.desc || '';
            
            UI.toggleDeleteButton(`receipt-${type}`, true);
        }, 50);
    },

    // ==========================================
    // PO TO INVOICE CONVERTER
    // ==========================================
    convertPO: async (id) => {
        if (!confirm("Convert this Draft PO into a Completed Purchase Bill? This will officially add the items to your inventory and update your payable ledger.")) return;
        
        const record = await getRecordById('purchases', id);
        if (!record) return alert("Record not found.");

        record.status = 'Completed';
        const today = typeof Utils !== 'undefined' && Utils.getLocalDate ? Utils.getLocalDate() : new Date().toISOString().split('T')[0];
        record.completedDate = today;

        await saveInvoiceTransaction('purchases', record, record.documentType === 'return');
        
        alert("PO successfully converted to Purchase Bill!");
        app.refreshAll();
    },

    // ==========================================
    // 7. ORPHAN PROTECTION & DELETION ENGINE
    // ==========================================
    deleteRecord: async (type) => {
        const id = type === 'receipt-in' || type === 'receipt-out' ? app.state.currentReceiptId : app.state.currentEditId;

        let storeMap = {
            'sales': 'sales', 'purchase': 'purchases',
            'product': 'items', 'ledger': 'ledgers',
            'expense': 'expenses', 'account': 'accounts',
            'receipt-in': 'receipts', 'receipt-out': 'receipts'
        };
        const storeName = storeMap[type];
        
        const record = await getRecordById(storeName, id);
        if(!record) return;

        let warningMsg = "Are you sure you want to delete this record?";
        if (type === 'sales' || type === 'purchase') {
            warningMsg = "Deleting this document will return all inventory to its previous state. Continue?";
        }

        if (!confirm(warningMsg)) return;

        // ORPHAN PROTECTION: Check for linked manual receipts safely
        if (type === 'sales' || type === 'purchase') {
            const docNo = record.invoiceNo || record.poNo;
            const partyId = type === 'sales' ? record.customerId : record.supplierId;
            
            if (docNo && partyId) {
                const receipts = await getAllRecords('receipts');
                // Added r.ledgerId === partyId to prevent cross-document deletion
                const linkedManualReceipts = receipts.filter(r => r.invoiceRef === docNo && r.ledgerId === partyId && r.isAutoGenerated === false);
                if (linkedManualReceipts.length > 0) {
                    if (!confirm(`Warning: This document has ${linkedManualReceipts.length} manual payment(s) linked to it. Delete them as well to keep the cashbook balanced?`)) {
                        return; // Abort the whole deletion if they cancel here to prevent imbalance
                    }
                    for (const r of linkedManualReceipts) {
                        await deleteRecordById('receipts', r.id);
                    }
                }
            }
        }

        // Clean up Cashbook if an Expense is deleted
        if (type === 'expense') {
            await deleteRecordById('receipts', 'exp-rec-' + id);
        }

        await deleteRecordById(storeName, id);

        if (type === 'sales' || type === 'purchase') UI.closeActivity(`activity-${type}-form`);
        else if (type === 'receipt-in' || type === 'receipt-out') UI.closeBottomSheet(`sheet-payment-${type.split('-')[1]}`);
        else UI.closeActivity(`activity-${type}-form`);
        
        app.refreshAll();
    },

    // ==========================================
    // 8. PDF EXPORT HOOKS
    // ==========================================
    generatePDF: async (type) => {
        if (!app.state.currentEditId) return alert("Please save the document first.");
        const storeName = type === 'sales' ? 'sales' : 'purchases';
        const record = await getRecordById(storeName, app.state.currentEditId);
        if (!record) return;

        const profile = await getRecordById('businessProfile', app.state.firmId);
        const party = await getRecordById('ledgers', type === 'sales' ? record.customerId : record.supplierId);

        // Prevent Day-One crashes if profile or party isn't created yet
        Utils.generateInvoicePDF(record, profile || {}, party || {}, type);
    }
};

window.onload = app.init;
