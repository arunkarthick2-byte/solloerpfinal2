// ==========================================
// SOLLO ERP - DATABASE ENGINE (v5.2 Enterprise)
// ==========================================
const DB_NAME = 'SOLLO_ERP_DB';
const DB_VERSION = 8;
 // Upgraded version to ensure Accounts & Adjustments stores exist
let db;

const initDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            db = event.target.result;
            
            // Core Settings Stores
            if (!db.objectStoreNames.contains('firms')) db.createObjectStore('firms', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('businessProfile')) db.createObjectStore('businessProfile', { keyPath: 'firmId' });
            if (!db.objectStoreNames.contains('counters')) db.createObjectStore('counters', { keyPath: 'id' });
            
            // Master Stores
            if (!db.objectStoreNames.contains('items')) {
                let s = db.createObjectStore('items', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
            }
            if (!db.objectStoreNames.contains('ledgers')) {
                let s = db.createObjectStore('ledgers', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
            }
            if (!db.objectStoreNames.contains('accounts')) {
                let s = db.createObjectStore('accounts', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
            }
            
            // Transaction Stores
            if (!db.objectStoreNames.contains('sales')) {
                let s = db.createObjectStore('sales', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
            }
            if (!db.objectStoreNames.contains('purchases')) {
                let s = db.createObjectStore('purchases', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
            }
            if (!db.objectStoreNames.contains('receipts')) {
                let s = db.createObjectStore('receipts', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
            }
            if (!db.objectStoreNames.contains('expenses')) {
                let s = db.createObjectStore('expenses', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
            }
            if (!db.objectStoreNames.contains('adjustments')) {
                let s = db.createObjectStore('adjustments', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
                s.createIndex('itemId', 'itemId', { unique: false });
            }
        };

        request.onsuccess = (event) => { db = event.target.result; resolve(); };
        request.onerror = (event) => { console.error("IndexedDB error:", event.target.errorCode); reject(event.target.error); };
    });
};

// ==========================================
// STANDARD CRUD OPERATIONS
// ==========================================
const getAllRecords = (storeName) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
    });
};

const getRecordById = (storeName, id) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

const saveRecord = (storeName, data) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.put(data);
        request.onsuccess = () => resolve(data.id || data.firmId);
        request.onerror = () => reject(request.error);
    });
};

const deleteRecordById = (storeName, id) => {
    return new Promise(async (resolve, reject) => {
        try {
            // 1. Fetch the record first to identify linked impacts
            const oldRecord = await getRecordById(storeName, id);
            
            if (oldRecord && (storeName === 'sales' || storeName === 'purchases')) {
                // 2. CRITICAL: Await the stock reversal COMPLETELY before proceeding
                await reverseStockImpact(storeName, oldRecord);
                
                // 3. Batched cleanup of auto-generated receipts (Optimized & Collision Protected)
                const docNo = oldRecord.invoiceNo || oldRecord.poNo;
                // Grab the party ID based on whether it's a sale or purchase
                const partyId = storeName === 'sales' ? oldRecord.customerId : oldRecord.supplierId;
                
                if (docNo && partyId) {
                    const receipts = await getAllRecords('receipts');
                    // Add the strict ledgerId match to prevent cross-document deletion
                    const receiptsToDelete = receipts.filter(r => r.invoiceRef === docNo && r.ledgerId === partyId && r.isAutoGenerated);

                    if (receiptsToDelete.length > 0) {
                        await new Promise((resolveBatch, rejectBatch) => {
                            const t = db.transaction('receipts', 'readwrite');
                            const store = t.objectStore('receipts');
                            
                            // Delete all matched receipts within one single transaction
                            receiptsToDelete.forEach(r => store.delete(r.id));
                            
                            t.oncomplete = () => resolveBatch();
                            t.onerror = () => rejectBatch(t.error);
                        });
                    }
                }
            }

            // 4. Finally, delete the actual document only after all reversals finish
            const transaction = db.transaction(storeName, 'readwrite');
            const request = transaction.objectStore(storeName).delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        } catch (err) {
            console.error("Deletion engine failure:", err);
            reject(err);
        }
    });
};

const getAllFirms = () => getAllRecords('firms');

// ==========================================
// STRICT INVENTORY & INVOICE ENGINE
// ==========================================
const reverseStockImpact = async (storeName, record) => {
    if (record.status === 'Open') return; // Drafts do not reverse Stock
    const isReturn = record.documentType === 'return';
    const items = await getAllRecords('items');
    
    // CRITICAL FIX: Fallback to empty array if record items are missing (corrupted data)
    for (const row of (record.items || [])) {
        const dbItem = items.find(i => i.id === row.itemId);
        if (dbItem) {
            let qty = parseFloat(row.qty) || 0;
            // Reverse the math
            if (storeName === 'sales') {
                dbItem.stock += isReturn ? -qty : qty; 
            } else if (storeName === 'purchases') {
                dbItem.stock += isReturn ? qty : -qty; 
            }
            await saveRecord('items', dbItem);
        }
    }
};

const applyStockImpact = async (storeName, record) => {
    if (record.status === 'Open') return; // Drafts do not apply Stock
    const isReturn = record.documentType === 'return';
    const items = await getAllRecords('items');
    
    for (const row of (record.items || [])) {
        const dbItem = items.find(i => i.id === row.itemId);
        if (dbItem) {
            let qty = parseFloat(row.qty) || 0;
            // Apply the math
            if (storeName === 'sales') {
                dbItem.stock += isReturn ? qty : -qty; 
            } else if (storeName === 'purchases') {
                dbItem.stock += isReturn ? -qty : qty; 
                // Automatically update buy price to the latest rate
                if (!isReturn && row.rate > 0) dbItem.buyPrice = row.rate; 
            }
            await saveRecord('items', dbItem);
        }
    }
};

const saveInvoiceTransaction = async (storeName, data, isReturn) => {
    // 1. If Editing, Reverse previous stock impacts first
    const existingRecord = await getRecordById(storeName, data.id);
    if (existingRecord) {
        await reverseStockImpact(storeName, existingRecord);
        
        // Delete old auto-receipts to recreate them fresh (Collision Protected)
        const docNo = existingRecord.invoiceNo || existingRecord.poNo;
        const partyId = storeName === 'sales' ? existingRecord.customerId : existingRecord.supplierId;
        
        if (docNo && partyId) {
            const receipts = await getAllRecords('receipts');
            for (const r of receipts) {
                if (r.invoiceRef === docNo && r.ledgerId === partyId && r.isAutoGenerated) {
                    await new Promise((res) => {
                        const t = db.transaction('receipts', 'readwrite');
                        t.objectStore('receipts').delete(r.id).onsuccess = res;
                    });
                }
            }
        }
    }

    // 2. Apply New Stock Impacts
    await applyStockImpact(storeName, data);

    // 3. Save the actual Invoice/PO document
    await saveRecord(storeName, data);

    // 4. Generate Auto-Receipt if amount is paid instantly
    if (data.amountPaid > 0) {
        const receiptData = {
            id: 'auto-rec-' + data.id,
            firmId: data.firmId,
            date: data.date,
            ledgerId: storeName === 'sales' ? data.customerId : data.supplierId,
            ledgerName: storeName === 'sales' ? data.customerName : data.supplierName,
            type: storeName === 'sales' ? (isReturn ? 'out' : 'in') : (isReturn ? 'in' : 'out'),
            amount: data.amountPaid,
            mode: data.paymentMode || 'Cash',
            accountId: data.accountId || 'cash',
            ref: '',
            desc: `${isReturn ? 'Refund for' : 'Payment against'} ${data.invoiceNo || data.poNo}`,
            invoiceRef: data.invoiceNo || data.poNo,
            isAutoGenerated: true
        };
        await saveRecord('receipts', receiptData);
    }
};

// ==========================================
// SMART AUTO-NUMBERING ENGINE
// ==========================================
const getNextDocumentNumber = async (type, prefix) => {
    const storeName = type === 'sales' ? 'sales' : 'purchases';
    const records = await getAllRecords(storeName);
    
    // Safety check: Only look at active firm
    const firmId = typeof app !== 'undefined' && app.state ? app.state.firmId : 'firm1';
    const firmRecords = records.filter(r => r.firmId === firmId);
    
    let maxNumber = 0;

    firmRecords.forEach(record => {
        const docNo = (type === 'sales' ? record.invoiceNo : (record.poNo || record.invoiceNo)) || ''; 
        
        if (docNo.startsWith(prefix + '-')) {
            const numPart = docNo.replace(prefix + '-', '');
            const parsedNum = parseInt(numPart, 10);
            
            if (!isNaN(parsedNum) && parsedNum > maxNumber) {
                maxNumber = parsedNum;
            }
        }
    });

    const nextNumber = maxNumber + 1;
    const paddedNumber = String(nextNumber).padStart(4, '0');
    return `${prefix}-${paddedNumber}`;
};

// ==========================================
// LEDGER / KHATA ENGINE
// ==========================================
const getKhataStatement = async (partyId, partyType) => {
    const ledger = await getRecordById('ledgers', partyId);
    const firmId = typeof app !== 'undefined' && app.state ? app.state.firmId : 'firm1';
    
    let openingBalance = parseFloat(ledger ? ledger.openingBalance : 0) || 0;
    
    // Mathematical signs for ledger: Positive means "We are owed (Receive)", Negative means "We owe them (Pay)"
    if (partyType === 'Customer') {
        openingBalance = ledger.balanceType === 'To Pay / Credit' ? -openingBalance : openingBalance;
    } else {
        openingBalance = ledger.balanceType === 'To Receive / Debit' ? -openingBalance : openingBalance;
    }

    let timeline = [];
    
    if (openingBalance !== 0) {
        timeline.push({
            id: 'open-bal',
            date: 'Opening',
            desc: 'Opening Balance',
            amount: Math.abs(openingBalance),
            isInvoice: openingBalance > 0, 
            impact: openingBalance
        });
    }

    const sales = (await getAllRecords('sales')).filter(s => s.firmId === firmId && s.customerId === partyId && s.status !== 'Open');
    const purchases = (await getAllRecords('purchases')).filter(p => p.firmId === firmId && p.supplierId === partyId && p.status !== 'Open');
    const receipts = (await getAllRecords('receipts')).filter(r => r.firmId === firmId && r.ledgerId === partyId);

    // Build Sales timeline
    sales.forEach(s => {
        const isReturn = s.documentType === 'return';
        timeline.push({
            id: s.id,
            date: s.date,
            desc: isReturn ? `Credit Note (${s.invoiceNo})` : `Sales Invoice (${s.invoiceNo})`,
            amount: s.grandTotal,
            isInvoice: !isReturn, 
            impact: isReturn ? -s.grandTotal : s.grandTotal
        });
    });

    // Build Purchase timeline
    purchases.forEach(p => {
        const isReturn = p.documentType === 'return';
        timeline.push({
            id: p.id,
            date: p.date,
            desc: isReturn ? `Debit Note (${p.poNo || p.invoiceNo})` : `Purchase Bill (${p.poNo || p.invoiceNo})`,
            amount: p.grandTotal,
            isInvoice: !isReturn,
            impact: isReturn ? -p.grandTotal : p.grandTotal // CRITICAL FIX: Purchase increases debt to supplier
        });
    });

    // Build Receipts timeline
    receipts.forEach(r => {
        const isMoneyIn = r.type === 'in';
        let impact = 0;
        
        // CRITICAL FIX: Math accurately reflects debt depending on party type
        if (partyType === 'Customer') {
            impact = isMoneyIn ? -r.amount : r.amount;
        } else {
            impact = isMoneyIn ? r.amount : -r.amount; 
        }
        
        timeline.push({
            id: r.id,
            date: r.date,
            desc: r.desc || (isMoneyIn ? 'Payment Received' : 'Payment Made'),
            amount: r.amount,
            isInvoice: false,
            impact: impact 
        });
    });

    // Sort chronologically
    timeline.sort((a, b) => {
        if (a.id === 'open-bal') return -1;
        if (b.id === 'open-bal') return 1;
        return new Date(a.date) - new Date(b.date);
    });

    // Compute Running Balance
    let runningBalance = 0;
    timeline.forEach(t => {
        runningBalance += t.impact;
        t.runningBalance = runningBalance;
    });

    return {
        finalBalance: runningBalance,
        timeline: timeline
    };
};

const getGlobalTimeline = async (firmId) => {
    let timeline = [];
    const sales = (await getAllRecords('sales')).filter(r => r.firmId === firmId && r.status !== 'Open');
    const purchases = (await getAllRecords('purchases')).filter(r => r.firmId === firmId && r.status !== 'Open');
    const receipts = (await getAllRecords('receipts')).filter(r => r.firmId === firmId);
    const expenses = (await getAllRecords('expenses')).filter(r => r.firmId === firmId);

    sales.forEach(s => {
        const isReturn = s.documentType === 'return';
        timeline.push({ id: s.id, date: s.date, type: isReturn ? 'IN' : 'OUT', party: s.customerName, ref: s.invoiceNo, qty: `${isReturn ? '+' : ''}${(s.items || []).length} items`, amount: s.grandTotal, mode: 'Credit', desc: `${isReturn ? 'Return from' : 'Sale to'} ${s.customerName}` });
    });

    purchases.forEach(p => {
        const isReturn = p.documentType === 'return';
        timeline.push({ id: p.id, date: p.date, type: isReturn ? 'OUT' : 'IN', party: p.supplierName, ref: p.poNo || p.invoiceNo, qty: `${isReturn ? '-' : ''}${(p.items || []).length} items`, amount: p.grandTotal, mode: 'Credit', desc: `${isReturn ? 'Return to' : 'Purchase from'} ${p.supplierName}` });
    });

    receipts.forEach(r => {
        timeline.push({ id: r.id, date: r.date, type: r.type, amount: r.amount, mode: r.mode, desc: `Party: ${r.ledgerName}` });
    });

    expenses.forEach(e => {
        timeline.push({ id: e.id, date: e.date, type: 'out', amount: parseFloat(e.amount), mode: 'Cash', desc: `Expense: ${e.category}` });
    });

    return timeline.sort((a, b) => new Date(b.date) - new Date(a.date));
};

// ==========================================
// BULK EXPORT ENGINE
// ==========================================
const exportDatabase = async () => {
    const stores = ['firms', 'businessProfile', 'counters', 'items', 'ledgers', 'sales', 'purchases', 'receipts', 'expenses', 'accounts', 'adjustments'];
    const backupData = {};
    for (const store of stores) {
        backupData[store] = await getAllRecords(store);
    }
    return backupData;
};

const importDatabase = async (parsedData) => {
    const stores = Object.keys(parsedData);
    return new Promise((resolve, reject) => {
        // Filter out obsolete stores to prevent transaction crashes
        const validStores = stores.filter(store => db.objectStoreNames.contains(store));
        
        if (validStores.length === 0) return reject(new Error("No valid data stores found in backup."));
        
        const transaction = db.transaction(validStores, 'readwrite');
        validStores.forEach(storeName => {
            const store = transaction.objectStore(storeName);
            store.clear(); 
            parsedData[storeName].forEach(record => {
                store.put(record);
            });
        });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};
