// Global Multi-Firm Cash Drawer Helpers
window.getCashAccountId = (firmId) => {
    const f = firmId || (window.app && window.app.state && window.app.state.firmId) || 'firm1';
    return f === 'firm1' ? 'cash' : `cash_${f}`;
};
window.isCashAccountId = (id) => {
    const s = String(id || '');
    return !s || s === 'cash' || s.startsWith('cash_');
};

// ==========================================
// SOLLO ERP - DATABASE ENGINE (v6.1 Enterprise)
// ==========================================
const DB_NAME = 'SOLLO_ERP_DB';
// ENTERPRISE FIX: Jumped to Version 20 to break the browser deadlock and forcefully build all missing tables!
const DB_VERSION = 96;
let db;
let initDBPromise = null;
// --- ENTERPRISE FIX: RESILIENT CROSS-TAB SYNC ENGINE ---
window.dbChannel = null;
let crossTabSyncTimer = null;

window.triggerCrossTabSync = () => {
    if (!window.dbChannel) return;
    clearTimeout(crossTabSyncTimer);
    crossTabSyncTimer = setTimeout(() => {
        try {
            window.dbChannel.postMessage('SYNC_REFRESH');
        } catch (e) {
            console.warn("BroadcastChannel postMessage failed:", e);
        }
    }, 500); 
};

try {
    if (window.dbChannel) {
        window.dbChannel.close();
    }
    window.dbChannel = new BroadcastChannel('sollo_db_channel');
    window.dbChannel.onmessage = (event) => {
        if (event.data === 'SYNC_REFRESH') {
            // Guard: Only sync if database is fully initialized
            if (typeof db === 'undefined' || !db) return;
            
            console.log("🔄 Cross-Tab Sync Triggered! Updating local UI...");
            if (window.AppCache) {
                window.AppCache.items = null;
                window.AppCache.ledgers = null;
                window.AppCache.accounts = null;
                window.AppCache.sales = null;
                window.AppCache.purchases = null;
                window.AppCache.receipts = null;
                window.AppCache.expenses = null;
                window.AppCache.adjustments = null;
            }
            if (window.app && typeof window.app.refreshAll === 'function') {
                window.app.refreshAll(true);
            }
        }
    };
} catch(e) {
    console.warn("BroadcastChannel initialization skipped (unsupported environment).");
}

const initDB = () => {
    return new Promise(async (resolve, reject) => {
        // STRICT ERP LOGIC: Force the browser to lock this data permanently so it never gets wiped when the phone is full!
        if (navigator.storage && navigator.storage.persist) {
            try {
                const isPersisted = await navigator.storage.persist();
                const isStandalonePwa = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
                if (isPersisted) console.log("🔒 ERP Vault Locked: Data Persistence Granted.");
                else if (isStandalonePwa) console.warn("⚠️ Persistence denied by browser. Data may be at risk if storage gets full.");

                // 🚨 ENTERPRISE UPGRADE: STORAGE QUOTA SHIELD
                // Continuously monitors the phone's hard drive. If the phone hits 100% capacity, IndexedDB will silently drop data!
                if (navigator.storage.estimate) {
                    const est = await navigator.storage.estimate();
                    // 🚨 CRITICAL FIX: Prevent Division by Zero in Incognito/Privacy Mode!
                    const percentage = est.quota > 0 ? (est.usage / est.quota) * 100 : 0;
                    if (percentage > 95 && !sessionStorage.getItem('sollo_storage_warned')) {
                        sessionStorage.setItem('sollo_storage_warned', '1');
                        if (window.Utils) window.Utils.alertModal("Your device storage is over 95% full! The database may fail to save new invoices. Please free up space immediately.", "⚠️ STORAGE CRITICAL");
                    }
                }
            } catch (e) { console.error("Persistence check failed:", e); }
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        // ENTERPRISE FIX: The Database Deadlock Shield! (V2 - No Infinite Loops)
        // Uses BroadcastChannel to tell ghost tabs to close their DB connections instantly!
        request.onblocked = () => {
            console.warn("🔒 IndexedDB version conflict detected across open tabs.");
            if (window.Utils && typeof window.Utils.showToast === 'function') {
                window.Utils.showToast("Database update pending. Please refresh this page.");
            }
        };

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
            // NEW: Simple Master Stores
            if (!db.objectStoreNames.contains('units')) db.createObjectStore('units', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('expenseCategories')) db.createObjectStore('expenseCategories', { keyPath: 'id' });
            
            // ENTERPRISE UPGRADE: Recycle Bin Store
            if (!db.objectStoreNames.contains('trash')) {
                let s = db.createObjectStore('trash', { keyPath: 'id' });
                s.createIndex('firmId', 'firmId', { unique: false });
            }

            // 🚀 ENTERPRISE UPGRADE: Compound Indexes for O(1) Date Filtering!
            const storesToUpgrade = ['sales', 'purchases', 'receipts', 'expenses'];
            storesToUpgrade.forEach(storeName => {
                if (db.objectStoreNames.contains(storeName)) {
                    const store = event.target.transaction.objectStore(storeName);
                    // Build a dual-index that connects the Company ID and the Date together
                    if (!store.indexNames.contains('firmId_date')) {
                        store.createIndex('firmId_date', ['firmId', 'date'], { unique: false });
                    }
                    if (storeName === 'sales' && !store.indexNames.contains('firmId_customerId')) {
                        store.createIndex('firmId_customerId', ['firmId', 'customerId'], { unique: false });
                    }
                    if (storeName === 'purchases' && !store.indexNames.contains('firmId_supplierId')) {
                        store.createIndex('firmId_supplierId', ['firmId', 'supplierId'], { unique: false });
                    }
                    if (storeName === 'receipts' && !store.indexNames.contains('firmId_ledgerId')) {
                        store.createIndex('firmId_ledgerId', ['firmId', 'ledgerId'], { unique: false });
                    }
                }
            });
        };

        request.onsuccess = (event) => { 
            db = event.target.result; 
            
            // 🚨 ENTERPRISE FIX: The Native Deadlock Shield!
            // If the user opens the app in Tab B, Tab A will automatically close its database so Tab B doesn't permanently freeze!
            db.onversionchange = () => {
                console.warn("⚠️ Database upgrading in another tab. Closing local connection to prevent deadlock!");
                db.close();
                db = null;
                initDBPromise = null;
            };
            resolve();
        };
        request.onerror = (event) => { console.error("IndexedDB error:", event.target.errorCode); reject(event.target.error); };
    });
};
const ensureDB = async () => {
    if (db) return db;
    if (!initDBPromise) {
        initDBPromise = initDB().catch(err => {
            initDBPromise = null;
            throw err;
        });
    }
    await initDBPromise;
    return db;
};

const getAllRecords = async (storeName, indexName = null, indexValue = null) => {
    await ensureDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        
        // ENTERPRISE UPGRADE: Native Indexed Queries (RAM Saver)
        // If an index is provided (like firmId), only fetch those specific records!
        let request;
        // ENTERPRISE FIX: Replaced 'indexValue' with strict undefined/null checks!
        // This prevents the engine from dumping the entire database into RAM if you search for a legitimate value of '0' or 'false'!
        if (indexName && indexValue !== undefined && indexValue !== null && store.indexNames.contains(indexName)) {
            const index = store.index(indexName);
            request = index.getAll(indexValue);
        } else {
            request = store.getAll(); // Fallback to full scan if no index is passed
        }
        
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
    });
};

const getRecordById = async (storeName, id) => {
    if (id === null || id === undefined || id === '' || Number.isNaN(id)) {
        return undefined;
    }
    await ensureDB();
    return new Promise((resolve, reject) => {
        
        if (!db) return resolve(undefined);
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.get(id);
        
        request.onsuccess = () => {
            if (request.result !== undefined) {
                resolve(request.result);
            } else {
                // STRICT ERP LOGIC: IndexedDB Type Fallback! 
                // Prevents old Number IDs from becoming untouchable ghosts when searched with String IDs from HTML.
                if (typeof id === 'string') {
                    const numId = Number(id);
                    // ENTERPRISE FIX: Prevent empty strings from converting to 0 and fetching the wrong ghost record!
                    if (id.trim() !== '' && !isNaN(numId) && String(numId) === id.trim()) {
                        const fallbackReq = store.get(numId);
                        fallbackReq.onsuccess = () => resolve(fallbackReq.result);
                        fallbackReq.onerror = () => resolve(undefined);
                        return;
                    }
                } else if (typeof id === 'number') {
                    const strId = String(id);
                    const fallbackReq = store.get(strId);
                    fallbackReq.onsuccess = () => resolve(fallbackReq.result);
                    fallbackReq.onerror = () => resolve(undefined);
                    return;
                }
                resolve(undefined);
            }
        };
        request.onerror = () => reject(request.error);
    });
};

const sanitizeRecordForStore = (storeName, data) => {
    if (!data || typeof data !== 'object' || storeName === 'trash') return data;
    const normDate = (v) => {
        if (!v || typeof v !== 'string') return v;
        const s = v.trim();
        if (!s) return '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
        if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 10);
        const ymdSlash = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
        if (ymdSlash) return `${ymdSlash[1]}-${ymdSlash[2].padStart(2, '0')}-${ymdSlash[3].padStart(2, '0')}`;
        const dmy = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
        if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
        return s;
    };
    ['date', 'orderDate', 'shippedDate', 'completedDate'].forEach(k => {
        if (data[k] !== undefined && data[k] !== null) data[k] = normDate(data[k]);
    });
    ['gst', 'gstin', 'customerGst', 'supplierGst'].forEach(k => {
        if (typeof data[k] === 'string') data[k] = data[k].trim().toUpperCase();
    });
    ['name', 'customerName', 'supplierName', 'invoiceNo', 'poNo', 'orderNo', 'receiptNo', 'hsn', 'uom'].forEach(k => {
        if (typeof data[k] === 'string') data[k] = data[k].trim();
    });
    ['grandTotal', 'subtotal', 'totalGst', 'cgstTotal', 'sgstTotal', 'igstTotal', 'amount', 'openingBalance', 'stock', 'stockGst', 'stockNonGst', 'buyPrice', 'sellPrice', 'price', 'discount', 'freight', 'freightAmount'].forEach(k => {
        if (data[k] !== undefined && data[k] !== null && data[k] !== '') {
            const n = parseFloat(data[k]);
            data[k] = Number.isFinite(n) ? n : 0;
        }
    });
    if (Array.isArray(data.items)) {
        data.items.forEach(it => {
            if (!it || typeof it !== 'object') return;
            if (typeof it.name === 'string') it.name = it.name.trim();
            if (typeof it.hsn === 'string') it.hsn = it.hsn.trim().toUpperCase();
            if (typeof it.uom === 'string') it.uom = it.uom.trim();
            ['qty', 'rate', 'gstPercent', 'buyPrice'].forEach(k => {
                if (it[k] !== undefined && it[k] !== null && it[k] !== '') {
                    const n = parseFloat(it[k]);
                    it[k] = Number.isFinite(n) ? n : 0;
                }
            });
        });
    }
    return data;
};
const saveRecord = async (storeName, data) => {
    await ensureDB();
    sanitizeRecordForStore(storeName, data);
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        
        // STRICT ERP LOGIC: ALWAYS update the timestamp on every save/edit so Cloud Sync doesn't overwrite new data!
        data._lastModified = new Date().toISOString();
        
        const handleWriteErr = (err) => {
            console.error("Database write error on store:", storeName, err);
            if (err && err.name === 'QuotaExceededError') {
                if (window.Utils) window.Utils.alertModal("Device storage is completely full! Empty your recycle bin or delete photos to save data.", "🚨 STORAGE FULL");
            } else {
                if (window.Utils) window.Utils.showToast("⚠️ Save failed. Please try again.");
            }
            reject(err || new Error('IndexedDB write failed'));
        };
        const request = store.put(data);
        request.onerror = (event) => handleWriteErr(event.target.error);
        transaction.oncomplete = () => {
            if (window.triggerCrossTabSync) window.triggerCrossTabSync();
            resolve(data.id || data.firmId);
        };
        transaction.onerror = () => handleWriteErr(transaction.error);
        transaction.onabort = () => handleWriteErr(transaction.error || new Error('IndexedDB transaction aborted'));
    });
};

const deleteRecordById = async (storeName, id) => {
    await ensureDB();
    const oldRecord = await getRecordById(storeName, id);
    if (!oldRecord) return;
    
    if (storeName === 'ledgers') {
        const [relatedSales, relatedPurchases, relatedReceipts] = await Promise.all([
            getAllRecords('sales', 'firmId', oldRecord.firmId),
            getAllRecords('purchases', 'firmId', oldRecord.firmId),
            getAllRecords('receipts', 'firmId', oldRecord.firmId)
        ]);
        if (
            relatedSales.some(s => String(s.customerId) === String(id)) ||
            relatedPurchases.some(p => String(p.supplierId) === String(id)) ||
            relatedReceipts.some(r => String(r.ledgerId) === String(id))
        ) {
            if (window.Utils) await window.Utils.alertModal(`Cannot delete ${oldRecord.name}. There are invoices or payment receipts attached to this party.`, "⚠️ INTEGRITY LOCK");
            return false;
        }
    } else if (storeName === 'items') {
        const checkItemUsage = (store) => new Promise((resolve) => {
            const os = db.transaction(store, 'readonly').objectStore(store);
            const hasFirmKey = oldRecord.firmId !== undefined && oldRecord.firmId !== null && oldRecord.firmId !== '';
            const request = (hasFirmKey && os.indexNames.contains('firmId'))
                ? os.index('firmId').openCursor(IDBKeyRange.only(oldRecord.firmId))
                : os.openCursor();
            request.onsuccess = (e) => {
                const cursor = e.target.result;
                if (!cursor) return resolve(false);
                if (store === 'adjustments') {
                    if (String(cursor.value.itemId) === String(id)) return resolve(true);
                } else if ((cursor.value.items || []).some(row => String(row.itemId) === String(id) || String(row.id) === String(id))) {
                    return resolve(true);
                }
                cursor.continue();
            };
            request.onerror = () => resolve(false);
        });
        if (await checkItemUsage('sales') || await checkItemUsage('purchases') || await checkItemUsage('adjustments') || await checkItemUsage('expenses')) {
            if (window.Utils) await window.Utils.alertModal(`Cannot delete ${oldRecord.name}. This product is used in historical invoices.`, "⚠️ INTEGRITY LOCK");
            return false;
        }
    }

    const atomicPuts = [];
    const atomicDeletes = [];

    if (['sales', 'purchases', 'adjustments', 'expenses'].includes(storeName)) {
        const affectsStock = oldRecord.status !== 'Open' && oldRecord.status !== 'Cancelled';
        if (affectsStock) {
            const isReturn = oldRecord.documentType === 'return';
            const isNonGST = oldRecord.invoiceType === 'Non-GST'; 
            const rowsToProcess = storeName === 'adjustments' ? [oldRecord] : (oldRecord.items || []);
            const itemIds = [...new Set(rowsToProcess.map(row => String(row.itemId || row.id)))];
            const itemsSnapshot = (await Promise.all(itemIds.map(i => getRecordById('items', i)))).filter(Boolean);
            
            rowsToProcess.forEach(row => {
                const dbItem = itemsSnapshot.find(i => String(i.id) === String(row.itemId || row.id));
                if (dbItem && !dbItem.skipStockTracking) {
                    let qty = Math.abs(parseFloat(row.qty) || 0); 
                    let impact = storeName === 'sales' ? (isReturn ? -qty : qty) : storeName === 'purchases' ? (isReturn ? qty : -qty) : storeName === 'adjustments' ? (oldRecord.type === 'add' ? -qty : qty) : qty;
                    if (storeName === 'purchases' && !isReturn && parseFloat(row.rate) > 0 && qty > 0) {
                        let oldDiscountRatio = 0;
                        const oldSubtotal = (oldRecord.items || []).reduce((sum, item) => sum + (Math.abs(parseFloat(item.qty) || 0) * (parseFloat(item.rate) || 0)), 0);
                        if (oldRecord.discount > 0 && oldSubtotal > 0) oldDiscountRatio = oldRecord.discountType === '%' ? (oldRecord.discount / 100) : (oldRecord.discount / oldSubtotal);
                        const oldUnitPrice = Math.max(0, parseFloat(row.rate) * (1 - oldDiscountRatio));
                        const currStock = Math.max(0, parseFloat(dbItem.stock) || 0);
                        const currPrice = Math.max(0, parseFloat(dbItem.buyPrice) || 0);
                        const remStock = currStock - qty;
                        if (remStock > 0.0001 && currPrice > 0) {
                            const revPrice = ((currStock * currPrice) - (qty * oldUnitPrice)) / remStock;
                            const maxReasonable = Math.max(currPrice, oldUnitPrice) * 3;
                            if (Number.isFinite(revPrice) && revPrice > 0 && revPrice <= maxReasonable) {
                                dbItem.buyPrice = Math.round(revPrice * 100) / 100;
                            }
                        }
                    }
                    let targetPoolIsNonGST = storeName === 'adjustments' ? oldRecord.pool !== 'gst' : isNonGST;
                    let impactInPaise = Math.round(impact * 100);

                    const curGst = isNaN(parseFloat(dbItem.stockGst)) ? (parseFloat(dbItem.stock) || 0) : parseFloat(dbItem.stockGst);
                    const curNonGst = parseFloat(dbItem.stockNonGst) || 0;
                    if (targetPoolIsNonGST) {
                        dbItem.stockGst = curGst;
                        dbItem.stockNonGst = (Math.round(curNonGst * 100) + impactInPaise) / 100;
                    } else {
                        dbItem.stockGst = (Math.round(curGst * 100) + impactInPaise) / 100;
                        dbItem.stockNonGst = curNonGst;
                    }
                    dbItem.stock = (Math.round((parseFloat(dbItem.stockGst)||0)*100) + Math.round((parseFloat(dbItem.stockNonGst)||0)*100)) / 100;
                }
            });
            itemsSnapshot.forEach(item => atomicPuts.push({ store: 'items', data: item }));
        }
        
        const uniqueRefs = [...new Set([oldRecord.orderNo, oldRecord.invoiceNo, oldRecord.poNo, oldRecord.expenseNo, oldRecord.id].filter(Boolean).map(String))];
        const partyId = storeName === 'sales' ? oldRecord.customerId : (storeName === 'purchases' ? oldRecord.supplierId : null);
        if ((partyId || storeName === 'expenses') && uniqueRefs.length > 0) {
            const receipts = await getAllRecords('receipts', 'firmId', oldRecord.firmId);
            receipts.forEach(r => {
                const rRefs = String(r.invoiceRef || '').split(',').map(x => x.trim());
                const lRefs = String(r.linkedInvoice || '').split(',').map(x => x.trim());
                    const isDirectExpRec = storeName === 'expenses' && String(r.id) === ('exp-rec-' + String(oldRecord.id));
                    const hasMatch = isDirectExpRec || rRefs.some(ref => uniqueRefs.includes(ref)) || lRefs.some(ref => uniqueRefs.includes(ref));
                    if (hasMatch && (!partyId || String(r.ledgerId) === String(partyId))) {
                        if (r.isAutoGenerated) {
                            if (rRefs.length > 1 || lRefs.length > 1) {
                                r.invoiceRef = rRefs.filter(ref => ref && !uniqueRefs.includes(ref)).join(', ');
                                r.linkedInvoice = lRefs.filter(ref => ref && !uniqueRefs.includes(ref)).join(', ');
                                if (r.allocationMap) {
                                    uniqueRefs.forEach(ref => {
                                        if (r.allocationMap[ref] !== undefined) {
                                            r.amount = Number(Math.max(0, (parseFloat(r.amount) || 0) - (parseFloat(r.allocationMap[ref]) || 0)).toFixed(2));
                                            delete r.allocationMap[ref];
                                        }
                                    });
                                }
                                if ((!r.invoiceRef && !r.linkedInvoice) || (parseFloat(r.amount) || 0) <= 0.009) {
                                    atomicDeletes.push({ store: 'receipts', id: r.id, trashData: storeName === 'expenses' ? null : r });
                                } else {
                                    atomicPuts.push({ store: 'receipts', data: r });
                                }
                            } else {
                                atomicDeletes.push({ store: 'receipts', id: r.id, trashData: storeName === 'expenses' ? null : r });
                            }
                        } else if (storeName !== 'expenses') {
                            r.invoiceRef = rRefs.filter(ref => ref && !uniqueRefs.includes(ref)).join(', ');
                            r.linkedInvoice = lRefs.filter(ref => ref && !uniqueRefs.includes(ref)).join(', ');
                            if (r.allocationMap) {
                                uniqueRefs.forEach(ref => {
                                    if (r.allocationMap[ref] !== undefined) delete r.allocationMap[ref];
                                });
                            }
                            atomicPuts.push({ store: 'receipts', data: r });
                        }
                    }
            });
        }
    } else if (storeName === 'accounts') {
        const defaultCashId = window.getCashAccountId(oldRecord.firmId);
        const receipts = await getAllRecords('receipts', 'firmId', oldRecord.firmId);
        receipts.forEach(r => { if (String(r.accountId) === String(oldRecord.id)) { r.accountId = defaultCashId; atomicPuts.push({ store: 'receipts', data: r }); }});
        const expenses = await getAllRecords('expenses', 'firmId', oldRecord.firmId);
        expenses.forEach(e => { if (String(e.accountId) === String(oldRecord.id)) { e.accountId = defaultCashId; atomicPuts.push({ store: 'expenses', data: e }); }});
    }

    atomicDeletes.push({ store: storeName, id: oldRecord.id, trashData: storeName !== 'trash' ? oldRecord : null });
    await executeAtomicBatch(atomicPuts, atomicDeletes);
    if (window.AppCache) { window.AppCache.items = null; window.AppCache.ledgers = null; window.AppCache.accounts = null; window.AppCache[storeName] = null; window.AppCache.receipts = null; }
};

const getAllFirms = () => getAllRecords('firms');

// 🚀 ENTERPRISE UPGRADE: High-Speed Date Range Fetcher
const getRecordsByDateRange = async (storeName, firmId, startDate, endDate) => {
    await ensureDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        
        if (!store.indexNames.contains('firmId_date')) {
            // Failsafe: If the database hasn't upgraded yet, fall back to the old method
            return getAllRecords(storeName, 'firmId', firmId).then(records => {
                resolve(records.filter(r => r.date >= startDate && r.date <= endDate));
            });
        }

        // Open the hard drive ONLY to the exact dates requested
        const index = store.index('firmId_date');
        const keyRange = IDBKeyRange.bound([firmId, startDate], [firmId, endDate]);
        const request = index.getAll(keyRange);

        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
    });
};
window.getRecordsByDateRange = getRecordsByDateRange;
const getRecordsByParty = async (storeName, firmId, partyId) => {
    await ensureDB();
    const indexMap = { sales: 'firmId_customerId', purchases: 'firmId_supplierId', receipts: 'firmId_ledgerId' };
    const fieldMap = { sales: 'customerId', purchases: 'supplierId', receipts: 'ledgerId' };
    const indexName = indexMap[storeName];
    const fieldName = fieldMap[storeName];
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        if (!indexName || !store.indexNames.contains(indexName)) {
            return getAllRecords(storeName, 'firmId', firmId).then(records => {
                resolve(records.filter(r => String(r[fieldName]) === String(partyId)));
            }).catch(reject);
        }
        const index = store.index(indexName);
        const keysToQuery = [partyId];
        const strId = String(partyId);
        if (strId !== partyId) keysToQuery.push(strId);
        const numId = Number(strId);
        if (strId.trim() !== '' && !Number.isNaN(numId) && String(numId) === strId.trim() && !keysToQuery.includes(numId)) {
            keysToQuery.push(numId);
        }
        const seen = new Map();
        let pending = keysToQuery.length;
        keysToQuery.forEach(k => {
            const req = index.getAll([firmId, k]);
            req.onsuccess = () => {
                (req.result || []).forEach(rec => seen.set(String(rec.id), rec));
                pending--;
                if (pending === 0) resolve(Array.from(seen.values()));
            };
            req.onerror = () => reject(req.error);
        });
    });
};
window.getRecordsByParty = getRecordsByParty;

// ==========================================
// STRICT INVENTORY & INVOICE ENGINE
// ==========================================
const saveInvoiceTransaction = async (storeName, data, extraPuts = []) => {
    if (data.customerName) data.customerName = data.customerName.replace(/\b\w/g, c => c.toUpperCase());
    if (data.supplierName) data.supplierName = data.supplierName.replace(/\b\w/g, c => c.toUpperCase());
    if (data.items) {
        data.items.forEach(item => {
            if (item.hsn) item.hsn = String(item.hsn).toUpperCase().trim();
            if (item.name) item.name = item.name.replace(/\b\w/g, c => c.toUpperCase());
        });
    }

    const existingRecord = await getRecordById(storeName, data.id);
    if (existingRecord) data.id = existingRecord.id;
    
    // 1. CREATE ATOMIC RAM VAULT
    const atomicPuts = [];
    const atomicDeletes = [];

    const newDataItems = storeName === 'adjustments' ? [String(data.itemId)] : (data.items || []).map(row => String(row.itemId || row.id));
    const oldDataItems = existingRecord ? (storeName === 'adjustments' ? [String(existingRecord.itemId)] : (existingRecord.items || []).map(row => String(row.itemId || row.id))) : [];
    const allItemIds = [...new Set([...newDataItems, ...oldDataItems].filter(Boolean))];
    const itemsSnapshot = (await Promise.all(allItemIds.map(id => getRecordById('items', id)))).filter(Boolean);
    const getRamItem = (id) => itemsSnapshot.find(i => String(i.id) === String(id));

    // 2. REVERSE OLD STOCK IN RAM
    const oldAffectsStock = existingRecord && existingRecord.status !== 'Open' && existingRecord.status !== 'Cancelled';
    if (oldAffectsStock) {
        const isReturn = existingRecord.documentType === 'return';
        const isNonGST = existingRecord.invoiceType === 'Non-GST'; 
        const rowsToProcess = storeName === 'adjustments' ? [existingRecord] : (existingRecord.items || []);
        
        rowsToProcess.forEach(row => {
            const dbItem = getRamItem(row.itemId || row.id);
            if (dbItem && !dbItem.skipStockTracking) {
                let qty = Math.abs(parseFloat(row.qty) || 0); 
                let impact = storeName === 'sales' ? (isReturn ? -qty : qty) : storeName === 'purchases' ? (isReturn ? qty : -qty) : storeName === 'adjustments' ? (existingRecord.type === 'add' ? -qty : qty) : qty;
                let targetPoolIsNonGST = storeName === 'adjustments' ? existingRecord.pool !== 'gst' : isNonGST;
                let impactInPaise = Math.round(impact * 100);

                if (storeName === 'purchases' && !isReturn && parseFloat(row.rate) > 0 && qty > 0) {
                    let oldDiscountRatio = 0;
                    const oldSubtotal = (existingRecord.items || []).reduce((sum, item) => sum + (Math.abs(parseFloat(item.qty) || 0) * (parseFloat(item.rate) || 0)), 0);
                    if (existingRecord.discount > 0 && oldSubtotal > 0) oldDiscountRatio = existingRecord.discountType === '%' ? (existingRecord.discount / 100) : (existingRecord.discount / oldSubtotal);
                    const oldUnitPrice = Math.max(0, parseFloat(row.rate) * (1 - oldDiscountRatio));
                    const currStock = Math.max(0, parseFloat(dbItem.stock) || 0);
                    const currPrice = Math.max(0, parseFloat(dbItem.buyPrice) || 0);
                    const remStock = currStock - qty;
                    if (remStock > 0.0001 && currPrice > 0) {
                        const revPrice = ((currStock * currPrice) - (qty * oldUnitPrice)) / remStock;
                        const maxReasonable = Math.max(currPrice, oldUnitPrice) * 3;
                        if (Number.isFinite(revPrice) && revPrice > 0 && revPrice <= maxReasonable) {
                            dbItem.buyPrice = Math.round(revPrice * 100) / 100;
                        }
                    }
                }
                const curGst = isNaN(parseFloat(dbItem.stockGst)) ? (parseFloat(dbItem.stock) || 0) : parseFloat(dbItem.stockGst);
                const curNonGst = parseFloat(dbItem.stockNonGst) || 0;
                if (targetPoolIsNonGST) {
                    dbItem.stockGst = curGst;
                    dbItem.stockNonGst = (Math.round(curNonGst * 100) + impactInPaise) / 100;
                } else {
                    dbItem.stockGst = (Math.round(curGst * 100) + impactInPaise) / 100;
                    dbItem.stockNonGst = curNonGst;
                }
                dbItem.stock = (Math.round((parseFloat(dbItem.stockGst)||0)*100) + Math.round((parseFloat(dbItem.stockNonGst)||0)*100)) / 100;
            }
        });
    }

    // 3. CLEAN UP LINKED RECEIPTS IN RAM
    if (existingRecord) {
        const docNo = existingRecord.invoiceNo || existingRecord.poNo || existingRecord.orderNo || existingRecord.id;
        const partyId = storeName === 'sales' ? existingRecord.customerId : existingRecord.supplierId;
        const newDocNo = data.invoiceNo || data.poNo || data.orderNo || data.id; 
        const newPartyId = storeName === 'sales' ? data.customerId : data.supplierId;
        const newPartyName = storeName === 'sales' ? data.customerName : data.supplierName;
        
        const oldRefs = [...new Set([existingRecord.invoiceNo, existingRecord.poNo, existingRecord.orderNo, existingRecord.id].filter(Boolean).map(String))];
        if (oldRefs.length > 0 && partyId) {
            const receipts = await getAllRecords('receipts', 'firmId', data.firmId);
            receipts.forEach(r => {
                const rRefs = String(r.invoiceRef || '').split(',').map(x => x.trim()).filter(Boolean);
                const lRefs = String(r.linkedInvoice || '').split(',').map(x => x.trim()).filter(Boolean);
                const hasMatch = rRefs.some(ref => oldRefs.includes(ref)) || lRefs.some(ref => oldRefs.includes(ref));

                if (hasMatch && String(r.ledgerId) === String(partyId) && r.isAutoGenerated) {
                    if (!String(r.id).startsWith('split-') || data.status === 'Open' || data.status === 'Cancelled') {
                        atomicDeletes.push({ store: 'receipts', id: r.id, trashData: (data.status === 'Cancelled' ? r : null) });
                    } else {
                        const newTaxPool = data.invoiceType === 'Non-GST' ? 'Non-GST' : 'GST';
                        const isBankSplit = String(r.id).startsWith('split-bank-');
                        const expectedRecNo = newDocNo ? ('REC-' + newDocNo + (isBankSplit ? '-B' : '')) : r.receiptNo;
                        if (String(partyId) !== String(newPartyId) || (data.date && r.date !== data.date) || (newDocNo && r.receiptNo !== expectedRecNo) || r.taxPool !== newTaxPool || (newDocNo && String(r.invoiceRef || '') !== String(newDocNo))) {
                            r.ledgerId = newPartyId;
                            r.ledgerName = newPartyName;
                            r.taxPool = newTaxPool;
                            if (data.date) r.date = data.date;
                            if (newDocNo) {
                                r.receiptNo = expectedRecNo;
                                r.invoiceRef = String(newDocNo);
                                r.linkedInvoice = String(newDocNo);
                                if (r.allocationMap) {
                                    const newAlloc = {};
                                    Object.keys(r.allocationMap).forEach(k => {
                                        const mappedKey = oldRefs.includes(String(k)) ? String(newDocNo) : k;
                                        newAlloc[mappedKey] = r.allocationMap[k];
                                    });
                                    r.allocationMap = newAlloc;
                                }
                                r.desc = isBankSplit ? `Bank Split for ${newDocNo}` : `Cash Split for ${newDocNo}`;
                            }
                            atomicPuts.push({ store: 'receipts', data: r });
                        }
                    }
                } else if (hasMatch && String(r.ledgerId) === String(partyId) && !r.isAutoGenerated) {
                    const refPairs = [
                        [existingRecord.invoiceNo, data.invoiceNo],
                        [existingRecord.poNo, data.poNo],
                        [existingRecord.orderNo, data.orderNo]
                    ].filter(([o, n]) => o && n && String(o) !== String(n));
                    let updated = String(partyId) !== String(newPartyId);
                    refPairs.forEach(([oRef, nRef]) => {
                        const oStr = String(oRef);
                        const nStr = String(nRef);
                        if (r.invoiceRef && String(r.invoiceRef).split(',').map(x => x.trim()).includes(oStr)) {
                            r.invoiceRef = String(r.invoiceRef).split(',').map(x => x.trim()).map(ref => ref === oStr ? nStr : ref).join(', ');
                            updated = true;
                        }
                        if (r.linkedInvoice && String(r.linkedInvoice).split(',').map(x => x.trim()).includes(oStr)) {
                            r.linkedInvoice = String(r.linkedInvoice).split(',').map(x => x.trim()).map(ref => ref === oStr ? nStr : ref).join(', ');
                            updated = true;
                        }
                        if (r.allocationMap && r.allocationMap[oStr] !== undefined) {
                            r.allocationMap[nStr] = r.allocationMap[oStr];
                            delete r.allocationMap[oStr];
                            updated = true;
                        }
                    });
                    
                    if (updated) {
                        if (String(partyId) !== String(newPartyId)) {
                            if (rRefs.length > 1 || lRefs.length > 1) throw new Error("Cannot change Customer/Supplier! Invoice is tied to a Bulk Payment.");
                            r.ledgerId = newPartyId; r.ledgerName = newPartyName;
                        }
                        if (r.desc && r.desc.includes(docNo)) {
                            const safeDocNo = String(docNo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                            r.desc = r.desc.replace(new RegExp('(^|\\s)' + safeDocNo + '(?=\\s|$)', 'g'), '$1' + newDocNo);
                        }
                        atomicPuts.push({ store: 'receipts', data: r });
                    }
                }
            });
        }
    }

    // 4. APPLY NEW STOCK IN RAM
    const newAffectsStock = data.status !== 'Open' && data.status !== 'Cancelled';
    if (newAffectsStock) {
        const isReturn = data.documentType === 'return';
        const isNonGST = data.invoiceType === 'Non-GST'; 
        const rowsToProcess = storeName === 'adjustments' ? [data] : (data.items || []);
        
        rowsToProcess.forEach(row => {
            const dbItem = getRamItem(row.itemId || row.id);
            if (dbItem && !dbItem.skipStockTracking) {
                let qty = Math.abs(parseFloat(row.qty) || 0); 
                let impact = storeName === 'sales' ? (isReturn ? qty : -qty) : storeName === 'purchases' ? (isReturn ? -qty : qty) : storeName === 'adjustments' ? (data.type === 'add' ? qty : -qty) : -qty;
                
                if (storeName === 'purchases' && !isReturn && parseFloat(row.rate) > 0) {
                    let discountRatio = 0;
                    const trueSubtotal = (data.items || []).reduce((sum, item) => sum + (Math.abs(parseFloat(item.qty) || 0) * (parseFloat(item.rate) || 0)), 0);
                    if (data.discount > 0 && trueSubtotal > 0) discountRatio = data.discountType === '%' ? (data.discount / 100) : (data.discount / trueSubtotal);
                    const newPrice = Math.max(0, parseFloat(row.rate) * (1 - discountRatio));
                    const oldStock = Math.max(0, parseFloat(dbItem.stock) || 0);
                    const oldPrice = parseFloat(dbItem.buyPrice) || 0;
                    if (qty > 0) {
                        const newTotalStock = oldStock + qty;
                        dbItem.buyPrice = newTotalStock > 0 ? Math.round((((oldStock * oldPrice) + (qty * newPrice)) / newTotalStock) * 100) / 100 : newPrice;
                    }
                }

                let targetPoolIsNonGST = storeName === 'adjustments' ? data.pool !== 'gst' : isNonGST;
                let impactInPaise = Math.round(impact * 100);
                const curGst = isNaN(parseFloat(dbItem.stockGst)) ? (parseFloat(dbItem.stock) || 0) : parseFloat(dbItem.stockGst);
                const curNonGst = parseFloat(dbItem.stockNonGst) || 0;
                if (targetPoolIsNonGST) {
                    dbItem.stockGst = curGst;
                    dbItem.stockNonGst = (Math.round(curNonGst * 100) + impactInPaise) / 100;
                } else {
                    dbItem.stockGst = (Math.round(curGst * 100) + impactInPaise) / 100;
                    dbItem.stockNonGst = curNonGst;
                }
                dbItem.stock = (Math.round((parseFloat(dbItem.stockGst)||0)*100) + Math.round((parseFloat(dbItem.stockNonGst)||0)*100)) / 100;
            }
        });
    }

    // 5. SECURE TRANSACTION PUSH
    atomicPuts.push({ store: storeName, data: data });
    itemsSnapshot.forEach(item => atomicPuts.push({ store: 'items', data: item }));
    if (Array.isArray(extraPuts) && extraPuts.length > 0) {
        extraPuts.forEach(entry => { if (entry && entry.store && entry.data) atomicPuts.push(entry); });
    }
    
    await executeAtomicBatch(atomicPuts, atomicDeletes);
    if (window.AppCache) { window.AppCache.items = null; window.AppCache[storeName] = null; window.AppCache.receipts = null; }
    if (typeof triggerAutoBackup === 'function') triggerAutoBackup();
};

// ==========================================
// SMART AUTO-NUMBERING ENGINE (Template Driven)
// ==========================================
const getNextDocumentNumber = async (storeName, docType, targetField = null, docDate = null) => {
    const firmId = typeof app !== 'undefined' && app.state ? app.state.firmId : 'firm1';
    // ENTERPRISE FIX: Use the native IndexedDB index to fetch ONLY this firm's records. Saves massive RAM!
    const firmRecords = await getAllRecords(storeName, 'firmId', firmId);
    
    // 1. Calculate Current Financial Year (April 1st to March 31st)
    const parsedDocDate = docDate ? new Date(docDate) : null;
    const today = (parsedDocDate && !isNaN(parsedDocDate.getTime())) ? parsedDocDate : new Date();
    const month = today.getMonth() + 1;
    const year = today.getFullYear();
    const startYear = month >= 4 ? year : year - 1;
    const fyString = `${startYear.toString().slice(-2)}-${(startYear + 1).toString().slice(-2)}`; // Output: "25-26"
    
    // 2. ⚙️ CUSTOM NUMBERING CONFIGURATION ⚙️
    const defaultFormats = {
        'INV': '{NUM}/{FY}',         
        'ORD': 'ORD {NUM}/{FY}',     
        'PO': 'PO {NUM}/{FY}',       
        'CN': 'CN {NUM}/{FY}',       
        'EXP': 'EXP {NUM}/{FY}',     
        'REC': 'REC {NUM}/{FY}',     
        'VOU': 'VOU {NUM}/{FY}'      
    };
    
    // STRICT ERP LOGIC: Prevent fatal app crash if LocalStorage JSON gets corrupted!
    let savedFormats = {};
    try {
        savedFormats = JSON.parse(localStorage.getItem(`sollo_doc_formats_${firmId}`) || localStorage.getItem('sollo_doc_formats') || '{}');
    } catch (err) {
        console.warn("Recovered from corrupted document formats.");
    }
    const formatSettings = { ...defaultFormats, ...savedFormats };

    const template = formatSettings[docType] || `${docType} {NUM}/{FY}`;
    
    // ENTERPRISE UPGRADE 1: Standardized 4-digit padding for ALL documents (e.g. 0001)
    const padLength = 4; 

    // 3. Create a strict search pattern for the CURRENT financial year
    const currentYearTemplate = template.replace('{FY}', fyString);
    
    // Convert the template into a Regex to safely extract the {NUM}
    const escapeRegex = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regexPattern = '^' + escapeRegex(currentYearTemplate).replace('\\{NUM\\}', '(\\d+)') + '$';
    const searchRegex = new RegExp(regexPattern);

    let maxNumber = 0;

    firmRecords.forEach(record => {
        let docNo = '';
        if (targetField) {
            // ENTERPRISE FIX: Force String coercion so .match() doesn't throw a fatal crash on manual integers!
            docNo = String(record[targetField] || '');
        } else {
            // ENTERPRISE FIX: Stop Vendor Hijacking & Sequence Collisions!
            // We must dynamically map the correct ID field based on the table, otherwise Receipts and Expenses reset to 0001!
            if (storeName === 'sales') docNo = String(record.invoiceNo || '');
            else if (storeName === 'purchases') docNo = String(record.poNo || '');
            else if (storeName === 'receipts') docNo = String(record.receiptNo || '');
            else if (storeName === 'expenses') docNo = String(record.expenseNo || '');
            else docNo = '';
        }
        
        // If the document number matches our exact template structure for this year
        const match = docNo.match(searchRegex);
        if (match && match[1]) {
            const parsedNum = parseInt(match[1], 10);
            if (!isNaN(parsedNum) && parsedNum > maxNumber) {
                maxNumber = parsedNum;
            }
        }
    });

    // 4. Generate the next number and inject it into the template
    let nextNumber = maxNumber + 1;
    
    // ENTERPRISE UPGRADE 2: CUSTOM STARTING NUMBER
    // If no invoices exist for this year, check if the user set a custom starting number
    if (maxNumber === 0) {
        const customStartStr = localStorage.getItem(`sollo_${firmId}_${docType.toLowerCase()}_start`) || localStorage.getItem(`sollo_${docType.toLowerCase()}_start`) || '1';
        // ENTERPRISE FIX: Add a strict NaN shield! If a user accidentally types text into the starting number setting, it prevents "INV 0NaN/25-26" corruption!
        nextNumber = parseInt(customStartStr, 10) || 1;
    }

    const paddedNumber = String(nextNumber).padStart(padLength, '0');
    
    return currentYearTemplate.replace('{NUM}', paddedNumber);
};

// ==========================================
// LEDGER / KHATA ENGINE
// ==========================================
const getKhataStatement = async (partyId, partyType) => {
    const ledger = await getRecordById('ledgers', partyId);
    const firmId = typeof app !== 'undefined' && app.state ? app.state.firmId : 'firm1';
    
    let openingBalance = Math.abs(parseFloat(ledger ? ledger.openingBalance : 0) || 0);
    
    // FIX: Bulletproof case-insensitive string parsing
    const isCustomer = String(partyType).toLowerCase() === 'customer';
    const balType = (ledger && ledger.balanceType) ? ledger.balanceType.toLowerCase() : '';
    
    // Mathematical signs for ledger: Positive means "We are owed (Receive)", Negative means "We owe them (Pay)"
    if (isCustomer) {
        openingBalance = (balType.includes('pay') || balType.includes('credit')) ? -openingBalance : openingBalance;
    } else {
        openingBalance = (balType.includes('receive') || balType.includes('debit')) ? openingBalance : -openingBalance;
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

    // ENTERPRISE FIX: Sequential Processing & Garbage Collection to save RAM
    
    // 1. Process Sales, then wipe from memory
    const rawSales = (await getRecordsByParty('sales', firmId, partyId).catch(() => [])) || [];
    rawSales.forEach(s => {
        // ENTERPRISE FIX: Force String comparison to prevent missing ledger entries!
        // Prevent Cancelled Invoices from demanding fake money in the Ledger!
        if (s.firmId === firmId && String(s.customerId) === String(partyId) && s.status !== 'Open' && s.status !== 'Cancelled') {
            const isReturn = s.documentType === 'return';
            const isNonGST = s.invoiceType === 'Non-GST';
            const docLabel = isReturn ? 'Credit Note' : (isNonGST ? 'Bill of Supply' : 'Sales Invoice');
            const billNo = (s.invoiceNo || '').trim();
            const refNo = (s.orderNo || '').trim();
            const primaryNo = billNo || refNo || String(s.id).slice(-4).toUpperCase();
            const docNo = (billNo && refNo && billNo !== refNo) ? `${primaryNo} | Ord: ${refNo}` : primaryNo;
            const safeAmount = Math.abs(parseFloat(s.grandTotal) || 0);
            timeline.push({
                id: s.id, date: s.date, desc: `${docLabel} (${docNo})`,
                amount: safeAmount, isInvoice: !isReturn, impact: isReturn ? -safeAmount : safeAmount
            });
        }
    });
    rawSales.length = 0; // Force Garbage Collection

    // 2. Process Purchases, then wipe from memory
    const rawPurchases = (await getRecordsByParty('purchases', firmId, partyId).catch(() => [])) || [];
    rawPurchases.forEach(p => {
        // ENTERPRISE FIX: Force String comparison to prevent missing ledger entries!
        if (p.firmId === firmId && String(p.supplierId) === String(partyId) && p.status !== 'Open' && p.status !== 'Cancelled') {
            const isReturn = p.documentType === 'return';
            const isNonGST = p.invoiceType === 'Non-GST';
            const docLabel = isReturn ? 'Debit Note' : (isNonGST ? 'Bill of Supply' : 'Purchase Bill');
            const billNo = (p.invoiceNo || p.poNo || '').trim();
            const refNo = (p.orderNo || '').trim();
            const primaryNo = billNo || refNo || String(p.id).slice(-4).toUpperCase();
            const docNo = (billNo && refNo && billNo !== refNo) ? `${primaryNo} | PO: ${refNo}` : primaryNo;
            const safeAmount = Math.abs(parseFloat(p.grandTotal) || 0);
            timeline.push({
                id: p.id, date: p.date, desc: `${docLabel} (${docNo})`,
                amount: safeAmount, isInvoice: !isReturn, impact: isReturn ? safeAmount : -safeAmount
            });
        }
    });
    rawPurchases.length = 0; // Force Garbage Collection

    // 3. Process Receipts, then wipe from memory
    const rawReceipts = (await getRecordsByParty('receipts', firmId, partyId).catch(() => [])) || [];
    rawReceipts.forEach(r => {
        // ENTERPRISE FIX: Force String comparison to prevent missing ledger entries!
        if (r.firmId === firmId && String(r.ledgerId) === String(partyId)) {
            const isMoneyIn = r.type === 'in';
            const safeAmount = Math.abs(parseFloat(r.amount) || 0);
            
            // ENTERPRISE FIX: The Double-Debt Receipt Trap!
            // Money In ALWAYS reduces the ledger math, Money Out ALWAYS increases it!
            // The old code had Supplier receipts completely backwards, causing payments to double their debt instead of clearing it!
            let impact = isMoneyIn ? -safeAmount : safeAmount;
            
            timeline.push({
                id: r.id, date: r.date, 
                desc: (r.receiptNo ? r.receiptNo + ' - ' : '') + (r.desc || (isMoneyIn ? 'Payment Received' : 'Payment Made')),
                amount: safeAmount, isInvoice: false, impact: impact 
            });
        }
    });
    rawReceipts.length = 0; // Force Garbage Collection

    // Sort chronologically
    timeline.sort((a, b) => {
        if (a.id === 'open-bal') return -1;
        if (b.id === 'open-bal') return 1;
        
        // STRICT ERP LOGIC: Sort by Date AND ID to prevent same-day running balance scrambling!
        // ENTERPRISE FIX: Use safeDate! 'new Date("")' returns NaN and permanently scrambles the ledger!
        const dateA = (window.Utils ? window.Utils.safeDate(a.date) : new Date(a.date || 0)).getTime();
        const dateB = (window.Utils ? window.Utils.safeDate(b.date) : new Date(b.date || 0)).getTime();
        
        // Final NaN fallback check just in case!
        const validTimeA = isNaN(dateA) ? 0 : dateA;
        const validTimeB = isNaN(dateB) ? 0 : dateB;
        if (validTimeA !== validTimeB) return validTimeA - validTimeB;
        // ENTERPRISE FIX: Extract the actual timestamp from the end of the UUID to guarantee chronological precision!
        const timeA = parseInt(String(a.id || '').split('-').pop()) || 0;
        const timeB = parseInt(String(b.id || '').split('-').pop()) || 0;
        return timeA - timeB;
    });

    // Compute Running Balance (paise-safe rounding to prevent floating-point drift)
    let runningBalance = 0;
    timeline.forEach(t => {
        runningBalance = (window.Money && typeof window.Money.add === 'function')
            ? window.Money.add(runningBalance, t.impact)
            : Math.round((runningBalance + t.impact) * 100) / 100;
        t.runningBalance = runningBalance;
    });

    return {
        finalBalance: runningBalance,
        timeline: timeline
    };
};

const getGlobalTimeline = async (firmId) => {
    let timeline = [];
    const [rawSales, rawPurchases, rawReceipts, rawExpenses] = await Promise.all([
        getAllRecords('sales', 'firmId', firmId).catch(() => []),
        getAllRecords('purchases', 'firmId', firmId).catch(() => []),
        getAllRecords('receipts', 'firmId', firmId).catch(() => []),
        getAllRecords('expenses', 'firmId', firmId).catch(() => [])
    ]);
    (rawSales || []).forEach(s => {
        if (s.firmId === firmId && s.status !== 'Open' && s.status !== 'Cancelled') {
            const isReturn = s.documentType === 'return';
            const sBill = (s.invoiceNo || '').trim();
            const sOrd = (s.orderNo || '').trim();
            const sRef = (sBill && sOrd && sBill !== sOrd) ? `${sBill} | Ord: ${sOrd}` : (sBill || sOrd || '');
            timeline.push({ id: s.id, date: s.date, type: isReturn ? 'OUT' : 'IN', isInvoice: !isReturn, party: s.customerName, ref: sRef, qty: `${isReturn ? '+' : ''}${(s.items || []).length} items`, amount: Math.abs(parseFloat(s.grandTotal) || 0), mode: 'Credit', desc: `${isReturn ? 'Return from' : 'Sale to'} ${s.customerName}` });
        }
    });
    (rawPurchases || []).forEach(p => {
        if (p.firmId === firmId && p.status !== 'Open' && p.status !== 'Cancelled') {
            const isReturn = p.documentType === 'return';
            const pBill = (p.invoiceNo || p.poNo || '').trim();
            const pOrd = (p.orderNo || '').trim();
            const pRef = (pBill && pOrd && pBill !== pOrd) ? `${pBill} | PO: ${pOrd}` : (pBill || pOrd || '');
            timeline.push({ id: p.id, date: p.date, type: isReturn ? 'IN' : 'OUT', isInvoice: !isReturn, party: p.supplierName, ref: pRef, qty: `${isReturn ? '-' : ''}${(p.items || []).length} items`, amount: Math.abs(parseFloat(p.grandTotal) || 0), mode: 'Credit', desc: `${isReturn ? 'Return to' : 'Purchase from'} ${p.supplierName}` });
        }
    });
    (rawReceipts || []).forEach(r => {
        if (r.firmId === firmId && (!r.isAutoGenerated || String(r.id).startsWith('split-'))) {
            timeline.push({ id: r.id, date: r.date, type: r.type, amount: Math.abs(parseFloat(r.amount) || 0), mode: r.mode, desc: `Party: ${r.ledgerName}` });
        }
    });
    (rawExpenses || []).forEach(e => {
        if (e.firmId === firmId) {
            const mode = window.isCashAccountId(e.accountId) ? 'Cash' : 'Bank';
            timeline.push({ id: e.id, date: e.date, type: 'out', amount: Math.abs(parseFloat(e.amount) || 0), mode: mode, desc: `Expense: ${e.category}` });
        }
    });

    // ENTERPRISE FIX: Extract the actual timestamp from the UUID so same-day transactions stay perfectly chronological!
    return timeline.sort((a, b) => {
        // ENTERPRISE FIX: NaN Scramble Shield for the Cashbook!
        const dateA = (window.Utils ? window.Utils.safeDate(a.date) : new Date(a.date || 0)).getTime();
        const dateB = (window.Utils ? window.Utils.safeDate(b.date) : new Date(b.date || 0)).getTime();
        
        const validTimeA = isNaN(dateA) ? 0 : dateA;
        const validTimeB = isNaN(dateB) ? 0 : dateB;
        if (validTimeA !== validTimeB) return validTimeB - validTimeA; // Descending Date
        
        // Extract the absolute timestamp physically appended to the end of the UUID
        const timeA = parseInt(String(a.id || '').split('-').pop()) || 0;
        const timeB = parseInt(String(b.id || '').split('-').pop()) || 0;
        return timeB - timeA; // Descending Time Fallback
    });
};

// ==========================================
// AUTO-BACKUP & BULK EXPORT ENGINE
// ==========================================
const triggerAutoBackup = async () => {
    if (window.localBackupTimer) clearTimeout(window.localBackupTimer);
    if (!window._solloBackupDbCleaned) {
        window._solloBackupDbCleaned = true;
        try { localStorage.removeItem('sollo_auto_backup'); localStorage.removeItem('sollo_auto_backup_date'); indexedDB.deleteDatabase('SOLLO_BACKUP_DB'); } catch (e) {}
    }
    return;
    
    window.localBackupTimer = setTimeout(async () => {
        try {
            if (typeof exportDatabase !== 'function') return;
            const backupData = await exportDatabase();
            
            const workerCode = `
                self.onmessage = function(e) {
                    try {
                        const result = JSON.stringify(e.data);
                        self.postMessage({ success: true, payload: result });
                    } catch (err) {
                        self.postMessage({ success: false });
                    }
                };
            `;
            const blob = new Blob([workerCode], { type: 'application/javascript' });
            const blobUrl = URL.createObjectURL(blob);
            const worker = new Worker(blobUrl);
            worker.onerror = function() {
                worker.terminate();
                URL.revokeObjectURL(blobUrl);
            };

            worker.onmessage = function(e) {
                if (e.data.success) {
                    try {
                        const payloadStr = String(e.data.payload || '');
                        const savedAt = new Date().toISOString();
                        localStorage.removeItem('sollo_auto_backup');
                        localStorage.setItem('sollo_auto_backup_date', savedAt);
                        const req = indexedDB.open('SOLLO_BACKUP_DB', 1);
                        req.onupgradeneeded = function(ev) {
                            const bdb = ev.target.result;
                            if (!bdb.objectStoreNames.contains('snapshots')) {
                                bdb.createObjectStore('snapshots', { keyPath: 'id' });
                            }
                        };
                        req.onsuccess = function(ev) {
                            const bdb = ev.target.result;
                            try {
                                const tx = bdb.transaction('snapshots', 'readwrite');
                                const store = tx.objectStore('snapshots');
                                const key = 'snap_' + Date.now();
                                store.put({ id: key, savedAt: savedAt, size: payloadStr.length, payload: payloadStr });
                                const allKeysReq = store.getAllKeys();
                                allKeysReq.onsuccess = function() {
                                    const keys = (allKeysReq.result || []).sort();
                                    while (keys.length > 3) {
                                        store.delete(keys.shift());
                                    }
                                };
                                tx.oncomplete = function() { bdb.close(); };
                                tx.onerror = function() { bdb.close(); };
                                tx.onabort = function() { bdb.close(); };
                            } catch (txErr) {
                                bdb.close();
                                console.warn("IndexedDB backup transaction skipped:", txErr);
                            }
                        };
                        req.onerror = function() {
                            console.warn("IndexedDB backup DB could not open.");
                        };
                    } catch (storageError) {
                        console.warn("Local auto-backup skipped:", storageError);
                    }
                }
                worker.terminate(); 
                URL.revokeObjectURL(blobUrl); // 🚨 CRITICAL FIX: Flush the virtual file from RAM!
            };

            worker.postMessage(backupData); 
            
        } catch (e) {
            console.warn("Auto-backup engine silently skipped.");
        }
    }, 3000); 
};

const exportDatabase = async () => {
    await ensureDB();
    return new Promise((resolve, reject) => {
        const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : 'firm1';
        const stores = ['firms', 'businessProfile', 'counters', 'items', 'ledgers', 'sales', 'purchases', 'receipts', 'expenses', 'accounts', 'adjustments', 'units', 'expenseCategories', 'trash'];
        const backupData = {};
        stores.forEach(s => backupData[s] = []);
        
        const appSettings = {};
        const excludedDeviceKeys = new Set(['sollo_sync_lock', 'sollo_last_backup', 'sollo_app_pin', 'sollo_pin_fails', 'sollo_pin_cooldown', 'sollo_biometric_enabled', 'sollo_gst_api_key', 'sollo_active_firm']);
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('sollo_') && !key.includes('auto_backup') && !excludedDeviceKeys.has(key) && !key.startsWith('sollo_drive_file_id_') && !key.startsWith('sollo_drive_remote_mtime_') && !key.startsWith('sollo_last_backup_') && !key.startsWith('sollo_data_dirty_')) {
                appSettings[key] = localStorage.getItem(key);
            }
        }
        backupData['appSettings'] = [appSettings];

        // 🚨 ENTERPRISE UPGRADE: O(1) Memory Streaming Cursor
        // Streams data chunk-by-chunk directly from the hard drive, bypassing mobile RAM limits!
        const transaction = db.transaction(stores, 'readonly');
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error('Export transaction aborted'));
        let storesCompleted = 0;

        stores.forEach(storeName => {
            const store = transaction.objectStore(storeName);
            const request = store.openCursor();
            
            request.onsuccess = (e) => {
                const cursor = e.target.result;
                if (cursor) {
                    const record = cursor.value;
                    if (storeName === 'counters' || storeName === 'units' || storeName === 'expenseCategories') {
                        if (!record.firmId || record.firmId === activeFirmId || String(record.id || '').startsWith(activeFirmId + '_')) {
                            backupData[storeName].push(record);
                        }
                    } else if (record.firmId === activeFirmId || record.id === activeFirmId) {
                        backupData[storeName].push(record);
                    }
                    cursor.continue();
                } else {
                    storesCompleted++;
                    if (storesCompleted === stores.length) {
                        resolve(backupData);
                    }
                }
            };
            request.onerror = () => reject(request.error);
        });
    });
};

const importDatabase = async (parsedData) => {
    if (!parsedData || typeof parsedData !== 'object' || Array.isArray(parsedData)) {
        return Promise.reject(new Error("Invalid File Format. Please upload a valid .json backup."));
    }
    if (!parsedData.ledgers && !parsedData.items && !parsedData.sales) {
        return Promise.reject(new Error("File Rejected: This is not a valid SOLLO ERP backup file."));
    }

    await ensureDB();
    let backupFirmId = null;
    const backupFirmIds = new Set();
    if (parsedData.firms && parsedData.firms.length > 0) {
        backupFirmId = parsedData.firms[0].id;
        parsedData.firms.forEach(f => { if (f && f.id) backupFirmIds.add(f.id); });
    } else {
        backupFirmId = (window.app && window.app.state) ? window.app.state.firmId : 'firm1';
    }
    if (backupFirmId) backupFirmIds.add(backupFirmId);
    const stores = Object.keys(parsedData);
    return new Promise((resolve, reject) => {
        const validStores = stores.filter(store => db.objectStoreNames.contains(store));
        if (validStores.length === 0) return reject(new Error("No valid data stores found in backup."));
        const transaction = db.transaction(validStores, 'readwrite');
        transaction.oncomplete = () => {
            if (parsedData.appSettings && parsedData.appSettings.length > 0 && parsedData.appSettings[0] && typeof parsedData.appSettings[0] === 'object') {
                const settings = parsedData.appSettings[0];
                const deviceKeys = new Set(['sollo_sync_lock', 'sollo_last_backup', 'sollo_app_pin', 'sollo_pin_fails', 'sollo_pin_cooldown', 'sollo_biometric_enabled', 'sollo_gst_api_key', 'sollo_active_firm']);
                Object.keys(settings).forEach(key => {
                    if (!deviceKeys.has(key) && !key.startsWith('sollo_drive_file_id_') && !key.startsWith('sollo_drive_remote_mtime_') && !key.startsWith('sollo_last_backup_') && !key.startsWith('sollo_data_dirty_')) {
                        try { localStorage.setItem(key, settings[key]); } catch (e) {}
                    }
                });
            }
            if (backupFirmId) {
                try { localStorage.setItem('sollo_active_firm', backupFirmId); } catch (e) {}
                if (window.app && window.app.state) window.app.state.firmId = backupFirmId;
            }
            if (window.AppCache) {
                window.AppCache.items = null;
                window.AppCache.ledgers = null;
                window.AppCache.accounts = null;
                window.AppCache.sales = null;
                window.AppCache.purchases = null;
                window.AppCache.receipts = null;
                window.AppCache.expenses = null;
                window.AppCache.adjustments = null;
            }
            if (window.triggerCrossTabSync) window.triggerCrossTabSync();
            if (window.app && typeof window.app.refreshAll === 'function') {
                setTimeout(() => window.app.refreshAll(), 50);
            }
            resolve();
        };
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction aborted'));
        validStores.forEach(storeName => {
            const store = transaction.objectStore(storeName);
            const request = store.getAll();
            request.onsuccess = () => {
                const existingRecords = request.result || [];
                const isSharedStore = storeName === 'counters' || storeName === 'units' || storeName === 'expenseCategories';
                existingRecords.forEach(record => {
                    if (!record || typeof record !== 'object') return;
                    const recIdStr = String(record.id || '');
                    const counterMatchesFirm = storeName === 'counters' && [...backupFirmIds].some(fid => recIdStr.startsWith(fid + '_'));
                    const belongsToImportedFirm = backupFirmIds.has(record.firmId) || backupFirmIds.has(record.id) || counterMatchesFirm;
                    const isUnscopedShared = isSharedStore && !record.firmId && !(storeName === 'counters' && recIdStr.includes('_'));
                    if (belongsToImportedFirm || isUnscopedShared) {
                        const delKey = record.id || record.firmId;
                        if (delKey !== undefined && delKey !== null && delKey !== '') store.delete(delKey);
                    }
                });
                if (Array.isArray(parsedData[storeName])) {
                    parsedData[storeName].forEach(record => {
                        if (!record || typeof record !== 'object') return;
                        if (!isSharedStore && storeName !== 'firms' && !record.firmId) {
                            record.firmId = backupFirmId;
                        }
                        const keyPath = store.keyPath;
                        if (typeof keyPath === 'string' && (record[keyPath] === undefined || record[keyPath] === null || record[keyPath] === '')) return;
                        store.put(record);
                    });
                }
            };
        });
    });
};

// ==========================================
// 9. GST REPORTS AGGREGATION ENGINE
// ==========================================
async function generateGSTReport(periodSpec, firmId) {
    const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
    const isSameFirm = !firmId || !activeFirmId || String(firmId) === String(activeFirmId);
    const rawMem = (isSameFirm && window.UI && window.UI.state && window.UI.state.rawData) ? window.UI.state.rawData : null;
    const matchFirm = (r) => !firmId || !r || !r.firmId || String(r.firmId) === String(firmId);
    const sales = (rawMem && Array.isArray(rawMem.sales) && rawMem.sales.length)
        ? rawMem.sales.filter(matchFirm)
        : ((await getAllRecords('sales', 'firmId', firmId).catch(() => [])) || []);
    const purchases = (rawMem && Array.isArray(rawMem.purchases) && rawMem.purchases.length)
        ? rawMem.purchases.filter(matchFirm)
        : ((await getAllRecords('purchases', 'firmId', firmId).catch(() => [])) || []);
    const ledgers = (rawMem && Array.isArray(rawMem.ledgers) && rawMem.ledgers.length)
        ? rawMem.ledgers.filter(matchFirm)
        : ((await getAllRecords('ledgers', 'firmId', firmId).catch(() => [])) || []);
    const itemsMaster = (rawMem && Array.isArray(rawMem.items) && rawMem.items.length)
        ? rawMem.items.filter(matchFirm)
        : (((await getAllRecords('items', 'firmId', firmId).catch(() => [])) || []).map(it => ({ id: it.id, hsn: it.hsn, uom: it.uom, gst: it.gst })));
    const bizProfile = (await getRecordById('businessProfile', firmId).catch(() => null)) || {};
    const bizState = String(bizProfile.state || '').trim() || 'Local State';
    const itemById = {};
    itemsMaster.forEach(it => { if (it && it.id !== undefined) itemById[String(it.id)] = it; });
    const hsnMap = {};
    const b2csMap = {};
    const b2bPartyMap = {};
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
    const warnings = { gstr1BadGst: { count: 0, ids: [] }, gstr2bMissingGst: { count: 0, blockedItc: 0, ids: [] } };
    let fromDate = '', toDate = '', periodLabel = '';
    const openItcRaw = (periodSpec && typeof periodSpec === 'object' && periodSpec.openingItc) ? periodSpec.openingItc : {};
    const openingItc = {
        igst: Math.max(0, parseFloat(openItcRaw.igst) || 0),
        cgst: Math.max(0, parseFloat(openItcRaw.cgst) || 0),
        sgst: Math.max(0, parseFloat(openItcRaw.sgst) || 0)
    };
    openingItc.total = openingItc.igst + openingItc.cgst + openingItc.sgst;
    if (typeof periodSpec === 'string') {
        periodLabel = periodSpec;
        const [yy, mm] = periodSpec.split('-').map(Number);
        if (yy && mm) {
            const lastDay = new Date(yy, mm, 0).getDate();
            fromDate = `${yy}-${String(mm).padStart(2, '0')}-01`;
            toDate = `${yy}-${String(mm).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
        }
    } else if (periodSpec && typeof periodSpec === 'object') {
        fromDate = periodSpec.from || '';
        toDate = periodSpec.to || '';
        periodLabel = periodSpec.label || (fromDate && toDate ? `${fromDate} to ${toDate}` : 'All Time');
    }
    const inRange = (dt) => {
        const d = String(dt || '').slice(0, 10);
        if (!d) return !fromDate && !toDate;
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
        return true;
    };
    const allPeriodSales = sales.filter(s => inRange(s.date) && s.status !== 'Open');
    const cancelledGstSales = allPeriodSales.filter(s => s.status === 'Cancelled' && s.invoiceType !== 'Non-GST');
    const monthSales = allPeriodSales.filter(s => s.status !== 'Cancelled');
    const monthPurchases = purchases.filter(p => inRange(p.date) && p.status !== 'Open' && p.status !== 'Cancelled');
    const mkBucket = () => ({ count: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0, totalTax: 0 });
    const mAdd = (a, b) => (window.Money && typeof window.Money.add === 'function') ? window.Money.add(a, b) : Math.round(((a || 0) + (b || 0)) * 100) / 100;
    const addB = (b, taxable, igst, cgst, sgst, mult = 1, countInc = 1) => {
        b.count += countInc;
        b.taxable = mAdd(b.taxable, taxable * mult);
        b.igst = mAdd(b.igst, igst * mult);
        b.cgst = mAdd(b.cgst, cgst * mult);
        b.sgst = mAdd(b.sgst, sgst * mult);
        b.totalTax = mAdd(b.totalTax, mAdd(mAdd(igst, cgst), sgst) * mult);
    };
    const getTaxable = (doc) => {
        let rawSub = Math.abs(parseFloat(doc.subtotal) || 0);
        if (!rawSub && Array.isArray(doc.items)) {
            doc.items.forEach(it => { rawSub += Math.abs((parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0)); });
        }
        let discAmt = doc.discountType === '%' ? (rawSub * ((parseFloat(doc.discount) || 0) / 100)) : (parseFloat(doc.discount) || 0);
        if (discAmt > rawSub) discAmt = rawSub;
        const isPostTax = (doc.discountLogic || localStorage.getItem('sollo_discount_logic') || 'pre_tax') === 'post_tax';
        return { rawSub, discAmt, isPostTax, taxable: isPostTax ? rawSub : (rawSub - discAmt) };
    };
    const bizGstCode = String(bizProfile.gst || '').trim().slice(0, 2);
    const bizStateNorm = String(bizProfile.state || '').trim().toLowerCase();
    const ledgerById = {};
    ledgers.forEach(l => { ledgerById[String(l.id)] = l; });
    const getTaxSplit = (doc) => {
        const totalGst = Math.round(Math.abs(parseFloat(doc.totalGst) || 0) * 100) / 100;
        const ig = Math.round(Math.abs(parseFloat(doc.igstTotal) || 0) * 100) / 100;
        const cg = Math.round(Math.abs(parseFloat(doc.cgstTotal) || 0) * 100) / 100;
        const sg = Math.round(Math.abs(parseFloat(doc.sgstTotal) || 0) * 100) / 100;
        const partyObj = ledgerById[String(doc.customerId || doc.supplierId)];
        const pGst = String(doc.customerGst || doc.supplierGst || doc.gstin || (partyObj && partyObj.gst) || '').trim().toUpperCase();
        const pGstCode = pGst.length >= 2 ? pGst.slice(0, 2) : '';
        const pStateNorm = String(doc.placeOfSupply || doc.customerState || doc.supplierState || (partyObj && partyObj.state) || '').trim().toLowerCase();
        const isInterStateByMeta = (bizGstCode && pGstCode && /^\d{2}$/.test(bizGstCode) && /^\d{2}$/.test(pGstCode))
            ? (bizGstCode !== pGstCode)
            : (bizStateNorm && pStateNorm ? bizStateNorm !== pStateNorm : false);
        const isIgst = ig > 0.009 || doc.isIGST === true || doc.gstType === 'IGST' || (isInterStateByMeta && totalGst > 0.009);
        if (isIgst) {
            const igVal = ig > 0.009 ? ig : (totalGst > 0.009 ? totalGst : Math.round((cg + sg) * 100) / 100);
            return { igst: igVal, cgst: 0, sgst: 0, isIgst: true };
        }
        if (cg + sg > 0.009) return { igst: 0, cgst: cg, sgst: sg, isIgst: false };
        const halfCgst = Math.round((totalGst / 2) * 100) / 100;
        const halfSgst = Math.round((totalGst - halfCgst) * 100) / 100;
        return { igst: 0, cgst: halfCgst, sgst: halfSgst, isIgst: false };
    };
    let gstr1 = { b2bTaxable: 0, b2bTax: 0, b2cTaxable: 0, b2cTax: 0, nilRatedTaxable: 0, totalTaxable: 0, totalTax: 0 };
    let gstr2 = { totalTaxable: 0, totalTax: 0, nilRatedTaxable: 0 };
    const portal1 = { b2b: mkBucket(), b2cl: mkBucket(), b2cs: mkBucket(), cdnr: mkBucket(), cdnur: mkBucket(), nilRated: 0, b2bParties: [], b2csRateWise: [], docs: { invNos: [], cnNos: [], invCancelled: 0, cnCancelled: 0 } };
    const portal3b = { t31a: mkBucket(), t31c: 0, t4a: mkBucket(), t4b: mkBucket(), t4c: mkBucket(), openingItc };
    const portal2b = { eligible: mkBucket(), reversed: mkBucket(), urd: mkBucket(), suppliers: [] };
    const supMap = {};
    const nonGst = { salesCount: 0, salesTotal: 0, salesReturns: 0, purchCount: 0, purchTotal: 0, purchReturns: 0 };
    cancelledGstSales.forEach(s => {
        if (s.documentType === 'return') portal1.docs.cnCancelled += 1;
        else portal1.docs.invCancelled += 1;
    });
    monthSales.forEach(s => {
        const isReturn = s.documentType === 'return';
        const mult = isReturn ? -1 : 1;
        const { rawSub, discAmt, isPostTax, taxable } = getTaxable(s);
        if (s.invoiceType === 'Non-GST') {
            nonGst.salesCount += 1;
            nonGst.salesTotal += taxable * mult;
            if (isReturn) nonGst.salesReturns += taxable;
            return;
        }
        const split = getTaxSplit(s);
        const tax = split.igst + split.cgst + split.sgst;
        if (s.invoiceNo) {
            if (isReturn) portal1.docs.cnNos.push(String(s.invoiceNo));
            else portal1.docs.invNos.push(String(s.invoiceNo));
        }
        gstr1.totalTaxable += taxable * mult;
        gstr1.totalTax += tax * mult;
        if (tax <= 0.001) {
            portal3b.t31c += taxable * mult;
            portal1.nilRated += taxable * mult;
            gstr1.nilRatedTaxable += taxable * mult;
        } else {
            addB(portal3b.t31a, taxable, split.igst, split.cgst, split.sgst, mult, isReturn ? 0 : 1);
        }
        const customer = ledgers.find(l => String(l.id) === String(s.customerId));
        let snapshotGst = s.customerGst || s.gstin || (customer && customer.gst ? customer.gst : '');
        const cleanCustGst = String(snapshotGst || '').trim().toUpperCase();
        const isValidCustGst = cleanCustGst.length === 15 && gstinRegex.test(cleanCustGst);
        const isReg = isValidCustGst;
        if (cleanCustGst && !gstinRegex.test(cleanCustGst)) {
            warnings.gstr1BadGst.count += 1;
            warnings.gstr1BadGst.ids.push(String(s.id));
        }
        const posState = String(s.placeOfSupply || s.customerState || (customer && customer.state) || bizState).trim() || bizState;
        const supplyType = split.isIgst ? 'Inter-State' : 'Intra-State';
        const isB2cl = !isReg && !isReturn && split.isIgst && taxable > 100000;
        const isCdnur = !isReg && isReturn && split.isIgst && taxable > 100000;
        if (tax > 0.001) {
            if (isReg) {
                gstr1.b2bTaxable += taxable * mult;
                gstr1.b2bTax += tax * mult;
                if (isReturn) addB(portal1.cdnr, taxable, split.igst, split.cgst, split.sgst, 1, 1);
                else {
                    addB(portal1.b2b, taxable, split.igst, split.cgst, split.sgst, 1, 1);
                    const custName = s.customerName || (customer && customer.name) || 'Customer';
                    if (!b2bPartyMap[cleanCustGst]) b2bPartyMap[cleanCustGst] = { name: custName, gstin: cleanCustGst, count: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0, totalTax: 0, ids: [] };
                    addB(b2bPartyMap[cleanCustGst], taxable, split.igst, split.cgst, split.sgst, 1, 1);
                    b2bPartyMap[cleanCustGst].ids.push(String(s.id));
                }
            } else {
                gstr1.b2cTaxable += taxable * mult;
                gstr1.b2cTax += tax * mult;
                if (isCdnur) addB(portal1.cdnur, taxable, split.igst, split.cgst, split.sgst, 1, 1);
                else if (isB2cl) addB(portal1.b2cl, taxable, split.igst, split.cgst, split.sgst, 1, 1);
                else addB(portal1.b2cs, taxable, split.igst, split.cgst, split.sgst, mult, isReturn ? 0 : 1);
            }
        }
        const discRatio = isPostTax ? 1 : (rawSub > 0 ? ((rawSub - discAmt) / rawSub) : 1);
        const seenB2csKeys = new Set();
        (s.items || []).forEach(row => {
            const master = itemById[String(row.itemId)] || {};
            const hsnCode = String(row.hsn || master.hsn || 'N/A').trim() || 'N/A';
            const uqc = String(row.uom || row.unit || master.uom || 'NOS').trim().toUpperCase() || 'NOS';
            const gstRate = parseFloat(row.gstPercent !== undefined && row.gstPercent !== '' ? row.gstPercent : (row.gst !== undefined && row.gst !== '' ? row.gst : (row.gstRate !== undefined ? row.gstRate : (row.taxRate !== undefined ? row.taxRate : (master.gst || 0))))) || 0;
            const qty = Math.abs(parseFloat(row.qty) || 0) * mult;
            const rate = parseFloat(row.rate) || 0;
            const lineTaxable = (Math.abs(qty) * rate * discRatio) * mult;
            const lineTax = lineTaxable * (gstRate / 100);
            const key = `${hsnCode}|${gstRate}|${uqc}`;
            if (!hsnMap[key]) hsnMap[key] = { hsn: hsnCode, uqc, gstRate, qty: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
            hsnMap[key].qty += qty;
            hsnMap[key].taxable += lineTaxable;
            if (split.isIgst) { hsnMap[key].igst += lineTax; }
            else { hsnMap[key].cgst += (lineTax / 2); hsnMap[key].sgst += (lineTax / 2); }
            hsnMap[key].totalTax += lineTax;
            if (!isReg && !isCdnur && !isB2cl && gstRate > 0) {
                const bKey = `${posState}|${supplyType}|${gstRate}`;
                if (!b2csMap[bKey]) b2csMap[bKey] = { pos: posState, supplyType, rate: gstRate, count: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0, totalTax: 0, ids: [] };
                if (!seenB2csKeys.has(bKey)) {
                    seenB2csKeys.add(bKey);
                    b2csMap[bKey].count += (isReturn ? 0 : 1);
                    b2csMap[bKey].ids.push(String(s.id));
                }
                b2csMap[bKey].taxable += lineTaxable;
                if (split.isIgst) { b2csMap[bKey].igst += lineTax; }
                else { b2csMap[bKey].cgst += (lineTax / 2); b2csMap[bKey].sgst += (lineTax / 2); }
                b2csMap[bKey].totalTax += lineTax;
            }
        });
    });
    monthPurchases.forEach(p => {
        const isReturn = p.documentType === 'return';
        const mult = isReturn ? -1 : 1;
        const { taxable } = getTaxable(p);
        if (p.invoiceType === 'Non-GST') {
            nonGst.purchCount += 1;
            nonGst.purchTotal += taxable * mult;
            if (isReturn) nonGst.purchReturns += taxable;
            return;
        }
        const split = getTaxSplit(p);
        const tax = split.igst + split.cgst + split.sgst;
        let snapshotGst = p.supplierGst || p.gstin || '';
        const supObj = ledgers.find(l => String(l.id) === String(p.supplierId));
        if (!snapshotGst && supObj && supObj.gst) snapshotGst = supObj.gst;
        const cleanGst = String(snapshotGst || '').trim().toUpperCase();
        const isValidGst = cleanGst.length === 15 && gstinRegex.test(cleanGst);
        if (isValidGst) {
            gstr2.totalTaxable += taxable * mult;
            gstr2.totalTax += tax * mult;
            if (tax <= 0.001) gstr2.nilRatedTaxable += taxable * mult;
            if (isReturn) {
                addB(portal3b.t4b, taxable, split.igst, split.cgst, split.sgst, 1, 1);
                addB(portal2b.reversed, taxable, split.igst, split.cgst, split.sgst, 1, 1);
            } else {
                addB(portal3b.t4a, taxable, split.igst, split.cgst, split.sgst, 1, 1);
                addB(portal2b.eligible, taxable, split.igst, split.cgst, split.sgst, 1, 1);
            }
            const supName = p.supplierName || (supObj && supObj.name) || 'Supplier';
            if (!supMap[cleanGst]) supMap[cleanGst] = { name: supName, gstin: cleanGst, count: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0, totalTax: 0 };
            addB(supMap[cleanGst], taxable, split.igst, split.cgst, split.sgst, mult, 1);
        } else {
            if (tax > 0.001) {
                warnings.gstr2bMissingGst.count += 1;
                warnings.gstr2bMissingGst.blockedItc += Math.max(0, tax * mult);
                warnings.gstr2bMissingGst.ids.push(String(p.id));
            }
            addB(portal2b.urd, taxable, split.igst, split.cgst, split.sgst, mult, 1);
        }
    });
    const r2 = (v) => { const n = Math.round((Number(v) || 0) * 100) / 100; return Object.is(n, -0) ? 0 : n; };
    portal3b.t4c = {
        count: portal3b.t4a.count,
        taxable: r2(portal3b.t4a.taxable - portal3b.t4b.taxable),
        igst: r2(portal3b.t4a.igst - portal3b.t4b.igst),
        cgst: r2(portal3b.t4a.cgst - portal3b.t4b.cgst),
        sgst: r2(portal3b.t4a.sgst - portal3b.t4b.sgst),
        totalTax: r2(portal3b.t4a.totalTax - portal3b.t4b.totalTax)
    };
    portal2b.net = portal3b.t4c;
    portal2b.suppliers = Object.values(supMap).sort((a, b) => b.totalTax - a.totalTax);
    portal1.b2bParties = Object.values(b2bPartyMap).sort((a, b) => b.taxable - a.taxable);
    portal1.b2csRateWise = Object.values(b2csMap).sort((a, b) => a.pos.localeCompare(b.pos) || (a.rate - b.rate));
    const netItcI = r2(portal3b.t4c.igst + openingItc.igst);
    const netItcC = r2(portal3b.t4c.cgst + openingItc.cgst);
    const netItcS = r2(portal3b.t4c.sgst + openingItc.sgst);
    let remOutI = r2(Math.max(0, portal3b.t31a.igst) + (netItcI < 0 ? Math.abs(netItcI) : 0));
    let remOutC = r2(Math.max(0, portal3b.t31a.cgst) + (netItcC < 0 ? Math.abs(netItcC) : 0));
    let remOutS = r2(Math.max(0, portal3b.t31a.sgst) + (netItcS < 0 ? Math.abs(netItcS) : 0));
    let remItcI = Math.max(0, netItcI);
    let remItcC = Math.max(0, netItcC);
    let remItcS = Math.max(0, netItcS);
    const paidByItc = { igst: 0, cgst: 0, sgst: 0 };
    let u = Math.min(remItcI, remOutI); remItcI = r2(remItcI - u); remOutI = r2(remOutI - u); paidByItc.igst = r2(paidByItc.igst + u);
    u = Math.min(remItcI, remOutC); remItcI = r2(remItcI - u); remOutC = r2(remOutC - u); paidByItc.cgst = r2(paidByItc.cgst + u);
    u = Math.min(remItcI, remOutS); remItcI = r2(remItcI - u); remOutS = r2(remOutS - u); paidByItc.sgst = r2(paidByItc.sgst + u);
    u = Math.min(remItcC, remOutC); remItcC = r2(remItcC - u); remOutC = r2(remOutC - u); paidByItc.cgst = r2(paidByItc.cgst + u);
    u = Math.min(remItcC, remOutI); remItcC = r2(remItcC - u); remOutI = r2(remOutI - u); paidByItc.igst = r2(paidByItc.igst + u);
    u = Math.min(remItcS, remOutS); remItcS = r2(remItcS - u); remOutS = r2(remOutS - u); paidByItc.sgst = r2(paidByItc.sgst + u);
    u = Math.min(remItcS, remOutI); remItcS = r2(remItcS - u); remOutI = r2(remOutI - u); paidByItc.igst = r2(paidByItc.igst + u);
    portal3b.t61 = {
        paidByItc: { igst: paidByItc.igst, cgst: paidByItc.cgst, sgst: paidByItc.sgst, total: r2(paidByItc.igst + paidByItc.cgst + paidByItc.sgst) },
        cashPayable: { igst: remOutI, cgst: remOutC, sgst: remOutS, total: r2(remOutI + remOutC + remOutS) },
        closingItc: { igst: remItcI, cgst: remItcC, sgst: remItcS, total: r2(remItcI + remItcC + remItcS) }
    };
    portal1.docs.invNos.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    portal1.docs.cnNos.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const gstr3b = {
        outputTax: gstr1.totalTax,
        inputTax: gstr2.totalTax,
        netPayable: portal3b.t61.cashPayable.total > 0 ? portal3b.t61.cashPayable.total : -portal3b.t61.closingItc.total
    };
    const hsnSummary = Object.values(hsnMap).sort((a, b) => String(a.hsn).localeCompare(String(b.hsn)) || (a.gstRate - b.gstRate));
    const hsnTotals = hsnSummary.reduce((acc, r) => {
        acc.qty += r.qty; acc.taxable += r.taxable; acc.cgst += r.cgst; acc.sgst += r.sgst; acc.igst += r.igst; acc.totalTax += r.totalTax;
        return acc;
    }, { qty: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 });
    return { month: periodLabel, fromDate, toDate, gstr1, gstr2, gstr3b, portal3b, portal1, portal2b, nonGst, hsnSummary, hsnTotals, warnings, rawSales: monthSales.filter(s => s.invoiceType !== 'Non-GST'), rawPurchases: monthPurchases.filter(p => p.invoiceType !== 'Non-GST') };
}
// ==========================================
// ENTERPRISE UPGRADE: COLD STORAGE ARCHIVE ENGINE
// ==========================================
// Shrinks massive multi-year databases by deleting the heavy Item arrays from old, fully paid invoices.
const executeColdStorageArchive = async () => {
    await ensureDB();
    return new Promise(async (resolve, reject) => {
        try {
            const oneYearAgo = new Date();
            oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
            const cutoffDate = `${oneYearAgo.getFullYear()}-${String(oneYearAgo.getMonth() + 1).padStart(2, '0')}-${String(oneYearAgo.getDate()).padStart(2, '0')}`;
            
            let archivedCount = 0;
            const tx = db.transaction(['sales', 'purchases'], 'readwrite');
            
            // 🚀 ENTERPRISE UPGRADE: IndexedDB Cursor Engine
            // Streams records one-by-one instead of dumping 50,000 invoices into RAM at once!
            
            ['sales', 'purchases'].forEach(storeName => {
                const store = tx.objectStore(storeName);
                const request = store.openCursor();
                
                request.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (cursor) {
                        const doc = cursor.value;
                        
                        const activeArchiveFirm = (window.app && window.app.state) ? window.app.state.firmId : null;
                        if ((!activeArchiveFirm || !doc.firmId || String(doc.firmId) === String(activeArchiveFirm)) && doc.date && doc.date < cutoffDate && doc.status === 'Completed' && doc.items && doc.items.length > 0) {
                            if (!doc._coldArchived && (!doc.notes || !doc.notes.includes('[SYSTEM: Items archived'))) {
                                
                                doc.items = doc.items.map(i => ({
                                    id: i.id || '',
                                    itemId: i.itemId || i.id || '',
                                    name: i.name || '',
                                    hsn: i.hsn || '',
                                    uom: i.uom || '',
                                    qty: parseFloat(i.qty) || 0,
                                    rate: parseFloat(i.rate) || 0,
                                    buyPrice: parseFloat(i.buyPrice) || 0,
                                    gst: parseFloat(i.gst !== undefined ? i.gst : i.gstPercent) || 0,
                                    gstPercent: parseFloat(i.gstPercent !== undefined ? i.gstPercent : i.gst) || 0
                                }));
                                
                                doc._coldArchived = true;
                                doc.internalNotes = (doc.internalNotes || '') + (doc.internalNotes ? '\n' : '') + '[SYSTEM: Items archived to Cold Storage to save space.]';
                                cursor.update(doc); // Update exactly where the cursor is pointing
                                archivedCount++;
                            }
                        }
                        cursor.continue(); // Move to the next record
                    }
                };
            });
            tx.oncomplete = () => {
                console.log(`📦 Cold Storage Archive Complete: ${archivedCount} old invoices compressed.`);
                if (window.triggerCrossTabSync) window.triggerCrossTabSync();
                resolve(archivedCount);
            };
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
        } catch (e) {
            reject(e);
        }
    });
};

// Export the Engine
window.executeColdStorageArchive = executeColdStorageArchive;


// ==========================================
// NEW CODE: GLOBAL MAP
// ==========================================

// 2. Map to window so inline HTML and older files don't break
window.initDB = initDB;
window.getAllRecords = getAllRecords;
window.getRecordById = getRecordById;
window.saveRecord = saveRecord;
window.deleteRecordById = deleteRecordById;
window.getAllFirms = getAllFirms;
window.saveInvoiceTransaction = saveInvoiceTransaction;
window.getNextDocumentNumber = getNextDocumentNumber;
window.getKhataStatement = getKhataStatement;
window.getGlobalTimeline = getGlobalTimeline;
window.exportDatabase = exportDatabase;
window.importDatabase = importDatabase;
window.generateGSTReport = generateGSTReport;

// ==========================================
// ENTERPRISE FIX: ATOMIC BATCH TRANSACTION
// ==========================================
window.executeAtomicBatch = async (puts, deletes, preserveTimestamps = false) => {
    await ensureDB();
    return new Promise((resolve, reject) => {
        const validPuts = (puts || []).filter(p => p && p.store && db.objectStoreNames.contains(p.store));
        const validDeletes = (deletes || []).filter(d => d && d.store && db.objectStoreNames.contains(d.store));
        const storeNames = [...new Set([...validPuts.map(p => p.store), ...validDeletes.map(d => d.store), 'trash'])].filter(s => db.objectStoreNames.contains(s));
        if (!validPuts.length && !validDeletes.length) return resolve();
        const transaction = db.transaction(storeNames, 'readwrite');
        validPuts.forEach(p => {
            const store = transaction.objectStore(p.store);
            sanitizeRecordForStore(p.store, p.data);
            if (!preserveTimestamps || !p.data._lastModified) p.data._lastModified = new Date().toISOString();
            store.put(p.data);
        });
        validDeletes.forEach(d => {
            const store = transaction.objectStore(d.store);
            if (d.trashData) {
                const trashStore = transaction.objectStore('trash');
                d.trashData._module = d.store;
                d.trashData._deletedAt = new Date().toISOString();
                trashStore.put(d.trashData);
            }
            store.delete(d.id);
        });
        
        transaction.oncomplete = () => {
            if (window.triggerCrossTabSync) window.triggerCrossTabSync();
            resolve();
        };
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction aborted'));
    });
};

// ==========================================
// 🚀 ERP SAFETY: STORAGE INTEGRITY MONITOR
// ==========================================
// Checks if the phone is running out of space to prevent silent data loss
if (navigator.storage && navigator.storage.estimate) {
    const checkStorageQuota = async () => {
        if (document.hidden) return;
        try {
            const estimate = await navigator.storage.estimate();
            const usagePercent = estimate.quota > 0 ? (estimate.usage / estimate.quota) * 100 : 0;
            if (usagePercent > 90 && window.Utils && window.Utils.showToast) {
                window.Utils.showToast('⚠️ DEVICE STORAGE FULL. Backup data immediately to prevent loss.', 'error');
            }
        } catch (e) {
            console.warn('Storage estimation not supported on this device.');
        }
    };
    setTimeout(checkStorageQuota, 10000);
    setInterval(checkStorageQuota, 900000);
}
