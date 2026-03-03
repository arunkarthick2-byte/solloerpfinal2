// ==========================================
// SOLLO ERP - UI & ANIMATION CONTROLLER (v5.2 Enterprise)
// ==========================================

const UI = {
    
    // ==========================================
    // LIVE BANK BALANCE CALCULATOR
    // ==========================================
    renderBankBalances: () => {
        // FIXED: Pull from state to respect firmId filtering, preventing data leaks across multiple companies
        const accounts = UI.state.rawData.accounts || [];
        const receipts = UI.state.rawData.cashbook || [];
        const container = document.getElementById('bank-balances-container');
        if (!container) return;

        // Use a shallow copy so we don't accidentally mutate the master state
        const displayAccounts = [...accounts];
        if (!displayAccounts.find(a => a.id === 'cash')) {
            displayAccounts.unshift({ id: 'cash', name: 'Cash Drawer', openingBalance: 0 });
        }

        let html = '';
        displayAccounts.forEach(acc => {
            let balance = parseFloat(acc.openingBalance) || 0;
            receipts.forEach(r => {
                // Included a fallback logic in case older receipts don't have an explicit accountId
                if (r.accountId === acc.id || (acc.id === 'cash' && !r.accountId)) {
                    if (r.type === 'in') balance += parseFloat(r.amount);
                    else if (r.type === 'out') balance -= parseFloat(r.amount);
                }
            });
            
            const color = balance >= 0 ? 'var(--md-success)' : 'var(--md-error)';
            
            // NEW: Clicking a bank balance card now opens its complete pin-to-pin passbook statement!
            const clickAction = `app.openAccountLedger('${acc.id}')`;

            html += `
                <div class="m3-card tap-target" onclick="${clickAction}" style="min-width: 140px; margin-bottom: 0; padding: 12px; flex-shrink: 0; box-shadow: var(--elevation-1);">
                    <small style="color: var(--md-text-muted); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${acc.name}</small>
                    <strong style="font-size: 16px; color: ${color};">&#8377;${balance.toFixed(2)}</strong>
                </div>
            `;
        });
        container.innerHTML = html;
    },

    state: { 
        activeActivity: null, 
        selectedProducts: [], 
        activeMasterTab: 'products',
        currentMasterType: 'products',
        currentMasterTitle: 'Inventory Master',
        rawData: { sales: [], purchases: [], items: [], ledgers: [], expenses: [], cashbook: [], timeline: [], accounts: [] },
        activeFilters: { sales: 'All', purchases: 'All', masters: 'All', expenses: 'All', cashbook: 'All', timeline: 'All' }
    },

    // ==========================================
    // 1. SPLASH SCREEN & INSTANT NAVIGATION
    // ==========================================
    hideSplash: () => {
        const splash = document.getElementById('splash-screen');
        if(splash) {
            splash.classList.add('fade-out');
            setTimeout(() => splash.classList.add('hidden'), 500); 
        }
    },

    toggleDrawer: () => {
        const drawer = document.getElementById('side-drawer');
        const isOpening = !drawer.classList.contains('open');
        
        drawer.classList.toggle('open');
        document.getElementById('side-drawer-overlay').classList.toggle('open');
        
        // Native Back Gesture hook
        if (isOpening) {
            history.pushState({ modalOpen: true }, '');
        } else if (history.state && history.state.modalOpen) {
            window._ignoreNextPop = true; // FIXED: Prevent the drawer from killing the next screen!
            history.back();
        }
    },

    switchTab: (tabId, title, navElement) => {
        document.querySelectorAll('.screen-section').forEach(el => {
            el.classList.remove('active-screen');
            el.classList.add('hidden'); 
        });

        // FIXED: Added a safety check! Now, if the title is deleted or hidden, the app just ignores it and continues loading the tab.
        const titleEl = document.getElementById('screen-title');
        if (titleEl) titleEl.innerText = title;

        const target = document.getElementById(tabId);
        if(target) {
            target.classList.remove('hidden');
            target.classList.add('active-screen');
        }

        if (navElement) {
            document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
            navElement.classList.add('active');
        }

        // CRITICAL FIX: Route all tab renders through the centralized filter engine
        if (tabId === 'tab-dashboard') UI.renderDashboard();
        else if (tabId === 'tab-documents') { UI.applyFilters('sales'); UI.applyFilters('purchases'); }
        else if (tabId === 'tab-cashbook') UI.applyFilters('cashbook');
        else if (tabId === 'tab-expenses') UI.applyFilters('expenses');
        else if (tabId === 'tab-masters') UI.applyFilters('masters');
    },

    handleFabClick: () => UI.openBottomSheet('sheet-fab-menu'),

    openActivity: (activityId) => {
        const a = document.getElementById(activityId);
        if(a) {
            history.pushState({ modalOpen: true }, ''); // Native Back Gesture hook
            a.classList.remove('hidden'); 
            requestAnimationFrame(() => { a.classList.add('open'); });
            UI.state.activeActivity = activityId === 'activity-sales-form' ? 'sales' : (activityId === 'activity-purchase-form' ? 'purchase' : null);
        }
    },

    closeActivity: (activityId) => {
        const a = document.getElementById(activityId);
        if(a) {
            a.classList.remove('open'); 
            setTimeout(() => a.classList.add('hidden'), 300); 
            UI.state.activeActivity = null;
            // FIXED: Added an ignore flag to prevent double-closing
            if (history.state && history.state.modalOpen) { window._ignoreNextPop = true; history.back(); } 
        }
    },

    toggleDeleteButton: (type, show) => {
        const btnMap = {
            'sales': 'btn-delete-sales', 'purchase': 'btn-delete-purchase',
            'product': 'btn-delete-product', 'ledger': 'btn-delete-ledger',
            'expense': 'btn-delete-expense', 'receipt-in': 'btn-delete-receipt-in',
            'receipt-out': 'btn-delete-receipt-out', 'account': 'btn-delete-account'
        };
        const btnId = btnMap[type];
        if (!btnId) return;

        const btn = document.getElementById(btnId);
        if (btn) {
            if (show) btn.classList.remove('hidden');
            else btn.classList.add('hidden');
        }
    },

    // ==========================================
    // 2. MASTER VIEW NAVIGATION
    // ==========================================
    openMasterView: async (type, title) => {
        // CRITICAL FIX: Tracking the state correctly so search & filters remember what list you are looking at
        UI.state.activeMasterTab = type;
        UI.state.currentMasterType = type;
        UI.state.currentMasterTitle = title;
        
        document.getElementById('master-view-title').innerText = title;
        UI.openActivity('activity-master-view');
        
        const container = document.getElementById('master-list-container');
        container.innerHTML = '<div class="loader-spinner" style="margin: 40px auto; border-top-color: var(--md-primary);"></div>';
        
        // Handle Stock Adjustments Audit Trail
        if (type === 'adjustments') {
            const records = await getAllRecords('adjustments');
            const products = await getAllRecords('items');
            if (records.length === 0) {
                container.innerHTML = '<p class="empty-state">No stock adjustments logged yet.</p>';
                const actionBtn = document.getElementById('btn-master-action');
                if (actionBtn) actionBtn.classList.add('hidden');
                return;
            }
            let html = '<ul class="list-view">';
            records.sort((a,b) => new Date(b.date) - new Date(a.date)).forEach(adj => {
                const prod = products.find(p => p.id === adj.itemId);
                const prodName = prod ? prod.name : 'Deleted Product';
                const sign = adj.type === 'add' ? '+' : '-';
                const color = adj.type === 'add' ? 'var(--md-success)' : 'var(--md-error)';
                html += `
                    <li style="flex-direction: column; align-items: flex-start; cursor: default;">
                        <div style="display: flex; justify-content: space-between; width: 100%;">
                            <strong>${prodName}</strong>
                            <strong style="color: ${color};">${sign}${parseFloat(adj.qty).toFixed(2)}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; width: 100%; margin-top: 4px; font-size: 12px; color: var(--md-text-muted);">
                            <span>${adj.date}</span>
                            <span>${adj.notes || 'No Reason Provided'}</span>
                        </div>
                    </li>
                `;
            });
            container.innerHTML = html + '</ul>';
            const actionBtn = document.getElementById('btn-master-action');
            if (actionBtn) actionBtn.classList.add('hidden');
            return; 
        }

        const searchInput = document.getElementById('search-master-view');
        if (searchInput) {
            searchInput.value = '';
            searchInput.placeholder = `Search ${title}...`;
        }
        
        const actionBtn = document.getElementById('btn-master-action');
        if (actionBtn) {
            if (type === 'customers') {
                actionBtn.innerText = 'Receivables';
                actionBtn.classList.remove('hidden');
                actionBtn.onclick = UI.downloadReceivablesReport;
            } else {
                actionBtn.classList.add('hidden');
            }
        }

        const filterSelect = document.getElementById('filter-master-view');
        if (filterSelect) filterSelect.value = 'All';

        UI.applyFilters('masters'); 
    },

    renderRowWiseItem: (title, subtitle, rightText, rightSub, icon, iconColor, onClickAction) => {
        return `
        <div class="m3-card tap-target" style="padding: 12px; margin-bottom: 8px; border-radius: 8px; display: flex; align-items: center; gap: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);" onclick="${onClickAction}">
            <div class="icon-circle" style="width: 40px; height: 40px; background: var(--md-surface-variant); color: ${iconColor}; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                <span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span>
            </div>
            <div style="flex: 1; min-width: 0; overflow: hidden;">
                <strong style="font-size: 14px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${title}</strong>
                <small style="color: var(--md-text-muted); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${subtitle}</small>
            </div>
            <div style="text-align: right; flex-shrink: 0;">
                <strong style="font-size: 14px; color: var(--md-on-surface);">${rightText}</strong><br>
                <small style="color: var(--md-text-muted);">${rightSub}</small>
            </div>
        </div>`;
    },

    // ==========================================
    // 3. STRICT MATH, DATES & TAX DISTRIBUTION
    // ==========================================
    toggleDates: (type) => {
        const statusEl = document.getElementById(`${type}-order-status`);
        if(!statusEl) return;
        const status = statusEl.value;
        const shippedGroup = document.getElementById(`${type}-shipped-date-group`);
        const completedGroup = document.getElementById(`${type}-completed-date-group`);
        
        if (shippedGroup) shippedGroup.classList.add('hidden');
        if (completedGroup) completedGroup.classList.add('hidden');
        
        if (status === 'Shipped' && shippedGroup) shippedGroup.classList.remove('hidden');
        if (status === 'Completed' && completedGroup) completedGroup.classList.remove('hidden');
    },

    calcSalesTotals: () => {
        let rawSubtotal = 0;
        const typeEl = document.getElementById('sales-invoice-type');
        const isGST = typeEl ? typeEl.value !== 'Non-GST' : true;

        const rows = document.querySelectorAll('#sales-items-body tr');
        
        rows.forEach(tr => {
            const qty = parseFloat(tr.querySelector('.row-qty').value) || 0;
            const rate = parseFloat(tr.querySelector('.row-rate').value) || 0;
            rawSubtotal += (qty * rate);
        });

        const discountInput = parseFloat(document.getElementById('sales-discount').value) || 0;
        const discountTypeEl = document.getElementById('sales-discount-type');
        const discountType = discountTypeEl ? discountTypeEl.value : '\u20B9';
        const discountAmt = discountType === '%' ? (rawSubtotal * (discountInput / 100)) : discountInput;
        
        const discountRatio = rawSubtotal > 0 ? (discountAmt / rawSubtotal) : 0;

        let finalSubtotal = 0;
        let totalGst = 0;

        rows.forEach(tr => {
            const qty = parseFloat(tr.querySelector('.row-qty').value) || 0;
            const rate = parseFloat(tr.querySelector('.row-rate').value) || 0;
            const gstPercent = isGST ? (parseFloat(tr.querySelector('.row-gst').value) || 0) : 0;
            
            const baseAmount = qty * rate;
            const discountedBase = baseAmount - (baseAmount * discountRatio);
            const gstAmount = discountedBase * (gstPercent / 100);
            
            const roundedDiscountedBase = Math.round(discountedBase * 100) / 100;
            const roundedGst = Math.round(gstAmount * 100) / 100;
            const rowTotal = roundedDiscountedBase + roundedGst;
            
            tr.querySelector('.row-total').innerText = rowTotal.toFixed(2);
            
            finalSubtotal += roundedDiscountedBase;
            totalGst += roundedGst;

            const buyPrice = parseFloat(tr.querySelector('.row-item-buyprice').value) || 0;
            const marginSpan = tr.querySelector('.live-margin');
            if (marginSpan) {
                const effectiveRate = rate - (rate * discountRatio); 
                const marginPercent = effectiveRate > 0 ? (((effectiveRate - buyPrice) / effectiveRate) * 100).toFixed(1) : 0;
                marginSpan.innerText = `Buy: \u20B9${buyPrice.toFixed(2)} | Mar: ${marginPercent}%`;
                marginSpan.style.color = marginPercent < 0 ? 'var(--md-error)' : 'var(--md-success)';
            }
        });

        const freight = parseFloat(document.getElementById('sales-freight').value) || 0;
        const grandTotal = finalSubtotal + totalGst + freight;

        document.getElementById('sales-subtotal').innerText = `\u20B9${finalSubtotal.toFixed(2)}`;
        document.getElementById('sales-gst-total').innerText = `\u20B9${totalGst.toFixed(2)}`;
        document.getElementById('sales-grand-total').innerText = `\u20B9${grandTotal.toFixed(2)}`;
    },

    calcPurchaseTotals: () => {
        let rawSubtotal = 0;
        const typeEl = document.getElementById('purchase-invoice-type');
        const isGST = typeEl ? typeEl.value !== 'Non-GST' : true;

        const rows = document.querySelectorAll('#purchase-items-body tr');
        
        rows.forEach(tr => {
            const qty = parseFloat(tr.querySelector('.row-qty').value) || 0;
            const rate = parseFloat(tr.querySelector('.row-rate').value) || 0;
            rawSubtotal += (qty * rate);
        });

        const discountInput = parseFloat(document.getElementById('purchase-discount').value) || 0;
        const discountTypeEl = document.getElementById('purchase-discount-type');
        const discountType = discountTypeEl ? discountTypeEl.value : '\u20B9';
        const discountAmt = discountType === '%' ? (rawSubtotal * (discountInput / 100)) : discountInput;
        
        const discountRatio = rawSubtotal > 0 ? (discountAmt / rawSubtotal) : 0;

        let finalSubtotal = 0;
        let totalGst = 0;

        rows.forEach(tr => {
            const qty = parseFloat(tr.querySelector('.row-qty').value) || 0;
            const rate = parseFloat(tr.querySelector('.row-rate').value) || 0;
            const gstPercent = isGST ? (parseFloat(tr.querySelector('.row-gst').value) || 0) : 0;
            
            const baseAmount = qty * rate;
            const discountedBase = baseAmount - (baseAmount * discountRatio);
            const gstAmount = discountedBase * (gstPercent / 100);
            
            const roundedDiscountedBase = Math.round(discountedBase * 100) / 100;
            const roundedGst = Math.round(gstAmount * 100) / 100;
            const rowTotal = roundedDiscountedBase + roundedGst;
            
            tr.querySelector('.row-total').innerText = rowTotal.toFixed(2);
            
            finalSubtotal += roundedDiscountedBase;
            totalGst += roundedGst;
        });

        const freight = parseFloat(document.getElementById('purchase-freight').value) || 0;
        const grandTotal = finalSubtotal + totalGst + freight;

        document.getElementById('purchase-subtotal').innerText = `\u20B9${finalSubtotal.toFixed(2)}`;
        document.getElementById('purchase-gst-total').innerText = `\u20B9${totalGst.toFixed(2)}`;
        document.getElementById('purchase-grand-total').innerText = `\u20B9${grandTotal.toFixed(2)}`;
    },

    // ==========================================
    // 4. UNIVERSAL SEARCH & DYNAMIC FILTERS
    // ==========================================
    setFilter: (tab, filterValue, chipElement) => {
        const chips = chipElement.parentElement.querySelectorAll('.chip');
        chips.forEach(c => c.classList.remove('active'));
        chipElement.classList.add('active');

        UI.state.activeFilters[tab] = filterValue;
        UI.applyFilters(tab);
    },

    applyFilters: (tab) => {
        const searchInput = tab === 'masters' ? document.getElementById('search-master-view') : document.getElementById(`search-${tab}`);
        const searchTerm = searchInput ? (searchInput.value || '').toLowerCase() : '';
        
        const sortSelect = tab === 'masters' ? document.getElementById('sort-master-view') : document.getElementById(`sort-${tab}`);
        const sortOption = sortSelect ? sortSelect.value : null;
        
        const activeFilter = UI.state.activeFilters[tab];
        
        let data = [];
        let containerId = '';
        let sumValue = 0;

        // Cashbook Map logic for True Balances (WITH REFUND & COLLISION FIX)
        const paymentMap = {};
        if (tab === 'sales' || tab === 'purchases') {
            UI.state.rawData.cashbook.forEach(c => {
                if (c.invoiceRef && c.ledgerId) {
                    const key = `${c.ledgerId}_${c.invoiceRef}`; // Create a unique composite key
                    let amt = parseFloat(c.amount) || 0;
                    if (tab === 'sales') amt = c.type === 'in' ? amt : -amt;
                    if (tab === 'purchases') amt = c.type === 'out' ? amt : -amt;
                    paymentMap[key] = (paymentMap[key] || 0) + amt;
                }
            });
        }

        // ------------------ SALES ------------------
        if (tab === 'sales') {
            containerId = 'sales-history-container';
            data = UI.state.rawData.sales.filter(s => {
                const matchSearch = (s.customerName || '').toLowerCase().includes(searchTerm) || (s.invoiceNo || '').toLowerCase().includes(searchTerm);
                let matchFilter = true;
                
                const key = `${s.customerId}_${s.invoiceNo}`;
                const paid = paymentMap.hasOwnProperty(key) ? paymentMap[key] : (parseFloat(s.amountPaid) || 0);
                const balance = (parseFloat(s.grandTotal) || 0) - paid;
                
                if (activeFilter === 'Open') matchFilter = s.status === 'Open';
                else if (activeFilter === 'Completed') matchFilter = s.status === 'Completed' && balance <= 0; 
                else if (activeFilter === 'Shipped') matchFilter = s.status === 'Shipped';
                else if (activeFilter === 'To Receive') matchFilter = balance > 0 && s.status !== 'Open' && s.documentType !== 'return';
                else if (activeFilter === 'GST') matchFilter = s.invoiceType !== 'Non-GST';
                else if (activeFilter === 'Non-GST') matchFilter = s.invoiceType === 'Non-GST';
                
                return matchSearch && matchFilter;
            });

            data.forEach(s => sumValue += (s.documentType === 'return' ? -(s.grandTotal || 0) : (s.grandTotal || 0)));
            if (document.getElementById('sum-sales')) document.getElementById('sum-sales').innerText = `\u20B9${sumValue.toFixed(2)}`;

            if(sortOption === 'date-desc') data.sort((a,b) => new Date(b.date) - new Date(a.date));
            if(sortOption === 'date-asc') data.sort((a,b) => new Date(a.date) - new Date(b.date));
            if(sortOption === 'amt-desc') data.sort((a,b) => (b.grandTotal || 0) - (a.grandTotal || 0));
            if(sortOption === 'amt-asc') data.sort((a,b) => (a.grandTotal || 0) - (b.grandTotal || 0));

            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = data.length ? data.map(s => {
                    const isReturn = s.documentType === 'return';
                    const key = `${s.customerId}_${s.invoiceNo}`;
                    const paid = paymentMap.hasOwnProperty(key) ? paymentMap[key] : (parseFloat(s.amountPaid) || 0);
                    const balance = (parseFloat(s.grandTotal) || 0) - paid;
                    const statusText = s.status === 'Open' ? 'Draft' : (balance > 0 && !isReturn ? `Due: \u20B9${balance.toFixed(2)}` : 'Paid');
                    const statusColor = s.status === 'Open' ? 'var(--md-text-muted)' : (balance > 0 && !isReturn ? 'var(--md-error)' : 'var(--md-success)');

                    return `
                    <div class="m3-card tap-target" style="${isReturn ? 'border-left: 4px solid var(--md-error);' : ''}" onclick="app.openForm('sales', '${s.id}', '${s.documentType}')">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div>
                                <div class="large-text">${s.customerName || 'Unknown Party'} ${isReturn ? '<span style="color:var(--md-error); font-size:12px;">(Credit Note)</span>' : ''}</div>
                                <small class="color-primary">${s.invoiceNo || 'Draft'} | ${s.date || 'Unknown Date'}</small>
                            </div>
                            <div style="text-align:right;">
                                <strong style="font-size:16px; color:${isReturn ? 'var(--md-error)' : 'inherit'};">${isReturn ? '-' : ''}\u20B9${(s.grandTotal || 0).toFixed(2)}</strong><br>
                                <small style="background:var(--md-surface-variant); color:${statusColor}; font-weight:bold; padding:2px 6px; border-radius:4px;">${statusText}</small>
                            </div>
                        </div>
                    </div>`;
                }).join('') : '<p class="empty-state">No records match your filters.</p>';
            }
        }

        // ------------------ PURCHASES ------------------
        else if (tab === 'purchases') {
            containerId = 'purchase-history-container';
            data = UI.state.rawData.purchases.filter(p => {
                const matchSearch = (p.supplierName || '').toLowerCase().includes(searchTerm) || (p.invoiceNo || p.poNo || '').toLowerCase().includes(searchTerm);
                let matchFilter = true;

                const docNo = p.poNo || p.invoiceNo;
                const key = `${p.supplierId}_${docNo}`;
                const paid = paymentMap.hasOwnProperty(key) ? paymentMap[key] : (parseFloat(p.amountPaid) || 0);
                const balance = (parseFloat(p.grandTotal) || 0) - paid;

                if (activeFilter === 'To Pay') matchFilter = balance > 0 && p.status !== 'Open' && p.documentType !== 'return';
                else if (activeFilter === 'Completed') matchFilter = p.status === 'Completed' && balance <= 0;
                else if (activeFilter === 'GST') matchFilter = p.invoiceType !== 'Non-GST';
                else if (activeFilter === 'Non-GST') matchFilter = p.invoiceType === 'Non-GST';

                return matchSearch && matchFilter;
            });

            data.forEach(p => sumValue += (p.documentType === 'return' ? -(p.grandTotal || 0) : (p.grandTotal || 0)));
            if (document.getElementById('sum-purchases')) document.getElementById('sum-purchases').innerText = `\u20B9${sumValue.toFixed(2)}`;

            if(sortOption === 'date-desc') data.sort((a,b) => new Date(b.date) - new Date(a.date));
            if(sortOption === 'date-asc') data.sort((a,b) => new Date(a.date) - new Date(b.date));
            if(sortOption === 'amt-desc') data.sort((a,b) => (b.grandTotal || 0) - (a.grandTotal || 0));

            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = data.length ? data.map(p => {
                    const isReturn = p.documentType === 'return';
                    const docNo = p.poNo || p.invoiceNo;
                    const key = `${p.supplierId}_${docNo}`;
                    const paid = paymentMap.hasOwnProperty(key) ? paymentMap[key] : (parseFloat(p.amountPaid) || 0);
                    const balance = (parseFloat(p.grandTotal) || 0) - paid;
                    const statusText = p.status === 'Open' ? 'Draft PO' : (balance > 0 && !isReturn ? `To Pay: \u20B9${balance.toFixed(2)}` : 'Paid');
                    const statusColor = p.status === 'Open' ? 'var(--md-text-muted)' : (balance > 0 && !isReturn ? 'var(--md-error)' : 'var(--md-success)');

                    return `
                    <div class="m3-card tap-target" style="${isReturn ? 'border-left: 4px solid var(--md-error);' : ''}" onclick="app.openForm('purchase', '${p.id}', '${p.documentType}')">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div>
                                <div class="large-text">${p.supplierName || 'Unknown Party'} ${isReturn ? '<span style="color:var(--md-error); font-size:12px;">(Debit Note)</span>' : ''}</div>
                                <small class="color-primary">${p.invoiceNo || p.poNo || 'Draft'} | ${p.date || 'Unknown Date'}</small>
                            </div>
                            <div style="text-align:right;">
                                <strong style="font-size:16px; color:${isReturn ? 'var(--md-success)' : 'inherit'};">${isReturn ? '-' : ''}\u20B9${(p.grandTotal || 0).toFixed(2)}</strong><br>
                                ${p.status === 'Open' ? `<button class="btn-primary-small mt-2" onclick="event.stopPropagation(); app.convertPO('${p.id}')">Complete PI</button>` : `<small style="background:var(--md-surface-variant); color:${statusColor}; font-weight:bold; padding:2px 6px; border-radius:4px;">${statusText}</small>`}
                            </div>
                        </div>
                    </div>`;
                }).join('') : '<p class="empty-state">No purchases match your filters.</p>';
            }
        }

        // ------------------ ROW-WISE MASTERS ------------------
        else if (tab === 'masters') {
            containerId = 'master-list-container';
            const activeTab = UI.state.activeMasterTab || 'products';
            const filterSelect = document.getElementById('filter-master-view');
            const activeMasterFilter = filterSelect ? filterSelect.value : 'All';
            const html = [];

            const getBal = (id, type) => {
                let bal = 0;
                const ledger = UI.state.rawData.ledgers.find(l => l.id === id);
                if (ledger) {
                    let ob = parseFloat(ledger.openingBalance) || 0;
                    if (type === 'Customer') bal += (ledger.balanceType === 'To Pay / Credit') ? -ob : ob;
                    else bal += (ledger.balanceType === 'To Receive / Debit') ? -ob : ob;
                }
                
                if (type === 'Customer') {
                    UI.state.rawData.sales.forEach(s => { if (s.customerId === id && s.status !== 'Open') bal += (s.documentType === 'return' ? -s.grandTotal : s.grandTotal); });
                    UI.state.rawData.cashbook.forEach(c => { 
                        if (c.ledgerId === id) {
                            const amt = parseFloat(c.amount) || 0;
                            // Money In reduces a Customer's debt; Money Out reduces a Supplier's debt.
                            if (type === 'Customer') bal += (c.type === 'in' ? -amt : amt);
                            else bal += (c.type === 'out' ? -amt : amt);
                        }
                    });
                } else {
                    UI.state.rawData.purchases.forEach(p => { if (p.supplierId === id && p.status !== 'Open') bal += (p.documentType === 'return' ? -p.grandTotal : p.grandTotal); });
                    UI.state.rawData.cashbook.forEach(c => { if (c.ledgerId === id) bal += (c.type === 'out' ? -parseFloat(c.amount) : parseFloat(c.amount)); });
                }
                return bal;
            };

            if (activeTab === 'products') {
                data = UI.state.rawData.items.filter(i => (i.name || '').toLowerCase().includes(searchTerm) || (i.sku || '').toLowerCase().includes(searchTerm));
                
                if(sortOption === 'name-asc') data.sort((a,b) => (a.name || '').localeCompare(b.name || ''));
                if(sortOption === 'stock-asc') data.sort((a,b) => (a.stock || 0) - (b.stock || 0));

                html.push(...data.map(i => {
                    const currentStock = parseFloat(i.stock) || 0;
                    const minStock = parseFloat(i.minStock) || 0;
                    // Check if stock is at or below the minimum threshold (and ensure minStock is actually set)
                    const isLowStock = minStock > 0 && currentStock <= minStock;
                    
                    const stockLabel = isLowStock 
                        ? `<span style="color:var(--md-error); font-weight:bold;">Stock: ${currentStock} ${i.uom || ''} ⚠️ Low</span>` 
                        : `Stock: ${currentStock} ${i.uom || ''}`;

                    return UI.renderRowWiseItem(
                        i.name || 'Unnamed Product', 
                        stockLabel, 
                        `\u20B9${(i.sellPrice || 0).toFixed(2)}`, 
                        `Buy: \u20B9${(i.buyPrice || 0).toFixed(2)}`, 
                        'inventory_2', 
                        isLowStock ? 'var(--md-error)' : 'var(--md-primary)', // Changes icon color to red if low
                        `app.openForm('product', '${i.id}')`
                    );
                }));
            } 
            else if (activeTab === 'customers' || activeTab === 'suppliers' || activeTab === 'contacts') {
                const typeFilter = activeTab === 'customers' ? 'Customer' : (activeTab === 'suppliers' ? 'Supplier' : 'All');
                const icon = activeTab === 'customers' ? 'person' : 'storefront';
                const color = activeTab === 'customers' ? '#0061a4' : '#ba1a1a';

                data = UI.state.rawData.ledgers.filter(l => {
                    const matchSearch = l.type === typeFilter && ((l.name || '').toLowerCase().includes(searchTerm) || (l.phone || '').toLowerCase().includes(searchTerm));
                    let matchFilter = true;
                    
                    const bal = getBal(l.id, typeFilter);

                    if (activeMasterFilter === 'To Receive') {
                        matchFilter = typeFilter === 'Customer' ? bal > 0.01 : bal < -0.01;
                    } else if (activeMasterFilter === 'To Pay') {
                        matchFilter = typeFilter === 'Customer' ? bal < -0.01 : bal > 0.01;
                    } else if (activeMasterFilter === 'GST') {
                        matchFilter = l.gst && l.gst.trim() !== '';
                    } else if (activeMasterFilter === 'Non-GST') {
                        matchFilter = !l.gst || l.gst.trim() === '';
                    } else if (activeMasterFilter === 'Money In') {
                        matchFilter = UI.state.rawData.cashbook.some(c => c.ledgerId === l.id && c.type === 'in');
                    } else if (activeMasterFilter === 'Money Out') {
                        matchFilter = UI.state.rawData.cashbook.some(c => c.ledgerId === l.id && c.type === 'out');
                    }
                    
                    return matchSearch && matchFilter;
                });
                
                if(sortOption === 'name-asc') data.sort((a,b) => (a.name || '').localeCompare(b.name || ''));

                html.push(...data.map(l => {
                    let bal = getBal(l.id, typeFilter);
                    let balText = '';
                    let balColor = 'var(--md-text-muted)';
                    
                    if (typeFilter === 'Customer') {
                        if (bal > 0.01) { balText = `\u20B9${bal.toFixed(2)} (Receive)`; balColor = 'var(--md-error)'; }
                        else if (bal < -0.01) { balText = `\u20B9${Math.abs(bal).toFixed(2)} (Advance)`; balColor = 'var(--md-success)'; }
                        else { balText = `\u20B90.00`; }
                    } else {
                        if (bal > 0.01) { balText = `\u20B9${bal.toFixed(2)} (Pay)`; balColor = 'var(--md-error)'; }
                        else if (bal < -0.01) { balText = `\u20B9${Math.abs(bal).toFixed(2)} (Advance)`; balColor = 'var(--md-success)'; }
                        else { balText = `\u20B90.00`; }
                    }

                    return UI.renderRowWiseItem(
                        l.name || 'Unnamed Party', l.phone || 'No Phone', `<span style="color:${balColor}; font-weight:500;">${balText}</span>`, 'View Ledger >', icon, color, `app.openPartyLedger('${l.id}', '${l.type}', '${(l.name || '').replace(/'/g, "\\'")}')`
                    );
                }));
            }
            else if (activeTab === 'pay-in' || activeTab === 'pay-out') {
                const targetType = activeTab === 'pay-in' ? 'in' : 'out';
                data = UI.state.rawData.cashbook.filter(c => {
                    const matchSearch = c.type === targetType && ((c.desc || '').toLowerCase().includes(searchTerm));
                    let matchFilter = true;
                    if (activeMasterFilter === 'Cash') matchFilter = (c.mode || '').toLowerCase() === 'cash';
                    if (activeMasterFilter === 'Bank') matchFilter = (c.mode || '').toLowerCase() !== 'cash';
                    return matchSearch && matchFilter && !(c.desc || '').startsWith('Expense');
                });

                html.push(...data.map(c => UI.renderRowWiseItem(
                    c.desc || 'Transaction', `${c.date} | ${c.mode || 'Cash'}`, `${targetType === 'in' ? '+' : '-'}\u20B9${(parseFloat(c.amount) || 0).toFixed(2)}`, targetType === 'in' ? 'Received' : 'Paid', targetType === 'in' ? 'arrow_downward' : 'arrow_upward', targetType === 'in' ? 'var(--md-success)' : 'var(--md-error)', `app.openReceipt('${c.id}', '${targetType}')`
                )));
            }

            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = html.length ? html.join('') : `<p class="empty-state">No records found.</p>`;
            }
        }

        // ------------------ EXPENSES ------------------
        else if (tab === 'expenses') {
            containerId = 'expense-history-container';
            data = UI.state.rawData.expenses.filter(e => {
                const matchSearch = (e.category || '').toLowerCase().includes(searchTerm) || (e.notes || '').toLowerCase().includes(searchTerm);
                let matchFilter = true;
                if (activeFilter !== 'All') matchFilter = e.category === activeFilter;
                return matchSearch && matchFilter;
            });

            data.forEach(e => sumValue += (parseFloat(e.amount) || 0));
            if (document.getElementById('sum-expenses')) document.getElementById('sum-expenses').innerText = `\u20B9${sumValue.toFixed(2)}`;

            if(sortOption === 'date-desc') data.sort((a,b) => new Date(b.date) - new Date(a.date));
            if(sortOption === 'date-asc') data.sort((a,b) => new Date(a.date) - new Date(b.date));
            if(sortOption === 'amt-desc') data.sort((a,b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0));

            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = data.length ? data.map(e => `
                    <div class="m3-card tap-target" style="display:flex; justify-content:space-between; align-items:center;" onclick="app.openForm('expense', '${e.id}')">
                        <div><strong class="large-text">${e.category || 'General Expense'}</strong><br><small>${e.date || ''} | ${e.notes || 'No notes'}</small></div>
                        <strong style="color:var(--md-error);">\u20B9${(parseFloat(e.amount) || 0).toFixed(2)}</strong>
                    </div>
                `).join('') : '<p class="empty-state">No expenses match your filters.</p>';
            }
        }

        // ------------------ CASHBOOK ------------------
        else if (tab === 'cashbook') {
            // CRITICAL FIX: Ensure the Live Balance Bank calculator fires when tab is rendered
            UI.renderBankBalances(); 
            
            containerId = 'cashbook-container';
            data = UI.state.rawData.cashbook.filter(c => {
                const matchSearch = (c.desc || '').toLowerCase().includes(searchTerm) || (c.mode || '').toLowerCase().includes(searchTerm);
                let matchFilter = true;
                if (activeFilter === 'In') matchFilter = c.type === 'in';
                if (activeFilter === 'Out') matchFilter = c.type === 'out';
                return matchSearch && matchFilter;
            });

            if(sortOption === 'date-desc') data.sort((a,b) => new Date(b.date) - new Date(a.date));
            if(sortOption === 'date-asc') data.sort((a,b) => new Date(a.date) - new Date(b.date));

            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = data.length ? data.map(t => `
                    <div class="m3-card tap-target" style="display:flex; justify-content:space-between; align-items:center;" onclick="app.openReceipt('${t.id}', '${t.type}')">
                        <div>
                            <strong class="large-text">${t.desc || 'Transaction'}</strong><br>
                            <small>${t.date || ''} | Mode: ${t.mode || 'Cash'}</small>
                        </div>
                        <strong style="font-size:16px; color:${t.type === 'in' ? 'var(--md-success)' : 'var(--md-error)'};">
                            ${t.type === 'in' ? '+' : '-'}\u20B9${(parseFloat(t.amount) || 0).toFixed(2)}
                        </strong>
                    </div>
                `).join('') : '<p class="empty-state">No cash transactions match your filters.</p>';
            }
        }

        // ------------------ TIMELINE ------------------
        else if (tab === 'timeline') {
            containerId = 'timeline-list';
            data = UI.state.rawData.timeline.filter(t => {
                const descStr = t.desc || (t.type === 'IN' ? 'Purchase' : (t.type === 'OUT' ? 'Sale' : ''));
                const matchSearch = descStr.toLowerCase().includes(searchTerm);
                let matchFilter = true;
                
                if (t.hasOwnProperty('isInvoice')) {
                    if (activeFilter === 'Invoices') matchFilter = t.isInvoice === true;
                    if (activeFilter === 'Payments') matchFilter = t.isInvoice === false;
                }
                return matchSearch && matchFilter;
            });

            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = data.length ? data.map(t => {
                    if (t.hasOwnProperty('isInvoice')) {
                        return `
                        <div class="m3-card" style="display:flex; justify-content:space-between; align-items:center;">
                            <div><strong class="large-text">${t.desc || 'Document'}</strong><br><small>${t.date}</small></div>
                            <div style="text-align:right;">
                                <strong style="color:${t.isInvoice ? 'var(--md-error)' : 'var(--md-success)'};">\u20B9${(t.amount || 0).toFixed(2)}</strong><br>
                                <small>Bal: \u20B9${(t.runningBalance || 0).toFixed(2)}</small>
                            </div>
                        </div>`;
                    } else {
                        return `
                        <div class="m3-card" style="display:flex; justify-content:space-between; align-items:center;">
                            <div><strong class="large-text">${t.type === 'IN' ? 'Purchase' : 'Sale'} - ${t.party || 'Unknown'}</strong><br><small>${t.date} | Ref: ${t.ref}</small></div>
                            <strong style="font-size:16px; color:${t.type === 'IN' ? 'var(--md-success)' : 'var(--md-error)'};">${t.type === 'IN' ? '+' : '-'}${t.qty}</strong>
                        </div>`;
                    }
                }).join('') : '<p class="empty-state">No records match your filters.</p>';
            }
        }
    },

    // ==========================================
    // 5. TRUE PROFIT DASHBOARD & DATE FILTERS
    // ==========================================
    renderDashboard: () => {
        const filterEl = document.getElementById('dashboard-date-filter');
        const dateFilter = filterEl ? filterEl.value : 'all';
        const today = new Date();
        const todayStr = typeof Utils !== 'undefined' && Utils.getLocalDate ? Utils.getLocalDate() : today.toISOString().split('T')[0];
        
        const isDateInRange = (dateStr) => {
            if (dateFilter === 'all') return true;
            if (!dateStr) return false;
            if (dateFilter === 'today') return dateStr === todayStr;
            
            // FIXED: Manually split the string to bypass the UTC Timezone shift bug
            const [yearStr, monthStr, dayStr] = dateStr.split('-');
            const itemYear = parseInt(yearStr, 10);
            const itemMonth = parseInt(monthStr, 10) - 1; // JS months are 0-indexed
            
            if (dateFilter === 'month') return itemMonth === today.getMonth() && itemYear === today.getFullYear();
            if (dateFilter === 'year') return itemYear === today.getFullYear();
            return true;
        };

        const sales = UI.state.rawData.sales;
        const purchases = UI.state.rawData.purchases;
        const expenses = UI.state.rawData.expenses;

        let totalSales = 0, outputGst = 0, totalPurchases = 0, inputGst = 0, totalExpenses = 0;
        let cogs = 0; 

        // CRITICAL FIX: Dashboard Payment Map Math & Collision Guard
        const paymentMap = {};
        UI.state.rawData.cashbook.forEach(c => {
            if (c.invoiceRef && c.ledgerId) {
                let amt = c.type === 'in' ? parseFloat(c.amount) : -parseFloat(c.amount);
                const key = `${c.ledgerId}_${c.invoiceRef}`;
                paymentMap[key] = (paymentMap[key] || 0) + amt;
            }
        });

        sales.forEach(s => { 
            if(s.status !== 'Open' && isDateInRange(s.date)) { 
                const isReturn = s.documentType === 'return';
                const modifier = isReturn ? -1 : 1;

                // UX FIX: Show Full Invoice Value (including GST) so it matches your Sales Tab
                totalSales += (parseFloat(s.grandTotal) || 0) * modifier; 
                outputGst += (parseFloat(s.totalGst) || 0) * modifier; 
                
                (s.items || []).forEach(item => {
                    const historicalCost = parseFloat(item.buyPrice) || 0;
                    cogs += ((parseFloat(item.qty) || 0) * historicalCost) * modifier;
                });
            }
        });        
        purchases.forEach(p => { 
            if (p.status !== 'Open' && isDateInRange(p.date)) { 
                const isReturn = p.documentType === 'return';
                const modifier = isReturn ? -1 : 1;
                const netPurchase = (parseFloat(p.grandTotal) || 0) - (parseFloat(p.totalGst) || 0);
                totalPurchases += netPurchase * modifier; 
                inputGst += (p.totalGst || 0) * modifier; 
            } 
        });
        
        expenses.forEach(e => { 
            if(isDateInRange(e.date)) totalExpenses += (parseFloat(e.amount) || 0); 
        });

        // TRUE ACCRUAL PROFIT MATH
        const netRevenue = totalSales - outputGst; // FIXED: Re-added the missing calculation!
        const grossMargin = netRevenue - cogs;
        const trueNetProfit = grossMargin - totalExpenses;

        if(document.getElementById('dash-total-sales')) document.getElementById('dash-total-sales').innerText = `\u20B9${totalSales.toFixed(2)}`;
        
        // FIXED: Added the missing 'if' statement and curly brace to prevent the crash
        if(document.getElementById('dash-net-profit')) {
            document.getElementById('dash-net-profit').innerText = `\u20B9${trueNetProfit.toFixed(2)}`;
            document.getElementById('dash-net-profit').style.color = trueNetProfit >= 0 ? 'var(--md-success)' : 'var(--md-error)';
        }
        
        if(document.getElementById('profit-breakdown')) document.getElementById('profit-breakdown').innerText = `Gross: \u20B9${grossMargin.toFixed(0)} | Exp: \u20B9${totalExpenses.toFixed(0)}`;
        
        // --- OVERDUE REMINDERS SAFELY INSIDE THE FUNCTION ---
        const overdueSales = sales.filter(s => {
            if (s.status === 'Open' || s.documentType === 'return') return false;
            
            const key = `${s.customerId}_${s.invoiceNo}`;
            const totalReceived = paymentMap[key] || (s.amountPaid || 0);
            const balance = (s.grandTotal || 0) - totalReceived;
            
            if (balance <= 0) return false;
            
            if (!s.date) return false;
            const invoiceDate = new Date(s.date);
            const diffTime = Math.abs(today - invoiceDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            return diffDays > 15;
        });

        const overdueContainer = document.getElementById('overdue-reminders-container');
        if (overdueContainer) {
            if (overdueSales.length > 0) {
                overdueContainer.classList.remove('hidden');
                document.getElementById('overdue-text').innerText = `${overdueSales.length} invoices pending over 15 days.`;
                
                document.getElementById('list-overdue').innerHTML = overdueSales.map(s => {
                    const key = `${s.customerId}_${s.invoiceNo}`;
                    const totalReceived = paymentMap[key] || (s.amountPaid || 0);
                    const balance = (s.grandTotal || 0) - totalReceived;
                    
                    return `
                    <li>
                        <div>
                            <strong class="large-text">${s.customerName || 'Unknown Party'}</strong><br>
                            <small class="color-primary">Inv: ${s.invoiceNo || 'Draft'} | Bal: <strong style="color:var(--md-error)">\u20B9${balance.toFixed(2)}</strong></small>
                        </div>
                        <span style="background:#fff0f2; color:#be123c; border:1px solid #be123c; padding:4px 8px; border-radius:4px; font-size:12px; font-weight:bold;">Overdue</span>
                    </li>`;
                }).join('');
            } else {
                overdueContainer.classList.add('hidden');
            }
        }
    }, // <-- ADDED THIS MISSING BRACKET AND COMMA!

    // ==========================================
    // 6. BOTTOM SHEETS & PRODUCT CRUD
    // ==========================================
        openBottomSheet: (sheetId) => {
        const sheet = document.getElementById(sheetId);
        const overlay = document.getElementById('sheet-overlay');
        
        history.pushState({ modalOpen: true }, ''); // Native Back Gesture hook

        if (overlay) {
            overlay.classList.remove('hidden');
            requestAnimationFrame(() => overlay.classList.add('open'));
        }

        if (sheet) {
            sheet.classList.remove('hidden'); 
            requestAnimationFrame(() => { sheet.classList.add('open'); });
        }
        
        if (sheetId === 'sheet-payment-in') UI.toggleDeleteButton('receipt-in', false);
        if (sheetId === 'sheet-payment-out') UI.toggleDeleteButton('receipt-out', false);

        if (sheetId === 'sheet-master-sort') {
            const filterSelect = document.getElementById('filter-master-view');
            const sortSelect = document.getElementById('sort-master-view');
            
            if (filterSelect) {
                const tab = UI.state.activeMasterTab;
                if (tab === 'customers') {
                    filterSelect.innerHTML = `<option value="All">All Status</option><option value="To Pay">To Pay (Advance)</option><option value="To Receive">To Receive (Due)</option><option value="GST">GST</option><option value="Non-GST">Non-GST</option>`;
                    if(sortSelect) sortSelect.innerHTML = `<option value="name-asc">A to Z</option>`;
                } else if (tab === 'suppliers') {
                    filterSelect.innerHTML = `<option value="All">All Status</option><option value="To Pay">To Pay (Due)</option><option value="To Receive">To Receive (Advance)</option><option value="GST">GST</option><option value="Non-GST">Non-GST</option><option value="Money In">Money In</option><option value="Money Out">Money Out</option>`;
                    if(sortSelect) sortSelect.innerHTML = `<option value="name-asc">A to Z</option>`;
                } else if (tab === 'pay-in' || tab === 'pay-out') {
                    filterSelect.innerHTML = `<option value="All">All Modes</option><option value="Cash">Cash Only</option><option value="Bank">Bank / Online Only</option>`;
                    if(sortSelect) sortSelect.innerHTML = `<option value="date-desc">Newest First</option><option value="date-asc">Oldest First</option>`;
                } else {
                    filterSelect.innerHTML = `<option value="All">All Status</option>`;
                    if(sortSelect) sortSelect.innerHTML = `<option value="name-asc">A to Z</option><option value="stock-asc">Lowest Stock First</option>`;
                }
            }
        }

        if (sheetId === 'sheet-customers') UI.renderLedgerList('list-customers', UI.state.rawData.ledgers.filter(l => l.type === 'Customer'), 'sales');
        else if (sheetId === 'sheet-suppliers') UI.renderLedgerList('list-suppliers', UI.state.rawData.ledgers.filter(l => l.type === 'Supplier'), 'purchase');
        else if (sheetId === 'sheet-products') UI.renderProductList(UI.state.rawData.items);
        else if (sheetId === 'sheet-stock-adjustment') {
            const options = UI.state.rawData.items.map(i => 
                `<option value="${i.id}">${i.name || 'Unnamed'} (Cur: ${i.stock || 0} ${i.uom || ''})</option>`
            ).join('');
            
            const prodSelect = document.getElementById('adj-product-id');
            if(prodSelect) prodSelect.innerHTML = options ? `<option value="">Select Product...</option>` + options : `<option value="">No products found...</option>`;
            
            const dateInput = document.getElementById('adj-date');
            if(dateInput) dateInput.value = typeof Utils !== 'undefined' && Utils.getLocalDate ? Utils.getLocalDate() : new Date().toISOString().split('T')[0];
        }
        else if (sheetId === 'sheet-payment-in' || sheetId === 'sheet-payment-out') {
            const selectId = sheetId === 'sheet-payment-in' ? 'pay-in-customer' : 'pay-out-supplier';
            const filterType = sheetId === 'sheet-payment-in' ? 'Customer' : 'Supplier';
            
            const options = UI.state.rawData.ledgers.filter(l => l.type === filterType)
                .map(l => `<option value="${l.id}">${l.name || 'Unnamed'}</option>`).join('');
                
            const ledgerSelect = document.getElementById(selectId);
            if(ledgerSelect) ledgerSelect.innerHTML = options ? `<option value="">Select Party...</option>` + options : `<option value="">No ${filterType}s found...</option>`;
        }
    },

        closeBottomSheet: (sheetId) => {
        const sheet = document.getElementById(sheetId);
        const overlay = document.getElementById('sheet-overlay');

        if (sheet) sheet.classList.remove('open');
        if (overlay) overlay.classList.remove('open');

        setTimeout(() => { 
            if (sheet) sheet.classList.add('hidden');
            if (overlay) overlay.classList.add('hidden'); 
        }, 300);

        if(typeof app !== 'undefined' && app.state) app.state.currentReceiptId = null;
        // FIXED: Added an ignore flag to prevent double-closing
        if (history.state && history.state.modalOpen) { window._ignoreNextPop = true; history.back(); }
    },

    closeAllBottomSheets: () => {
        let closedSomething = false;
        document.querySelectorAll('.bottom-sheet.open').forEach(sheet => {
            sheet.classList.remove('open');
            setTimeout(() => sheet.classList.add('hidden'), 300);
            closedSomething = true;
        });
        
        const overlay = document.getElementById('sheet-overlay');
        if (overlay && overlay.classList.contains('open')) {
            overlay.classList.remove('open');
            setTimeout(() => overlay.classList.add('hidden'), 300);
            closedSomething = true;
        }
        
        if(typeof app !== 'undefined' && app.state) app.state.currentReceiptId = null;
        // FIXED: Added an ignore flag to prevent double-closing
        if (closedSomething && history.state && history.state.modalOpen) { window._ignoreNextPop = true; history.back(); }
    },
    renderLedgerList: (containerId, ledgers, prefix) => {
        const container = document.getElementById(containerId);
        if(!container) return;
        container.innerHTML = ledgers.map(l => `
            <li onclick="UI.selectLedger('${l.id}', '${(l.name || '').replace(/'/g, "\\'").replace(/"/g, "&quot;")}', '${prefix}')">
                <div><div class="large-text">${l.name || 'Unnamed'}</div><small class="color-primary">${l.phone || 'No Phone'}</small></div>
            </li>
        `).join('');
    },

    selectLedger: (id, name, prefix) => {
        const inputId = document.getElementById(`${prefix}-customer-id`) || document.getElementById(`${prefix}-supplier-id`);
        if (inputId) inputId.value = id;
        
        const display = document.getElementById(`${prefix}-customer-display`) || document.getElementById(`${prefix}-supplier-display`);
        if(display) {
            display.innerText = name; 
            display.style.color = 'var(--md-on-surface)';
        }
        
        if (typeof app !== 'undefined' && typeof app.loadOriginalDocuments === 'function') {
            app.loadOriginalDocuments(id, prefix);
        }

        UI.closeBottomSheet(prefix === 'sales' ? 'sheet-customers' : 'sheet-suppliers');
    },

    renderProductList: (items) => {
        UI.state.selectedProducts = [];
        const isPurchase = UI.state.activeActivity === 'purchase';
        const container = document.getElementById('list-products');
        if(!container) return;
        
        container.innerHTML = items.map(item => {
            const price = isPurchase ? (item.buyPrice || 0) : (item.sellPrice || 0);
            
            const currentStock = parseFloat(item.stock) || 0;
            const minStock = parseFloat(item.minStock) || 0;
            const isLowStock = minStock > 0 && currentStock <= minStock;
            
            return `
            <li onclick="UI.toggleProductSelection(this, '${item.id}', '${(item.name || '').replace(/'/g, "\\'").replace(/"/g, "&quot;")}', ${price}, ${item.gst || 0}, '${item.uom || ''}', '${item.hsn || ''}', ${item.buyPrice || 0})">
                <div>
                    <div class="large-text">${item.name || 'Unnamed Product'}</div>
                    <small>
                        <span style="${isLowStock ? 'color:var(--md-error); font-weight:bold;' : ''}">Stock: ${currentStock} ${item.uom || ''} ${isLowStock ? '⚠️' : ''}</span> 
                        | Rate: \u20B9${price.toFixed(2)}
                    </small>
                </div>
                <input type="checkbox" style="width: 20px; height: 20px; pointer-events: none;">
            </li>
        `}).join('');
    },

    toggleProductSelection: (li, id, name, price, gst, uom, hsn, buyPrice) => {
        const cb = li.querySelector('input'); cb.checked = !cb.checked;
        if (cb.checked) { 
            UI.state.selectedProducts.push({ id, name, price, gst, uom, hsn, buyPrice }); 
            li.style.background = 'var(--md-surface-variant)'; 
        } else { 
            UI.state.selectedProducts = UI.state.selectedProducts.filter(p => p.id !== id); 
            li.style.background = 'transparent'; 
        }
    },

    confirmProducts: () => {
        const prefix = UI.state.activeActivity;
        const tbody = document.getElementById(`${prefix}-items-body`);
        if(!tbody) return;
        
        UI.state.selectedProducts.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div style="font-weight:500;">${p.name}</div>
                    ${prefix === 'sales' ? `<small class="live-margin" style="font-size:10px;"></small>` : ''}
                    <input type="hidden" class="row-item-id" value="${p.id}">
                    <input type="hidden" class="row-item-name" value="${p.name}">
                    <input type="hidden" class="row-item-buyprice" value="${p.buyPrice}">
                </td>
                <td><input type="text" class="row-hsn" value="${p.hsn}" readonly style="width:60px; text-align:center; padding:4px;"></td>
                <td><input type="number" class="row-qty" value="1" min="0.01" step="any" oninput="UI.calc${prefix.charAt(0).toUpperCase() + prefix.slice(1)}Totals()" style="width:60px; padding:4px;"></td>
                <td><input type="text" class="row-uom" value="${p.uom}" readonly style="width:50px; padding:4px;"></td>
                <td><input type="number" class="row-rate" value="${p.price}" step="any" oninput="UI.calc${prefix.charAt(0).toUpperCase() + prefix.slice(1)}Totals()" style="width:80px; padding:4px;"></td>
                <td><input type="number" class="row-gst" value="${p.gst}" readonly style="width:50px; padding:4px;"></td>
                <td class="row-total" style="font-weight:bold; text-align:right;">0.00</td>
                <td style="text-align:center;">
                    <span class="material-symbols-outlined tap-target" style="color:var(--md-error); font-size:20px;" onclick="this.closest('tr').remove(); UI.calc${prefix.charAt(0).toUpperCase() + prefix.slice(1)}Totals()">cancel</span>
                </td>
            `;
            tbody.appendChild(tr);
        });
        prefix === 'sales' ? UI.calcSalesTotals() : UI.calcPurchaseTotals();
        UI.closeBottomSheet('sheet-products');
    },

    // ==========================================
    // 7. RECEIVABLES REPORT ENGINE
    // ==========================================
    downloadReceivablesReport: async () => {
        if (typeof Utils === 'undefined' || typeof Utils.printReceivablesReport !== 'function') return alert("Print engine unavailable.");
        
        const customerLedgers = UI.state.rawData.ledgers.filter(l => l.type === 'Customer');
        const reportData = [];
        let grandTotal = 0;

        for (const ledger of customerLedgers) {
            if (typeof getKhataStatement !== 'undefined') {
                const statement = await getKhataStatement(ledger.id, 'Customer');
                if (statement.finalBalance > 0) {
                    reportData.push({
                        name: ledger.name || 'Unknown',
                        phone: ledger.phone || 'N/A',
                        balance: statement.finalBalance
                    });
                    grandTotal += statement.finalBalance;
                }
            }
        }
        
        if (reportData.length === 0) return alert("No pending receivables found.");
        Utils.printReceivablesReport(reportData, grandTotal);
    }
};

// Bind Listeners for Live Search Filtering
document.addEventListener('DOMContentLoaded', () => {
    ['sales', 'purchases', 'expenses', 'cashbook', 'timeline'].forEach(tab => {
        const searchInput = document.getElementById(`search-${tab}`);
        if(searchInput) searchInput.addEventListener('input', () => UI.applyFilters(tab));
    });
    
    // Master View Hook
    const searchMasterView = document.getElementById('search-master-view');
    if(searchMasterView) searchMasterView.addEventListener('input', () => UI.applyFilters('masters'));
    
    // Bottom Sheet Searches
    ['customers', 'suppliers', 'products'].forEach(type => {
        const input = document.getElementById(`search-${type}`);
        if(input) input.addEventListener('input', (e) => {
            const term = (e.target.value || '').toLowerCase();
            document.querySelectorAll(`#list-${type} li`).forEach(li => {
                li.style.display = (li.innerText || '').toLowerCase().includes(term) ? '' : 'none';
            });
        });
    });

    // ==========================================
    // HARDWARE BACK BUTTON GESTURE INTERCEPTOR
    // ==========================================
    window.addEventListener('popstate', () => {
        // FIXED: If this was a manual button click, ignore the back gesture completely
        if (window._ignoreNextPop) {
            window._ignoreNextPop = false;
            return;
        }

        let handled = false;
        
        // 1. Check if Side Drawer is open
        const drawer = document.getElementById('side-drawer');
        if (drawer && drawer.classList.contains('open')) {
            drawer.classList.remove('open');
            document.getElementById('side-drawer-overlay').classList.remove('open');
            handled = true;
        }
        
        // 2. Check if Bottom Sheets are open
        if (!handled) {
            const openSheets = document.querySelectorAll('.bottom-sheet.open');
            if (openSheets.length > 0) {
                openSheets.forEach(sheet => {
                    sheet.classList.remove('open');
                    setTimeout(() => sheet.classList.add('hidden'), 300);
                });
                const overlay = document.getElementById('sheet-overlay');
                if (overlay) {
                    overlay.classList.remove('open');
                    setTimeout(() => overlay.classList.add('hidden'), 300);
                }
                if(typeof app !== 'undefined' && app.state) app.state.currentReceiptId = null;
                handled = true;
            }
        }
        
        // 3. Check if Full-Screen Activities are open
        if (!handled) {
            const openActivities = document.querySelectorAll('.activity-screen.open');
            if (openActivities.length > 0) {
                openActivities.forEach(a => {
                    a.classList.remove('open');
                    setTimeout(() => a.classList.add('hidden'), 300);
                });
                UI.state.activeActivity = null;
            }
        }
    });
});
