// ==========================================
// SOLLO ERP - UTILITY, EXPORT & PDF ENGINE (v6.1 Enterprise)
// ==========================================

const Utils = {
    // ==========================================
    // 🚨 BUG FIX: GLOBAL FUZZY SEARCH ENGINE
    // ==========================================
    fuzzyMatch: (term, text) => {
        if (!term) return true; // Empty search shows everything
        if (!text) return false;
        
        // Strip spaces and convert to lowercase for aggressive matching
        const cleanTerm = String(term).toLowerCase().replace(/\s+/g, '');
        const cleanText = String(text).toLowerCase().replace(/\s+/g, '');
        
        return cleanText.includes(cleanTerm);
    },

    // ==========================================
    // ENTERPRISE FIX: THE APPLE/IOS DATE SANITIZER
    // ==========================================
    safeDate: (dateString) => {
        if (!dateString) return new Date();
        
        // ENTERPRISE FIX: The Timezone Shift Shield!
        // If the date is already a secure UTC ISO string (ends with Z), let modern browsers parse it natively!
        // Stripping the Z forces the browser into Local Time, shifting midnight invoices into the wrong day and ruining GST returns!
        if (String(dateString).includes('T') && String(dateString).endsWith('Z')) {
            const utcDate = new Date(dateString);
            if (!isNaN(utcDate.getTime())) return utcDate;
        }

        let safeString = String(dateString);
        
        // 🚨 BUG FIX: iOS Date Parser
        // iPhones physically cannot process YYYY-MM-DD. We must convert dashes to slashes for ALL non-ISO strings!
        if (!safeString.includes('T')) {
            const parts = safeString.split('-');
            if (parts.length === 3) {
                return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
            }
            safeString = safeString.replace(/-/g, '/');
            const d = new Date(safeString);
            return isNaN(d.getTime()) ? new Date() : d;
        } else {
            // It is already a standard ISO string, let the browser handle it safely
            const d = new Date(safeString);
            return isNaN(d.getTime()) ? new Date() : d;
        }
    },

    // ==========================================
    // 1. CORE UTILITIES & STRICT MATH
    // ==========================================
    // STRICT ERP LOGIC: Forces a UNIX timestamp to the end of EVERY UUID so Daybook sorting never scrambles same-day transactions!
    // STRICT ERP LOGIC: Added the missing parentheses so Date.now() mathematically attaches to EVERY id!
    generateId: () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'sollo-' + Math.random().toString(36).substr(2, 9)) + '-' + Date.now(),

    // 🚨 ENTERPRISE UX: BUTTON LOCK SHIELD
    // Prevents double-taps from creating duplicate invoices while the database is saving!

    // 🟢 ENTERPRISE FIX: Native Anti-Freeze Engine
    // Prevents mobile keyboards from crashing by waiting 300ms before filtering huge lists!
    debounce: (func, delay) => {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), delay);
        };
    },

    // --- ENTERPRISE UPGRADE: OFFLINE IMAGE COMPRESSOR (OFF-MAIN-THREAD) ---
    compressImage: async (file, maxWidth = 800, quality = 0.7) => {
        // STRICT ERP LOGIC: Prevent fatal crash when editing items with existing images!
        if (typeof file === 'string') return file.startsWith('data:image') ? file : '';
        if (!file || !(file instanceof Blob)) return '';

        try {
            // 🚨 ENTERPRISE UPGRADE: createImageBitmap & OffscreenCanvas move heavy pixel math to the GPU!
            // This guarantees the UI, scrolling, and typing NEVER freeze while crunching 4K photos.
            const bitmap = await createImageBitmap(file);
            let width = bitmap.width;
            let height = bitmap.height;

            if (width === 0) return ''; 
            
            if (width > maxWidth) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
            }

            if (typeof OffscreenCanvas !== 'undefined') {
                const offscreen = new OffscreenCanvas(width, height);
                const ctx = offscreen.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(bitmap, 0, 0, width, height);
                if (typeof bitmap.close === 'function') bitmap.close();
                const blob = await offscreen.convertToBlob({ type: 'image/jpeg', quality: quality });
                
                return new Promise(res => {
                    const reader = new FileReader();
                    reader.onloadend = () => res(reader.result);
                    reader.readAsDataURL(blob);
                });
            } else {
                // Failsafe for older iOS versions that don't have OffscreenCanvas yet
                const canvas = document.createElement('canvas');
                canvas.width = width; canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(bitmap, 0, 0, width, height);
                if (typeof bitmap.close === 'function') bitmap.close();
                return canvas.toDataURL('image/jpeg', quality);
            }
        } catch (e) {
            console.warn("Image Compression Engine Failed:", e);
            return '';
        }
    },

    getLocalDate: () => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },

    // --- ENTERPRISE UPGRADE: PROFESSIONAL DATE DISPLAY (DD/MM/YYYY) ---
    formatDateDisplay: (dateString) => {
        if (!dateString) return '';
        const cleanDate = String(dateString).split('T')[0];
        
        // ENTERPRISE FIX: Route the display date through our Apple-Safe engine!
        const d = Utils.safeDate(cleanDate + 'T12:00:00');
        
        if (isNaN(d.getTime())) return dateString; 
        
        // 🚨 CRITICAL FIX: Force strict DD/MM/YYYY format across the entire ERP
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        
        return `${day}/${month}/${year}`;
    },

    // --- ENTERPRISE FORMATTING ENGINES ---
    formatCurrency: (amount) => {
        // 🚨 ENTERPRISE FIX: Prevent NaN crashes! Safely strip commas before formatting!
        const cleanAmount = typeof amount === 'string' ? parseFloat(amount.replace(/[^0-9.-]+/g, '')) : amount;
        return new Intl.NumberFormat('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(cleanAmount || 0);
    },

    numberToWords: (num) => {
        const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
        const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        
        const convertGroup = (nStr) => {
            if (nStr.length > 9) return 'Amount too large';
            const n = ('000000000' + nStr).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
            if (!n) return '';
            let str = '';
            str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
            str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
            str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
            str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
            str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
            return str.trim();
        };

        // ENTERPRISE FIX: The "Negative Amount in Words" Breakdown!
        // Credit Notes and Refunds use negative totals. Math.floor(-500) breaks the regex and prints blank words!
        // 🚨 CRITICAL FIX: safeNumber() prevents "1,50,000" from evaluating as "1" and printing "One Rupee Only"!
        const safeNum = Math.abs(Utils.safeNumber(num));
        let rupees = Math.floor(safeNum);
        let paise = Math.round((safeNum - rupees) * 100);

        // 🚨 ENTERPRISE FIX: The 99-Paisa Rollover Bug
        if (paise === 100) {
            rupees += 1;
            paise = 0;
        }

        let result = rupees === 0 ? 'Zero Rupees' : convertGroup(rupees.toString()) + ' Rupees';
        
        if (paise > 0) {
            result += ' and ' + convertGroup(paise.toString()) + ' Paise';
        }
        return result + ' Only';
    },

    // ==========================================
    // 🚨 ENTERPRISE UPGRADE: CUSTOM ASYNC ALERT DIALOG
    // ==========================================
    alertModal: (message, title = "Notice") => {
        return new Promise((resolve) => {
            const dialog = document.getElementById('enterprise-dialog');
            if (!dialog) { window.alert(message); resolve(); return; } // Failsafe

            document.getElementById('enterprise-dialog-title').innerText = title;
            document.getElementById('enterprise-dialog-msg').innerText = message;

            const okBtn = dialog.querySelector('button');
            okBtn.onclick = () => {
                dialog.style.opacity = '0';
                document.getElementById('enterprise-dialog-card').style.transform = 'scale(0.9)';
                setTimeout(() => { dialog.classList.add('hidden'); resolve(); }, 280);
            };

            dialog.classList.remove('hidden');
            requestAnimationFrame(() => { requestAnimationFrame(() => {
                dialog.style.opacity = '1';
                document.getElementById('enterprise-dialog-card').style.transform = 'scale(1)';
            });});
            if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('medium');
        });
    },

    // ==========================================
    // 🚨 ENTERPRISE UPGRADE: CUSTOM ASYNC CONFIRM DIALOG
    // ==========================================
    confirmModal: (message, confirmText = "Confirm", isDestructive = false) => {
        return new Promise((resolve) => {
            const dialog = document.getElementById('enterprise-confirm');
            if (!dialog) {
                resolve(window.confirm(message)); // Failsafe
                return;
            }

            document.getElementById('enterprise-confirm-msg').innerText = message;
            
            const yesBtn = document.getElementById('enterprise-confirm-yes');
            const noBtn = document.getElementById('enterprise-confirm-no');
            const iconEl = document.getElementById('enterprise-confirm-icon');
            const iconBg = document.getElementById('enterprise-confirm-icon-bg');
            const titleEl = document.getElementById('enterprise-confirm-title');

            yesBtn.innerText = confirmText;

            if (isDestructive) {
                yesBtn.style.background = 'var(--md-error)';
                yesBtn.style.boxShadow = '0 4px 12px rgba(186, 26, 26, 0.3)';
                iconBg.style.background = 'rgba(186, 26, 26, 0.1)';
                iconEl.style.color = 'var(--md-error)';
                iconEl.innerText = 'warning';
                titleEl.innerText = 'Warning';
            } else {
                yesBtn.style.background = 'var(--md-primary)';
                yesBtn.style.boxShadow = '0 4px 12px rgba(0, 97, 164, 0.3)';
                iconBg.style.background = 'rgba(0, 97, 164, 0.1)';
                iconEl.style.color = 'var(--md-primary)';
                iconEl.innerText = 'help';
                titleEl.innerText = 'Please Confirm';
            }

            const closeDialog = (result) => {
                dialog.style.opacity = '0';
                document.getElementById('enterprise-confirm-card').style.transform = 'scale(0.9)';
                setTimeout(() => {
                    dialog.classList.add('hidden');
                    resolve(result);
                }, 280);
            };

            yesBtn.onclick = () => closeDialog(true);
            noBtn.onclick = () => closeDialog(false);

            dialog.classList.remove('hidden');
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    dialog.style.opacity = '1';
                    document.getElementById('enterprise-confirm-card').style.transform = 'scale(1)';
                });
            });
            
            if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic(isDestructive ? 'heavy' : 'medium');
        });
    },

    // ==========================================
    // 🚨 ENTERPRISE UPGRADE: SWIPE-TO-CONFIRM ENGINE
    // ==========================================
    swipeConfirmModal: (message) => {
        return new Promise((resolve) => {
            const dialog = document.getElementById('enterprise-swipe');
            if (!dialog) { resolve(window.confirm(message)); return; }

            document.getElementById('enterprise-swipe-msg').innerText = message;
            const track = document.getElementById('swipe-track');
            const thumb = document.getElementById('swipe-thumb');
            const cancelBtn = document.getElementById('enterprise-swipe-cancel');
            const trackText = document.getElementById('swipe-track-text');

            let isDragging = false;
            let startX = 0;
            let maxSlide = 0;
            const abortController = new AbortController(); // Cleans up events instantly

            const closeDialog = (result) => {
                abortController.abort(); // Kill all listeners
                dialog.style.opacity = '0';
                document.getElementById('enterprise-swipe-card').style.transform = 'translateY(100%)';
                setTimeout(() => {
                    dialog.classList.add('hidden');
                    thumb.style.transform = `translateX(0px)`;
                    thumb.style.transition = 'none';
                    trackText.style.opacity = '0.8';
                    resolve(result);
                }, 300);
            };

            cancelBtn.onclick = () => closeDialog(false);

            const onDragStart = (e) => {
                isDragging = true;
                startX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
                thumb.style.transition = 'none';
                if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('light');
            };

            const onDragMove = (e) => {
                if (!isDragging) return;
                let currentX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
                let delta = currentX - startX;
                
                if (delta < 0) delta = 0;
                if (delta > maxSlide) delta = maxSlide;
                
                thumb.style.transform = `translateX(${delta}px)`;
                trackText.style.opacity = Math.max(0, 0.8 - (delta / (maxSlide * 0.7))); // Fade out text as you swipe
            };

            const onDragEnd = () => {
                if (!isDragging) return;
                isDragging = false;
                thumb.style.transition = 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)';
                
                const currentTransform = thumb.style.transform;
                const delta = parseFloat(currentTransform.replace('translateX(', '').replace('px)', '')) || 0;

                if (delta > maxSlide * 0.85) {
                    // SUCCESS! The user swiped all the way!
                    thumb.style.transform = `translateX(${maxSlide}px)`;
                    if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('heavy');
                    setTimeout(() => closeDialog(true), 150);
                } else {
                    // SNAP BACK! They let go too early
                    thumb.style.transform = `translateX(0px)`;
                    trackText.style.opacity = '0.8';
                    if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('light');
                }
            };

            // Safely bind all events using the AbortController
            const opts = { signal: abortController.signal };
            thumb.addEventListener('mousedown', onDragStart, opts);
            thumb.addEventListener('touchstart', onDragStart, Object.assign({passive: true}, opts));
            
            document.addEventListener('mousemove', onDragMove, opts);
            document.addEventListener('touchmove', onDragMove, Object.assign({passive: false}, opts));
            
            document.addEventListener('mouseup', onDragEnd, opts);
            document.addEventListener('touchend', onDragEnd, opts);

            dialog.classList.remove('hidden');
            
            // Calculate track width securely after render
            setTimeout(() => { maxSlide = track.offsetWidth - thumb.offsetWidth - 8; }, 50);

            requestAnimationFrame(() => { requestAnimationFrame(() => {
                dialog.style.opacity = '1';
                document.getElementById('enterprise-swipe-card').style.transform = 'translateY(0)';
            });});
        });
    },

    // --- NEW CODE: TOAST ENGINE ---
    showToast: (message, type = 'auto') => {
        if (!message) return;
        let msg = String(message).trim();
        const existing = document.getElementById('sollo-premium-toast');
        if (existing) existing.remove();
        let icon = 'info';
        let iconColor = '#60a5fa';
        let badgeBg = 'rgba(96,165,250,0.16)';
        let isError = false;
        if (type === 'error' || msg.includes('⚠️') || msg.includes('❌') || /error|failed|cannot|denied|blocked/i.test(msg)) {
            icon = 'error';
            iconColor = '#f87171';
            badgeBg = 'rgba(248,113,113,0.16)';
            isError = true;
            msg = msg.replace(/[⚠️❌🗑️]/g, '').trim();
        } else if (type === 'success' || msg.includes('✅') || /success|saved|completed|updated|fixed/i.test(msg)) {
            icon = 'check_circle';
            iconColor = '#4ade80';
            badgeBg = 'rgba(74,222,128,0.16)';
            msg = msg.replace('✅', '').trim();
        }
        try {
            if (navigator.vibrate) navigator.vibrate(isError ? [20, 35, 20] : 10);
        } catch (e) {}
        const safeMsg = (window.Utils && window.Utils.sanitizeHTML) ? window.Utils.sanitizeHTML(msg) : msg.replace(/[&<>'"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[m]));
        const duration = isError ? 3400 : 2000;
        const toast = document.createElement('div');
        toast.id = 'sollo-premium-toast';
        toast.style.cssText = 'position:fixed;bottom:calc(92px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%) translateY(14px) scale(0.95);width:max-content;max-width:min(92vw,380px);box-sizing:border-box;background:#18181b;color:#f8fafc;border:1px solid rgba(255,255,255,0.14);padding:10px 16px 10px 11px;border-radius:999px;font-size:13.5px;font-weight:600;line-height:1.35;display:flex;align-items:center;gap:10px;box-shadow:0 10px 28px rgba(0,0,0,0.32),0 2px 6px rgba(0,0,0,0.14);z-index:10000000;opacity:0;transition:transform 0.24s cubic-bezier(0.22,1,0.36,1),opacity 0.2s ease;pointer-events:auto;cursor:pointer;';
        toast.innerHTML = `<span style="flex-shrink:0;width:26px;height:26px;border-radius:999px;background:${badgeBg};display:inline-flex;align-items:center;justify-content:center;"><span class="material-symbols-outlined" style="font-size:17px;color:${iconColor};">${icon}</span></span><span style="flex:1;min-width:0;word-break:break-word;letter-spacing:0.15px;">${safeMsg}</span>`;
        const dismiss = () => {
            if (toast.dataset.closing) return;
            toast.dataset.closing = '1';
            clearTimeout(hideTimer);
            toast.style.transform = 'translateX(-50%) translateY(8px) scale(0.96)';
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 200);
        };
        toast._dismiss = dismiss;
        toast.addEventListener('click', dismiss, { once: true });
        document.body.appendChild(toast);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                toast.style.transform = 'translateX(-50%) translateY(0) scale(1)';
                toast.style.opacity = '1';
            });
        });
        const hideTimer = setTimeout(dismiss, duration);
    },
    hideToast: () => {
        const t = document.getElementById('sollo-premium-toast');
        if (t) {
            if (typeof t._dismiss === 'function') t._dismiss();
            else t.remove();
        }
    },
    // --- END OF NEW CODE ---

    // --- ENTERPRISE UPGRADE: XSS SECURITY SHIELD ---
    // Sanitizes all text going in and out of the database to prevent Javascript Injection Attacks!
    sanitizeHTML: (str) => {
        if (!str) return '';
        return String(str).replace(/[&<>'"]/g, match => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        }[match]));
    },

    // --- ENTERPRISE UPGRADE: BULLETPROOF MATH PARSER ---
    safeNumber: (val) => {
        let parsed = parseFloat(String(val || 0).replace(/[^0-9.-]+/g, '')) || 0;
        // Force precision to 4 decimal places using exponential math to prevent Javascript floating point drift
        return Number(Math.round(parsed + 'e4') + 'e-4');
    },

    // --- ENTERPRISE UPGRADE: STRICT GSTIN VALIDATOR ---
    validateGSTIN: (gstin) => {
        if (!gstin) return false;
        // Official Indian Govt Regex for GST
        const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
        return gstRegex.test(String(gstin).trim().toUpperCase());
    },

    // --- ENTERPRISE UPGRADE: BANK-GRADE ROUNDING ENGINE ---
    // Forces JavaScript to calculate fractions like a real accounting firm (e.g., 1.005 becomes 1.01, not 1.00)

    downloadFile: (content, filename, contentType) => {
        const a = document.createElement("a");
        const file = new Blob([content], { type: contentType });
        const url = URL.createObjectURL(file);
        a.href = url;
        a.download = filename;
        document.body.appendChild(a); // Mobile WebKit safety
        a.click();
        
        // ENTERPRISE FIX: Give mobile download managers 1 second to grab the file before destroying the URL!
        setTimeout(() => {
            URL.revokeObjectURL(url);
            if (a.parentNode) document.body.removeChild(a);
        }, 60000);
    },
    // ==========================================
    // NEW CODE: UNIVERSAL SHARE ENGINE
    // ==========================================
    // ==========================================
    // END OF NEW CODE
    // ==========================================

    formatWhatsAppNumber: (phone) => {
        let clean = String(phone || '').replace(/\D/g, '').replace(/^0+/, '');
        if (!clean || clean === '91' || clean.length < 7) return '';
        if (clean.length === 10) {
            clean = '91' + clean;
        }
        return clean;
    },

    // ==========================================
    // ENTERPRISE UPGRADE: WHATSAPP SMART-SHARE ENGINE
    // ==========================================
    shareDocumentWhatsApp: async (type, docId) => {
        const storeName = type === 'sales' ? 'sales' : 'purchases';
        const doc = await window.getRecordById(storeName, docId);
        if (!doc) return await window.Utils.alertModal("Please save the document first before sharing!", "Action Required");

        const partyId = type === 'sales' ? doc.customerId : doc.supplierId;
        const partyName = type === 'sales' ? doc.customerName : doc.supplierName;
        const party = await window.getRecordById('ledgers', partyId);
        
        const phone = party ? party.phone : '';
        const cleanPhone = window.Utils.formatWhatsAppNumber(phone);
        if (!cleanPhone) {
            await window.Utils.alertModal(`No valid phone number saved for ${partyName}. Please edit their profile in the Master Data to add one.`, "Missing Details");
            return;
        }
        const docNo = (doc.invoiceType === 'Non-GST' ? (doc.orderNo || doc.poNo || doc.invoiceNo) : (doc.invoiceNo || doc.poNo || doc.orderNo)) || doc.id.slice(-6).toUpperCase();
        const date = window.Utils.formatDateDisplay(doc.date);
        
        // Calculate pending balance from live Receipts & Returns
        const absGrandTotal = Math.abs(parseFloat(doc.grandTotal) || 0);
        let totalPaid = parseFloat(doc.trueTotalPaid) || 0;
        if (!totalPaid && doc.documentType !== 'return') {
            const uniqueRefs = [...new Set([doc.orderNo, doc.invoiceNo, doc.poNo, doc.id].filter(Boolean).map(String))];
            const allReceipts = (window.UI?.state?.rawData?.cashbook) || (await window.getAllRecords('receipts', 'firmId', doc.firmId).catch(() => [])) || [];
            allReceipts.forEach(c => {
                if (partyId && c.ledgerId && String(c.ledgerId) !== String(partyId)) return;
                const legacyRef = c.invoiceRef || c.linkedInvoice;
                if (legacyRef) {
                    const refs = String(legacyRef).split(',').map(r => r.trim()).filter(Boolean);
                    if (refs.some(r => uniqueRefs.includes(r))) {
                        let allocAmt = 0;
                        if (c.allocationMap) uniqueRefs.forEach(uRef => { if (c.allocationMap[uRef] !== undefined) allocAmt += parseFloat(c.allocationMap[uRef]) || 0; });
                        if (allocAmt === 0) allocAmt = (parseFloat(c.amount) || 0) / (refs.length || 1);
                        const sign = type === 'sales' ? (c.type === 'in' ? 1 : -1) : (c.type === 'out' ? 1 : -1);
                        totalPaid += (allocAmt * sign);
                    }
                }
            });
            const allDocs = (window.UI?.state?.rawData?.[storeName]) || (await window.getAllRecords(storeName, 'firmId', doc.firmId).catch(() => [])) || [];
            allDocs.forEach(d => {
                if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo && uniqueRefs.includes(String(d.orderNo))) {
                    totalPaid += Math.abs(parseFloat(d.grandTotal) || 0);
                }
            });
        }
        const balanceDue = doc.documentType === 'return' ? 0 : Math.max(0, absGrandTotal - totalPaid);
        
        // 🚨 ENTERPRISE FIX: Smart Document Name Detection!
        let properDocName = 'Tax Invoice';
        if (doc.documentType === 'return') properDocName = type === 'sales' ? 'Credit Note' : 'Debit Note';
        else if (type === 'purchases' || type === 'purchase') properDocName = doc.invoiceType === 'Non-GST' ? 'Purchase Bill (Non-GST)' : 'Purchase Bill';
        else if (doc.invoiceType === 'Non-GST') properDocName = 'Bill of Supply';
        
        let message = '';
        if (type === 'sales') {
            message = `Hello *${partyName}*,

Please find the details for your recent ${properDocName}:

📄 *${properDocName} No:* ${docNo}
📅 *Date:* ${date}
💰 *Total Amount:* ₹${window.Utils.formatCurrency(absGrandTotal)}
`;
            if (doc.documentType === 'return') message += `🔄 *Status:* Credit Note Adjusted

`;
            else if (balanceDue > 0.01) message += `⏳ *Balance Due:* ₹${window.Utils.formatCurrency(balanceDue)}

`;
            else message += `✅ *Status:* Fully Paid

`;
            message += `Thank you for your business!`;
        } else {
            message = `Hello *${partyName}*,

We have generated a Purchase Order / Bill:

📄 *${properDocName} No:* ${docNo}
📅 *Date:* ${date}
💰 *Total Amount:* ₹${window.Utils.formatCurrency(absGrandTotal)}

Please process this accordingly. Thank you!`;
        }

        const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    },

    // ==========================================
    // 3. DATABASE BACKUP (EXPORT/IMPORT) ENGINE
    // ==========================================
    exportData: async () => {
        try {
            if (typeof window.exportDatabase !== 'function') {
                if (window.Utils) await window.Utils.alertModal("Database export not ready.", "Export Failed");
                return;
            }
            if (window.Utils) window.Utils.showToast("Preparing Backup...");
            
            const data = await window.exportDatabase();
            
            // 🚨 ENTERPRISE UPGRADE: Log the successful backup timestamp per firm + globally!
            const backupDoneTs = Date.now().toString();
            const exportFirmId = (window.app && window.app.state && window.app.state.firmId) ? window.app.state.firmId : 'firm1';
            localStorage.setItem(`sollo_last_backup_${exportFirmId}`, backupDoneTs);
            localStorage.removeItem(`sollo_data_dirty_${exportFirmId}`);
            localStorage.setItem('sollo_last_backup', backupDoneTs);
            localStorage.removeItem('sollo_data_dirty');
            if (window.app && typeof window.app.checkPendingSyncs === 'function') window.app.checkPendingSyncs();
            if (window.UI && typeof window.UI.updateSettingsHealth === 'function') window.UI.updateSettingsHealth();
            
            // ENTERPRISE FIX: Dynamically stream ALL database tables safely without missing any schemas!
            const blobParts = ['{'];
            const keys = Object.keys(data);
            
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                blobParts.push(`"${key}":[`);
                const arr = data[key] || [];
                for (let j = 0; j < arr.length; j++) {
                    blobParts.push(JSON.stringify(arr[j]));
                    if (j < arr.length - 1) blobParts.push(',');
                }
                blobParts.push(']');
                if (i < keys.length - 1) blobParts.push(',');
            }
            blobParts.push('}');

            // STRICT ERP LOGIC: Inject exact timestamp to prevent OS-level file overwriting!
            const timestamp = new Date().toTimeString().split(' ')[0].replace(/:/g, '-');
            // ENTERPRISE FIX: The Timezone File-Naming Shift!
            // 'toISOString()' converts to UTC. A backup at 2 AM IST will mathematically label the file with yesterday's date!
            const fileName = `SOLLO_Backup_${Utils.getLocalDate()}_${timestamp}.json`;
            const blob = new Blob(blobParts, { type: "application/json" });

            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.style.display = "none";
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            if (window.Utils) window.Utils.showToast("✅ Backup downloaded!");
            
            // Clean up memory safely without throwing DOMExceptions
            setTimeout(() => {
                URL.revokeObjectURL(url);
                if (a.parentNode) document.body.removeChild(a);
            }, 60000);
            
        } catch (e) {
            console.error("Database Export Error:", e);
            if (window.Utils) window.Utils.alertModal("Database Error: Could not generate export file.", "Export Failed");
        }
    },

    importData: async (event) => {
        if (event && event.target && event.target.files && event.target.files.length > 0) {
            const file = event.target.files[0];
            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    const buffer = e.target.result;
                    const bytes = new Uint8Array(buffer);
                    let jsonText = '';
                    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b && typeof DecompressionStream !== 'undefined') {
                        const ds = new DecompressionStream('gzip');
                        const decompressedStream = new Blob([bytes]).stream().pipeThrough(ds);
                        jsonText = await new Response(decompressedStream).text();
                    } else {
                        jsonText = new TextDecoder('utf-8').decode(bytes);
                    }
                    const data = JSON.parse(jsonText);
                    if (typeof window.importDatabase === 'function') {
                        await window.importDatabase(data);
                        if (window.Utils) await window.Utils.alertModal("Database imported successfully! The app will now restart to apply changes.", "Import Complete");
                        // 🚨 FIX: Restore the hard reload! Soft refreshes fail to update the Web Worker for Cash Recovery & Aging!
                        window.location.reload();
                    }
                } catch (err) {
                    window.Utils.showToast("Invalid backup file. Make sure it is a valid SOLLO JSON backup.");
                }
            };
            reader.readAsArrayBuffer(file);
            
            setTimeout(() => { event.target.value = ''; }, 1000); 
            
            return;
        }

        window.Utils.showToast("Please select a valid JSON backup file to restore your database.");
    },

    // ==========================================
    // 4. IN-APP INVOICE VIEWER (TRUE PDF UPGRADE)
    // ==========================================

    processPDFExport: async (elementId, filename, customMsg = null) => {
        const element = document.getElementById(elementId);
        if (!element) return;

        if (typeof html2canvas === 'undefined' || typeof html2pdf === 'undefined') {
            window.Utils.showToast("⏳ Downloading PDF Engine... Just a moment.");
            
            const loadScript = (id, src) => new Promise((resolve, reject) => {
                if (document.getElementById(id)) return resolve();
                const script = document.createElement('script');
                script.id = id;
                script.src = src;
                script.onload = resolve;
                script.onerror = () => reject(new Error(`Failed to load ${src}`));
                document.head.appendChild(script);
            });

            try {
                await Promise.all([
                    loadScript('script-h2c', 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),
                    loadScript('script-h2p', 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js')
                ]);
                return window.Utils.processPDFExport(elementId, filename, customMsg);
            } catch (error) {
                console.error(error);
                if (window.Utils) window.Utils.showToast("❌ Failed to load PDF Engine. Check internet connection.");
                return;
            }
        }
        
        const origWidth = element.style.width;
        const origMinWidth = element.style.minWidth;
        const origMaxWidth = element.style.maxWidth;
        const origMinHeight = element.style.minHeight; 

        try {
            document.querySelectorAll('#in-app-pdf-viewer').forEach(el => el.remove());

            const viewer = document.createElement('div');
            viewer.id = 'in-app-pdf-viewer';
            viewer.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background-color:#e8eaed; z-index:999999; display:flex; flex-direction:column;';
            
            viewer.innerHTML = `
                <div style="background:#ffffff; color:#0f172a; padding:16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; flex-shrink:0; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                    <div>
                        <div style="font-weight:bold; font-size:18px;">Document Preview</div>
                        <div style="font-size:12px; color:#0061a4; font-weight:700; margin-top:2px;" id="pdf-status-text">Processing Document...</div>
                    </div>
                    <div id="pdf-header-actions" style="display: flex; gap: 20px; align-items: center; color:#475569;">
                        <span class="material-symbols-outlined tap-target" style="font-size:24px; opacity:0.3; pointer-events:none;">print</span>
                        <span class="material-symbols-outlined tap-target" style="font-size:24px; opacity:0.3; pointer-events:none;">picture_as_pdf</span>
                        <span class="material-symbols-outlined tap-target" style="font-size:24px; opacity:0.3; pointer-events:none;">share</span>
                        <span id="btn-close-pdf-loading" class="material-symbols-outlined tap-target" style="font-size:28px; color:#ba1a1a;">close</span>
                    </div>
                </div>
                <div id="pdf-preview-content" style="flex:1; overflow:auto; padding:16px; display:flex; justify-content:center; align-items:center; touch-action: pan-x pan-y pinch-zoom;">
                    <div style="display:flex; flex-direction:column; align-items:center; gap:12px; opacity:0.9;">
                        <div style="width: 64px; height: 64px; border-radius: 50%; background: rgba(0, 97, 164, 0.1); display: flex; align-items: center; justify-content: center; margin-bottom: 4px;">
                            <span class="material-symbols-outlined" style="font-size:32px; color:#0061a4; animation: sollo-spin 1s linear infinite;">autorenew</span>
                        </div>
                        <div style="font-size:16px; font-weight:800; color:#0f172a;">Generating High-Res PDF...</div>
                        <div style="width: 220px; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; margin-top: 8px;">
                            <div style="width: 0%; height: 100%; background: #0061a4; border-radius: 3px; animation: pdf-progress 2s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;"></div>
                        </div>
                    </div>
                    <style>
                        @keyframes sollo-spin { 100% { transform: rotate(360deg); } }
                        @keyframes pdf-progress { 0% { width: 0%; } 80% { width: 90%; } 100% { width: 95%; } }
                    </style>
                </div>
            `;
            document.body.style.overflow = 'hidden'; 
            document.body.appendChild(viewer);
            
            document.getElementById('btn-close-pdf-loading').onclick = () => {
                const v = document.getElementById('in-app-pdf-viewer');
                if (v) v.remove(); 
                document.body.style.overflow = '';
            };

            await new Promise(res => setTimeout(res, 50));

            element.style.setProperty('width', '800px', 'important');
            element.style.setProperty('min-width', '800px', 'important');
            element.style.setProperty('max-width', '800px', 'important');
            element.style.setProperty('min-height', '1131px', 'important');

            const exactHeight = element.scrollHeight;

            const canvas = await html2canvas(element, { 
                scale: 2.0, 
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                windowWidth: 800, 
                windowHeight: exactHeight,
                height: exactHeight,
                scrollY: 0, 
                scrollX: 0,
                onclone: (clonedDoc) => {
                    clonedDoc.body.classList.remove('dark-mode');
                    const printArea = clonedDoc.getElementById('print-area');
                    if (printArea) {
                        printArea.className = ''; 
                        printArea.style.display = 'block';
                        printArea.style.position = 'relative';
                        printArea.style.visibility = 'visible';
                        printArea.style.width = '800px';
                        printArea.style.height = 'max-content';
                        printArea.style.minHeight = '0px';

                        printArea.style.contentVisibility = 'visible';
                        const allElements = printArea.querySelectorAll('*');
                        allElements.forEach(el => { el.style.contentVisibility = 'visible'; });

                        clonedDoc.body.style.height = 'max-content';
                        clonedDoc.body.style.minHeight = '0px';
                        clonedDoc.documentElement.style.height = 'max-content';
                        clonedDoc.documentElement.style.minHeight = '0px';
                    }
                }
            });
            
            const imgBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
            const imgSrc = URL.createObjectURL(imgBlob);

            const opt = {
                margin: 0, 
                filename: filename,
                enableLinks: true, 
                pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.avoid-break'] }, 
                html2canvas: { scale: 2.0, useCORS: true, logging: false },
                image: { type: 'jpeg', quality: 0.90 }, 
                // 🚨 FIX: Force continuous single-page format dynamically based on actual content height
                jsPDF: { unit: 'px', format: [800, Math.max(1131, exactHeight + 20)], orientation: 'portrait', compress: true }
            };
            const pdfBlob = await window.html2pdf().set(opt).from(canvas, 'canvas').outputPdf('blob');
            const readyPdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });
            
            document.getElementById('pdf-status-text').style.color = '#64748b';
            document.getElementById('pdf-status-text').innerText = "Share PDF or Download";
            
            document.getElementById('pdf-header-actions').innerHTML = `
                <span class="material-symbols-outlined tap-target" style="font-size:24px;" id="preview-action-print">print</span>
                <span class="material-symbols-outlined tap-target" style="font-size:24px;" id="preview-action-download">picture_as_pdf</span>
                <span class="material-symbols-outlined tap-target" style="font-size:24px;" id="preview-action-share">share</span>
                <span id="btn-close-pdf-loaded" class="material-symbols-outlined tap-target" style="font-size:28px; color:#ba1a1a;">close</span>
            `;

            const previewContent = document.getElementById('pdf-preview-content');
            previewContent.style.alignItems = 'flex-start'; 
            previewContent.innerHTML = `<img src="${imgSrc}" style="max-width:100%; height:auto; box-shadow:0 4px 8px rgba(0,0,0,0.2); border-radius:4px; display:block;" />`;
            
            const vp = document.querySelector('meta[name="viewport"]');
            if (vp) vp.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes, viewport-fit=cover');
            
            document.getElementById('preview-action-download').onclick = () => {
                const url = URL.createObjectURL(pdfBlob);
                const a = document.createElement("a");
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => { URL.revokeObjectURL(url); if (a.parentNode) document.body.removeChild(a); }, 60000);
            };

            document.getElementById('preview-action-print').onclick = () => {
                // 🚨 FIX: Force the print dialog to use the generated Blob instead of printing the screen background!
                const iframe = document.createElement('iframe');
                iframe.style.display = 'none';
                const printUrl = URL.createObjectURL(pdfBlob);
                iframe.src = printUrl;
                document.body.appendChild(iframe);
                
                iframe.onload = function() {
                    setTimeout(() => {
                        iframe.contentWindow.print();
                        setTimeout(() => { URL.revokeObjectURL(printUrl); if (iframe.parentNode) document.body.removeChild(iframe); }, 60000);
                    }, 200);
                };
            };
            
            document.getElementById('preview-action-share').onclick = async () => {
                try {
                    const cleanDocumentName = filename.replace('.pdf', '').replace(/_/g, ' ');
                    const finalMsg = customMsg ? customMsg : `Here is your document: ${cleanDocumentName}`;
                    
                    if (navigator.canShare && navigator.canShare({ files: [readyPdfFile] })) {
                        await navigator.share({
                            title: cleanDocumentName,
                            text: finalMsg,
                            files: [readyPdfFile]
                        });
                    } else {
                        if (window.Utils) window.Utils.showToast("⚠️ Native Share blocked by phone. Downloading instead...");
                        document.getElementById('preview-action-download').click();
                    }
                } catch (err) {
                    console.log("Share cancelled or failed", err);
                }
            };
            
            document.getElementById('btn-close-pdf-loaded').onclick = () => {
                const viewer = document.getElementById('in-app-pdf-viewer');
                if (viewer) viewer.remove();
                document.body.style.overflow = '';
                const pa = document.getElementById('print-area');
                if (pa) pa.innerHTML = '';
                const v = document.querySelector('meta[name="viewport"]');
                if (v) v.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
                URL.revokeObjectURL(imgSrc);
            };

        } catch (err) {
            console.error("Preview Generation Failed", err);
            window.Utils.showToast("Failed to generate preview.");
        } finally {
            element.style.width = origWidth;
            element.style.minWidth = origMinWidth;
            element.style.maxWidth = origMaxWidth;
            element.style.minHeight = origMinHeight; 
        }
    },

    // ==========================================
    // 5. PRINT & TEMPLATE ENGINE
    // ==========================================
    generateInvoicePDF: async (doc, biz, party, type) => {
        if (typeof pdfMake === 'undefined' && typeof window.ensurePdfLibs === 'function') {
            window.Utils.showToast("⏳ Loading Vector Engine...");
            await window.ensurePdfLibs();
        }
        if (typeof pdfMake === 'undefined') {
            window.Utils.showToast("❌ PDF Engine unavailable. Check internet connection.");
            return;
        }

        window.Utils.showToast("⚡ Generating Accounting Layout...");

        const safeParty = party || {};
        const isSales = type === 'sales';
        
        let partyName = safeParty.name ? safeParty.name : (isSales ? doc.customerName : doc.supplierName);
        if (!partyName || partyName === 'Unknown Party') partyName = 'Cash / Walk-in Customer';
        const partyAddress = safeParty.address || safeParty.billingAddress || '';
        const partyLocationStr = [safeParty.city, safeParty.state].filter(Boolean).join(', ') + (safeParty.pincode ? ' - ' + safeParty.pincode : '');
        
        const partyGst = safeParty.gst ? String(safeParty.gst).toUpperCase() : '';
        const bizGst = biz && biz.gst ? String(biz.gst).toUpperCase() : '';
        
        const safeBizName = biz.name || 'Company Name';
        const safeBizAddress = biz.address || '';
        const bizLocationStr = [biz.city, biz.state].filter(Boolean).join(', ') + (biz.pincode ? ' - ' + biz.pincode : '');
        
        // Handle Notes Mapping (Tick ✓ Check)
        let shouldPrintNotes = doc.printNotes;
        let rawNotes = doc.internalNotes || '';
        const uiCheckbox = document.getElementById(`${type}-print-notes`);
        const uiNotesBox = document.getElementById(`${type}-internal-notes`);
        if (uiCheckbox && uiNotesBox && uiCheckbox.offsetParent !== null) {
            shouldPrintNotes = uiCheckbox.checked;
            rawNotes = uiNotesBox.value;
        }
        
        const isNonGST = doc.invoiceType === 'Non-GST';
        const isReturn = doc.documentType === 'return';
        
        let isIGST = false;
        if (typeof doc.isIGST === 'boolean') {
            isIGST = doc.isIGST;
        } else if (doc.gstType === 'IGST') {
            isIGST = true;
        } else {
            const bizGstinCode = String(biz.gst || biz.gstin || '').trim().substring(0, 2);
            const partyGstinCode = String(safeParty.gst || safeParty.gstin || '').trim().substring(0, 2);
            if (/^\d{2}$/.test(bizGstinCode) && /^\d{2}$/.test(partyGstinCode)) {
                isIGST = bizGstinCode !== partyGstinCode;
            } else {
                const bizState = String(biz.state || '').trim().toLowerCase();
                const partyState = String(safeParty.state || '').trim().toLowerCase();
                if (bizState && partyState && bizState !== partyState) isIGST = true;
            }
        }

        let title = isSales ? 'TAX INVOICE' : 'PURCHASE BILL';
        if (isNonGST && !isReturn) title = isSales ? 'BILL OF SUPPLY' : 'PURCHASE BILL (NON-GST)';
        if (isReturn) title = isSales ? 'CREDIT NOTE' : 'DEBIT NOTE';
        // 🚨 FRAUD SHIELD: Permanently watermark cancelled documents!
        if (doc.status === 'Cancelled') title = 'CANCELLED ' + title;

        const safeDocNo = doc.invoiceNo || doc.orderNo || doc.poNo || 'DRAFT';

        // 🚨 ENTERPRISE FIX: Move Debt Tracking UP so we can calculate the true "Paid Date" for the PDF Header!
        const grandTotal = parseFloat(doc.grandTotal) || 0;
        let linkedSum = 0;
        let lastPaymentDate = null;
        if (doc.linkedReceipts) {
            doc.linkedReceipts.forEach(r => {
                const rAmt = (r.trueSplitAmt !== undefined && r.trueSplitAmt !== null) ? parseFloat(r.trueSplitAmt) : parseFloat(r.amount);
                linkedSum += (rAmt || 0);
                if (r.date && (!lastPaymentDate || new Date(r.date) > new Date(lastPaymentDate))) {
                    lastPaymentDate = r.date;
                }
            });
        }
        const absGrandTotal = Math.abs(grandTotal);
        let displayTotalPaid = Math.max(parseFloat(doc.trueTotalPaid) || 0, linkedSum);
        const thisInvoiceDue = doc.documentType === 'return' ? 0 : Math.max(0, absGrandTotal - displayTotalPaid);

        // Smart Dynamic Dates for the PDF Grid
        let titleDate2 = 'Completed Date';
        let valDate2 = window.Utils.formatDateDisplay(doc.completedDate) || '-';

        if (thisInvoiceDue <= 0.01 && lastPaymentDate) {
            titleDate2 = 'Paid On';
            valDate2 = window.Utils.formatDateDisplay(lastPaymentDate);
        }

        // 🚨 Base Math Logic
        let rawSubtotal = 0;
        let totalQty = 0;
        let totalItems = 0;
        (doc.items || []).forEach(item => {
            rawSubtotal += (parseFloat(item.qty) || 0) * (parseFloat(item.rate) || 0);
            totalQty += parseFloat(item.qty) || 0;
            totalItems++;
        });

        let discountAmt = doc.discountType === '%' ? (rawSubtotal * ((parseFloat(doc.discount) || 0) / 100)) : (parseFloat(doc.discount) || 0);
        if (rawSubtotal < 0 && discountAmt > 0) discountAmt = -discountAmt;
        if (Math.abs(discountAmt) > Math.abs(rawSubtotal)) discountAmt = rawSubtotal;
        const isPostTaxDiscount = (doc.discountLogic || localStorage.getItem('sollo_discount_logic')) === 'post_tax';
        const discountRatio = (!isPostTaxDiscount && rawSubtotal !== 0) ? (discountAmt / rawSubtotal) : 0;

        // 🚨 TALLY: Top Meta Grid Layout (Professional Stacked Layout - UNIFORM HEIGHT FIX)
        const tallyHeaderGrid = [
            [
                // Outer Left - Company Details (Hidden on Bill of Supply / Non-GST)
                isNonGST ? {
                    rowSpan: 2,
                    stack: [
                        { text: isSales ? 'Buyer (Bill to)' : 'Supplier (Bill from)', fontSize: 8, color: '#475569', margin: [0,0,0,2] },
                        { text: partyName, bold: true, fontSize: 10 },
                        { text: partyAddress, fontSize: 9 },
                        { text: partyLocationStr, fontSize: 9 },
                        safeParty.phone ? { text: 'Contact: ' + safeParty.phone, fontSize: 9 } : null,
                        safeParty.state ? { text: 'State Name : ' + safeParty.state, fontSize: 9 } : null
                    ].filter(Boolean),
                    padding: [4, 4]
                } : {
                    stack: [
                        {
                            columns: [
                                {
                                    width: '*',
                                    stack: [
                                        { text: safeBizName, bold: true, fontSize: 11, margin: [0,0,0,2] },
                                        { text: safeBizAddress, fontSize: 9 },
                                        { text: bizLocationStr, fontSize: 9 },
                                        { text: 'E-Mail: ' + (biz.email || 'N/A'), fontSize: 9, margin: [0,2,0,0] },
                                        { text: 'Contact: ' + (biz.phone || 'N/A'), fontSize: 9 },
                                        (!isNonGST && bizGst) ? { text: 'GSTIN/UIN  : ' + bizGst, bold: true, fontSize: 9, margin: [0,4,0,0] } : null,
                                        biz.state ? { text: 'State Name : ' + biz.state + (/^\d{2}/.test(bizGst) ? ', Code : ' + bizGst.substring(0, 2) : ''), fontSize: 9 } : null
                                    ].filter(Boolean)
                                },
                                biz.logo ? { width: 55, image: biz.logo, fit: [55, 55], alignment: 'right' } : { width: 0, text: '' }
                            ]
                        }
                    ],
                    padding: [4, 4]
                },
                // Outer Right - Nested Table for Uniform Invoice Info (Fixes Stretching)
                {
                    colSpan: 2,
                    padding: [0, 0], // Remove padding for seamless nested table borders
                    table: {
                        widths: ['50%', '50%'],
                        body: [
                            [
                                { stack: [{ text: isReturn ? (isSales ? 'Credit Note No.' : 'Debit Note No.') : (isNonGST ? 'Bill No.' : 'Invoice No.'), fontSize: 7, color: '#475569' }, { text: safeDocNo, bold: true, fontSize: 9 }], padding: [4, 4] },
                                { stack: [{ text: 'Dated', fontSize: 7, color: '#475569' }, { text: window.Utils.formatDateDisplay(doc.date) || '-', bold: true, fontSize: 9 }], padding: [4, 4] }
                            ],
                            ...((doc.orderNo || doc.orderDate) ? [[
                                { stack: [{ text: 'Order Ref / PO No.', fontSize: 7, color: '#475569' }, { text: doc.orderNo || '-', bold: true, fontSize: 9 }], padding: [4, 4] },
                                { stack: [{ text: 'Order Date', fontSize: 7, color: '#475569' }, { text: window.Utils.formatDateDisplay(doc.orderDate) || '-', bold: true, fontSize: 9 }], padding: [4, 4] }
                            ]] : []),
                            [
                                { stack: [{ text: 'Dispatch Date', fontSize: 7, color: '#475569' }, { text: window.Utils.formatDateDisplay(doc.shippedDate) || '-', bold: true, fontSize: 9 }], padding: [4, 4] },
                                { stack: [{ text: titleDate2, fontSize: 7, color: '#475569' }, { text: valDate2, bold: true, fontSize: 9 }], padding: [4, 4] }
                            ],
                            [
                                {
                                    colSpan: 2,
                                    stack: [
                                        // 🚨 Print Custom Fields (e.g., E-Way Bill, Vehicle No) if they exist
                                        (biz.cf1Name && doc.cf1Val) ? { text: `${biz.cf1Name}: ${doc.cf1Val}`, bold: true, fontSize: 8, margin: [0, 0, 0, 4] } : null,
                                        (biz.cf2Name && doc.cf2Val) ? { text: `${biz.cf2Name}: ${doc.cf2Val}`, bold: true, fontSize: 8, margin: [0, 0, 0, 4] } : null,
                                        (biz.cf3Name && doc.cf3Val) ? { text: `${biz.cf3Name}: ${doc.cf3Val}`, bold: true, fontSize: 8, margin: [0, 0, 0, 4] } : null,
                                        { text: 'Reference / Remarks', fontSize: 7, color: '#475569' },
                                        { text: (shouldPrintNotes && rawNotes) ? rawNotes : '-', bold: true, fontSize: 8 }
                                    ].filter(Boolean),
                                    padding: [4, 4]
                                },
                                ''
                            ]
                        ]
                    },
                    layout: {
                        hLineWidth: (i, node) => (i === 0 || i === node.table.body.length) ? 0 : 0.5,
                        vLineWidth: (i, node) => (i === 0 || i === node.table.widths.length) ? 0 : 0.5,
                        hLineColor: () => '#000000',
                        vLineColor: () => '#000000'
                    }
                },
                '' // Empty cell to satisfy colSpan: 2 of outer table
            ],
            [
                // Outer Left - Buyer Details
                isNonGST ? '' : {
                    stack: [
                        { text: isSales ? 'Buyer (Bill to)' : 'Supplier (Bill from)', fontSize: 8, color: '#475569', margin: [0,0,0,2] },
                        { text: partyName, bold: true, fontSize: 10 },
                        { text: partyAddress, fontSize: 9 },
                        { text: partyLocationStr, fontSize: 9 },
                        (!isNonGST && partyGst) ? { text: 'GSTIN/UIN  : ' + partyGst, bold: true, fontSize: 9, margin: [0,4,0,0] } : null,
                        safeParty.state ? { text: 'State Name : ' + safeParty.state + (/^\d{2}/.test(partyGst) ? ', Code : ' + partyGst.substring(0, 2) : ''), fontSize: 9 } : null
                    ].filter(Boolean),
                    padding: [4, 4]
                },
                // Outer Right - Bank Details (UPGRADED WITH SHADING)
                {
                    colSpan: 2,
                    fillColor: '#f1f5f9', // <--- Adds the premium light-gray shading
                    stack: [
                        (!isNonGST && isSales && biz.bankDetails && thisInvoiceDue > 0.5 && doc.status !== 'Cancelled') ? { text: "Company's Bank Details", fontSize: 7, color: '#475569', margin: [0,0,0,2] } : null,
                        (!isNonGST && isSales && biz.bankDetails && thisInvoiceDue > 0.5 && doc.status !== 'Cancelled') ? { text: biz.bankDetails, bold: true, fontSize: 9 } : null,

                        (isNonGST && isSales && biz.upiId && thisInvoiceDue > 0.5 && doc.status !== 'Cancelled') ? {
                            columns: [
                                { qr: `upi://pay?pa=${biz.upiId}&pn=${encodeURIComponent(safeBizName)}&am=${thisInvoiceDue.toFixed(2)}&cu=INR`, fit: 45, margin: [0, 0, 8, 0] },
                                { stack: [{ text: 'Scan to Pay', italics: true, fontSize: 8, color: '#475569' }, { text: biz.upiId, fontSize: 9, bold: true }] }
                            ]
                        } : null,

                        (!isSales || (!biz.bankDetails && !isNonGST) || (isNonGST && (!biz.upiId || thisInvoiceDue <= 0.5))) ? { text: 'Payment Terms / Details', fontSize: 7, color: '#475569', margin: [0,0,0,2] } : null,
                        (!isSales || (!biz.bankDetails && !isNonGST) || (isNonGST && (!biz.upiId || thisInvoiceDue <= 0.5))) ? { text: biz.terms ? 'As per terms' : 'Immediate', bold: true, fontSize: 9 } : null
                    ].filter(Boolean),
                    padding: [4, 4]
                },
                '' // Empty cell for colSpan
            ]
        ];

        // 🚨 TALLY: Authentic Item Grid Setup
        const hsnMap = {};
        const itemsBody = [];
        
        // REVERT: Classic Light Gray Table Headers
        const thStyle = { bold: true, fontSize: 9, alignment: 'center', margin: [2, 4], fillColor: '#f1f5f9', color: '#0f172a' };
        
        itemsBody.push([
            {text: 'Sl\nNo.', ...thStyle}, 
            {text: 'Description of Goods', ...thStyle},
            ...(isNonGST ? [] : [{text: 'HSN/SAC', ...thStyle}]),
            {text: 'Quantity', ...thStyle}, 
            {text: 'Rate', ...thStyle},
            {text: 'per', ...thStyle},
            {text: 'Amount', ...thStyle}
        ]);

        let totalTaxableValue = 0;
        let totalCgstAmount = 0;
        let totalSgstAmount = 0;
        let totalIgstAmount = 0;

        (doc.items || []).forEach((item, index) => {
            const qty = parseFloat(item.qty) || 0;
            const rate = parseFloat(item.rate) || 0;
            const gstPercent = isNonGST ? 0 : (parseFloat(item.gstPercent) || 0);
            
            const baseAmount = qty * rate;
            const discountedBase = Math.round((baseAmount - (baseAmount * discountRatio)) * 100) / 100; 
            const gstAmount = Math.round((discountedBase * (gstPercent / 100)) * 100) / 100;
            
            totalTaxableValue += discountedBase;

            let cgstAmt = 0, sgstAmt = 0, igstAmt = 0;
            if (isIGST) {
                igstAmt = gstAmount;
                totalIgstAmount += igstAmt;
            } else {
                cgstAmt = gstAmount / 2;
                sgstAmt = gstAmount / 2;
                totalCgstAmount += cgstAmt;
                totalSgstAmount += sgstAmt;
            }

            if (!isNonGST) {
                const hsnCode = item.hsn || '';
                const hsnKey = `${hsnCode}_${gstPercent}`;
                if (!hsnMap[hsnKey]) {
                    hsnMap[hsnKey] = { hsn: hsnCode, taxRate: gstPercent, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
                }
                hsnMap[hsnKey].taxable += discountedBase;
                hsnMap[hsnKey].cgst += cgstAmt;
                hsnMap[hsnKey].sgst += sgstAmt;
                hsnMap[hsnKey].igst += igstAmt;
                hsnMap[hsnKey].totalTax += gstAmount;
            }

            const itemCount = (doc.items || []).length;
            const tdStyle = itemCount > 12 ? { margin: [2, 1.5], fontSize: 7.5 } : (itemCount > 7 ? { margin: [2, 2.5], fontSize: 8.2 } : { margin: [2, 4], fontSize: 9 });

            itemsBody.push([
                {text: (index + 1).toString(), alignment: 'center', ...tdStyle},
                {stack: [{text: item.name, bold: true}, item.desc ? {text: item.desc, fontSize: 8, color: '#475569'} : null].filter(Boolean), ...tdStyle},
                ...(isNonGST ? [] : [{text: item.hsn || '', alignment: 'center', ...tdStyle}]),
                {text: `${qty.toLocaleString('en-IN')} ${item.uom || ''}`, alignment: 'right', bold: true, ...tdStyle},
                {text: rate.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', ...tdStyle},
                {text: item.uom || 'Nos', alignment: 'center', ...tdStyle},
                {text: (discountAmt > 0 ? baseAmount : discountedBase).toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, ...tdStyle}
            ]);
        });

        // 🚨 TALLY: Add Inline Tax Rows directly below the items
        const tdStyle = (doc.items || []).length > 4 ? { margin: [2, 2], fontSize: 8.5 } : { margin: [2, 3], fontSize: 9 };
        let freightVal = parseFloat(doc.freightAmount || doc.freight || 0);

        if (discountAmt > 0) {
            itemsBody.push([ '', {text: 'Less: Discount', alignment: 'right', italics: true, ...tdStyle}, ...(isNonGST ? [] : ['']), '', '', '', {text: '-' + discountAmt.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', ...tdStyle} ]);
        }
        
        let addedTaxRows = 0;
        if (!isNonGST) {
            const taxPrefix = isSales ? 'Output' : 'Input';
            const slabMap = {};
            Object.values(hsnMap).forEach(h => {
                if (h.taxRate > 0 && h.totalTax > 0) {
                    if (!slabMap[h.taxRate]) slabMap[h.taxRate] = { rate: h.taxRate, cgst: 0, sgst: 0, igst: 0 };
                    slabMap[h.taxRate].cgst += h.cgst;
                    slabMap[h.taxRate].sgst += h.sgst;
                    slabMap[h.taxRate].igst += h.igst;
                }
            });
            const slabs = Object.values(slabMap).sort((a, b) => a.rate - b.rate);
            slabs.forEach(s => {
                if (isIGST && s.igst > 0) {
                    itemsBody.push([ '', {text: `${taxPrefix} IGST @ ${s.rate}%`, alignment: 'right', bold: true, ...tdStyle}, '', '', '', '', {text: s.igst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, ...tdStyle} ]);
                    addedTaxRows++;
                } else {
                    const halfRate = s.rate / 2;
                    if (s.cgst > 0) {
                        itemsBody.push([ '', {text: `${taxPrefix} CGST @ ${halfRate}%`, alignment: 'right', bold: true, ...tdStyle}, '', '', '', '', {text: s.cgst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, ...tdStyle} ]);
                        addedTaxRows++;
                    }
                    if (s.sgst > 0) {
                        itemsBody.push([ '', {text: `${taxPrefix} SGST @ ${halfRate}%`, alignment: 'right', bold: true, ...tdStyle}, '', '', '', '', {text: s.sgst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, ...tdStyle} ]);
                        addedTaxRows++;
                    }
                }
            });
        }

        if (freightVal > 0) {
            itemsBody.push([ '', {text: 'Add: Freight & Forwarding Charges', alignment: 'right', ...tdStyle}, ...(isNonGST ? [] : ['']), '', '', '', {text: freightVal.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', ...tdStyle} ]);
        }
        
        let exactTotalBeforeRound = totalTaxableValue + totalCgstAmount + totalSgstAmount + totalIgstAmount + freightVal - (isPostTaxDiscount ? discountAmt : 0);
        let roundOffAmt = (parseFloat(doc.grandTotal) || 0) - exactTotalBeforeRound;

        if (Math.abs(roundOffAmt) > 0.01) {
            itemsBody.push([ '', {text: 'Round Off', alignment: 'right', ...tdStyle}, ...(isNonGST ? [] : ['']), '', '', '', {text: roundOffAmt.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', ...tdStyle} ]);
        }

        // 🚨 TALLY FIX: Smart A4 Page Stretch (UPGRADED FOR UNIFORM FULL-PAGE LAYOUT)
        let usedRows = (doc.items || []).length + addedTaxRows;
        if (discountAmt > 0) usedRows++;
        if (freightVal > 0) usedRows++;
        if (Math.abs(roundOffAmt) > 0.01) usedRows++;

        let termsLines = biz.terms ? String(biz.terms).split('\n').length : 0;
        
        // SINGLE-PAGE A4 CALIBRATION: Auto-fit full A4 height (842pt) across GST & Non-GST bills
        const hsnRowCount = !isNonGST ? Object.keys(hsnMap).length : 0;
        const extraPaymentRows = displayTotalPaid > 0.01 ? 3 : 1;
        const nlChar = String.fromCharCode(10);
        const cleanTermsStr = biz.terms ? String(biz.terms).split(nlChar).map(l => l.trim()).filter(l => l && !/^terms/i.test(l)).join(nlChar) : '';
        const visualTermsLines = cleanTermsStr ? cleanTermsStr.split(nlChar).reduce((sum, l) => sum + Math.max(1, Math.ceil(l.length / 68)), 0) : 0;
        const extraItemLines = (doc.items || []).reduce((sum, it) => sum + Math.max(0, Math.ceil(String(it.name || '').length / 36) - 1) + (it.desc ? Math.ceil(String(it.desc).length / 42) : 0), 0);
        const fixedHeights = 34 + (isNonGST ? 96 : 142) + 38 + (usedRows * 18.5) + (extraItemLines * 10) + 34 + ((!isNonGST && hsnRowCount > 0) ? (52 + (hsnRowCount * 19)) : 0) + (isNonGST ? 24 : 32);
        const footerHeight = Math.max((cleanTermsStr ? (14 + (visualTermsLines * 9)) : 0) + 32, (extraPaymentRows * 17) + (!isNonGST ? (biz.signature ? 86 : 66) : 12));
        let dynamicSpacer = Math.max(0, Math.round(792 - (fixedHeights + footerHeight)));
        const spacerCell = {text: ' ', fontSize: 1, margin: [0, dynamicSpacer, 0, 0]};
        itemsBody.push([
            spacerCell, '', ...(isNonGST ? [] : ['']), '', '', '', ''
        ]);

        // Debt tracking was moved to the top of the function to support dynamic dates!
        let partyBalance = 0;
        if (window.UI && window.UI.state && window.UI.state.rawData) {
            let tDocs = 0, tReceipts = 0, tReturns = 0;
            const targetDocs = isSales ? window.UI.state.rawData.sales : window.UI.state.rawData.purchases;
            const partyKey = isSales ? 'customerId' : 'supplierId';
            
            targetDocs.forEach(s => {
                if ((!doc.firmId || !s.firmId || String(s.firmId) === String(doc.firmId)) && String(s[partyKey]) === String(safeParty.id) && s.status !== 'Cancelled' && s.status !== 'Open' && ((s.invoiceType === 'Non-GST') === isNonGST)) {
                    if (s.documentType === 'return') tReturns += Math.abs(parseFloat(s.grandTotal) || 0);
                    else tDocs += Math.abs(parseFloat(s.grandTotal) || 0);
                }
            });

            (window.UI.state.rawData.cashbook || []).forEach(c => {
                if ((!doc.firmId || !c.firmId || String(c.firmId) === String(doc.firmId)) && String(c.ledgerId) === String(safeParty.id)) {
                    let isNonGstReceipt = c.taxPool === 'Non-GST';
                    const legacyRef = c.invoiceRef || c.linkedInvoice;
                    if (!c.taxPool || c.taxPool === 'All') {
                        isNonGstReceipt = true;
                        if (legacyRef) {
                            const firstRef = String(legacyRef).split(',')[0].trim();
                            const linkedDoc = targetDocs.find(d => d.id === firstRef || d.invoiceNo === firstRef || d.poNo === firstRef || d.orderNo === firstRef || String(d.id).endsWith(firstRef));
                            if (linkedDoc && linkedDoc.invoiceType !== 'Non-GST') isNonGstReceipt = false;
                        }
                    }
                    if ((doc.invoiceType === 'Non-GST' && isNonGstReceipt) || (doc.invoiceType !== 'Non-GST' && !isNonGstReceipt)) {
                        if (isSales) tReceipts += c.type === 'in' ? (parseFloat(c.amount) || 0) : -(parseFloat(c.amount) || 0);
                        else tReceipts += c.type === 'out' ? (parseFloat(c.amount) || 0) : -(parseFloat(c.amount) || 0);
                    }
                }
            });
            
            let ob = parseFloat(safeParty.openingBalance) || 0;
            const bType = String(safeParty.balanceType || '').toLowerCase();
            let isAdv = isSales ? (bType.includes('pay') || bType.includes('credit') || bType === 'cr') : (bType.includes('receive') || bType.includes('debit') || bType === 'dr');
            let netOb = isAdv ? -ob : ob;
            if (doc.invoiceType !== 'Non-GST') netOb = 0; 

            partyBalance = netOb + tDocs - tReturns - tReceipts;
        }

        const spacerRowIdx = itemsBody.length - 1;
        // UPGRADE: Highlighted Grand Total Row
        itemsBody.push([
            {text: 'Total', colSpan: isNonGST ? 2 : 3, alignment: 'right', bold: true, margin: [4, 4], fillColor: '#e2e8f0'}, '', ...(isNonGST ? [] : ['']),
            {text: totalQty.toLocaleString('en-IN'), alignment: 'right', bold: true, margin: [2, 4], fillColor: '#e2e8f0'}, 
            {text: '', fillColor: '#e2e8f0'}, {text: '', fillColor: '#e2e8f0'}, 
            {text: '₹' + grandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, margin: [4, 4], fillColor: '#e2e8f0'}
        ]);

        // 🚨 TALLY: HSN/SAC Summary Grid
        const hsnBody = [];
        if (!isNonGST && Object.keys(hsnMap).length > 0) {
            // REVERT: Classic Light Gray HSN Headers
            const hsnTh = { style: 'th', bold: true, fontSize: 8, margin: [2,4], fillColor: '#f1f5f9', color: '#0f172a' };
            const hsnSub = { bold: true, fontSize: 8, fillColor: '#f1f5f9', color: '#0f172a' };
            
            let hsnHeaders = [
                {text: 'HSN/SAC', alignment: 'center', ...hsnTh},
                {text: 'Taxable\nValue', alignment: 'right', ...hsnTh}
            ];
            if (isIGST) {
                hsnHeaders.push({text: 'Integrated Tax', colSpan: 2, alignment: 'center', ...hsnTh}, '');
            } else {
                hsnHeaders.push({text: 'Central Tax', colSpan: 2, alignment: 'center', ...hsnTh}, '');
                hsnHeaders.push({text: 'State Tax', colSpan: 2, alignment: 'center', ...hsnTh}, '');
            }
            hsnHeaders.push({text: 'Total\nTax Amount', alignment: 'right', ...hsnTh});
            hsnBody.push(hsnHeaders);

            // Sub-Headers for Tax Rates
            let hsnSubHeaders = [
                {text: '', fillColor: '#f1f5f9'}, {text: '', fillColor: '#f1f5f9'}
            ];
            if (isIGST) {
                hsnSubHeaders.push({text: 'Rate', alignment: 'center', ...hsnSub}, {text: 'Amount', alignment: 'right', ...hsnSub});
            } else {
                hsnSubHeaders.push({text: 'Rate', alignment: 'center', ...hsnSub}, {text: 'Amount', alignment: 'right', ...hsnSub});
                hsnSubHeaders.push({text: 'Rate', alignment: 'center', ...hsnSub}, {text: 'Amount', alignment: 'right', ...hsnSub});
            }
            hsnSubHeaders.push({text: '', fillColor: '#f1f5f9'});
            hsnBody.push(hsnSubHeaders);

            let sumTaxable = 0, sumCgst = 0, sumSgst = 0, sumIgst = 0, sumTotalTax = 0;

            Object.values(hsnMap).forEach(h => {
                sumTaxable += h.taxable; sumCgst += h.cgst; sumSgst += h.sgst; sumIgst += h.igst; sumTotalTax += h.totalTax;
                let hsnRow = [
                    {text: h.hsn, margin: [2, 4], fontSize: 8, alignment: 'center'},
                    {text: h.taxable.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', margin: [2, 4], fontSize: 8}
                ];
                if (isIGST) {
                    hsnRow.push({text: `${h.taxRate}%`, alignment: 'center', margin: [2, 4], fontSize: 8});
                    hsnRow.push({text: h.igst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', margin: [2, 4], fontSize: 8});
                } else {
                    hsnRow.push({text: `${h.taxRate/2}%`, alignment: 'center', margin: [2, 4], fontSize: 8});
                    hsnRow.push({text: h.cgst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', margin: [2, 4], fontSize: 8});
                    hsnRow.push({text: `${h.taxRate/2}%`, alignment: 'center', margin: [2, 4], fontSize: 8});
                    hsnRow.push({text: h.sgst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', margin: [2, 4], fontSize: 8});
                }
                hsnRow.push({text: h.totalTax.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', margin: [2, 4], fontSize: 8});
                hsnBody.push(hsnRow);
            });

            // HSN Totals
            let hsnTotalRow = [
                {text: 'Total', alignment: 'right', bold: true, fontSize: 8, margin: [2,4]},
                {text: sumTaxable.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, fontSize: 8, margin: [2,4]}
            ];
            if (isIGST) {
                hsnTotalRow.push('');
                hsnTotalRow.push({text: sumIgst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, fontSize: 8, margin: [2,4]});
            } else {
                hsnTotalRow.push('');
                hsnTotalRow.push({text: sumCgst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, fontSize: 8, margin: [2,4]});
                hsnTotalRow.push('');
                hsnTotalRow.push({text: sumSgst.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, fontSize: 8, margin: [2,4]});
            }
            hsnTotalRow.push({text: sumTotalTax.toLocaleString('en-IN', {minimumFractionDigits: 2}), alignment: 'right', bold: true, fontSize: 8, margin: [2,4]});
            hsnBody.push(hsnTotalRow);
        }

        // 🚨 ULTIMATE DETAILED ACCOUNTING FOOTER (Payments & Dues)
        const detailedTotalsTable = [];
        
        // Only show breakdown if partial payments exist
        if (isReturn) {
            detailedTotalsTable.push([{ text: isSales ? 'Credit Note Total' : 'Debit Note Total', fontSize: 9, bold: true, margin: [0, 4] }, { text: '₹' + absGrandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2}), fontSize: 9, bold: true, alignment: 'right', margin: [0, 4] }]);
        } else if (doc.status === 'Cancelled') {
            detailedTotalsTable.push([{ text: 'Status: CANCELLED', fontSize: 9, bold: true, color: '#dc2626', margin: [0, 4] }, { text: '₹0.00', fontSize: 9, bold: true, color: '#dc2626', alignment: 'right', margin: [0, 4] }]);
        } else if (displayTotalPaid > 0.01) {
            detailedTotalsTable.push([{ text: 'Current Invoice Total', fontSize: 9, margin: [0, 2] }, { text: '₹' + grandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2}), fontSize: 9, bold: true, alignment: 'right', margin: [0, 2] }]);
            detailedTotalsTable.push([{ text: 'Less: Paid / Advanced', fontSize: 9, color: '#16a34a', margin: [0, 2] }, { text: '- ₹' + displayTotalPaid.toLocaleString('en-IN', {minimumFractionDigits: 2}), fontSize: 9, bold: true, color: '#16a34a', alignment: 'right', margin: [0, 2] }]);
            detailedTotalsTable.push([{ text: 'Balance on this Invoice', fontSize: 9, bold: true, margin: [0, 4] }, { text: '₹' + thisInvoiceDue.toLocaleString('en-IN', {minimumFractionDigits: 2}), fontSize: 9, bold: true, alignment: 'right', margin: [0, 4] }]);
        } else {
            detailedTotalsTable.push([{ text: 'Balance on this Invoice', fontSize: 9, bold: true, margin: [0, 4] }, { text: '₹' + thisInvoiceDue.toLocaleString('en-IN', {minimumFractionDigits: 2}), fontSize: 9, bold: true, alignment: 'right', margin: [0, 4] }]);
        }

        // Add Previous Dues and Net Payable
        if (partyBalance > 0.01 && (partyBalance - thisInvoiceDue > 0.01)) {
            detailedTotalsTable.push([{ text: 'Previous Dues (Other Bills)', fontSize: 9, color: '#475569', margin: [0, 4] }, { text: '₹' + (partyBalance - thisInvoiceDue).toLocaleString('en-IN', {minimumFractionDigits: 2}), fontSize: 9, alignment: 'right', margin: [0, 4] }]);
            detailedTotalsTable.push([{ text: 'TOTAL NET PAYABLE', bold: true, fontSize: 11, margin: [0, 6], fillColor: '#fee2e2', color: '#991b1b' }, { text: '₹' + partyBalance.toLocaleString('en-IN', {minimumFractionDigits: 2}), bold: true, fontSize: 11, alignment: 'right', fillColor: '#fee2e2', color: '#991b1b', margin: [0, 6] }]);
        }

        // 🚨 PDF UPGRADE: Professional Watermarks for non-final documents!
        let documentWatermark = null;
        if (doc.status === 'Cancelled') {
            documentWatermark = { text: 'CANCELLED', color: '#ef4444', opacity: 0.15, bold: true, italics: false };
        } else if (doc.status === 'Open') {
            documentWatermark = { text: 'DRAFT ESTIMATE', color: '#94a3b8', opacity: 0.15, bold: true, italics: false };
        }

        // 🚨 PDF UPGRADE: Red titles for Credit/Debit notes to prevent accounting errors!
        const headerTitleColor = isReturn ? '#dc2626' : '#334155';

        // Tally Base Configuration (Full A4 Size, Pure Monochome styling)
        const docDefinition = {
            pageSize: 'A4', 
            pageMargins: [15, 12, 15, 12], 
            watermark: documentWatermark,
            defaultStyle: { font: 'Roboto', fontSize: 9, color: '#000000' }, 
            content: [
                // 1. Tally Header Title (Original for Recipient)
                { text: (isSales && !isNonGST) ? (window.solloCurrentCopyType || 'ORIGINAL FOR RECIPIENT') : '', alignment: 'right', fontSize: 7, bold: true, color: '#475569', margin: [0, -10, 0, 5] },
                // UPGRADE: Premium Document Title
                { text: title, alignment: 'center', fontSize: 16, bold: true, color: headerTitleColor, characterSpacing: 2, margin: [0, 0, 0, 5] },

                
                // 2. The Main Bordered Box (Contains Header Grid, Items Grid, and Footers)
                {
                    table: {
                        widths: ['*'],
                        body: [
                            // ROW 1: Header Meta Data Grid
                            [{
                                table: {
                                    widths: ['50%', '25%', '25%'],
                                    body: tallyHeaderGrid
                                },
                                layout: {
                                    hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#000000', vLineColor: () => '#000000'
                                },
                                margin: [0, 0, 0, 0]
                            }],

                            // ROW 2: The Main Items Table
                            [{
                                table: {
                                    headerRows: 1,
                                    widths: isNonGST ? ['auto', '*', 'auto', 'auto', 'auto', 'auto'] : ['auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto'],
                                    body: itemsBody
                                },
                                layout: { 
                                    // TALLY MAGIC: Vertical lines only for items! No horizontal lines between rows.
                                    hLineWidth: (i, node) => (i === 0 || i === 1 || i === node.table.body.length - 1 || i === node.table.body.length) ? 0.5 : 0,
                                    vLineWidth: () => 0.5,
                                    hLineColor: () => '#000000',
                                    vLineColor: () => '#000000'
                                },
                                margin: [0, 0, 0, 0]
                            }],

                            // ROW 3: Amount in Words (UPGRADED CALLOUT BOX)
                            [{
                                fillColor: '#f8fafc',
                                text: [
                                    { text: 'Amount Chargeable (in words)\n', italics: true, fontSize: 8, color: '#475569' },
                                    { text: window.Utils.numberToWords(grandTotal), bold: true, fontSize: 11, color: '#0f172a' }
                                ],
                                margin: [4, 6]
                            }],

                            // ROW 4: HSN Summary (Only if GST applies)
                            ...(hsnBody.length > 0 ? [
                                [{
                                    table: { headerRows: 2, widths: isIGST ? ['auto', '*', 'auto', 'auto', 'auto'] : ['auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto'], body: hsnBody },
                                    layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#000000', vLineColor: () => '#000000' },
                                    margin: [0, 0]
                                }]
                            ] : []),

                            // ROW 5: Detailed Payment Breakdown & Footer
                            [{
                                columns: [
                                    {
                                        width: '50%',
                                        stack: [
                                            // Bank Details & Remarks have been moved to the Top Header grid!
                                            biz.terms ? { text: 'Terms & Conditions:\n' + String(biz.terms).replace(/^\s*terms\s*(?:&\s*conditions)?\s*:?\s*/i, '').replace(/\r?\n\s*\r?\n+/g, '\n').trim(), fontSize: 7.5, lineHeight: 1.1, margin: [0, 0, 0, 3] } : null,
                                            
                                            { text: 'Declaration', italics: true, fontSize: 7.5, color: '#475569', margin: [0, 0, 0, 1] },
                                            { text: 'We declare that this ' + (isReturn ? 'note' : (isNonGST ? 'bill' : 'invoice')) + ' shows the actual price of the goods described and that all particulars are true and correct.', fontSize: 7.5, lineHeight: 1.1 }
                                        ].filter(Boolean),
                                        margin: [4, 3]
                                    },
                                    {
                                        width: '50%',
                                        stack: [
                                            // The Extensive Accounting Details Table
                                            {
                                                table: { widths: ['*', 'auto'], body: detailedTotalsTable },
                                                layout: { defaultBorder: false, hLineWidth: (i, node) => i === node.table.body.length - 1 && partyBalance > 0.01 ? 0.5 : 0, hLineColor: () => '#000000' },
                                                margin: [0, 4, 4, 5]
                                            },
                                            !isNonGST ? { text: `for ${safeBizName}`, bold: true, fontSize: 10, alignment: 'right', margin: [0, 4, 4, 5] } : { text: '' },
                                            !isNonGST ? (biz.signature ? { image: biz.signature, fit: [120, 40], alignment: 'right', margin: [0, 0, 4, 5] } : { text: '\n\n', margin: [0, 0, 0, 5] }) : { text: '' },
                                            !isNonGST ? { text: 'Authorised Signatory', fontSize: 9, alignment: 'right', margin: [0, 0, 4, 4] } : { text: '' }
                                        ]
                                    }
                                ],
                                margin: [0, 0]
                            }]
                        ]
                    },
                    layout: { 
                        hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#000000', vLineColor: () => '#000000' 
                    }
                },
                
                // UPGRADE: Professional Customer Service Sign-off
                { text: thisInvoiceDue <= 0.01 ? 'Payment Received with Thanks!' : 'Thank you for your business!', alignment: 'center', italics: true, bold: true, fontSize: 10, margin: [0, 5, 0, 2], color: '#0f172a' },
                !isNonGST ? { text: 'SUBJECT TO ' + (biz.city ? String(biz.city).toUpperCase() : 'LOCAL') + ' JURISDICTION', alignment: 'center', fontSize: 7.5, margin: [0, 0, 0, 0], color: '#475569' } : { text: '' },
                { text: 'This is a Computer Generated Document', alignment: 'center', fontSize: 7.5, margin: [0, 1, 0, 0], color: '#475569' }
            ]
        };

        doc.hideGlobalAdvanceBadge = true;
        try {
            const probeDef = JSON.parse(JSON.stringify(docDefinition));
            const outerRows = probeDef.content && probeDef.content[2] && probeDef.content[2].table && probeDef.content[2].table.body;
            const probeItems = outerRows && outerRows[1] && outerRows[1][0] && outerRows[1][0].table && outerRows[1][0].table.body;
            if (probeItems && probeItems[spacerRowIdx] && probeItems[spacerRowIdx][0]) {
                probeItems[spacerRowIdx][0].margin = [0, 0, 0, 0];
            }
            probeDef.content.push({ text: ' ', fontSize: 1, id: '__sollo_a4_end__', margin: [0, 0, 0, 0] });
            let mPage = 0, mTop = 0, mInnerH = 817.89;
            probeDef.pageBreakBefore = (node) => {
                if (node && node.id === '__sollo_a4_end__' && node.startPosition) {
                    mPage = node.startPosition.pageNumber || 1;
                    mTop = node.startPosition.top || 0;
                    mInnerH = node.startPosition.pageInnerHeight || 817.89;
                }
                return false;
            };
            await new Promise((res) => {
                const t = setTimeout(res, 1500);
                try { pdfMake.createPdf(probeDef).getBuffer(() => { clearTimeout(t); res(); }); } catch (e) { clearTimeout(t); res(); }
            });
            if (mPage === 1 && mTop > 0) {
                spacerCell.margin = [0, Math.max(0, Math.floor(mInnerH - mTop - 8)), 0, 0];
            } else if (mPage > 1) {
                itemsBody.splice(spacerRowIdx, 1);
            }
        } catch (calErr) {
            if (dynamicSpacer <= 0) itemsBody.splice(spacerRowIdx, 1);
        }

        // 🚨 PREVIEW UI RENDERING
        if (window.currentActivePDF) {
            window.currentActivePDF.destroy();
            window.currentActivePDF = null;
        }
        document.querySelectorAll('#in-app-pdf-viewer').forEach(el => el.remove());
        const viewer = document.createElement('div');
        viewer.id = 'in-app-pdf-viewer';
        viewer.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background-color:#e8eaed; z-index:999999; display:flex; flex-direction:column;';
        viewer.innerHTML = `
            <div style="background:#ffffff; color:#0f172a; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; flex-shrink:0; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                <div>
                    <div style="font-weight:bold; font-size:16px;">Document Preview</div>
                    <div style="font-size:11px; color:#16a34a; font-weight:700; margin-top:2px;" id="pdf-status-text">Rendering Native Tally Format...</div>
                </div>
                <div style="display: flex; gap: 12px; align-items: center;">
                    ${(isSales && !isNonGST) ? `<select id="pdf-copy-selector" style="padding: 6px 8px; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; font-size: 11px; font-weight: bold; color: #0f172a; outline: none; cursor: pointer;">
                        <option value="ORIGINAL FOR RECIPIENT">Original</option>
                        <option value="DUPLICATE FOR TRANSPORTER">Duplicate</option>
                        <option value="TRIPLICATE FOR SUPPLIER">Triplicate</option>
                    </select>` : ''}
                    <div id="pdf-header-actions" style="display: flex; gap: 12px; align-items: center; color:#475569;">
                        <span class="material-symbols-outlined tap-target" style="font-size:22px; display:none;" id="preview-action-print">print</span>
                        <span class="material-symbols-outlined tap-target" style="font-size:22px; display:none;" id="preview-action-download">download</span>
                        <span class="material-symbols-outlined tap-target" style="font-size:22px; display:none;" id="preview-action-share">share</span>
                        <span id="btn-close-pdf-loaded" class="material-symbols-outlined tap-target" style="font-size:26px; color:#ba1a1a; cursor:pointer;">close</span>
                    </div>
                </div>
            </div>
            <div id="pdf-preview-content" style="flex:1; overflow:auto; padding:16px; display:flex; justify-content:center; align-items:flex-start; touch-action: pan-x pan-y pinch-zoom;">
                <div style="text-align:center; margin-top:50px;">
                    <span class="material-symbols-outlined" style="font-size:32px; color:#0061a4; animation: sollo-spin 1s linear infinite;">autorenew</span>
                    <div style="margin-top:8px; font-weight:600; color:#475569;">Loading Preview...</div>
                </div>
                <style>@keyframes sollo-spin { 100% { transform: rotate(360deg); } }</style>
            </div>
        `;
        document.body.appendChild(viewer);

        // 🚨 Attach event listener for the Triplicate dropdown
        setTimeout(() => {
            const copySelector = document.getElementById('pdf-copy-selector');
            if (copySelector) {
                copySelector.value = window.solloCurrentCopyType || 'ORIGINAL FOR RECIPIENT';
                copySelector.addEventListener('change', (e) => {
                    window.solloCurrentCopyType = e.target.value;
                    viewer.remove(); // Destroy old preview
                    window.Utils.generateInvoicePDF(doc, biz, party, type); // Regenerate with new tag!
                });
            }
        }, 100);

        document.getElementById('btn-close-pdf-loaded').onclick = () => {
            // 🚨 OPTIMIZATION: Flush the PDF from RAM before closing the viewer
            if (window.currentActivePDF) {
                window.currentActivePDF.destroy();
                window.currentActivePDF = null;
            }
            viewer.remove();
        };

        const safeFilenameDocNo = String(safeDocNo).replace(/[^a-zA-Z0-9_.-]/g, '-');
        const filename = `${title.replace(/ /g, '_')}_${safeFilenameDocNo}.pdf`;
        const shareText = `Dear ${partyName},\n\nPlease find attached the ${title} (${safeDocNo}) dated ${window.Utils.formatDateDisplay(doc.date)} for the amount of ₹${window.Utils.formatCurrency(parseFloat(doc.grandTotal) || 0)}.\n\nThank you!`;

        const pdfDocGenerator = pdfMake.createPdf(docDefinition);
        
        pdfDocGenerator.getBlob(async (blob) => {
            const file = new File([blob], filename, { type: 'application/pdf' });

            const btnDown = document.getElementById('preview-action-download');
            const btnShare = document.getElementById('preview-action-share');
            const btnPrint = document.getElementById('preview-action-print');

            btnDown.onclick = () => {
                pdfDocGenerator.download(filename);
                if (window.Utils) window.Utils.showToast("✅ Download Started!");
            };

            btnShare.onclick = async () => {
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({
                            title: filename,
                            text: shareText,
                            files: [file]
                        });
                    } catch (err) { console.log("Share cancelled."); }
                } else {
                    window.Utils.showToast("⚠️ Native Share blocked by phone. Downloading instead...");
                    pdfDocGenerator.download(filename);
                }
            };
            
            btnPrint.onclick = () => {
                const blobUrl = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = blobUrl;
                a.target = "_blank";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
            };

            try {
                if (typeof window.pdfjsLib === 'undefined') {
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
                        script.onload = () => {
                            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";
                            resolve();
                        };
                        script.onerror = reject;
                        document.head.appendChild(script);
                    });
                }

                const arrayBuffer = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsArrayBuffer(blob);
                });

                // 🚨 OPTIMIZATION: Store reference globally to destroy it later
                window.currentActivePDF = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                const pdf = window.currentActivePDF;
                
                const previewContent = document.getElementById('pdf-preview-content');
                previewContent.innerHTML = ''; 
                previewContent.style.flexDirection = 'column'; 
                previewContent.style.alignItems = 'center';
                previewContent.style.justifyContent = 'flex-start';

                // 🚨 OPTIMIZATION: Calculate screen width for Auto-Fit (minus 32px padding)
                const screenWidth = previewContent.clientWidth - 32;

                for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                    if (!document.getElementById('in-app-pdf-viewer')) break; 
                    const page = await pdf.getPage(pageNum);
                    
                    // 🚨 OPTIMIZATION: High-DPI Sharpness Scaling
                    const unscaledViewport = page.getViewport({ scale: 1.0 });
                    const baseScale = Math.min(screenWidth / unscaledViewport.width, 1.5);
                    const renderScale = pdf.numPages > 6 ? 1.25 : 1.6;
                    const viewport = page.getViewport({ scale: renderScale });
                    const canvas = document.createElement('canvas');
                    
                    // 🚨 OPTIMIZATION: Force Opaque GPU Rendering
                    const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
                    
                    canvas.height = viewport.height;
                    canvas.width = viewport.width;
                    
                    // Scale it back down via CSS for Retina crispness
                    canvas.style.width = `${unscaledViewport.width * baseScale}px`;
                    canvas.style.height = `${unscaledViewport.height * baseScale}px`;
                    canvas.style.maxWidth = '100%';
                    canvas.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)';
                    canvas.style.borderRadius = '4px';
                    canvas.style.marginBottom = '16px'; 
                    canvas.style.flexShrink = '0';
                    canvas.style.transform = 'translateZ(0)'; // Hardware accelerate

                    await page.render({ canvasContext: context, viewport: viewport }).promise;
                    previewContent.appendChild(canvas);
                }

                document.getElementById('pdf-status-text').innerText = "Share PDF or Download";
                document.getElementById('pdf-status-text').style.color = '#64748b';
                
                btnDown.style.display = 'inline-block';
                btnShare.style.display = 'inline-block';
                btnPrint.style.display = 'inline-block';

            } catch (err) {
                document.getElementById('pdf-preview-content').innerHTML = `
                    <div style="text-align:center; margin-top:50px;">
                        <span class="material-symbols-outlined" style="font-size:40px; color:#16a34a;">picture_as_pdf</span>
                        <h3 style="color:#0f172a; margin-top:8px;">PDF Generated</h3>
                        <p style="color:#475569; font-size:14px;">Preview unavailable on this device, but the document is ready!</p>
                    </div>
                `;
                document.getElementById('pdf-status-text').innerText = "Ready";
                btnDown.style.display = 'inline-block';
                btnShare.style.display = 'inline-block';
                btnPrint.style.display = 'inline-block';
            }
        });
    },


    pickPdfDateRange: (title = 'Select Statement Period') => {
        return new Promise((resolve) => {
            const existing = document.getElementById('sollo-pdf-date-modal');
            if (existing) existing.remove();
            const isDark = document.body.classList.contains('dark-mode');
            const bgSurface = isDark ? '#121212' : '#ffffff';
            const bgVariant = isDark ? '#1e1e1e' : '#f1f5f9';
            const bgInput = isDark ? '#181818' : '#f8fafc';
            const fgMain = isDark ? '#f8fafc' : '#0f172a';
            const fgMuted = isDark ? '#94a3b8' : '#64748b';
            const borderCol = isDark ? '#262626' : '#e2e8f0';
            const primaryCol = isDark ? '#38bdf8' : 'var(--md-primary, #0061a4)';
            const primaryText = isDark ? '#000000' : '#ffffff';
            const now = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
            const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
            const presets = {
                all: { from: '', to: '' },
                fy: { from: `${fyStartYear}-04-01`, to: `${fyStartYear + 1}-03-31` },
                month: { from: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`, to: iso(now) },
                lastMonth: { from: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: iso(new Date(now.getFullYear(), now.getMonth(), 0)) }
            };
            const overlay = document.createElement('div');
            overlay.id = 'sollo-pdf-date-modal';
            overlay.style.cssText = 'position:fixed;inset:0;z-index:6000;background:rgba(0,0,0,0.58);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
            overlay.innerHTML = `
                <div style="width:100%;max-width:440px;background:${bgSurface};color:${fgMain};border:1px solid ${borderCol};border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,0.35);overflow:hidden;box-sizing:border-box;font-family:inherit;">
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid ${borderCol};">
                        <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
                            <span class="material-symbols-outlined" style="font-size:20px;color:${primaryCol};flex-shrink:0;">calendar_month</span>
                            <strong style="font-size:15px;font-weight:600;color:${fgMain};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${String(title).replace(/</g,'&lt;')}</strong>
                        </div>
                        <span id="pdf-dr-close" class="material-symbols-outlined tap-target" style="color:var(--md-primary);font-size:24px;cursor:pointer;padding:2px;flex-shrink:0;">close</span>
                    </div>
                    <div style="padding:14px 16px 16px;">
                        <div id="pdf-dr-chips" style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:${bgVariant};padding:4px;border-radius:8px;border:1px solid ${borderCol};margin-bottom:14px;">
                            <button type="button" data-p="all" style="padding:8px 4px;border-radius:6px;border:none;background:${primaryCol};color:${primaryText};font-size:11px;font-weight:700;cursor:pointer;">All Time</button>
                            <button type="button" data-p="fy" style="padding:8px 4px;border-radius:6px;border:none;background:transparent;color:${fgMuted};font-size:11px;font-weight:600;cursor:pointer;">This FY</button>
                            <button type="button" data-p="month" style="padding:8px 4px;border-radius:6px;border:none;background:transparent;color:${fgMuted};font-size:11px;font-weight:600;cursor:pointer;">This Month</button>
                            <button type="button" data-p="lastMonth" style="padding:8px 4px;border-radius:6px;border:none;background:transparent;color:${fgMuted};font-size:11px;font-weight:600;cursor:pointer;">Last Month</button>
                        </div>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
                            <div>
                                <label style="display:block;font-size:11px;font-weight:600;color:${fgMuted};margin-bottom:5px;text-transform:uppercase;letter-spacing:0.3px;">From Date</label>
                                <input type="text" id="pdf-dr-from" placeholder="DD/MM/YYYY" readonly style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid ${borderCol};background:${bgInput};color:${fgMain};font-size:13px;outline:none;cursor:pointer;">
                            </div>
                            <div>
                                <label style="display:block;font-size:11px;font-weight:600;color:${fgMuted};margin-bottom:5px;text-transform:uppercase;letter-spacing:0.3px;">To Date</label>
                                <input type="text" id="pdf-dr-to" placeholder="DD/MM/YYYY" readonly style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid ${borderCol};background:${bgInput};color:${fgMain};font-size:13px;outline:none;cursor:pointer;">
                            </div>
                        </div>
                        <div style="display:flex;gap:10px;">
                            <button type="button" id="pdf-dr-cancel" style="flex:1;padding:11px;border-radius:8px;border:1px solid ${borderCol};background:transparent;color:${fgMain};font-size:13px;font-weight:600;cursor:pointer;">Cancel</button>
                            <button type="button" id="pdf-dr-go" style="flex:2;padding:11px;border-radius:8px;border:none;background:${primaryCol};color:${primaryText};font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;"><span class="material-symbols-outlined" style="font-size:17px;">picture_as_pdf</span>Generate PDF</button>
                        </div>
                    </div>
                </div>`;
            document.body.appendChild(overlay);
            const fromEl = overlay.querySelector('#pdf-dr-from');
            const toEl = overlay.querySelector('#pdf-dr-to');
            const chips = overlay.querySelectorAll('#pdf-dr-chips button');
            const setActive = (key) => {
                chips.forEach((b) => {
                    const active = b.getAttribute('data-p') === key;
                    b.style.background = active ? primaryCol : 'transparent';
                    b.style.color = active ? primaryText : fgMuted;
                    b.style.fontWeight = active ? '700' : '600';
                });
            };
            let fpFrom = null;
            let fpTo = null;
            if (typeof window.flatpickr === 'function') {
                const fpCfg = { dateFormat: 'Y-m-d', altInput: true, altFormat: 'd/m/Y', disableMobile: true, allowInput: false };
                fpFrom = window.flatpickr(fromEl, fpCfg);
                fpTo = window.flatpickr(toEl, fpCfg);
                [fpFrom, fpTo].forEach((fp) => {
                    if (fp && fp.altInput) {
                        fp.altInput.placeholder = 'DD/MM/YYYY';
                        fp.altInput.style.cssText = `width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid ${borderCol};background:${bgInput};color:${fgMain};font-size:13px;outline:none;cursor:pointer;`;
                    }
                    if (window.enhanceSolloFlatpickr && fp) window.enhanceSolloFlatpickr(fp);
                });
            }
            chips.forEach((b) => {
                b.onclick = () => {
                    const k = b.getAttribute('data-p');
                    if (fpFrom) { presets[k].from ? fpFrom.setDate(presets[k].from, false) : fpFrom.clear(false); }
                    else { fromEl.value = presets[k].from; }
                    if (fpTo) { presets[k].to ? fpTo.setDate(presets[k].to, false) : fpTo.clear(false); }
                    else { toEl.value = presets[k].to; }
                    setActive(k);
                };
            });
            fromEl.oninput = () => setActive('');
            toEl.oninput = () => setActive('');
            fromEl.onchange = () => setActive('');
            toEl.onchange = () => setActive('');
            const finish = (val) => {
                if (fpFrom) fpFrom.destroy();
                if (fpTo) fpTo.destroy();
                overlay.remove();
                resolve(val);
            };
            overlay.querySelector('#pdf-dr-close').onclick = () => finish(null);
            overlay.querySelector('#pdf-dr-cancel').onclick = () => finish(null);
            overlay.onclick = (e) => { if (e.target === overlay) finish(null); };
            overlay.querySelector('#pdf-dr-go').onclick = () => {
                const from = (fromEl.value || '').trim();
                const to = (toEl.value || '').trim();
                if (from && to && from > to) {
                    if (window.Utils && window.Utils.showToast) window.Utils.showToast("From Date cannot be after To Date");
                    return;
                }
                finish({ from, to });
            };
        });
    },
    filterTimelineByDateRange: (rawTimeline, range) => {
        const list = Array.isArray(rawTimeline) ? rawTimeline : [];
        const from = range && range.from ? range.from : '';
        const to = range && range.to ? range.to : '';
        if (!from && !to) {
            const lastBal = list.length > 0 ? (list[list.length - 1].runningBalance || 0) : 0;
            return { timeline: list, finalBal: lastBal, periodText: null };
        }
        let bfBal = 0;
        let hasPrior = false;
        const filtered = [];
        list.forEach((t) => {
            const d = String(t.date || '').slice(0, 10);
            if (t.id === 'open-bal') {
                bfBal = parseFloat(t.runningBalance) || 0;
                hasPrior = true;
                return;
            }
            if (from && d && d < from) {
                bfBal = parseFloat(t.runningBalance) || 0;
                hasPrior = true;
                return;
            }
            if (to && d && d > to) return;
            filtered.push(t);
        });
        if ((from && (hasPrior || Math.abs(bfBal) > 0.009)) || (!from && hasPrior)) {
            const openLabel = from ? 'Opening Balance (B/F)' : 'Opening Balance';
            filtered.unshift({
                id: 'open-bal',
                date: from || 'Opening',
                type: openLabel,
                desc: openLabel,
                amount: Math.abs(bfBal),
                impact: bfBal,
                runningBalance: bfBal,
                isInvoice: false
            });
        }
        const finalBal = filtered.length > 0 ? (parseFloat(filtered[filtered.length - 1].runningBalance) || 0) : bfBal;
        const fmt = (isoDate) => window.Utils && window.Utils.formatDateDisplay ? window.Utils.formatDateDisplay(isoDate) : isoDate;
        const periodText = (from && to) ? `${fmt(from)} to ${fmt(to)}` : (from ? `From ${fmt(from)}` : `Up to ${fmt(to)}`);
        return { timeline: filtered, finalBal, periodText };
    },
    downloadStatementPDF: async () => {
        if (typeof pdfMake === 'undefined' && typeof window.ensurePdfLibs === 'function') {
            if (window.Utils) window.Utils.showToast("⏳ Loading Vector Engine...");
            await window.ensurePdfLibs();
        }
        if (typeof pdfMake === 'undefined') {
            if (window.Utils) window.Utils.showToast("❌ PDF Engine unavailable. Check internet connection.");
            return;
        }
        const nameEl = document.getElementById('report-party-name');
        if (!nameEl) return window.Utils.showToast("Report data not found.");
        const partyName = nameEl.innerText.trim();
        let isAccount = false;
        const activeFirmId = (typeof app !== 'undefined' && app.state) ? app.state.firmId : 'firm1';
        let party = null;
        if (window.UI && window.UI.state && window.UI.state.ledgerViewMode === 'account' && window._activeLedgerAccountId) {
            isAccount = true;
            party = (window.UI.state.rawData.accounts || []).find(a => String(a.id) === String(window._activeLedgerAccountId));
            if (!party && window.isCashAccountId && window.isCashAccountId(window._activeLedgerAccountId)) {
                party = { id: window.getCashAccountId(activeFirmId), name: 'Cash Drawer', type: 'Account', firmId: activeFirmId };
            }
        } else if (window._activeLedgerParty && window._activeLedgerParty.id) {
            party = (window.UI.state.rawData.ledgers || []).find(l => String(l.id) === String(window._activeLedgerParty.id));
        }
        if (!party) {
            party = (window.UI.state.rawData.ledgers || []).find(l => String(l.name || '').trim().toLowerCase() === partyName.toLowerCase());
        }
        if (!party) {
            party = (window.UI.state.rawData.accounts || []).find(a => String(a.name || '').trim().toLowerCase() === partyName.toLowerCase());
            if (!party && partyName.toLowerCase().includes('cash')) {
                party = { id: 'cash', name: 'Cash Drawer', type: 'Account', firmId: activeFirmId };
            }
            if (party) isAccount = true;
        }
        
        let isItem = false;
        if (!party && partyName.toLowerCase().startsWith('item ledger:')) {
            const rawItemName = partyName.replace(/item ledger:\s*/i, '').trim();
            party = window.UI.state.rawData.items.find(i => String(i.name || '').trim().toLowerCase() === rawItemName.toLowerCase());
            if (party) {
                isItem = true;
                party.type = 'Item';
            }
        }
        
        if (!party) return window.Utils.showToast("Could not identify details for: " + partyName);

        const dateRange = await window.Utils.pickPdfDateRange(`Statement Period — ${party.name}`);
        if (!dateRange) return;
        if (window.Utils) window.Utils.showToast("⚡ Generating Vector Statement PDF...");
        const biz = (party.firmId) ? await window.getRecordById('businessProfile', party.firmId) || {} : {};
        const rawTimeline = window.UI.state.rawData.timeline || [];
        const sliced = window.Utils.filterTimelineByDateRange(rawTimeline, dateRange);
        const timeline = sliced.timeline;
        let finalBal = sliced.finalBal;
        const pdfPeriodText = sliced.periodText;

        const itemsBody = [
            [
                { text: 'Date', style: 'th', alignment: 'center' },
                { text: 'Particulars / Voucher Type', style: 'th' },
                { text: 'Debit (Dr)', style: 'th', alignment: 'right' },
                { text: 'Credit (Cr)', style: 'th', alignment: 'right' },
                { text: 'Balance', style: 'th', alignment: 'right' }
            ]
        ];

        let totalDebit = 0;
        let totalCredit = 0;
        
        timeline.forEach((t) => {
            let debit = '';
            let credit = '';
            
            const rowAmt = Math.abs(parseFloat(t.impact !== undefined ? t.impact : t.amount) || 0).toFixed(2);
            if ((parseFloat(t.impact) || 0) > 0) debit = rowAmt;
            else if ((parseFloat(t.impact) || 0) < 0) credit = rowAmt;

            if (debit) totalDebit += parseFloat(debit);
            if (credit) totalCredit += parseFloat(credit);

            let particularsStack = [];
            let mainDesc = t.id === 'open-bal' ? 'Opening Balance' : `${t.type || t.desc} ${t.ref ? '/ ' + t.ref : ''}`;
            if (t.partyName && t.partyName !== 'Unknown') mainDesc += ` (${t.partyName})`;
            particularsStack.push({ text: mainDesc, bold: true });

            if (t.isInvoice && window.UI && window.UI.state && window.UI.state.rawData) {
                let inv = null;
                if (party.type === 'Customer' && window.UI.state.rawData.sales) inv = window.UI.state.rawData.sales.find(s => s.id === t.id);
                else if (party.type === 'Supplier' && window.UI.state.rawData.purchases) inv = window.UI.state.rawData.purchases.find(p => p.id === t.id);

                if (inv) {
                    const gstAmt = parseFloat(inv.totalGst) || 0;
                    const baseAmt = (parseFloat(inv.grandTotal) || 0) - gstAmt;
                    const fmtAmt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    if (gstAmt > 0) {
                        let cgstAmt = parseFloat(inv.cgstTotal) || 0;
                        let sgstAmt = parseFloat(inv.sgstTotal) || 0;
                        let igstAmt = parseFloat(inv.igstTotal) || 0;
                        if (cgstAmt === 0 && sgstAmt === 0 && igstAmt === 0) {
                            if (inv.isIGST || inv.gstType === 'IGST') { igstAmt = gstAmt; }
                            else { cgstAmt = gstAmt / 2; sgstAmt = gstAmt / 2; }
                        }
                        const taxDetail = igstAmt > 0
                            ? `Base: ₹${fmtAmt(baseAmt)} | IGST: ₹${fmtAmt(igstAmt)}`
                            : `Base: ₹${fmtAmt(baseAmt)} | CGST: ₹${fmtAmt(cgstAmt)} | SGST: ₹${fmtAmt(sgstAmt)}`;
                        particularsStack.push({ text: taxDetail, fontSize: 7.5, color: '#0369a1', margin: [0, 2, 0, 0] });
                    } else if (inv.invoiceType === 'Non-GST') {
                        particularsStack.push({ text: `Non-GST Bill`, fontSize: 8, color: '#b45309', margin: [0, 2, 0, 0] });
                    }
                }
            }

            itemsBody.push([
                { text: window.Utils.formatDateDisplay(t.date), style: 'td', alignment: 'center' },
                { stack: particularsStack, style: 'td' },
                { text: debit ? debit : '', style: 'td', alignment: 'right' },
                { text: credit ? credit : '', style: 'td', alignment: 'right' },
                { text: `${Math.abs(t.runningBalance || 0).toFixed(2)} ${Math.abs(t.runningBalance || 0) < 0.01 ? '' : ((t.runningBalance || 0) > 0 ? 'Dr' : 'Cr')}`, style: 'td', alignment: 'right', bold: true }
            ]);
        });

        if (timeline.length > 0) {
            itemsBody.push([
                { text: 'TOTAL', style: 'td', colSpan: 2, alignment: 'right', bold: true, color: '#0f172a' },
                {},
                { text: totalDebit.toFixed(2), style: 'td', alignment: 'right', bold: true, color: '#0f172a' },
                { text: totalCredit.toFixed(2), style: 'td', alignment: 'right', bold: true, color: '#0f172a' },
                { text: '', style: 'td' }
            ]);
        } else {
            itemsBody.push([{ text: 'No transactions found.', style: 'td', colSpan: 5, alignment: 'center' }, {}, {}, {}, {}]);
        }

        const safeDocNo = window.Utils.getLocalDate();
        let balSuffix = 'Available';
        let splitStack = [];

        if (!isAccount) {
            if (Math.abs(finalBal) < 0.01) {
                balSuffix = 'Settled (Nil)';
            } else if (party.type === 'Customer') {
                balSuffix = finalBal > 0 ? 'Dr (Due)' : 'Cr (Advance)';
            } else {
                balSuffix = finalBal < 0 ? 'Cr (To Pay)' : 'Dr (Advance)';
            }

            {
                const isCust = String(party.type).toLowerCase() === 'customer';
                const asOfTo = (dateRange && dateRange.to) ? String(dateRange.to).slice(0, 10) : '';
                const ob = Math.abs(parseFloat(party.openingBalance) || 0);
                const bType = String(party.balanceType || '').toLowerCase();
                const isAdv = isCust ? (bType.includes('pay') || bType.includes('credit')) : (bType.includes('receive') || bType.includes('debit'));
                let trueBalGST = 0;
                let trueBalNonGST = !isAdv ? ob : -ob;
                const pDocs = isCust ? (window.UI?.state?.rawData?.sales || []) : (window.UI?.state?.rawData?.purchases || []);
                pDocs.forEach(d => {
                    if (asOfTo && d.date && String(d.date).slice(0, 10) > asOfTo) return;
                    if (d.status !== 'Open' && d.status !== 'Cancelled' && (!party.firmId || !d.firmId || String(d.firmId) === String(party.firmId)) && String(isCust ? d.customerId : d.supplierId) === String(party.id)) {
                        const amt = Math.abs(parseFloat(d.grandTotal) || 0);
                        const imp = d.documentType === 'return' ? -amt : amt;
                        if (d.invoiceType === 'Non-GST') trueBalNonGST += imp;
                        else trueBalGST += imp;
                    }
                });
                (window.UI?.state?.rawData?.cashbook || []).forEach(r => {
                    if (asOfTo && r.date && String(r.date).slice(0, 10) > asOfTo) return;
                    if ((!party.firmId || !r.firmId || String(r.firmId) === String(party.firmId)) && String(r.ledgerId) === String(party.id)) {
                        let isNonGstReceipt = r.taxPool === 'Non-GST';
                        const legacyRef = r.invoiceRef || r.linkedInvoice;
                        if (!r.taxPool || r.taxPool === 'All') {
                            isNonGstReceipt = true;
                            if (legacyRef) {
                                const firstRef = String(legacyRef).split(',')[0].trim();
                                const linkedDoc = pDocs.find(d => String(d.id) === firstRef || String(d.invoiceNo || '') === firstRef || String(d.poNo || '') === firstRef || String(d.orderNo || '') === firstRef || String(d.id).endsWith(firstRef));
                                if (linkedDoc && linkedDoc.invoiceType !== 'Non-GST') isNonGstReceipt = false;
                            }
                        }
                        const amt = Math.abs(parseFloat(r.amount) || 0);
                        const imp = isCust ? (r.type === 'in' ? -amt : amt) : (r.type === 'in' ? amt : -amt);
                        if (isNonGstReceipt) trueBalNonGST += imp;
                        else trueBalGST += imp;
                    }
                });
                const dueLabel = isCust ? 'Due' : 'To Pay';
                if (trueBalGST > 0.01) splitStack.push({ text: `GST ${dueLabel}: ₹${window.Utils.formatCurrency(trueBalGST)}`, fontSize: 9, bold: true, color: '#dc2626' });
                else if (trueBalGST < -0.01) splitStack.push({ text: `GST Adv: ₹${window.Utils.formatCurrency(Math.abs(trueBalGST))}`, fontSize: 9, bold: true, color: '#16a34a' });
                if (trueBalNonGST > 0.01) splitStack.push({ text: `Non-GST ${dueLabel}: ₹${window.Utils.formatCurrency(trueBalNonGST)}`, fontSize: 9, bold: true, color: '#dc2626', margin: [0, 2, 0, 0] });
                else if (trueBalNonGST < -0.01) splitStack.push({ text: `Non-GST Adv: ₹${window.Utils.formatCurrency(Math.abs(trueBalNonGST))}`, fontSize: 9, bold: true, color: '#16a34a', margin: [0, 2, 0, 0] });
            }
        }

        const statementBizLocationStr = [biz.city, biz.state].filter(Boolean).join(', ') + (biz.pincode ? ' - ' + biz.pincode : '');
        const statementPartyLocationStr = [party.city, party.state].filter(Boolean).join(', ') + (party.pincode ? ' - ' + party.pincode : '');

        const docDefinition = {
            pageSize: 'A4',
            pageMargins: [30, 30, 30, 40], // Increased bottom margin
            footer: function(currentPage, pageCount) { 
                return { text: `Page ${currentPage} of ${pageCount}`, alignment: 'center', fontSize: 9, color: '#64748b', margin: [0, 10, 0, 0] }; 
            },
            defaultStyle: { font: 'Roboto', fontSize: 10, color: '#0f172a' },
            styles: {
                h1: { fontSize: 18, bold: true, color: '#0f172a', margin: [0, 0, 0, 4] },
                title: { fontSize: 20, bold: true, color: '#0f172a', margin: [0, 0, 0, 10], alignment: 'right' },
                sub: { fontSize: 9, color: '#334155', lineHeight: 1.3 },
                subBold: { fontSize: 9, bold: true, color: '#0f172a' },
                sectionTitle: { fontSize: 10, bold: true, color: '#0f172a', margin: [0, 0, 0, 5], decoration: 'underline' },
                th: { fillColor: '#f1f5f9', bold: true, fontSize: 9, color: '#0f172a', margin: [2, 4] },
                td: { fontSize: 9, margin: [2, 4] }
            },
            content: [
                {
                    columns: [
                        {
                            width: '50%',
                            stack: [
                                biz.logo ? { image: biz.logo, fit: [150, 60], margin: [0, 0, 0, 10] } : null,
                                { text: biz.name || 'Company Name', style: 'h1' },
                                { text: (biz.address || '') + '\n' + statementBizLocationStr, style: 'sub' },
                                { text: 'Ph: ' + (biz.phone || ''), style: 'sub' }
                            ].filter(Boolean)
                        },
                        {
                            width: '50%',
                            stack: [
                                { text: isAccount ? 'ACCOUNT STATEMENT' : 'LEDGER STATEMENT', style: 'title' },
                                { text: pdfPeriodText ? ('PERIOD: ' + pdfPeriodText) : ('DATE: ' + window.Utils.formatDateDisplay(safeDocNo)), alignment: 'right', fontSize: 9, bold: true, color: '#475569', margin: [0, -5, 0, 10] },
                                { text: 'Closing Balance', alignment: 'right', fontSize: 9, color: '#64748b', margin: [0, 10, 0, 2] },
                                { text: '₹' + Math.abs(finalBal).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), alignment: 'right', fontSize: 20, bold: true, color: '#0f172a' },
                                { text: balSuffix, alignment: 'right', fontSize: 10, bold: true, color: Math.abs(finalBal) < 0.01 ? '#64748b' : ((typeof isAccount !== 'undefined' && isAccount) ? (finalBal > 0 ? '#16a34a' : '#ef4444') : ((party.type === 'Customer' ? finalBal > 0.01 : finalBal < -0.01) ? '#ef4444' : '#16a34a')), margin: [0, 2, 0, 5] },
                                splitStack.length > 0 ? { stack: splitStack, alignment: 'right', margin: [0, 5, 0, 0] } : null
                            ].filter(Boolean)
                        }
                    ],
                    margin: [0, 0, 0, 20]
                },
                {
                    stack: [
                        { text: isAccount ? 'ACCOUNT DETAILS' : 'PARTY DETAILS', style: 'sectionTitle' },
                        { text: party.name, bold: true, fontSize: 12 },
                        { text: (party.address || '') + '\n' + statementPartyLocationStr, style: 'sub', margin: [0, 2, 0, 0] },
                        party.phone ? { text: 'Ph: ' + party.phone, style: 'sub' } : null,
                        party.gst ? { text: 'GSTIN: ' + String(party.gst).toUpperCase(), style: 'subBold', margin: [0, 2, 0, 0] } : null
                    ].filter(Boolean),
                    margin: [0, 0, 0, 15]
                },
                {
                    table: { headerRows: 1, dontBreakRows: true, widths: ['auto', '*', 'auto', 'auto', 'auto'], body: itemsBody },
                    layout: { hLineWidth: () => 1, vLineWidth: () => 1, hLineColor: () => '#cbd5e1', vLineColor: () => '#cbd5e1' },
                    margin: [0, 0, 0, 20]
                },
                {
                    columns: [
                        { text: '*** End of Statement ***', fontSize: 9, color: '#94a3b8', bold: true, alignment: 'left', width: '*' },
                        {
                            width: 200,
                            stack: [
                                biz.signature ? { image: biz.signature, fit: [150, 50], alignment: 'center', margin: [0, 20, 0, 5] } : { text: '\n\n\n', margin: [0, 20, 0, 5] },
                                { text: 'Authorized Signatory', style: 'subBold', alignment: 'center', margin: [0, 5, 0, 0] }
                            ]
                        }
                    ],
                    unbreakable: true 
                }
            ]
        };

        if (window.currentActivePDF) {
            window.currentActivePDF.destroy();
            window.currentActivePDF = null;
        }
        document.querySelectorAll('#in-app-pdf-viewer').forEach(el => el.remove());
        const viewer = document.createElement('div');
        viewer.id = 'in-app-pdf-viewer';
        viewer.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background-color:#e8eaed; z-index:999999; display:flex; flex-direction:column;';
        viewer.innerHTML = `
            <div style="background:#ffffff; color:#0f172a; padding:16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; flex-shrink:0; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                <div>
                    <div style="font-weight:bold; font-size:18px;">Statement Preview</div>
                    <div style="font-size:12px; color:#16a34a; font-weight:700; margin-top:2px;" id="pdf-status-text">Rendering Preview...</div>
                </div>
                <div id="pdf-header-actions" style="display: flex; gap: 20px; align-items: center; color:#475569;">
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-print">print</span>
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-download">download</span>
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-share">share</span>
                    <span id="btn-close-pdf-loaded" class="material-symbols-outlined tap-target" style="font-size:28px; color:#ba1a1a; cursor:pointer;">close</span>
                </div>
            </div>
            <div id="pdf-preview-content" style="flex:1; overflow:auto; padding:16px; display:flex; justify-content:center; align-items:flex-start; touch-action: pan-x pan-y pinch-zoom;">
                <div style="text-align:center; margin-top:50px;">
                    <span class="material-symbols-outlined" style="font-size:32px; color:#0061a4; animation: sollo-spin 1s linear infinite;">autorenew</span>
                    <div style="margin-top:8px; font-weight:600; color:#475569;">Loading Preview...</div>
                </div>
                <style>@keyframes sollo-spin { 100% { transform: rotate(360deg); } }</style>
            </div>
        `;
        document.body.appendChild(viewer);

        document.getElementById('btn-close-pdf-loaded').onclick = () => {
            // 🚨 OPTIMIZATION: Flush the PDF from RAM before closing the viewer
            if (window.currentActivePDF) {
                window.currentActivePDF.destroy();
                window.currentActivePDF = null;
            }
            viewer.remove();
        };

        const docTitle = isAccount ? 'Account_Statement' : 'Ledger_Statement';
        const cleanPartyName = partyName.replace(/[^a-zA-Z0-9]/g, '_');
        const safeFilename = `${docTitle}_${cleanPartyName}_${safeDocNo}.pdf`;
        
        // 🚨 COMMUNICATIONS UPGRADE: Inject the live balance directly into the WhatsApp message!
        let smartBalanceText = '';
        if (Math.abs(finalBal) > 0.01) {
            const isOwed = party.type === 'Customer' ? finalBal > 0 : finalBal < 0;
            smartBalanceText = isOwed ? `\n\n📌 *Pending Balance:* ₹${Math.abs(finalBal).toFixed(2)}` : `\n\n✅ *Advance Balance:* ₹${Math.abs(finalBal).toFixed(2)}`;
        } else {
            smartBalanceText = `\n\n✅ *Account Settled (Zero Balance)*`;
        }
        const shareText = `Dear ${partyName},\n\nPlease find attached your ledger statement.${smartBalanceText}\n\nThank you!`;

        let pdfDocGenerator;
        try {
            pdfDocGenerator = pdfMake.createPdf(docDefinition);
        } catch (e) {
            window.Utils.showToast("❌ Error generating PDF structure.");
            viewer.remove();
            return;
        }

        pdfDocGenerator.getBlob(async (blob) => {
            document.getElementById('pdf-status-text').innerText = "Generating Preview..."; 
            document.getElementById('pdf-status-text').style.color = '#0061a4';

            const file = new File([blob], safeFilename, { type: 'application/pdf' });

            const btnDown = document.getElementById('preview-action-download');
            const btnShare = document.getElementById('preview-action-share');
            const btnPrint = document.getElementById('preview-action-print');

            btnDown.onclick = () => {
                pdfDocGenerator.download(safeFilename);
                if (window.Utils) window.Utils.showToast("✅ Download Started!");
            };

            btnShare.onclick = async () => {
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({ title: safeFilename, text: shareText, files: [file] });
                    } catch (err) { console.log("Share cancelled."); }
                } else {
                    window.Utils.showToast("⚠️ Native Share blocked by phone. Downloading instead...");
                    pdfDocGenerator.download(safeFilename);
                }
            };
            
            btnPrint.onclick = () => {
                pdfDocGenerator.print();
            };

            try {
                if (typeof window.pdfjsLib === 'undefined') {
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
                        script.onload = () => {
                            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";
                            resolve();
                        };
                        script.onerror = reject;
                        document.head.appendChild(script);
                    });
                }

                const arrayBuffer = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsArrayBuffer(blob);
                });

                window.currentActivePDF = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
const pdf = window.currentActivePDF;
                const previewContent = document.getElementById('pdf-preview-content');
                previewContent.innerHTML = ''; 
                previewContent.style.flexDirection = 'column'; 
                previewContent.style.alignItems = 'center';
                previewContent.style.justifyContent = 'flex-start'; // 🚨 NEW: Fixes the missing first page scroll bug

                for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) { // Keeps all pages loading for these reports
                    if (!document.getElementById('in-app-pdf-viewer')) break; const page = await pdf.getPage(pageNum);
                    const viewport = page.getViewport({ scale: 1.5 });
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
                    canvas.height = viewport.height;
                    canvas.width = viewport.width;
                    
                    canvas.style.maxWidth = '100%';
                    canvas.style.height = 'auto';
                    canvas.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
                    canvas.style.borderRadius = '4px';
                    canvas.style.marginBottom = '16px'; 
                    canvas.style.flexShrink = '0';

                    await page.render({ canvasContext: context, viewport: viewport }).promise;
                    previewContent.appendChild(canvas);
                }

                document.getElementById('pdf-status-text').innerText = "Share PDF or Download";
                document.getElementById('pdf-status-text').style.color = '#64748b';
                
                btnDown.style.display = 'inline-block';
                btnShare.style.display = 'inline-block';
                btnPrint.style.display = 'inline-block';

            } catch (err) {
                document.getElementById('pdf-preview-content').innerHTML = `
                    <div style="text-align:center; margin-top:50px;">
                        <span class="material-symbols-outlined" style="font-size:40px; color:#16a34a;">picture_as_pdf</span>
                        <h3 style="color:#0f172a; margin-top:8px;">PDF Generated</h3>
                        <p style="color:#475569; font-size:14px;">Preview unavailable on this device, but the document is ready!</p>
                    </div>
                `;
                document.getElementById('pdf-status-text').innerText = "Ready";
                btnDown.style.display = 'inline-block';
                btnShare.style.display = 'inline-block';
                btnPrint.style.display = 'inline-block';
            }
        });
    },

    // ==========================================
    // ENTERPRISE UPGRADE: PARTY-FILTERED ITEM LEDGER PDF
    // ==========================================
    executeItemLedgerReport: async (itemId, itemName, partyId = null, partyName = null, searchText = '', typeFilter = 'ALL', dateFilter = '', actionType = 'preview') => {
        if (typeof pdfMake === 'undefined' && typeof window.ensurePdfLibs === 'function') {
            if (window.Utils) window.Utils.showToast("⏳ Loading Vector Engine...");
            await window.ensurePdfLibs();
        }
        if (typeof pdfMake === 'undefined') {
            if (window.Utils) window.Utils.showToast("❌ PDF Engine unavailable. Check internet connection.");
            return;
        }

        let stockDateRange = null;
        if (dateFilter && String(dateFilter).includes('|')) {
            const parts = String(dateFilter).split('|');
            stockDateRange = { from: parts[0] || '', to: parts[1] || '' };
            dateFilter = '';
        } else if (!dateFilter && window.Utils && window.Utils.pickPdfDateRange) {
            stockDateRange = await window.Utils.pickPdfDateRange(`Stock Ledger Period — ${itemName || 'Item'}`);
            if (!stockDateRange) return;
        }
        if (window.Utils) window.Utils.showToast("⚡ Generating Premium Stock Ledger...");
        
        const activeFirmId = (typeof app !== 'undefined' && app.state) ? app.state.firmId : 'firm1';
        const biz = await window.getRecordById('businessProfile', activeFirmId) || {};
        const bizLocationStr = [biz.city, biz.state].filter(Boolean).join(', ') + (biz.pincode ? ' - ' + biz.pincode : '');

        const product = await window.getRecordById('items', itemId);
        const openingStock = (product && !partyId) ? (parseFloat(product.openingStock) || 0) : 0;

        let timeline = [];
        
        const targetItemId = String(itemId);
        const targetPartyId = partyId ? String(partyId) : '';
        const matchFirm = (r) => !activeFirmId || !r.firmId || String(r.firmId) === String(activeFirmId);
        const sales = await window.getAllRecords('sales', 'firmId', activeFirmId);
        sales.forEach(s => {
            if (s.status !== 'Open' && s.status !== 'Cancelled' && matchFirm(s) && (!targetPartyId || String(s.customerId) === targetPartyId)) {
                (s.items || []).forEach(row => {
                    if (String(row.itemId || row.id) === targetItemId) {
                        const isReturn = s.documentType === 'return';
                        const poolTag = s.invoiceType === 'Non-GST' ? 'Non-GST' : 'GST';
                        const qty = Math.abs(parseFloat(row.qty) || 0);
                        const sBill = (s.invoiceNo || '').trim();
                        const sOrd = (s.orderNo || '').trim();
                        const sRef = (sBill && sOrd && sBill !== sOrd) ? `${sBill} | Ord: ${sOrd}` : (sBill || sOrd || String(s.id).slice(-4).toUpperCase());
                        timeline.push({ id: s.id, date: s.date, type: `${isReturn ? 'Sales Return' : 'Sale'} (${poolTag})`, desc: s.customerName || 'Unknown Party', ref: sRef, inQty: isReturn ? qty : 0, outQty: isReturn ? 0 : qty });
                    }
                });
            }
        });
        const purchases = await window.getAllRecords('purchases', 'firmId', activeFirmId);
        purchases.forEach(p => {
            const pStockActive = p.status !== 'Open' && p.status !== 'Cancelled';
            if (pStockActive && matchFirm(p) && (!targetPartyId || String(p.supplierId) === targetPartyId)) {
                (p.items || []).forEach(row => {
                    if (String(row.itemId || row.id) === targetItemId) {
                        const isReturn = p.documentType === 'return';
                        const poolTag = p.invoiceType === 'Non-GST' ? 'Non-GST' : 'GST';
                        const qty = Math.abs(parseFloat(row.qty) || 0);
                        const pBill = (p.invoiceNo || p.poNo || '').trim();
                        const pOrd = (p.orderNo || '').trim();
                        const pRef = (pBill && pOrd && pBill !== pOrd) ? `${pBill} | PO: ${pOrd}` : (pBill || pOrd || String(p.id).slice(-4).toUpperCase());
                        timeline.push({ id: p.id, date: p.date, type: `${isReturn ? 'Purchase Return' : 'Purchase'} (${poolTag})`, desc: p.supplierName || 'Unknown Party', ref: pRef, inQty: isReturn ? 0 : qty, outQty: isReturn ? qty : 0 });
                    }
                });
            }
        });

        if (!targetPartyId) {
            const adjustments = await window.getAllRecords('adjustments', 'firmId', activeFirmId);
            adjustments.forEach(a => {
                if (String(a.itemId) === targetItemId && matchFirm(a)) {
                    const qty = Math.abs(parseFloat(a.qty) || 0);
                    timeline.push({ id: a.id, date: a.date, type: `Adjustment (${a.pool === 'gst' ? 'GST' : 'Non-GST'})`, desc: 'Manual Correction', ref: a.notes || 'Audit', inQty: a.type === 'add' ? qty : 0, outQty: a.type === 'reduce' ? qty : 0 });
                }
            });
            
            const expenses = await window.getAllRecords('expenses', 'firmId', activeFirmId);
            expenses.forEach(e => {
                if (matchFirm(e)) {
                    (e.items || []).forEach(row => {
                        if (String(row.itemId || row.id) === targetItemId) {
                            const qty = Math.abs(parseFloat(row.qty) || 0);
                            timeline.push({ id: e.id, date: e.date, type: 'Expense', desc: 'Internal Expense', ref: e.expenseNo || 'EXP', inQty: 0, outQty: qty });
                        }
                    });
                }
            });
        }

        timeline.sort((a, b) => {
            const dateA = new Date(a.date || 0).getTime();
            const dateB = new Date(b.date || 0).getTime();
            if (dateA !== dateB) return dateA - dateB;
            const timeA = parseInt(String(a.id || '').split('-').pop()) || 0;
            const timeB = parseInt(String(b.id || '').split('-').pop()) || 0;
            return timeA - timeB;
        });

        let runningStock = openingStock;
        timeline.forEach(t => {
            runningStock += t.inQty;
            runningStock -= t.outQty;
            t.trueRunningBalance = runningStock; 
        });

        const trueFinalStock = runningStock;
        const drFrom = stockDateRange && stockDateRange.from ? stockDateRange.from : '';
        const drTo = stockDateRange && stockDateRange.to ? stockDateRange.to : '';
        let bfStock = openingStock;
        if (drFrom) {
            timeline.forEach(t => {
                const d = String(t.date || '').slice(0, 10);
                if (d && d < drFrom) bfStock = t.trueRunningBalance;
            });
        }
        timeline = timeline.filter(t => {
            if (searchText && !String(t.ref || '').toLowerCase().includes(searchText) && !String(t.type || '').toLowerCase().includes(searchText)) return false;
            const impact = (t.inQty || 0) - (t.outQty || 0);
            if (typeFilter === 'IN' && impact <= 0) return false;
            if (typeFilter === 'OUT' && impact >= 0) return false;
            if (typeFilter === 'Expense' && t.type !== 'Expense') return false;
            if (dateFilter && t.date !== dateFilter) return false;
            const d = String(t.date || '').slice(0, 10);
            if (drFrom && d && d < drFrom) return false;
            if (drTo && d && d > drTo) return false;
            return true;
        });
        let totalIn = 0;
        let totalOut = 0;
        const itemsBody = [
            [
                { text: 'Date', style: 'th', alignment: 'center' },
                { text: 'Type', style: 'th' },
                { text: 'Particulars & Ref', style: 'th' },
                { text: 'Stock IN', style: 'th', alignment: 'center' },
                { text: 'Stock OUT', style: 'th', alignment: 'center' },
                { text: 'Running Bal', style: 'th', alignment: 'right' }
            ]
        ];
        if (!partyId && !dateFilter) {
            const openVal = drFrom ? bfStock : openingStock;
            const openDateText = drFrom ? window.Utils.formatDateDisplay(drFrom) : 'Opening';
            const openDescText = drFrom ? 'Stock Carried Forward (B/F)' : 'Initial Inventory Balance';
            itemsBody.push([
                { text: openDateText, style: 'td', color: '#475569', alignment: 'center' },
                { text: drFrom ? 'Opening (B/F)' : 'Opening Stock', style: 'td', bold: true },
                { text: openDescText, style: 'td' },
                { text: openVal > 0 ? openVal.toFixed(2) : '', style: 'td', alignment: 'center', bold: true, color: '#16a34a' },
                { text: openVal < 0 ? Math.abs(openVal).toFixed(2) : '', style: 'td', alignment: 'center', bold: true, color: '#dc2626' },
                { text: openVal.toFixed(2), style: 'td', alignment: 'right', bold: true }
            ]);
        }
        timeline.forEach(t => {
            totalIn += t.inQty;
            totalOut += t.outQty;
            itemsBody.push([
                { text: window.Utils.formatDateDisplay(t.date), style: 'td', alignment: 'center', color: '#475569' },
                { text: t.type, style: 'td', bold: true },
                { stack: [{ text: t.desc }, { text: 'Ref: ' + t.ref, fontSize: 8, color: '#64748b', margin: [0, 2, 0, 0] }], style: 'td' },
                { text: t.inQty > 0 ? t.inQty.toFixed(2) : '', style: 'td', alignment: 'center', bold: true, color: '#16a34a' },
                { text: t.outQty > 0 ? t.outQty.toFixed(2) : '', style: 'td', alignment: 'center', bold: true, color: '#dc2626' },
                { text: t.trueRunningBalance.toFixed(2), style: 'td', alignment: 'right', bold: true }
            ]);
        });
        const finalDisplayBalance = (drFrom || drTo) ? (timeline.length > 0 ? timeline[timeline.length - 1].trueRunningBalance : bfStock) : trueFinalStock;
        itemsBody.push([
            { text: 'Total Volume Summary', style: 'td', colSpan: 3, alignment: 'right', bold: true, color: '#0f172a' },
            {}, {},
            { text: totalIn.toFixed(2), style: 'td', alignment: 'center', bold: true, color: '#16a34a' },
            { text: totalOut.toFixed(2), style: 'td', alignment: 'center', bold: true, color: '#dc2626' },
            { text: finalDisplayBalance.toFixed(2), style: 'td', alignment: 'right', bold: true, color: '#0f172a' }
        ]);
        const stockPeriodLabel = (drFrom && drTo) ? `Period: ${window.Utils.formatDateDisplay(drFrom)} to ${window.Utils.formatDateDisplay(drTo)}` : (drFrom ? `From: ${window.Utils.formatDateDisplay(drFrom)}` : (drTo ? `Up to: ${window.Utils.formatDateDisplay(drTo)}` : ''));
        const baseSubtitle = partyId ? `Filtered By Party: ${partyName}` : (dateFilter ? `Filtered By Date: ${dateFilter}` : 'Global Stock Movement');
        const reportSubtitle = stockPeriodLabel ? `${baseSubtitle} | ${stockPeriodLabel}` : baseSubtitle;

        const docDefinition = {
            pageSize: 'A4',
            pageMargins: [30, 30, 30, 40], // Increased bottom margin
            footer: function(currentPage, pageCount) { 
                return { text: `Page ${currentPage} of ${pageCount}`, alignment: 'center', fontSize: 9, color: '#64748b', margin: [0, 10, 0, 0] }; 
            },
            defaultStyle: { font: 'Roboto', fontSize: 10, color: '#0f172a' },
            styles: {
                h1: { fontSize: 18, bold: true, color: '#0f172a', margin: [0, 0, 0, 4] },
                title: { fontSize: 20, bold: true, color: '#0f172a', margin: [0, 0, 0, 10], alignment: 'right' },
                sub: { fontSize: 9, color: '#334155', lineHeight: 1.3 },
                subBold: { fontSize: 9, bold: true, color: '#0f172a' },
                sectionTitle: { fontSize: 10, bold: true, color: '#0f172a', margin: [0, 0, 0, 5], decoration: 'underline' },
                th: { fillColor: '#f1f5f9', bold: true, fontSize: 9, color: '#0f172a', margin: [2, 4] },
                td: { fontSize: 9, margin: [2, 4] }
            },
            content: [
                {
                    columns: [
                        {
                            width: '60%',
                            stack: [
                                biz.logo ? { image: biz.logo, fit: [150, 60], margin: [0, 0, 0, 10] } : null,
                                { text: biz.name || 'Company Name', style: 'h1' },
                                { text: 'Official Stock Ledger & Inventory Audit', style: 'sub' }
                            ].filter(Boolean)
                        },
                        {
                            width: '40%',
                            stack: [
                                { text: 'STOCK LEDGER', style: 'title' },
                                { text: 'DATE: ' + window.Utils.formatDateDisplay(window.Utils.getLocalDate()), alignment: 'right', fontSize: 9, bold: true, color: '#475569', margin: [0, -5, 0, 10] }
                            ]
                        }
                    ],
                    margin: [0, 0, 0, 20]
                },
                {
                    columns: [
                        {
                            width: '60%',
                            stack: [
                                { text: 'Product / Item Name', style: 'subBold', color: '#64748b' },
                                { text: itemName || 'Unknown Item', bold: true, fontSize: 14 }
                            ]
                        },
                        {
                            width: '40%',
                            stack: [
                                { text: 'Filter Scope', style: 'subBold', color: '#64748b', alignment: 'right' },
                                { text: reportSubtitle, bold: true, fontSize: 11, alignment: 'right' }
                            ]
                        }
                    ],
                    margin: [0, 0, 0, 15]
                },
                {
                    table: { headerRows: 1, dontBreakRows: true, widths: ['auto', 'auto', '*', 'auto', 'auto', 'auto'], body: itemsBody },
                    layout: { hLineWidth: () => 1, vLineWidth: () => 1, hLineColor: () => '#cbd5e1', vLineColor: () => '#cbd5e1' },
                    margin: [0, 0, 0, 20]
                },
                {
                    columns: [
                        {
                            width: '50%',
                            stack: [
                                { text: 'LEDGER SUMMARY', style: 'sectionTitle' },
                                { text: `Total Stock IN:  + ${totalIn.toFixed(2)}`, color: '#16a34a', bold: true, margin: [0, 2, 0, 0] },
                                { text: `Total Stock OUT: - ${totalOut.toFixed(2)}`, color: '#dc2626', bold: true, margin: [0, 2, 0, 0] }
                            ]
                        },
                        {
                            width: '50%',
                            stack: [
                                { text: 'Closing Stock Balance', alignment: 'right', fontSize: 9, color: '#64748b', margin: [0, 0, 0, 2] },
                                { text: finalDisplayBalance.toFixed(2) + (product && product.uom ? ' ' + product.uom : ''), alignment: 'right', fontSize: 20, bold: true, color: '#0f172a' },
                                { text: finalDisplayBalance > 0 ? 'Net Surplus (IN)' : (finalDisplayBalance < 0 ? 'Net Deficit (OUT)' : 'Zero Balance'), alignment: 'right', fontSize: 10, bold: true, color: finalDisplayBalance > 0 ? '#16a34a' : (finalDisplayBalance < 0 ? '#dc2626' : '#475569') },
                                ...(!partyId && !dateFilter && product ? [{ text: `GST: ${isNaN(parseFloat(product.stockGst)) ? (parseFloat(product.stock) || 0) : parseFloat(product.stockGst)} | Non: ${parseFloat(product.stockNonGst) || 0}`, alignment: 'right', fontSize: 9, bold: true, color: '#475569', margin: [0, 4, 0, 0] }] : [])
                            ]
                        }
                    ],
                    margin: [0, 0, 0, 20]
                },
                {
                    columns: [
                        { text: '*** End of Ledger ***', fontSize: 9, color: '#94a3b8', bold: true, alignment: 'left', width: '*' },
                        {
                            width: 200,
                            stack: [
                                biz.signature ? { image: biz.signature, fit: [150, 50], alignment: 'center', margin: [0, 20, 0, 5] } : { text: '\n\n\n', margin: [0, 20, 0, 5] },
                                { text: 'Authorized Signatory', style: 'subBold', alignment: 'center', margin: [0, 5, 0, 0] }
                            ]
                        }
                    ],
                    unbreakable: true 
                }
            ]
        };

        if (window.currentActivePDF) {
            window.currentActivePDF.destroy();
            window.currentActivePDF = null;
        }
        document.querySelectorAll('#in-app-pdf-viewer').forEach(el => el.remove());
        const viewer = document.createElement('div');
        viewer.id = 'in-app-pdf-viewer';
        viewer.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background-color:#e8eaed; z-index:999999; display:flex; flex-direction:column;';
        viewer.innerHTML = `
            <div style="background:#ffffff; color:#0f172a; padding:16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; flex-shrink:0; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                <div>
                    <div style="font-weight:bold; font-size:18px;">Document Preview</div>
                    <div style="font-size:12px; color:#16a34a; font-weight:700; margin-top:2px;" id="pdf-status-text">Rendering Preview...</div>
                </div>
                <div id="pdf-header-actions" style="display: flex; gap: 20px; align-items: center; color:#475569;">
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-print">print</span>
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-download">download</span>
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-share">share</span>
                    <span id="btn-close-pdf-loaded" class="material-symbols-outlined tap-target" style="font-size:28px; color:#ba1a1a; cursor:pointer;">close</span>
                </div>
            </div>
            <div id="pdf-preview-content" style="flex:1; overflow:auto; padding:16px; display:flex; justify-content:center; align-items:flex-start; touch-action: pan-x pan-y pinch-zoom;">
                <div style="text-align:center; margin-top:50px;">
                    <span class="material-symbols-outlined" style="font-size:32px; color:#0061a4; animation: sollo-spin 1s linear infinite;">autorenew</span>
                    <div style="margin-top:8px; font-weight:600; color:#475569;">Loading Preview...</div>
                </div>
                <style>@keyframes sollo-spin { 100% { transform: rotate(360deg); } }</style>
            </div>
        `;
        document.body.appendChild(viewer);

        document.getElementById('btn-close-pdf-loaded').onclick = () => {
            // 🚨 OPTIMIZATION: Flush the PDF from RAM before closing the viewer
            if (window.currentActivePDF) {
                window.currentActivePDF.destroy();
                window.currentActivePDF = null;
            }
            viewer.remove();
        };

        const safeItemName = itemName ? String(itemName).replace(/[^a-zA-Z0-9]/g, '_') : 'Unknown_Item';
        const safePartyStr = partyName ? `_${String(partyName).replace(/[^a-zA-Z0-9]/g, '_')}` : '';
        const safeFilename = `Stock_Ledger_${safeItemName}${safePartyStr}.pdf`;
        const shareText = `Please find attached the Stock Ledger for ${itemName}.`;

        let pdfDocGenerator;
        try {
            pdfDocGenerator = pdfMake.createPdf(docDefinition);
        } catch (e) {
            window.Utils.showToast("❌ Error generating PDF structure.");
            viewer.remove();
            return;
        }

        if (actionType === 'share') {
            pdfDocGenerator.getBlob(async (blob) => {
                const file = new File([blob], safeFilename, { type: 'application/pdf' });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({ title: safeFilename, text: shareText, files: [file] });
                    } catch (err) { console.log("Share cancelled."); }
                } else {
                    window.Utils.showToast("⚠️ Native Share blocked by phone. Downloading instead...");
                    pdfDocGenerator.download(safeFilename);
                }
                viewer.remove();
            });
            return;
        }

        pdfDocGenerator.getBlob(async (blob) => {
            document.getElementById('pdf-status-text').innerText = "Generating Preview..."; 
            document.getElementById('pdf-status-text').style.color = '#0061a4';

            const file = new File([blob], safeFilename, { type: 'application/pdf' });

            const btnDown = document.getElementById('preview-action-download');
            const btnShare = document.getElementById('preview-action-share');
            const btnPrint = document.getElementById('preview-action-print');

            btnDown.onclick = () => {
                pdfDocGenerator.download(safeFilename);
                if (window.Utils) window.Utils.showToast("✅ Download Started!");
            };

            btnShare.onclick = async () => {
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({ title: safeFilename, text: shareText, files: [file] });
                    } catch (err) { console.log("Share cancelled."); }
                } else {
                    window.Utils.showToast("⚠️ Native Share blocked by phone. Downloading instead...");
                    pdfDocGenerator.download(safeFilename);
                }
            };
            
            btnPrint.onclick = () => {
                pdfDocGenerator.print();
            };

            try {
                if (typeof window.pdfjsLib === 'undefined') {
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
                        script.onload = () => {
                            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";
                            resolve();
                        };
                        script.onerror = reject;
                        document.head.appendChild(script);
                    });
                }

                const arrayBuffer = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsArrayBuffer(blob);
                });

                window.currentActivePDF = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
const pdf = window.currentActivePDF;
                const previewContent = document.getElementById('pdf-preview-content');
                previewContent.innerHTML = ''; 
                previewContent.style.flexDirection = 'column'; 
                previewContent.style.alignItems = 'center';
                previewContent.style.justifyContent = 'flex-start'; // 🚨 NEW: Fixes the missing first page scroll bug

                for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) { // Keeps all pages loading for these reports
                    if (!document.getElementById('in-app-pdf-viewer')) break; const page = await pdf.getPage(pageNum);
                    const viewport = page.getViewport({ scale: 1.5 });
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
                    canvas.height = viewport.height;
                    canvas.width = viewport.width;
                    
                    canvas.style.maxWidth = '100%';
                    canvas.style.height = 'auto';
                    canvas.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
                    canvas.style.borderRadius = '4px';
                    canvas.style.marginBottom = '16px'; 
                    canvas.style.flexShrink = '0';

                    await page.render({ canvasContext: context, viewport: viewport }).promise;
                    previewContent.appendChild(canvas);
                }

                document.getElementById('pdf-status-text').innerText = "Share PDF or Download";
                document.getElementById('pdf-status-text').style.color = '#64748b';
                
                btnDown.style.display = 'inline-block';
                btnShare.style.display = 'inline-block';
                btnPrint.style.display = 'inline-block';

            } catch (err) {
                document.getElementById('pdf-preview-content').innerHTML = `
                    <div style="text-align:center; margin-top:50px;">
                        <span class="material-symbols-outlined" style="font-size:40px; color:#16a34a;">picture_as_pdf</span>
                        <h3 style="color:#0f172a; margin-top:8px;">PDF Generated</h3>
                        <p style="color:#475569; font-size:14px;">Preview unavailable on this device, but the document is ready!</p>
                    </div>
                `;
                document.getElementById('pdf-status-text').innerText = "Ready";
                btnDown.style.display = 'inline-block';
                btnShare.style.display = 'inline-block';
                btnPrint.style.display = 'inline-block';
            }
        });
    },

    // --- ENTERPRISE UPGRADE: TRUE EXCEL (.XLSX) EXPORTER ---
    exportGSTExcel: async (reportData) => {
        try {
            if (typeof XLSX === 'undefined' && typeof window.ensureXlsxLib === 'function') {
                window.Utils.showToast("⏳ Loading Excel Engine...");
                await window.ensureXlsxLib();
            }
            if (typeof XLSX === 'undefined') return window.Utils.showToast("❌ Excel Engine unavailable. Check internet connection.");
            if (!reportData) return window.Utils.showToast("No GST report data to export.");
            const wb = XLSX.utils.book_new();
            const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
            const returnType = String(reportData.returnType || (typeof app !== 'undefined' && app.state && app.state.gstReturnType) || 'gstr3b').toLowerCase();
            const activeFirmId = (typeof app !== 'undefined' && app.state && app.state.firmId) ? app.state.firmId : 'firm1';
            const firm = (window.getRecordById ? await window.getRecordById('businessProfile', activeFirmId).catch(() => null) : null) || { name: 'SOLLO ENTERPRISE', gst: '' };
            const ledgers = (window.getAllRecords ? await window.getAllRecords('ledgers', 'firmId', activeFirmId).catch(() => []) : []) || [];
            const periodLabel = reportData.periodLabel || reportData.month || 'All_Time';
            const safePeriod = String(periodLabel).replace(/[^a-zA-Z0-9_-]+/g, '_');
            const p1 = reportData.portal1 || {};
            const p3 = reportData.portal3b || {};
            const p2 = reportData.portal2b || {};
            const hsnList = Array.isArray(reportData.hsnSummary) ? reportData.hsnSummary : [];
            const hsnTot = reportData.hsnTotals || { qty: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0, totalTax: 0 };
            const bizGstCode = String(firm.gst || '').trim().slice(0, 2);
            const bizStateNorm = String(firm.state || '').trim().toLowerCase();
            const getDocAmounts = (doc) => {
                let rawSub = Math.abs(parseFloat(doc.subtotal) || 0);
                if (!rawSub && Array.isArray(doc.items)) {
                    doc.items.forEach(it => { rawSub += Math.abs((parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0)); });
                }
                let discAmt = doc.discountType === '%' ? (rawSub * ((parseFloat(doc.discount) || 0) / 100)) : (parseFloat(doc.discount) || 0);
                if (discAmt > rawSub) discAmt = rawSub;
                const isPostTax = (doc.discountLogic || localStorage.getItem('sollo_discount_logic') || 'pre_tax') === 'post_tax';
                const taxable = isPostTax ? rawSub : (rawSub - discAmt);
                const totalGst = Math.abs(parseFloat(doc.totalGst) || 0);
                const ig = Math.abs(parseFloat(doc.igstTotal) || 0);
                const cg = Math.abs(parseFloat(doc.cgstTotal) || 0);
                const sg = Math.abs(parseFloat(doc.sgstTotal) || 0);
                const partyObj = ledgers.find(l => String(l.id) === String(doc.customerId || doc.supplierId));
                const pGst = String(doc.customerGst || doc.supplierGst || doc.gstin || (partyObj && partyObj.gst) || '').trim().toUpperCase();
                const pGstCode = pGst.length >= 2 ? pGst.slice(0, 2) : '';
                const pStateNorm = String(doc.placeOfSupply || doc.customerState || doc.supplierState || (partyObj && partyObj.state) || '').trim().toLowerCase();
                const isInterStateByMeta = (bizGstCode && pGstCode && /^\d{2}$/.test(bizGstCode) && /^\d{2}$/.test(pGstCode))
                    ? (bizGstCode !== pGstCode)
                    : (bizStateNorm && pStateNorm ? bizStateNorm !== pStateNorm : false);
                const isIgst = ig > 0.009 || doc.isIGST === true || doc.gstType === 'IGST' || (isInterStateByMeta && totalGst > 0.009);
                let igst = 0, cgst = 0, sgst = 0;
                if (isIgst) { igst = ig > 0.009 ? ig : (totalGst > 0.009 ? totalGst : (cg + sg)); }
                else if (cg + sg > 0.009) { cgst = cg; sgst = sg; }
                else { cgst = totalGst / 2; sgst = totalGst / 2; }
                const grand = Math.abs(parseFloat(doc.grandTotal) || (taxable + igst + cgst + sgst));
                return { taxable, igst, cgst, sgst, totalTax: igst + cgst + sgst, grand };
            };
            if (returnType === 'gstr1') {
                const b2b = p1.b2b || {}; const b2cs = p1.b2cs || {}; const cdnr = p1.cdnr || {}; const cdnur = p1.cdnur || {};
                const docs = p1.docs || { invNos: [], cnNos: [], invCancelled: 0, cnCancelled: 0 };
                const invNos = docs.invNos || []; const cnNos = docs.cnNos || [];
                const g1Summary = [
                    [(firm.name || 'SOLLO ENTERPRISE').toUpperCase(), "GSTR-1 PORTAL FILING SUMMARY (GST BILLS ONLY)"],
                    ["GSTIN", firm.gst || "UNREGISTERED", "Filing Period", periodLabel],
                    ["Table / Section", "Count", "Taxable Value", "IGST", "CGST", "SGST", "Total Tax"],
                    ["4A - B2B Supplies (Registered)", b2b.count || 0, r2(b2b.taxable), r2(b2b.igst), r2(b2b.cgst), r2(b2b.sgst), r2(b2b.totalTax)],
                    ["7 - B2CS Supplies (Unregistered)", b2cs.count || 0, r2(b2cs.taxable), r2(b2cs.igst), r2(b2cs.cgst), r2(b2cs.sgst), r2(b2cs.totalTax)],
                    ["9B - CDNR (Credit Notes - Reg.)", cdnr.count || 0, r2(cdnr.taxable), r2(cdnr.igst), r2(cdnr.cgst), r2(cdnr.sgst), r2(cdnr.totalTax)],
                    ["9B - CDNUR (Credit Notes - Unreg.)", cdnur.count || 0, r2(cdnur.taxable), r2(cdnur.igst), r2(cdnur.cgst), r2(cdnur.sgst), r2(cdnur.totalTax)],
                    ["8 - Nil Rated / Exempt (0%)", "", r2(p1.nilRated), 0, 0, 0, 0],
                    ["TABLE 13 - DOCUMENTS ISSUED", "Sr. No. From", "Sr. No. To", "Total Issued", "Cancelled", "Net Issued", ""],
                    ["Invoices for Outward Supply", invNos[0] || "-", invNos[invNos.length - 1] || "-", invNos.length + (docs.invCancelled || 0), docs.invCancelled || 0, invNos.length, ""],
                    ["Credit Notes", cnNos[0] || "-", cnNos[cnNos.length - 1] || "-", cnNos.length + (docs.cnCancelled || 0), docs.cnCancelled || 0, cnNos.length, ""]
                ];
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(g1Summary), "GSTR1_Summary");
                const b2bRows = [["Date", "Invoice No", "Customer Name", "Customer GSTIN", "Place of Supply", "Taxable Value", "IGST", "CGST", "SGST", "Total Tax", "Invoice Value"]];
                const cdnrRows = [["Date", "Note No", "Customer Name", "Customer GSTIN", "Place of Supply", "Taxable Value", "IGST", "CGST", "SGST", "Total Tax", "Note Value"]];
                const rawSales = Array.isArray(reportData.rawSales) ? reportData.rawSales : [];
                for (let i = 0; i < rawSales.length; i++) {
                    const s = rawSales[i];
                    if (s.invoiceType === 'Non-GST') continue;
                    let gstin = s.customerGst || s.gstin || '';
                    const cust = ledgers.find(l => String(l.id) === String(s.customerId));
                    if (!gstin && cust && cust.gst) gstin = cust.gst;
                    const cleanGst = String(gstin || '').trim().toUpperCase();
                    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
                    if (cleanGst.length === 15 && gstinRegex.test(cleanGst)) {
                        const a = getDocAmounts(s);
                        const pos = s.placeOfSupply || (cust && cust.state) || cleanGst.slice(0, 2);
                        const row = [s.date || '', s.invoiceNo || '', s.customerName || (cust && cust.name) || '', cleanGst, pos, r2(a.taxable), r2(a.igst), r2(a.cgst), r2(a.sgst), r2(a.totalTax), r2(a.grand)];
                        if (s.documentType === 'return') cdnrRows.push(row);
                        else b2bRows.push(row);
                    }
                    if (i % 50 === 0) await new Promise(resolve => setTimeout(resolve, 0));
                }
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(b2bRows), "B2B_4A");
                const b2csRows = [["Place of Supply", "Supply Type", "GST Rate %", "Bills", "Taxable Value", "IGST", "CGST", "SGST", "Total Tax"]];
                (p1.b2csRateWise || []).forEach(r => {
                    b2csRows.push([r.pos || 'Local', r.supplyType || 'Intra-State', r2(r.rate), r.count || 0, r2(r.taxable), r2(r.igst), r2(r.cgst), r2(r.sgst), r2(r.totalTax)]);
                });
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(b2csRows), "B2CS_7");
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cdnrRows), "CDNR_9B");
                const hsnRows = [["HSN Code", "UQC", "Total Qty", "GST Rate %", "Taxable Value", "IGST", "CGST", "SGST", "Total Tax"]];
                hsnList.forEach(h => {
                    hsnRows.push([h.hsn || 'N/A', h.uqc || 'NOS', r2(h.qty), r2(h.gstRate), r2(h.taxable), r2(h.igst), r2(h.cgst), r2(h.sgst), r2(h.totalTax)]);
                });
                hsnRows.push(["TOTAL", "", r2(hsnTot.qty), "", r2(hsnTot.taxable), r2(hsnTot.igst), r2(hsnTot.cgst), r2(hsnTot.sgst), r2(hsnTot.totalTax)]);
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(hsnRows), "HSN_12");
            } else if (returnType === 'gstr2b') {
                const el = p2.eligible || {}; const rev = p2.reversed || {}; const net = p2.net || {}; const urd = p2.urd || {};
                const g2Summary = [
                    [(firm.name || 'SOLLO ENTERPRISE').toUpperCase(), "GSTR-2B INWARD ITC SUMMARY (GST BILLS ONLY)"],
                    ["GSTIN", firm.gst || "UNREGISTERED", "Filing Period", periodLabel],
                    ["Particulars", "Bills", "Taxable Value", "IGST", "CGST", "SGST", "Total ITC"],
                    ["Eligible ITC (B2B Inward)", el.count || 0, r2(el.taxable), r2(el.igst), r2(el.cgst), r2(el.sgst), r2(el.totalTax)],
                    ["ITC Reversed (Purchase Returns)", rev.count || 0, r2(rev.taxable), r2(rev.igst), r2(rev.cgst), r2(rev.sgst), r2(rev.totalTax)],
                    ["Net Eligible ITC Available", net.count || 0, r2(net.taxable), r2(net.igst), r2(net.cgst), r2(net.sgst), r2(net.totalTax)],
                    ["Unregistered / Missing GSTIN (No ITC)", urd.count || 0, r2(urd.taxable), r2(urd.igst), r2(urd.cgst), r2(urd.sgst), r2(urd.totalTax)]
                ];
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(g2Summary), "GSTR2B_Summary");
                const supRows = [["Supplier Name", "Supplier GSTIN", "Bills", "Taxable Value", "IGST", "CGST", "SGST", "Total ITC"]];
                (p2.suppliers || []).forEach(sp => {
                    supRows.push([sp.name || 'Supplier', sp.gstin || '', sp.count || 0, r2(sp.taxable), r2(sp.igst), r2(sp.cgst), r2(sp.sgst), r2(sp.totalTax)]);
                });
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(supRows), "Supplier_Wise");
                const billRows = [["Date", "Bill No", "Type", "Supplier Name", "Supplier GSTIN", "Taxable Value", "IGST", "CGST", "SGST", "Total Tax", "Bill Value"]];
                const rawPurch = Array.isArray(reportData.rawPurchases) ? reportData.rawPurchases : [];
                for (let i = 0; i < rawPurch.length; i++) {
                    const p = rawPurch[i];
                    if (p.invoiceType === 'Non-GST') continue;
                    let gstin = p.supplierGst || p.gstin || '';
                    const sup = ledgers.find(l => String(l.id) === String(p.supplierId));
                    if (!gstin && sup && sup.gst) gstin = sup.gst;
                    const cleanGst = String(gstin || '').trim().toUpperCase();
                    const a = getDocAmounts(p);
                    const mult = p.documentType === 'return' ? -1 : 1;
                    billRows.push([p.date || '', p.invoiceNo || p.poNo || p.billNo || '', p.documentType === 'return' ? 'Debit Note / Return' : 'Purchase Invoice', p.supplierName || (sup && sup.name) || '', cleanGst || 'MISSING', r2(a.taxable * mult), r2(a.igst * mult), r2(a.cgst * mult), r2(a.sgst * mult), r2(a.totalTax * mult), r2(a.grand * mult)]);
                    if (i % 50 === 0) await new Promise(resolve => setTimeout(resolve, 0));
                }
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(billRows), "Inward_Bills");
            } else {
                const t31a = p3.t31a || {}; const t4a = p3.t4a || {}; const t4b = p3.t4b || {}; const t4c = p3.t4c || {};
                const openItc = p3.openingItc || { igst: 0, cgst: 0, sgst: 0, total: 0 };
                const t61 = p3.t61 || { paidByItc: {}, cashPayable: {}, closingItc: {} };
                const paid = t61.paidByItc || {}; const cash = t61.cashPayable || {}; const close = t61.closingItc || {};
                const g3Summary = [
                    [(firm.name || 'SOLLO ENTERPRISE').toUpperCase(), "GSTR-3B PORTAL FILING SUMMARY (GST BILLS ONLY)"],
                    ["GSTIN", firm.gst || "UNREGISTERED", "Filing Period", periodLabel],
                    ["TABLE 3.1 - OUTWARD SUPPLIES", "Taxable Value", "IGST", "CGST", "SGST"],
                    ["3.1(a) Outward Taxable Supplies", r2(t31a.taxable), r2(t31a.igst), r2(t31a.cgst), r2(t31a.sgst)],
                    ["3.1(c) Nil Rated / Exempted (0%)", r2(p3.t31c), 0, 0, 0],
                    ["3.1(d) Inward Reverse Charge (RCM)", 0, 0, 0, 0],
                    ["TABLE 4 - ELIGIBLE ITC", "IGST", "CGST", "SGST", "Total"],
                    ["4(A)(5) All Other ITC (Inward B2B)", r2(t4a.igst), r2(t4a.cgst), r2(t4a.sgst), r2(t4a.totalTax)],
                    ["4(B) ITC Reversed (Purchase Returns)", r2(t4b.igst), r2(t4b.cgst), r2(t4b.sgst), r2(t4b.totalTax)],
                    ["4(C) Net Current Period ITC", r2(t4c.igst), r2(t4c.cgst), r2(t4c.sgst), r2(t4c.totalTax)],
                    ["Opening ITC Carry-Forward (B/F)", r2(openItc.igst), r2(openItc.cgst), r2(openItc.sgst), r2(openItc.total)],
                    ["TABLE 6.1 - PAYMENT OF TAX (STATUTORY SET-OFF)", "Tax Payable", "Paid via ITC", "Cash Payable", "Closing ITC C/F"],
                    ["IGST", r2(t31a.igst), r2(paid.igst), r2(cash.igst), r2(close.igst)],
                    ["CGST", r2(t31a.cgst), r2(paid.cgst), r2(cash.cgst), r2(close.cgst)],
                    ["SGST", r2(t31a.sgst), r2(paid.sgst), r2(cash.sgst), r2(close.sgst)],
                    ["TOTAL", r2(t31a.totalTax), r2(paid.total), r2(cash.total), r2(close.total)]
                ];
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(g3Summary), "GSTR3B_Summary");
                const hsnRows = [["HSN Code", "UQC", "Total Qty", "GST Rate %", "Taxable Value", "IGST", "CGST", "SGST", "Total Tax"]];
                hsnList.forEach(h => {
                    hsnRows.push([h.hsn || 'N/A', h.uqc || 'NOS', r2(h.qty), r2(h.gstRate), r2(h.taxable), r2(h.igst), r2(h.cgst), r2(h.sgst), r2(h.totalTax)]);
                });
                hsnRows.push(["TOTAL", "", r2(hsnTot.qty), "", r2(hsnTot.taxable), r2(hsnTot.igst), r2(hsnTot.cgst), r2(hsnTot.sgst), r2(hsnTot.totalTax)]);
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(hsnRows), "HSN_Summary");
            }
            const fileName = `${returnType.toUpperCase()}_${safePeriod}.xlsx`;
            const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const file = new File([blob], fileName, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
            const esc = (v) => (window.Utils && window.Utils.sanitizeHTML) ? window.Utils.sanitizeHTML(String(v == null ? '' : v)) : String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const triggerDownload = () => {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    URL.revokeObjectURL(url);
                    if (a.parentNode) document.body.removeChild(a);
                }, 15000);
                if (window.Utils) window.Utils.showToast(`✅ Downloaded ${fileName}`);
            };
            const existing = document.getElementById('in-app-excel-viewer');
            if (existing) existing.remove();
            const viewer = document.createElement('div');
            viewer.id = 'in-app-excel-viewer';
            viewer.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background-color:#e8eaed; z-index:999999; display:flex; flex-direction:column;';
            viewer.innerHTML = `<div style="background:#ffffff; color:#0f172a; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; flex-shrink:0; box-shadow:0 1px 3px rgba(0,0,0,0.05);"><div style="min-width:0; padding-right:8px;"><div style="font-weight:700; font-size:16px; color:#0f172a;">Excel Preview</div><div style="font-size:11px; color:#16a34a; font-weight:700; margin-top:2px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(fileName)}</div></div><div style="display:flex; gap:14px; align-items:center; color:#475569; flex-shrink:0;"><span id="excel-action-print" class="material-symbols-outlined tap-target" title="Print Sheet" style="font-size:22px; cursor:pointer;">print</span><span id="excel-action-download" class="material-symbols-outlined tap-target" title="Download Excel" style="font-size:22px; cursor:pointer;">download</span><span id="excel-action-share" class="material-symbols-outlined tap-target" title="Share Excel" style="font-size:22px; cursor:pointer;">share</span><span id="excel-action-close" class="material-symbols-outlined tap-target" title="Close" style="font-size:26px; color:#ba1a1a; cursor:pointer;">close</span></div></div><div id="excel-sheet-tabs" style="background:#f8fafc; padding:8px 12px; display:flex; gap:8px; overflow-x:auto; border-bottom:1px solid #e2e8f0; flex-shrink:0;"></div><div id="excel-preview-content" style="flex:1; overflow:auto; padding:12px; -webkit-overflow-scrolling:touch;"></div>`;
            document.body.appendChild(viewer);
            const tabsEl = viewer.querySelector('#excel-sheet-tabs');
            const contentEl = viewer.querySelector('#excel-preview-content');
            let activeSheet = wb.SheetNames[0] || '';
            const buildSheetHTML = (sheetName) => {
                const ws = wb.Sheets[sheetName];
                const rows = ws ? XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) : [];
                if (!rows.length) return '<div style="padding:24px; text-align:center; color:#64748b; background:#ffffff; border-radius:8px;">No rows in this sheet.</div>';
                const maxCols = rows.reduce((m, r) => Math.max(m, Array.isArray(r) ? r.length : 0), 1);
                let html = '<div style="background:#ffffff; border-radius:8px; box-shadow:0 2px 8px rgba(0,0,0,0.08); overflow:hidden; display:inline-block; min-width:100%;"><table style="border-collapse:collapse; width:100%; font-size:12px; font-family:system-ui,-apple-system,sans-serif; color:#0f172a;">';
                rows.forEach((row, rIdx) => {
                    const cells = Array.isArray(row) ? row : [];
                    const first = String(cells[0] == null ? '' : cells[0]).trim();
                    const isTitle = rIdx === 0 && cells.filter(c => String(c).trim() !== '').length <= 2;
                    const isTotal = /^TOTAL$/i.test(first) || first.includes('NET ITC') || first.includes('Total Available');
                    const isHeader = !isTitle && !isTotal && cells.filter(c => String(c).trim() !== '').length >= 3 && cells.every(c => isNaN(Number(c)) || String(c).trim() === '');
                    const rowBg = isTitle ? '#0f172a' : isHeader ? '#e0f2fe' : isTotal ? '#f1f5f9' : (rIdx % 2 === 1 ? '#f8fafc' : '#ffffff');
                    const rowColor = isTitle ? '#ffffff' : '#0f172a';
                    const rowWeight = (isTitle || isHeader || isTotal) ? '700' : '400';
                    html += `<tr style="background:${rowBg}; color:${rowColor}; font-weight:${rowWeight};">`;
                    for (let c = 0; c < maxCols; c++) {
                        const rawVal = cells[c] == null ? '' : cells[c];
                        const isNum = typeof rawVal === 'number' || (String(rawVal).trim() !== '' && !isNaN(Number(rawVal)) && !/^0\d+/.test(String(rawVal).trim()) && String(rawVal).trim().length <= 12);
                        html += `<td style="border:1px solid #e2e8f0; padding:7px 10px; white-space:nowrap; text-align:${isNum ? 'right' : 'left'};">${esc(rawVal)}</td>`;
                    }
                    html += '</tr>';
                });
                html += '</table></div>';
                return html;
            };
            const renderSheet = (sheetName) => {
                activeSheet = sheetName;
                tabsEl.innerHTML = wb.SheetNames.map(name => {
                    const active = name === activeSheet;
                    return `<button type="button" data-sheet="${esc(name)}" style="padding:6px 12px; border-radius:999px; border:1px solid ${active ? '#0061a4' : '#cbd5e1'}; background:${active ? '#0061a4' : '#ffffff'}; color:${active ? '#ffffff' : '#334155'}; font-size:12px; font-weight:700; white-space:nowrap; cursor:pointer; flex-shrink:0;">${esc(name)}</button>`;
                }).join('');
                tabsEl.querySelectorAll('button').forEach(btn => {
                    btn.onclick = () => renderSheet(btn.getAttribute('data-sheet'));
                });
                contentEl.innerHTML = buildSheetHTML(activeSheet);
            };
            renderSheet(activeSheet);
            viewer.querySelector('#excel-action-close').onclick = () => viewer.remove();
            viewer.querySelector('#excel-action-download').onclick = () => triggerDownload();
            viewer.querySelector('#excel-action-share').onclick = async () => {
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({ title: `SOLLO ${returnType.toUpperCase()} Excel`, text: `${returnType.toUpperCase()} Portal Filing Excel for ${periodLabel}.`, files: [file] });
                    } catch (e) {
                        if (e && e.name !== 'AbortError') triggerDownload();
                    }
                } else {
                    triggerDownload();
                }
            };
            viewer.querySelector('#excel-action-print').onclick = () => {
                const iframe = document.createElement('iframe');
                iframe.style.cssText = 'position:fixed; right:0; bottom:0; width:0; height:0; border:0;';
                document.body.appendChild(iframe);
                const doc = iframe.contentWindow.document;
                doc.open();
                doc.write(`<!DOCTYPE html><html><head><title>${esc(fileName)} - ${esc(activeSheet)}</title><style>body{font-family:system-ui,-apple-system,sans-serif;margin:16px;color:#0f172a;}h3{margin:0 0 10px 0;font-size:15px;}table{border-collapse:collapse;width:100%;font-size:11px;}td{border:1px solid #cbd5e1;padding:5px 7px;}</style></head><body><h3>${esc(fileName)} (${esc(activeSheet)})</h3>${buildSheetHTML(activeSheet)}</body></html>`);
                doc.close();
                const cleanupIframe = () => { if (iframe.parentNode) document.body.removeChild(iframe); };
                iframe.contentWindow.onafterprint = cleanupIframe;
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
                setTimeout(cleanupIframe, 15000);
            };
        } catch (e) {
            console.error(e);
            window.Utils.showToast("Excel Export failed.");
        }
    },


    // --- LEGACY BRIDGES (Prevents your existing HTML buttons from breaking!) ---


    // ==========================================
    // STRICT ERP LOGIC: NATIVE WEB SHARE API ENGINE
    // ==========================================
    sharePDF: async (elementId, filename, shareText = "Here is your document.", forceDownload = false) => {
        try {
            if (typeof html2pdf === 'undefined' || typeof html2canvas === 'undefined') {
                window.Utils.showToast("⏳ Downloading Share Engine... Just a moment.");
                
                const loadScript = (id, src) => new Promise((resolve, reject) => {
                    if (document.getElementById(id)) return resolve();
                    const script = document.createElement('script');
                    script.id = id;
                    script.src = src;
                    script.onload = resolve;
                    script.onerror = () => reject(new Error(`Failed to load ${src}`));
                    document.head.appendChild(script);
                });

                try {
                    await Promise.all([
                        loadScript('script-h2c', 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),
                        loadScript('script-h2p', 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js')
                    ]);
                    // Re-run the function safely now that scripts are definitively loaded
                    return window.Utils.sharePDF(elementId, filename, shareText, forceDownload);
                } catch (error) {
                    console.error(error);
                    if (window.Utils && window.Utils.showToast) window.Utils.showToast("❌ Failed to load Share Engine. Check internet connection.");
                    return;
                }
            }

            const el = document.getElementById(elementId);
            if (!el) return;
            
            // Yield the main thread so the UI registers the tap before freezing to generate the PDF!
            await new Promise(res => setTimeout(res, 50));

            // ENTERPRISE FIX: Measure true desktop height BEFORE running the engine to kill blank space!
            const origW = el.style.width;
            const origMinW = el.style.minWidth;
            const origMaxW = el.style.maxWidth;
            const origPos = el.style.position;
            
            // 🚨 SOLLO FIX: Force EXACT A4 Dimensions for Native Background Sharing!
            el.style.setProperty('width', '800px', 'important');
            el.style.setProperty('min-width', '800px', 'important');
            el.style.setProperty('max-width', '800px', 'important');
            el.style.setProperty('min-height', '1131px', 'important'); // Forces A4 ratio!
            el.style.position = 'absolute';
            
            const exactHeight = el.scrollHeight;
            
            // Cleanup
            el.style.width = origW;
            el.style.minWidth = origMinW;
            el.style.maxWidth = origMaxW;
            el.style.minHeight = ''; 
            el.style.position = origPos;

            const opt = {
                margin: 0, 
                filename: filename,
                enableLinks: true, 
                // 🚨 FIX: Added 'tr' so it never mathematically slices a table row in half across two pages!
                pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.avoid-break'] }, 
                html2canvas: { 
                    scale: 2.0, /* 🚀 ENTERPRISE FIX: Upgraded to Scale 2.0 for perfectly crisp A4 printing */
                    backgroundColor: '#ffffff',
                    useCORS: true, 
                    logging: false, 
                    windowWidth: 800, 
                    windowHeight: exactHeight,
                    height: exactHeight,
                    scrollY: 0, 
                    scrollX: 0,
                    letterRendering: true,
                    onclone: (clonedDoc) => {
                        const target = clonedDoc.getElementById(elementId);
                        if (target) {
                            target.style.width = '800px'; 
                            target.style.minWidth = '800px'; 
                            target.style.maxWidth = '800px';
                            target.style.position = 'relative';
                            target.style.margin = '0 auto';
                            target.style.transform = 'none'; 
                            target.style.height = 'max-content';
                            target.style.minHeight = '0px';
                            clonedDoc.body.style.width = '800px';
                            clonedDoc.body.style.overflow = 'visible';
                            clonedDoc.body.style.height = 'max-content';
                            clonedDoc.body.style.minHeight = '0px';
                            // 🚨 CRITICAL FIX: Kill the Mobile Viewport Stretching!
                            clonedDoc.documentElement.style.height = 'max-content';
                            clonedDoc.documentElement.style.minHeight = '0px';
                        }
                    }
                },
                image: { type: 'jpeg', quality: 0.90 }, // 🚨 RAM FIX: 0.90 saves ~60% memory vs 1.0!
                // 🚀 SOLLO ERP FIX: SINGLE-PAGE SEAMLESS INVOICE ENGINE
                jsPDF: { unit: 'px', format: [800, exactHeight + 10], orientation: 'portrait', compress: true }
            };

            let pdfBlob;
            try {
                // Generates the PDF Blob in memory
                pdfBlob = await window.html2pdf().set(opt).from(el).outputPdf('blob');
            } catch (genErr) {
                console.error("PDF Engine RAM Exhaustion Error:", genErr);
                if (document.getElementById('pdf-share-blocker')) document.getElementById('pdf-share-blocker').remove();
                // 🚨 ENTERPRISE FIX: Ultimate Fallback to Native Browser Print if RAM is completely exhausted!
                window.Utils.showToast("The document is too large to share directly on this device. Falling back to Native Print.");
                
                const style = document.createElement('style');
                style.innerHTML = `@media print { body * { visibility: hidden !important; } #${elementId}, #${elementId} * { visibility: visible !important; } #${elementId} { position: absolute; left: 0; top: 0; width: 100%; margin:0; padding:0; } }`;
                document.head.appendChild(style);
                
                window.print();
                setTimeout(() => document.head.removeChild(style), 2000);
                return;
            }

            const file = new File([pdfBlob], filename, { type: 'application/pdf' });

            // Remove the visual blocker since processing is done!
            if (document.getElementById('pdf-share-blocker')) document.getElementById('pdf-share-blocker').remove();

            // 🚨 SOLLO FIX: If user tapped download, skip sharing and just download!
            if (forceDownload) {
                window.html2pdf().set(opt).from(el).save();
                return;
            }

            // 🚨 SOLLO FIX: Safely wrap Native Share so cancelling it doesn't trigger the Print Fallback!
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                const cleanTitle = filename.replace('.pdf', '').replace(/_/g, ' ');
                try {
                    await navigator.share({
                        title: cleanTitle,
                        text: shareText,
                        files: [file]
                    });
                } catch (shareErr) {
                    console.log("Share dialog closed by user.");
                    // DO NOTHING! Silently abort so the print dialog doesn't pop up.
                }
            } else {
                window.Utils.showToast("⚠️ Native Share is only supported on mobile apps or secure HTTPS servers. Downloading instead...");
                window.html2pdf().set(opt).from(el).save(); // Fallback to safe download
            }
        } catch (err) {
            if (document.getElementById('pdf-share-blocker')) document.getElementById('pdf-share-blocker').remove();
            console.error("Critical PDF System Error:", err);
        }
    },

    // ==========================================
    // ENTERPRISE UPGRADE: EXPENSE VOUCHER PDF
    // ==========================================
    generateExpenseVoucherPDF: async (expenseId) => {
        if (typeof pdfMake === 'undefined' && typeof window.ensurePdfLibs === 'function') {
            window.Utils.showToast("⏳ Loading Vector Engine...");
            await window.ensurePdfLibs();
        }
        if (typeof pdfMake === 'undefined') {
            window.Utils.showToast("❌ PDF Engine unavailable. Check internet connection.");
            return;
        }

        const dbExpense = await window.getRecordById('expenses', expenseId);
        if (!dbExpense) return window.Utils.showToast("Error: Expense record not found!");
        const expense = { ...dbExpense };
        const expScreen = document.getElementById('activity-expense-form');
        const expForm = document.getElementById('form-expense');
        if (expScreen && expScreen.classList.contains('open') && expForm && (!window.app || !window.app.state || !window.app.state.currentMasterId || String(window.app.state.currentMasterId) === String(expenseId))) {
            const liveLinkEl = document.getElementById('expense-linked-invoice');
            if (liveLinkEl) expense.linkedInvoice = String(liveLinkEl.value || '').trim();
            const liveNo = document.getElementById('expense-no');
            if (liveNo && liveNo.value.trim()) expense.expenseNo = liveNo.value.trim();
            const liveDate = document.getElementById('expense-date');
            if (liveDate && liveDate.value.trim()) expense.date = liveDate.value.trim();
            const liveCat = document.getElementById('expense-category-select');
            if (liveCat && liveCat.value.trim()) expense.category = liveCat.value.trim();
            const liveAmt = document.getElementById('exp-amount');
            if (liveAmt && liveAmt.value.trim() !== '') {
                const parsedAmt = parseFloat(liveAmt.value);
                if (!isNaN(parsedAmt) && parsedAmt > 0) expense.amount = parsedAmt;
            }
            const liveAcc = document.getElementById('expense-account-id');
            if (liveAcc && liveAcc.value) expense.accountId = liveAcc.value;
            const liveNotes = expForm.querySelector('input[name="notes"]');
            if (liveNotes) expense.notes = liveNotes.value.trim();
        }

        window.Utils.showToast("⚡ Generating High-Speed Vector PDF...");

        const activeFirmId = expense.firmId || (window.app && window.app.state ? window.app.state.firmId : 'firm1');
        const biz = await window.getRecordById('businessProfile', activeFirmId) || {};
        const accounts = await window.getAllRecords('accounts');
        const payAccount = accounts.find(a => String(a.id) === String(expense.accountId)) || { name: 'Cash Drawer' };
        
        const safeDate = window.Utils.formatDateDisplay(expense.date);
        const bizLocationStr = [biz.city, biz.state].filter(Boolean).join(', ') + (biz.pincode ? ' - ' + biz.pincode : '');

        const itemsToProcess = (expense.items && expense.items.length > 0) 
            ? expense.items 
            : [{ name: expense.category || 'General Expense', qty: 1, rate: expense.amount, uom: 'Units' }];

        const itemsBody = [
            [
                {text: '#', style: 'th', alignment: 'center'},
                {text: 'Description of Expense', style: 'th'},
                {text: 'Qty', style: 'th', alignment: 'center'},
                {text: 'Rate (₹)', style: 'th', alignment: 'right'},
                {text: 'Total (₹)', style: 'th', alignment: 'right'}
            ]
        ];

        const fmtIn = (n) => (parseFloat(n) || 0).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
        let totalAmt = 0;
        itemsToProcess.forEach((item, index) => {
            const qty = parseFloat(item.qty) || 1;
            const rate = parseFloat(item.rate) || 0;
            const total = qty * rate;
            totalAmt += total;
            itemsBody.push([
                {text: String(index + 1), style: 'td', alignment: 'center'},
                {text: String(item.name || 'Expense Item'), style: 'td', bold: true},
                {text: String(`${qty} ${item.uom || ''}`).trim(), style: 'td', alignment: 'center'},
                {text: fmtIn(rate), style: 'td', alignment: 'right'},
                {text: fmtIn(total), style: 'td', alignment: 'right', bold: true}
            ]);
        });
        const finalTotalAmt = totalAmt > 0 ? totalAmt : (parseFloat(expense.amount) || 0);
        const amountInWords = window.Utils.numberToWords(finalTotalAmt);
        const safeExpenseNo = String(expense.expenseNo || 'EXP-AUTO');
        const safePartyName = String(expense.partyName || expense.vendorName || expense.category || 'General');
        const safePayMode = String(payAccount.name + (expense.refNo ? ` (${expense.refNo})` : ''));
        const inkDark = '#111827';
        const inkBody = '#1f2937';
        const inkMuted = '#4b5563';
        const borderDark = '#111827';
        const borderInner = '#9ca3af';
        let linkedDocsStr = '';
        const linkedDocsBody = [];
        const rawLinkedRef = expense.linkedInvoice || expense.invoiceRef || expense.linkedDocs || '';
        const linkList = Array.isArray(rawLinkedRef)
            ? rawLinkedRef.map(x => String(x || '').trim()).filter(Boolean)
            : String(rawLinkedRef).split(',').map(x => x.trim()).filter(Boolean);
        if (linkList.length > 0) {
            let allSales = (await window.getAllRecords('sales', 'firmId', activeFirmId).catch(() => [])) || [];
            let allPurch = (await window.getAllRecords('purchases', 'firmId', activeFirmId).catch(() => [])) || [];
            if (window.UI && window.UI.state && window.UI.state.rawData) {
                if (!allSales.length && window.UI.state.rawData.sales) allSales = window.UI.state.rawData.sales;
                if (!allPurch.length && window.UI.state.rawData.purchases) allPurch = window.UI.state.rawData.purchases;
            }
            const links = [...new Set(linkList)];
            linkedDocsBody.push([
                { text: '#', style: 'th', alignment: 'center' },
                { text: 'Linked Document No.', style: 'th' },
                { text: 'Type', style: 'th', alignment: 'center' },
                { text: 'Date', style: 'th', alignment: 'center' },
                { text: 'Bill Total (₹)', style: 'th', alignment: 'right' }
            ]);
            const labels = [];
            links.forEach((link, idx) => {
                const sDoc = allSales.find(s => String(s.id || '').trim() === link || String(s.invoiceNo || '').trim() === link || String(s.orderNo || '').trim() === link)
                    || (link.length >= 4 ? allSales.find(s => s.id && String(s.id).endsWith(link)) : null);
                if (sDoc) {
                    const b = String(sDoc.invoiceNo || '').trim();
                    const o = String(sDoc.orderNo || '').trim();
                    const lbl = (b && o && b !== o) ? `${b} | Ord: ${o}` : (b || o || String(sDoc.id).slice(-4).toUpperCase());
                    labels.push(lbl);
                    const sType = sDoc.invoiceType === 'Non-GST' ? 'Bill of Supply' : 'Sales Invoice';
                    linkedDocsBody.push([
                        { text: String(idx + 1), style: 'td', alignment: 'center' },
                        { text: lbl, style: 'td', bold: true },
                        { text: sType, style: 'td', alignment: 'center' },
                        { text: window.Utils.formatDateDisplay(sDoc.date), style: 'td', alignment: 'center' },
                        { text: fmtIn(sDoc.grandTotal), style: 'td', alignment: 'right', bold: true }
                    ]);
                    return;
                }
                const pDoc = allPurch.find(p => String(p.id || '').trim() === link || String(p.poNo || '').trim() === link || String(p.invoiceNo || '').trim() === link || String(p.orderNo || '').trim() === link)
                    || (link.length >= 4 ? allPurch.find(p => p.id && String(p.id).endsWith(link)) : null);
                if (pDoc) {
                    const b = (pDoc.invoiceNo || pDoc.poNo || '').trim();
                    const o = (pDoc.orderNo || '').trim();
                    const lbl = (b && o && b !== o) ? `${b} | PO: ${o}` : (b || o || String(pDoc.id).slice(-4).toUpperCase());
                    labels.push(lbl);
                    const pType = pDoc.invoiceType === 'Non-GST' ? 'Purchase Bill (Non-GST)' : 'Purchase Invoice';
                    linkedDocsBody.push([
                        { text: String(idx + 1), style: 'td', alignment: 'center' },
                        { text: lbl, style: 'td', bold: true },
                        { text: pType, style: 'td', alignment: 'center' },
                        { text: window.Utils.formatDateDisplay(pDoc.date), style: 'td', alignment: 'center' },
                        { text: fmtIn(pDoc.grandTotal), style: 'td', alignment: 'right', bold: true }
                    ]);
                    return;
                }
                const fallbackLbl = link.startsWith('sollo-') ? link.slice(-4).toUpperCase() : link;
                labels.push(fallbackLbl);
                linkedDocsBody.push([
                    { text: String(idx + 1), style: 'td', alignment: 'center' },
                    { text: fallbackLbl, style: 'td', bold: true },
                    { text: 'Linked Ref', style: 'td', alignment: 'center' },
                    { text: '-', style: 'td', alignment: 'center' },
                    { text: '-', style: 'td', alignment: 'right' }
                ]);
            });
            linkedDocsStr = [...new Set(labels)].join(', ');
        }
        const metaRows = [
            [{ text: 'Voucher No.', style: 'metaLbl' }, { text: safeExpenseNo, style: 'metaVal' }],
            [{ text: 'Date', style: 'metaLbl' }, { text: String(safeDate), style: 'metaVal' }],
            [{ text: 'Paid From', style: 'metaLbl' }, { text: String(payAccount.name || 'Cash Drawer'), style: 'metaVal' }]
        ];
        if (expense.refNo) {
            metaRows.push([{ text: 'Reference No.', style: 'metaLbl' }, { text: String(expense.refNo), style: 'metaVal' }]);
        }
        if (linkedDocsStr) {
            metaRows.push([{ text: 'Linked Doc', style: 'metaLbl' }, { text: linkedDocsStr, style: 'metaVal' }]);
        }
        const itemCount = itemsBody.length > 1 ? itemsBody.length - 1 : 0;
        const linkedCount = linkedDocsBody.length > 1 ? linkedDocsBody.length - 1 : 0;
        const notesExtraH = expense.notes ? Math.ceil(String(expense.notes).length / 60) * 12 + 18 : 0;
        const headerExtraH = (biz.address ? 12 : 0) + (bizLocationStr ? 12 : 0) + ((biz.phone || biz.email) ? 12 : 0) + (biz.gst ? 14 : 0);
        const metaExtraH = Math.max(0, metaRows.length - 3) * 16;
        const approxUsedH = 445 + headerExtraH + metaExtraH + (itemCount * 22) + (linkedCount > 0 ? 48 + (linkedCount * 22) : 0) + notesExtraH;
        const fillerHeight = Math.max(0, Math.min(240, 735 - approxUsedH));
        const expTableBody = [...itemsBody, ...(fillerHeight > 12 ? [[{ text: ' ', margin: [0, fillerHeight, 0, 0] }, { text: '' }, { text: '' }, { text: '' }, { text: '' }]] : [])];
        const docDefinition = {
            pageSize: 'A4',
            pageMargins: [22, 20, 22, 28],
            footer: function (currentPage, pageCount) {
                return {
                    columns: [
                        { text: 'This is a Computer Generated Document', fontSize: 7.5, color: inkMuted },
                        { text: `Page ${currentPage} of ${pageCount}`, alignment: 'right', fontSize: 7.5, color: inkMuted }
                    ],
                    margin: [22, 4, 22, 0]
                };
            },
            defaultStyle: { font: 'Roboto', fontSize: 8.8, color: inkDark },
            styles: {
                h1: { fontSize: 15, bold: true, color: inkDark, characterSpacing: 0.6 },
                sub: { fontSize: 8.2, color: inkBody, lineHeight: 1.3 },
                subBold: { fontSize: 8.2, bold: true, color: inkDark },
                lbl: { fontSize: 7.5, bold: true, color: inkMuted, characterSpacing: 0.6 },
                th: { fillColor: '#f3f4f6', bold: true, fontSize: 8, color: inkDark, margin: [4, 4] },
                td: { fontSize: 8.3, color: inkDark, margin: [4, 4] },
                metaLbl: { fontSize: 8.2, color: inkMuted, margin: [4, 2.5] },
                metaVal: { fontSize: 8.4, color: inkDark, bold: true, alignment: 'right', margin: [4, 2.5] }
            },
            content: [
                {
                    table: {
                        widths: ['*'],
                        body: [
                            // ROW 1: Compact Full-Width Corporate Letterhead
                            [{
                                margin: [8, 8, 8, 8],
                                columns: [
                                    {
                                        width: '66%',
                                        columns: [
                                            ...(biz.logo && biz.logo.startsWith('data:image') ? [{ image: biz.logo, fit: [52, 52], width: 60, margin: [0, 2, 8, 0] }] : []),
                                            {
                                                width: '*',
                                                stack: [
                                                    { text: String(biz.name || 'Company Name').toUpperCase(), style: 'h1', margin: [0, 0, 0, 2] },
                                                    biz.address ? { text: String(biz.address), style: 'sub' } : null,
                                                    bizLocationStr ? { text: String(bizLocationStr), style: 'sub' } : null,
                                                    (biz.phone || biz.email) ? { text: [biz.phone ? 'Ph: ' + biz.phone : '', biz.email ? 'Email: ' + biz.email : ''].filter(Boolean).join('  |  '), style: 'sub', margin: [0, 1, 0, 0] } : null,
                                                    biz.gst ? { text: 'GSTIN / UIN: ' + String(biz.gst), style: 'subBold', margin: [0, 2, 0, 0] } : null
                                                ].filter(Boolean)
                                            }
                                        ]
                                    },
                                    {
                                        width: '34%',
                                        stack: [
                                            { text: 'EXPENSE VOUCHER', fontSize: 13.5, bold: true, characterSpacing: 1.2, alignment: 'right', color: inkDark, margin: [0, 6, 0, 3] },
                                            { text: 'INTERNAL EXPENSE RECORD', alignment: 'right', fontSize: 7.2, bold: true, color: inkMuted, characterSpacing: 0.8, margin: [0, 0, 0, 6] },
                                            { text: 'Voucher No: ' + safeExpenseNo, alignment: 'right', fontSize: 8.5, bold: true, color: inkDark }
                                        ]
                                    }
                                ]
                            }],
                            // ROW 2: Paid To / Category (Left) & Voucher Meta Grid (Right)
                            [{
                                margin: [-4, -2, -4, -2],
                                table: {
                                    widths: ['52%', '48%'],
                                    body: [[
                                        {
                                            margin: [8, 6, 8, 6],
                                            stack: [
                                                { text: 'PAID TO / EXPENSE HEAD', style: 'lbl', margin: [0, 0, 0, 3] },
                                                { text: safePartyName, bold: true, fontSize: 10.5, color: inkDark, margin: [0, 0, 0, 2] },
                                                (expense.category && expense.category !== safePartyName) ? { text: 'Category: ' + String(expense.category), style: 'sub' } : null,
                                                expense.mode ? { text: 'Payment Mode: ' + String(expense.mode), style: 'sub', margin: [0, 2, 0, 0] } : null
                                            ].filter(Boolean)
                                        },
                                        {
                                            margin: [2, 2, 2, 2],
                                            table: {
                                                widths: ['36%', '64%'],
                                                body: metaRows
                                            },
                                            layout: {
                                                hLineWidth: (i, node) => (i === 0 || i === node.table.body.length) ? 0 : 0.4,
                                                vLineWidth: () => 0,
                                                hLineColor: () => '#e5e7eb'
                                            }
                                        }
                                    ]]
                                },
                                layout: {
                                    hLineWidth: () => 0,
                                    vLineWidth: (i) => i === 1 ? 0.6 : 0,
                                    vLineColor: () => borderDark
                                }
                            }],
                            // ROW 3: Sum in Words & Total Paid Box
                            [{
                                margin: [-4, -2, -4, -2],
                                table: {
                                    widths: ['68%', '32%'],
                                    body: [[
                                        {
                                            margin: [8, 7, 8, 7],
                                            stack: [
                                                { text: 'THE SUM OF RUPEES (IN WORDS)', style: 'lbl', margin: [0, 0, 0, 2] },
                                                { text: String(amountInWords), fontSize: 9.2, bold: true, italics: true, color: inkDark }
                                            ]
                                        },
                                        {
                                            fillColor: '#f3f4f6',
                                            margin: [8, 7, 8, 7],
                                            stack: [
                                                { text: 'TOTAL PAID', style: 'lbl', alignment: 'right', margin: [0, 0, 0, 2] },
                                                { text: '₹ ' + fmtIn(finalTotalAmt), fontSize: 13.5, bold: true, color: inkDark, alignment: 'right' }
                                            ]
                                        }
                                    ]]
                                },
                                layout: {
                                    hLineWidth: () => 0,
                                    vLineWidth: (i) => i === 1 ? 0.6 : 0,
                                    vLineColor: () => borderDark
                                }
                            }],

                            // ROW 4: Expense Particulars Table (Auto-Balanced Full-Height A4)
                            [{
                                margin: [4, 6, 4, 6],
                                stack: [
                                    { text: 'EXPENSE PARTICULARS', style: 'lbl', margin: [2, 0, 0, 4] },
                                    {
                                        table: { headerRows: 1, dontBreakRows: true, widths: [22, '*', 52, 68, 74], body: expTableBody },
                                        layout: {
                                            hLineWidth: (i, node) => (fillerHeight > 12 && i === node.table.body.length - 1) ? 0 : 0.5,
                                            vLineWidth: () => 0.5,
                                            hLineColor: () => borderInner,
                                            vLineColor: () => borderInner
                                        }
                                    }
                                ]
                            }],
                            // ROW 5: Linked Documents Table (when present)
                            ...(linkedDocsBody.length > 1 ? [[{
                                margin: [4, 6, 4, 6],
                                stack: [
                                    { text: 'LINKED DOCUMENTS', style: 'lbl', margin: [2, 0, 0, 4] },
                                    {
                                        table: { headerRows: 1, dontBreakRows: true, widths: [22, '*', 95, 58, 72], body: linkedDocsBody },
                                        layout: {
                                            hLineWidth: () => 0.5,
                                            vLineWidth: () => 0.5,
                                            hLineColor: () => borderInner,
                                            vLineColor: () => borderInner
                                        }
                                    }
                                ]
                            }]] : []),

                            // ROW 6: Remarks & Formal Declaration
                            [{
                                margin: [8, 7, 8, 7],
                                stack: [
                                    ...(expense.notes ? [
                                        { text: 'NARRATION / REMARKS', style: 'lbl', margin: [0, 0, 0, 2] },
                                        { text: String(expense.notes), style: 'sub', margin: [0, 0, 0, 8] }
                                    ] : []),
                                    { text: 'DECLARATION', style: 'lbl', margin: [0, 0, 0, 2] },
                                    { text: 'Certified that the above expenditure has been incurred wholly and exclusively for business purposes and paid as recorded.', style: 'sub' }
                                ]
                            }],
                            // ROW 7: Full-Width Bordered Signature Footer
                            [{
                                unbreakable: true,
                                margin: [-4, -2, -4, -2],
                                table: {
                                    widths: ['50%', '50%'],
                                    body: [[
                                        {
                                            margin: [8, 8, 8, 8],
                                            stack: [
                                                { text: "RECEIVER'S ACKNOWLEDGEMENT", style: 'lbl', alignment: 'center', margin: [0, 0, 0, 34] },
                                                { canvas: [{ type: 'line', x1: 30, y1: 0, x2: 215, y2: 0, lineWidth: 0.6, lineColor: borderDark }], margin: [0, 0, 0, 4] },
                                                { text: "Receiver's Signature", style: 'subBold', alignment: 'center' },
                                                { text: '(Sign to confirm payment received)', fontSize: 7.5, color: inkMuted, alignment: 'center' }
                                            ]
                                        },
                                        {
                                            margin: [8, 8, 8, 8],
                                            stack: [
                                                { text: 'For ' + String(biz.name || 'Company Name').toUpperCase(), style: 'subBold', alignment: 'center', margin: [0, 0, 0, 4] },
                                                (biz.signature && String(biz.signature).startsWith('data:image')) ? { image: biz.signature, fit: [120, 38], alignment: 'center', margin: [0, 2, 0, 4] } : { text: ' ', margin: [0, 26, 0, 0] },
                                                { canvas: [{ type: 'line', x1: 30, y1: 0, x2: 215, y2: 0, lineWidth: 0.6, lineColor: borderDark }], margin: [0, 0, 0, 4] },
                                                { text: 'Authorised Signatory', style: 'subBold', alignment: 'center' }
                                            ]
                                        }
                                    ]]
                                },
                                layout: {
                                    hLineWidth: () => 0,
                                    vLineWidth: (i) => i === 1 ? 0.6 : 0,
                                    vLineColor: () => borderDark
                                }
                            }]
                        ]
                    },
                    layout: {
                        hLineWidth: () => 0.7,
                        vLineWidth: () => 0.7,
                        hLineColor: () => borderDark,
                        vLineColor: () => borderDark
                    }
                }
            ]
        };

        // --- PREVIEW UI RENDERING ---
        if (window.currentActivePDF) {
            window.currentActivePDF.destroy();
            window.currentActivePDF = null;
        }
        document.querySelectorAll('#in-app-pdf-viewer').forEach(el => el.remove());
        const viewer = document.createElement('div');
        viewer.id = 'in-app-pdf-viewer';
        viewer.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background-color:#e8eaed; z-index:999999; display:flex; flex-direction:column;';
        viewer.innerHTML = `
            <div style="background:#ffffff; color:#0f172a; padding:16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; flex-shrink:0; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                <div>
                    <div style="font-weight:bold; font-size:18px;">Document Preview</div>
                    <div style="font-size:12px; color:#16a34a; font-weight:700; margin-top:2px;" id="pdf-status-text">Rendering Preview...</div>
                </div>
                <div id="pdf-header-actions" style="display: flex; gap: 20px; align-items: center; color:#475569;">
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-print">print</span>
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-download">download</span>
                    <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-share">share</span>
                    <span id="btn-close-pdf-loaded" class="material-symbols-outlined tap-target" style="font-size:28px; color:#ba1a1a; cursor:pointer;">close</span>
                </div>
            </div>
            <div id="pdf-preview-content" style="flex:1; overflow:auto; padding:16px; display:flex; justify-content:center; align-items:flex-start; touch-action: pan-x pan-y pinch-zoom;">
                <div style="text-align:center; margin-top:50px;">
                    <span class="material-symbols-outlined" style="font-size:32px; color:#0061a4; animation: sollo-spin 1s linear infinite;">autorenew</span>
                    <div style="margin-top:8px; font-weight:600; color:#475569;">Loading Preview...</div>
                </div>
                <style>@keyframes sollo-spin { 100% { transform: rotate(360deg); } }</style>
            </div>
        `;
        document.body.appendChild(viewer);

        document.getElementById('btn-close-pdf-loaded').onclick = () => {
            // 🚨 OPTIMIZATION: Flush the PDF from RAM before closing the viewer
            if (window.currentActivePDF) {
                window.currentActivePDF.destroy();
                window.currentActivePDF = null;
            }
            viewer.remove();
        };

        const safeFilename = `Voucher_${safeExpenseNo.replace(/[^a-zA-Z0-9_.-]/g, '-')}.pdf`;
        const shareText = `Dear ${safePartyName},\n\nPlease find attached the Payment Voucher (${safeExpenseNo}) dated ${safeDate} for the amount of ₹${finalTotalAmt.toFixed(2)}.\n\nThank you!`;

        let pdfDocGenerator;
        try {
            pdfDocGenerator = pdfMake.createPdf(docDefinition);
        } catch (e) {
            console.error("pdfMake crashed during createPdf:", e);
            window.Utils.showToast("❌ Error generating PDF structure.");
            viewer.remove();
            return;
        }
        try {
        pdfDocGenerator.getBlob(async (blob) => {
            document.getElementById('pdf-status-text').innerText = "Generating Preview..."; 
            document.getElementById('pdf-status-text').style.color = '#0061a4';

            const file = new File([blob], safeFilename, { type: 'application/pdf' });

            const btnDown = document.getElementById('preview-action-download');
            const btnShare = document.getElementById('preview-action-share');
            const btnPrint = document.getElementById('preview-action-print');

            btnDown.onclick = () => {
                pdfDocGenerator.download(safeFilename);
                if (window.Utils) window.Utils.showToast("✅ Download Started!");
            };

            btnShare.onclick = async () => {
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({
                            title: safeFilename,
                            text: shareText,
                            files: [file]
                        });
                    } catch (err) { console.log("Share cancelled."); }
                } else {
                    window.Utils.showToast("⚠️ Native Share blocked by phone. Downloading instead...");
                    pdfDocGenerator.download(safeFilename);
                }
            };
            
            btnPrint.onclick = () => {
                // 🚨 FIX: Opens the actual PDF in a native viewer so the printer doesn't capture the app background!
                const blobUrl = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = blobUrl;
                a.target = "_blank";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
            };

            // PDF.js Preview Rendering
            try {
                if (typeof window.pdfjsLib === 'undefined') {
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
                        script.onload = () => {
                            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";
                            resolve();
                        };
                        script.onerror = reject;
                        document.head.appendChild(script);
                    });
                }

                const arrayBuffer = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsArrayBuffer(blob);
                });

                window.currentActivePDF = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
const pdf = window.currentActivePDF;
                const previewContent = document.getElementById('pdf-preview-content');
                previewContent.innerHTML = ''; 
                previewContent.style.flexDirection = 'column'; 
                previewContent.style.alignItems = 'center';
                previewContent.style.justifyContent = 'flex-start'; // 🚨 NEW: Fixes the missing first page scroll bug

                for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) { // Keeps all pages loading for these reports
                    if (!document.getElementById('in-app-pdf-viewer')) break; const page = await pdf.getPage(pageNum);
                    const viewport = page.getViewport({ scale: 1.5 });
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
                    canvas.height = viewport.height;
                    canvas.width = viewport.width;
                    
                    canvas.style.maxWidth = '100%';
                    canvas.style.height = 'auto';
                    canvas.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
                    canvas.style.borderRadius = '4px';
                    canvas.style.marginBottom = '16px'; 
                    canvas.style.flexShrink = '0';

                    await page.render({ canvasContext: context, viewport: viewport }).promise;
                    previewContent.appendChild(canvas);
                }

                document.getElementById('pdf-status-text').innerText = "Share PDF or Download";
                document.getElementById('pdf-status-text').style.color = '#64748b';
                
                btnDown.style.display = 'inline-block';
                btnShare.style.display = 'inline-block';
                btnPrint.style.display = 'inline-block';

            } catch (err) {
                console.error("Preview Render Error:", err);
                document.getElementById('pdf-preview-content').innerHTML = `
                    <div style="text-align:center; margin-top:50px;">
                        <span class="material-symbols-outlined" style="font-size:40px; color:#16a34a;">picture_as_pdf</span>
                        <h3 style="color:#0f172a; margin-top:8px;">PDF Generated</h3>
                        <p style="color:#475569; font-size:14px;">Preview unavailable on this device, but the document is ready!</p>
                    </div>
                `;
                document.getElementById('pdf-status-text').innerText = "Ready";
                btnDown.style.display = 'inline-block';
                btnShare.style.display = 'inline-block';
                btnPrint.style.display = 'inline-block';
            }
        });
        } catch (blobErr) {
            console.error("pdfMake getBlob error:", blobErr);
            const st = document.getElementById('pdf-status-text');
            if (st) { st.innerText = "PDF Error"; st.style.color = '#ba1a1a'; }
            const pc = document.getElementById('pdf-preview-content');
            if (pc) pc.innerHTML = `<div style="padding:24px;color:#ba1a1a;font-size:13px;word-break:break-word;"><strong>PDF Layout Error:</strong> ${blobErr && blobErr.message ? blobErr.message : String(blobErr)}</div>`;
        }
    },
    // ==========================================
    // 5. VECTOR PRINT & TEMPLATE ENGINE
    // ==========================================
    processVectorPDF: async (docDefinition, filename, customMsg) => {
        if (typeof pdfMake === 'undefined' || typeof pdfjsLib === 'undefined') {
            window.Utils.showToast("⏳ Loading Preview Engine... Just a moment.");
            if (typeof pdfMake === 'undefined' && typeof window.ensurePdfLibs === 'function') {
                await window.ensurePdfLibs();
            }
            if (typeof pdfjsLib === 'undefined' && typeof window.ensurePdfJsLib === 'function') {
                await window.ensurePdfJsLib();
            }
            if (typeof pdfMake === 'undefined' || typeof pdfjsLib === 'undefined') {
                window.Utils.showToast("❌ Preview Engine unavailable. Check internet connection.");
                return;
            }
        }

        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';

        try {
            document.querySelectorAll('#in-app-pdf-viewer').forEach(el => el.remove());

            const viewer = document.createElement('div');
            viewer.id = 'in-app-pdf-viewer';
            viewer.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background-color:#e8eaed; z-index:999999; display:flex; flex-direction:column;';
            
            viewer.innerHTML = `
                <div style="background:#ffffff; color:#0f172a; padding:16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; flex-shrink:0; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                    <div>
                        <div style="font-weight:bold; font-size:18px;">Document Preview</div>
                        <div style="font-size:12px; color:#16a34a; font-weight:700; margin-top:2px;">Vector PDF Generated Instantly!</div>
                    </div>
                    <div id="pdf-header-actions" style="display: flex; gap: 20px; align-items: center; color:#475569;">
                        <span class="material-symbols-outlined tap-target" style="font-size:24px; color:#0f172a;" id="preview-action-print">print</span>
                        <span class="material-symbols-outlined tap-target" style="font-size:24px; color:#0f172a;" id="preview-action-download">download</span>
                        <span class="material-symbols-outlined tap-target" style="font-size:24px; color:#0061a4;" id="preview-action-share">share</span>
                        <span id="btn-close-pdf-loaded" class="material-symbols-outlined tap-target" style="font-size:28px; color:#ba1a1a; margin-left: 8px;">close</span>
                    </div>
                </div>
                <div id="pdf-preview-content" style="flex:1; overflow:auto; padding:24px; display:flex; flex-direction:column; justify-content:flex-start; align-items:center;">
                    <div class="loader-spinner" style="border-top-color: #0061a4; margin-top: 40px; width: 40px; height: 40px; border-radius: 50%; border: 4px solid rgba(0,0,0,0.1); animation: sollo-spin 1s linear infinite;"></div>
                    <p style="color: #64748b; margin-top: 16px; font-weight: bold;">Rendering high-res preview...</p>
                    <style>@keyframes sollo-spin { 100% { transform: rotate(360deg); } }</style>
                </div>
            `;
            document.body.style.overflow = 'hidden'; 
            document.body.appendChild(viewer);
            
            const polishPdfTables = (node) => {
                if (!node || typeof node !== 'object') return;
                if (Array.isArray(node)) { node.forEach(polishPdfTables); return; }
                if (node.table) {
                    if (node.table.dontBreakRows === undefined) node.table.dontBreakRows = true;
                    if (node.table.headerRows && node.table.keepWithHeaderRows === undefined) node.table.keepWithHeaderRows = 1;
                }
                if (node.columns) polishPdfTables(node.columns);
                if (node.stack) polishPdfTables(node.stack);
            };
            if (docDefinition && docDefinition.content) polishPdfTables(docDefinition.content);
            if (docDefinition && !docDefinition.footer) {
                const todayIso = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                const genDate = (window.Utils && window.Utils.formatDateDisplay) ? window.Utils.formatDateDisplay(todayIso) : todayIso;
                const lineW = docDefinition.pageOrientation === 'landscape' ? 785 : 539;
                if (Array.isArray(docDefinition.pageMargins) && docDefinition.pageMargins.length === 4 && docDefinition.pageMargins[3] < 34) {
                    docDefinition.pageMargins[3] = 34;
                } else if (!docDefinition.pageMargins) {
                    docDefinition.pageMargins = [28, 28, 28, 36];
                }
                docDefinition.footer = (currentPage, pageCount) => ({
                    margin: [28, 6, 28, 0],
                    stack: [
                        { canvas: [{ type: 'line', x1: 0, y1: 0, x2: lineW, y2: 0, lineWidth: 0.5, lineColor: '#e2e8f0' }], margin: [0, 0, 0, 5] },
                        {
                            columns: [
                                { text: `Generated ${genDate}`, fontSize: 7.5, color: '#64748b' },
                                { text: `Page ${currentPage} of ${pageCount}`, fontSize: 7.5, color: '#64748b', alignment: 'right' }
                            ]
                        }
                    ]
                });
            }
            const pdfGenerator = pdfMake.createPdf(docDefinition);
            pdfGenerator.getBlob(async (pdfBlob) => {
                const readyPdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });
                const blobUrl = URL.createObjectURL(pdfBlob);

                let activeVectorPdfDoc = null;
                try {
                    if (window.currentActivePDF) {
                        try { window.currentActivePDF.destroy(); } catch (e) {}
                        window.currentActivePDF = null;
                    }
                    const loadingTask = pdfjsLib.getDocument(blobUrl);
                    const pdfDoc = await loadingTask.promise;
                    activeVectorPdfDoc = pdfDoc;
                    window.currentActivePDF = pdfDoc;
                    const previewContainer = document.getElementById('pdf-preview-content');
                    if (previewContainer) {
                        previewContainer.innerHTML = '';
                        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
                            if (!document.getElementById('in-app-pdf-viewer')) break;
                            const page = await pdfDoc.getPage(pageNum);
                            const viewport = page.getViewport({ scale: 1.5 });
                            const canvas = document.createElement('canvas');
                            const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
                            canvas.height = viewport.height;
                            canvas.width = viewport.width;
                            canvas.style.cssText = 'max-width: 100%; height: auto; box-shadow: 0 8px 24px rgba(0,0,0,0.15); border-radius: 4px; margin-bottom: 16px; flex-shrink: 0;';
                            await page.render({ canvasContext: context, viewport: viewport }).promise;
                            previewContainer.appendChild(canvas);
                        }
                    }
                } catch (renderErr) {
                    console.warn("PDF.js preview render failed, showing fallback UI.", renderErr);
                }

                document.getElementById('preview-action-download').onclick = () => {
                    const a = document.createElement("a");
                    a.href = blobUrl; a.download = filename;
                    document.body.appendChild(a); a.click();
                    setTimeout(() => { document.body.removeChild(a); }, 2000);
                };

                document.getElementById('preview-action-print').onclick = () => {
                    pdfGenerator.print();
                };
                
                document.getElementById('preview-action-share').onclick = async () => {
                    try {
                        const cleanDocumentName = filename.replace('.pdf', '').replace(/_/g, ' ');
                        const finalMsg = customMsg ? customMsg : `Here is your document: ${cleanDocumentName}`;
                        
                        if (navigator.canShare && navigator.canShare({ files: [readyPdfFile] })) {
                            await navigator.share({ title: cleanDocumentName, text: finalMsg, files: [readyPdfFile] });
                        } else {
                            if (window.Utils) window.Utils.showToast("⚠️ Native Share blocked by phone. Downloading instead...");
                            document.getElementById('preview-action-download').click();
                        }
                    } catch (err) { console.log("Share cancelled", err); }
                };

                document.getElementById('btn-close-pdf-loaded').onclick = () => {
                    if (activeVectorPdfDoc) {
                        try { activeVectorPdfDoc.destroy(); } catch (e) {}
                        if (window.currentActivePDF === activeVectorPdfDoc) window.currentActivePDF = null;
                        activeVectorPdfDoc = null;
                    }
                    const v = document.getElementById('in-app-pdf-viewer');
                    if (v) v.remove(); 
                    document.body.style.overflow = '';
                    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
                };
            });

        } catch (err) {
            console.error("Vector Generation Failed", err);
            window.Utils.showToast("Failed to generate PDF.");
        }
    }

}; // <--- THIS CLOSES THE UTILS OBJECT

// ==========================================
// ENTERPRISE UPGRADE: PARTY-FILTERED ITEM LEDGER PDF
// ==========================================
window.executeItemLedgerReport = Utils.executeItemLedgerReport;

// ==========================================
// ENTERPRISE UPGRADE: MASTER TAB KHATA PDF ENGINE
// ==========================================
window.executeKhataReport = async (partyId, partyName, partyType) => {
    if (typeof pdfMake === 'undefined' && typeof window.ensurePdfLibs === 'function') {
        if (window.Utils) window.Utils.showToast("⏳ Loading Vector Engine...");
        await window.ensurePdfLibs();
    }
    if (typeof pdfMake === 'undefined') {
        if (window.Utils) window.Utils.showToast("❌ PDF Engine unavailable. Check internet connection.");
        return;
    }

    const party = await window.getRecordById('ledgers', partyId);
    if (!party) return window.Utils.showToast("Party not found in database.");
    const dateRange = window.Utils && window.Utils.pickPdfDateRange ? await window.Utils.pickPdfDateRange(`Statement Period — ${party.name || partyName || 'Party'}`) : { from: '', to: '' };
    if (!dateRange) return;
    if (window.Utils) window.Utils.showToast("⚡ Generating Master Statement PDF...");
    const firmId = typeof app !== 'undefined' && app.state ? app.state.firmId : 'firm1';
    const biz = await window.getRecordById('businessProfile', firmId) || {};
    const statement = await window.getKhataStatement(partyId, partyType);
    const sliced = window.Utils && window.Utils.filterTimelineByDateRange ? window.Utils.filterTimelineByDateRange(statement.timeline || [], dateRange) : { timeline: statement.timeline || [], finalBal: statement.finalBalance || 0, periodText: null };
    const timeline = sliced.timeline;
    const finalBal = sliced.finalBal;
    const pdfPeriodText = sliced.periodText;

    const itemsBody = [
        [
            { text: 'Date', style: 'th', alignment: 'center' },
            { text: 'Particulars / Voucher Type', style: 'th' },
            { text: 'Debit (Dr)', style: 'th', alignment: 'right' },
            { text: 'Credit (Cr)', style: 'th', alignment: 'right' },
            { text: 'Balance', style: 'th', alignment: 'right' }
        ]
    ];

    let totalDebit = 0;
    let totalCredit = 0;
    
    timeline.forEach((t) => {
        let debit = '';
        let credit = '';
        
        const rowAmt = Math.abs(parseFloat(t.impact !== undefined ? t.impact : t.amount) || 0).toFixed(2);
        if ((parseFloat(t.impact) || 0) > 0) debit = rowAmt;
        else if ((parseFloat(t.impact) || 0) < 0) credit = rowAmt;

        if (debit) totalDebit += parseFloat(debit);
        if (credit) totalCredit += parseFloat(credit);

        let particularsStack = [];
        let mainDesc = t.id === 'open-bal' ? 'Opening Balance' : `${t.type || t.desc} ${t.ref ? '/ ' + t.ref : ''}`;
        if (t.partyName && t.partyName !== 'Unknown') mainDesc += ` (${t.partyName})`;
        particularsStack.push({ text: mainDesc, bold: true });

        // Safely check for rawData and sales/purchases arrays
        if (t.isInvoice && window.UI && window.UI.state && window.UI.state.rawData) {
            let inv = null;
            const pTypeNorm = String(party.type || partyType || '').toLowerCase();
            if (pTypeNorm === 'customer' && window.UI.state.rawData.sales) inv = window.UI.state.rawData.sales.find(s => String(s.id) === String(t.id));
            else if (pTypeNorm === 'supplier' && window.UI.state.rawData.purchases) inv = window.UI.state.rawData.purchases.find(p => String(p.id) === String(t.id));

            if (inv) {
                const gstAmt = Math.abs(parseFloat(inv.totalGst) || 0);
                const baseAmt = Math.abs(parseFloat(inv.grandTotal) || 0) - gstAmt;
                const fmtK = (n) => (parseFloat(n) || 0).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
                if (gstAmt > 0) {
                    const hasSplit = (parseFloat(inv.cgstTotal) || 0) > 0 || (parseFloat(inv.sgstTotal) || 0) > 0 || (parseFloat(inv.igstTotal) || 0) > 0;
                    const isIgstInv = Boolean(inv.isIGST || inv.gstType === 'IGST');
                    const igstAmt = hasSplit ? Math.abs(parseFloat(inv.igstTotal) || 0) : (isIgstInv ? gstAmt : 0);
                    const cgstAmt = hasSplit ? Math.abs(parseFloat(inv.cgstTotal) || 0) : (isIgstInv ? 0 : gstAmt / 2);
                    const sgstAmt = hasSplit ? Math.abs(parseFloat(inv.sgstTotal) || 0) : (isIgstInv ? 0 : gstAmt / 2);
                    const taxStr = igstAmt > 0.005 ? `IGST: ₹${fmtK(igstAmt)}` : `CGST: ₹${fmtK(cgstAmt)} | SGST: ₹${fmtK(sgstAmt)}`;
                    particularsStack.push({ text: `Base: ₹${fmtK(baseAmt)} | ${taxStr}`, fontSize: 8, color: '#0369a1', margin: [0, 2, 0, 0] });
                } else if (inv.invoiceType === 'Non-GST') {
                    particularsStack.push({ text: `Non-GST Bill`, fontSize: 8, color: '#b45309', margin: [0, 2, 0, 0] });
                }
            }
        }

        itemsBody.push([
            { text: window.Utils.formatDateDisplay(t.date), style: 'td', alignment: 'center' },
            { stack: particularsStack, style: 'td' },
            { text: debit ? debit : '', style: 'td', alignment: 'right' },
            { text: credit ? credit : '', style: 'td', alignment: 'right' },
            { text: `${Math.abs(t.runningBalance || 0).toFixed(2)} ${Math.abs(t.runningBalance || 0) < 0.01 ? '' : ((t.runningBalance || 0) > 0 ? 'Dr' : 'Cr')}`, style: 'td', alignment: 'right', bold: true }
        ]);
    });

    if (timeline.length > 0) {
        itemsBody.push([
            { text: 'TOTAL', style: 'td', colSpan: 2, alignment: 'right', bold: true, color: '#0f172a' },
            {},
            { text: totalDebit.toFixed(2), style: 'td', alignment: 'right', bold: true, color: '#0f172a' },
            { text: totalCredit.toFixed(2), style: 'td', alignment: 'right', bold: true, color: '#0f172a' },
            { text: '', style: 'td' }
        ]);
    } else {
        itemsBody.push([{ text: 'No transactions found.', style: 'td', colSpan: 5, alignment: 'center' }, {}, {}, {}, {}]);
    }

    const safeDocNo = window.Utils.getLocalDate();
    let balSuffix = 'Available';
    let splitStack = [];

    if (Math.abs(finalBal) < 0.01) {
        balSuffix = 'Settled (Nil)';
    } else if (party.type === 'Customer') {
        balSuffix = finalBal > 0 ? 'Dr (Due)' : 'Cr (Advance)';
    } else {
        balSuffix = finalBal < 0 ? 'Cr (To Pay)' : 'Dr (Advance)';
    }

    {
        const isCust = String(party.type).toLowerCase() === 'customer';
        const asOfTo = (dateRange && dateRange.to) ? String(dateRange.to).slice(0, 10) : '';
        const ob = Math.abs(parseFloat(party.openingBalance) || 0);
        const bType = String(party.balanceType || '').toLowerCase();
        const isAdv = isCust ? (bType.includes('pay') || bType.includes('credit')) : (bType.includes('receive') || bType.includes('debit'));
        let trueBalGST = 0;
        let trueBalNonGST = !isAdv ? ob : -ob;
        const pDocs = isCust ? (window.UI?.state?.rawData?.sales || []) : (window.UI?.state?.rawData?.purchases || []);
        pDocs.forEach(d => {
            if (asOfTo && d.date && String(d.date).slice(0, 10) > asOfTo) return;
            if (d.status !== 'Open' && d.status !== 'Cancelled' && (!party.firmId || !d.firmId || String(d.firmId) === String(party.firmId)) && String(isCust ? d.customerId : d.supplierId) === String(party.id)) {
                const amt = Math.abs(parseFloat(d.grandTotal) || 0);
                const imp = d.documentType === 'return' ? -amt : amt;
                if (d.invoiceType === 'Non-GST') trueBalNonGST += imp;
                else trueBalGST += imp;
            }
        });
        (window.UI?.state?.rawData?.cashbook || []).forEach(r => {
            if (asOfTo && r.date && String(r.date).slice(0, 10) > asOfTo) return;
            if ((!party.firmId || !r.firmId || String(r.firmId) === String(party.firmId)) && String(r.ledgerId) === String(party.id)) {
                let isNonGstReceipt = r.taxPool === 'Non-GST';
                const legacyRef = r.invoiceRef || r.linkedInvoice;
                if (!r.taxPool || r.taxPool === 'All') {
                    isNonGstReceipt = true;
                    if (legacyRef) {
                        const firstRef = String(legacyRef).split(',')[0].trim();
                        const linkedDoc = pDocs.find(d => String(d.id) === firstRef || String(d.invoiceNo || '') === firstRef || String(d.poNo || '') === firstRef || String(d.orderNo || '') === firstRef || String(d.id).endsWith(firstRef));
                        if (linkedDoc && linkedDoc.invoiceType !== 'Non-GST') isNonGstReceipt = false;
                    }
                }
                const amt = Math.abs(parseFloat(r.amount) || 0);
                const imp = isCust ? (r.type === 'in' ? -amt : amt) : (r.type === 'in' ? amt : -amt);
                if (isNonGstReceipt) trueBalNonGST += imp;
                else trueBalGST += imp;
            }
        });
        const dueLabel = isCust ? 'Due' : 'To Pay';
        if (trueBalGST > 0.01) splitStack.push({ text: `GST ${dueLabel}: ₹${window.Utils.formatCurrency(trueBalGST)}`, fontSize: 9, bold: true, color: '#dc2626' });
        else if (trueBalGST < -0.01) splitStack.push({ text: `GST Adv: ₹${window.Utils.formatCurrency(Math.abs(trueBalGST))}`, fontSize: 9, bold: true, color: '#16a34a' });
        if (trueBalNonGST > 0.01) splitStack.push({ text: `Non-GST ${dueLabel}: ₹${window.Utils.formatCurrency(trueBalNonGST)}`, fontSize: 9, bold: true, color: '#dc2626', margin: [0, 2, 0, 0] });
        else if (trueBalNonGST < -0.01) splitStack.push({ text: `Non-GST Adv: ₹${window.Utils.formatCurrency(Math.abs(trueBalNonGST))}`, fontSize: 9, bold: true, color: '#16a34a', margin: [0, 2, 0, 0] });
    }

    const statementBizLocationStr = [biz.city, biz.state].filter(Boolean).join(', ') + (biz.pincode ? ' - ' + biz.pincode : '');
    const statementPartyLocationStr = [party.city, party.state].filter(Boolean).join(', ') + (party.pincode ? ' - ' + party.pincode : '');

    const docDefinition = {
        pageSize: 'A4',
        pageMargins: [30, 30, 30, 30],
        defaultStyle: { font: 'Roboto', fontSize: 10, color: '#0f172a' },
        styles: {
            h1: { fontSize: 18, bold: true, color: '#0f172a', margin: [0, 0, 0, 4] },
            title: { fontSize: 20, bold: true, color: '#0f172a', margin: [0, 0, 0, 10], alignment: 'right' },
            sub: { fontSize: 9, color: '#334155', lineHeight: 1.3 },
            subBold: { fontSize: 9, bold: true, color: '#0f172a' },
            sectionTitle: { fontSize: 10, bold: true, color: '#0f172a', margin: [0, 0, 0, 5], decoration: 'underline' },
            th: { fillColor: '#f1f5f9', bold: true, fontSize: 9, color: '#0f172a', margin: [2, 4] },
            td: { fontSize: 9, margin: [2, 4] }
        },
        content: [
            {
                columns: [
                    {
                        width: '50%',
                        stack: [
                            biz.logo ? { image: biz.logo, fit: [150, 60], margin: [0, 0, 0, 10] } : null,
                            { text: biz.name || 'Company Name', style: 'h1' },
                            { text: (biz.address || '') + '\n' + statementBizLocationStr, style: 'sub' },
                            { text: 'Ph: ' + (biz.phone || ''), style: 'sub' }
                        ].filter(Boolean)
                    },
                    {
                        width: '50%',
                        stack: [
                            { text: 'LEDGER STATEMENT', style: 'title' },
                            { text: pdfPeriodText ? ('PERIOD: ' + pdfPeriodText) : ('DATE: ' + window.Utils.formatDateDisplay(safeDocNo)), alignment: 'right', fontSize: 9, bold: true, color: '#475569', margin: [0, -5, 0, 10] },
                            { text: 'Closing Balance', alignment: 'right', fontSize: 9, color: '#64748b', margin: [0, 10, 0, 2] },
                            { text: '₹' + Math.abs(finalBal).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2}), alignment: 'right', fontSize: 20, bold: true, color: '#0f172a' },
                            { text: balSuffix, alignment: 'right', fontSize: 10, bold: true, color: Math.abs(finalBal) < 0.01 ? '#64748b' : ((party.type === 'Customer' ? finalBal > 0.01 : finalBal < -0.01) ? '#ef4444' : '#16a34a'), margin: [0, 2, 0, 5] },
                            splitStack.length > 0 ? { stack: splitStack, alignment: 'right', margin: [0, 5, 0, 0] } : null
                        ].filter(Boolean)
                    }
                ],
                margin: [0, 0, 0, 20]
            },
            {
                stack: [
                    { text: 'PARTY DETAILS', style: 'sectionTitle' },
                    { text: party.name, bold: true, fontSize: 12 },
                    { text: (party.address || '') + '\n' + statementPartyLocationStr, style: 'sub', margin: [0, 2, 0, 0] },
                    party.phone ? { text: 'Ph: ' + party.phone, style: 'sub' } : null,
                    party.gst ? { text: 'GSTIN: ' + String(party.gst).toUpperCase(), style: 'subBold', margin: [0, 2, 0, 0] } : null
                ].filter(Boolean),
                margin: [0, 0, 0, 15]
            },
            {
                table: { headerRows: 1, dontBreakRows: true, widths: ['auto', '*', 'auto', 'auto', 'auto'], body: itemsBody },
                layout: { hLineWidth: () => 1, vLineWidth: () => 1, hLineColor: () => '#cbd5e1', vLineColor: () => '#cbd5e1' },
                margin: [0, 0, 0, 20]
            },
            {
                columns: [
                    { text: '*** End of Statement ***', fontSize: 9, color: '#94a3b8', bold: true, alignment: 'left', width: '*' },
                    {
                        width: 200,
                        stack: [
                            biz.signature ? { image: biz.signature, fit: [150, 50], alignment: 'center', margin: [0, 20, 0, 5] } : { text: '\n\n\n', margin: [0, 20, 0, 5] },
                            { text: 'Authorized Signatory', style: 'subBold', alignment: 'center', margin: [0, 5, 0, 0] }
                        ]
                    }
                ],
                unbreakable: true 
            }
        ]
    };

    if (window.currentActivePDF) {
        window.currentActivePDF.destroy();
        window.currentActivePDF = null;
    }
    document.querySelectorAll('#in-app-pdf-viewer').forEach(el => el.remove());
    const viewer = document.createElement('div');
    viewer.id = 'in-app-pdf-viewer';
    viewer.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background-color:#e8eaed; z-index:999999; display:flex; flex-direction:column;';
    viewer.innerHTML = `
        <div style="background:#ffffff; color:#0f172a; padding:16px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; flex-shrink:0; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
            <div>
                <div style="font-weight:bold; font-size:18px;">Statement Preview</div>
                <div style="font-size:12px; color:#16a34a; font-weight:700; margin-top:2px;" id="pdf-status-text">Rendering Preview...</div>
            </div>
            <div id="pdf-header-actions" style="display: flex; gap: 20px; align-items: center; color:#475569;">
                <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-print">print</span>
                <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-download">download</span>
                <span class="material-symbols-outlined tap-target" style="font-size:24px; display:none;" id="preview-action-share">share</span>
                <span id="btn-close-pdf-loaded" class="material-symbols-outlined tap-target" style="font-size:28px; color:#ba1a1a; cursor:pointer;">close</span>
            </div>
        </div>
        <div id="pdf-preview-content" style="flex:1; overflow:auto; padding:16px; display:flex; justify-content:center; align-items:flex-start; touch-action: pan-x pan-y pinch-zoom;">
            <div style="text-align:center; margin-top:50px;">
                <span class="material-symbols-outlined" style="font-size:32px; color:#0061a4; animation: sollo-spin 1s linear infinite;">autorenew</span>
                <div style="margin-top:8px; font-weight:600; color:#475569;">Loading Preview...</div>
            </div>
            <style>@keyframes sollo-spin { 100% { transform: rotate(360deg); } }</style>
        </div>
    `;
    document.body.appendChild(viewer);

    document.getElementById('btn-close-pdf-loaded').onclick = () => {
        if (window.currentActivePDF) {
            window.currentActivePDF.destroy();
            window.currentActivePDF = null;
        }
        viewer.remove();
    };

        const safeKhataPartyName = String(partyName || party.name || 'Party');
        const cleanPartyName = safeKhataPartyName.replace(/[^a-zA-Z0-9]/g, '_');
        const safeFilename = `Ledger_Statement_${cleanPartyName}_${safeDocNo}.pdf`;
        
        // 🚨 COMMUNICATIONS UPGRADE: Inject the live balance directly into the WhatsApp message!
        let smartBalanceText = '';
        if (Math.abs(finalBal) > 0.01) {
            const isOwed = party.type === 'Customer' ? finalBal > 0 : finalBal < 0;
            smartBalanceText = isOwed ? `\n\n📌 *Pending Balance:* ₹${Math.abs(finalBal).toFixed(2)}` : `\n\n✅ *Advance Balance:* ₹${Math.abs(finalBal).toFixed(2)}`;
        } else {
            smartBalanceText = `\n\n✅ *Account Settled (Zero Balance)*`;
        }
        const shareText = `Dear ${safeKhataPartyName},\n\nPlease find attached your ledger statement.${smartBalanceText}\n\nThank you!`;

        let pdfDocGenerator;
    try {
        pdfDocGenerator = pdfMake.createPdf(docDefinition);
    } catch (e) {
        window.Utils.showToast("❌ Error generating PDF structure.");
        viewer.remove();
        return;
    }

    pdfDocGenerator.getBlob(async (blob) => {
        document.getElementById('pdf-status-text').innerText = "Generating Preview..."; 
        document.getElementById('pdf-status-text').style.color = '#0061a4';

        const file = new File([blob], safeFilename, { type: 'application/pdf' });

        const btnDown = document.getElementById('preview-action-download');
        const btnShare = document.getElementById('preview-action-share');
        const btnPrint = document.getElementById('preview-action-print');

        btnDown.onclick = () => {
            pdfDocGenerator.download(safeFilename);
            if (window.Utils) window.Utils.showToast("✅ Download Started!");
        };

        btnShare.onclick = async () => {
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({ title: safeFilename, text: shareText, files: [file] });
                } catch (err) { console.log("Share cancelled."); }
            } else {
                window.Utils.showToast("⚠️ Native Share blocked by phone. Downloading instead...");
                pdfDocGenerator.download(safeFilename);
            }
        };
        
        btnPrint.onclick = () => {
            pdfDocGenerator.print();
        };

        try {
            if (typeof window.pdfjsLib === 'undefined') {
                await new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
                    script.onload = () => {
                        window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";
                        resolve();
                    };
                    script.onerror = reject;
                    document.head.appendChild(script);
                });
            }

            const arrayBuffer = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsArrayBuffer(blob);
            });

            window.currentActivePDF = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
const pdf = window.currentActivePDF;
            const previewContent = document.getElementById('pdf-preview-content');
            previewContent.innerHTML = ''; 
            previewContent.style.flexDirection = 'column'; 
            previewContent.style.alignItems = 'center';
            previewContent.style.justifyContent = 'flex-start'; // 🚨 FIX: Shows the first page correctly!

            for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                if (!document.getElementById('in-app-pdf-viewer')) break; const page = await pdf.getPage(pageNum);
                const viewport = page.getViewport({ scale: 1.5 });
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });
                canvas.height = viewport.height;
                canvas.width = viewport.width;
                
                canvas.style.maxWidth = '100%';
                canvas.style.height = 'auto';
                canvas.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
                canvas.style.borderRadius = '4px';
                canvas.style.marginBottom = '16px'; 
                canvas.style.flexShrink = '0';

                await page.render({ canvasContext: context, viewport: viewport }).promise;
                previewContent.appendChild(canvas);
            }

            document.getElementById('pdf-status-text').innerText = "Share PDF or Download";
            document.getElementById('pdf-status-text').style.color = '#64748b';
            
            btnDown.style.display = 'inline-block';
            btnShare.style.display = 'inline-block';
            btnPrint.style.display = 'inline-block';

        } catch (err) {
            document.getElementById('pdf-preview-content').innerHTML = `
                <div style="text-align:center; margin-top:50px;">
                    <span class="material-symbols-outlined" style="font-size:40px; color:#16a34a;">picture_as_pdf</span>
                    <h3 style="color:#0f172a; margin-top:8px;">PDF Generated</h3>
                    <p style="color:#475569; font-size:14px;">Preview unavailable on this device, but the document is ready!</p>
                </div>
            `;
            document.getElementById('pdf-status-text').innerText = "Ready";
            btnDown.style.display = 'inline-block';
            btnShare.style.display = 'inline-block';
            btnPrint.style.display = 'inline-block';
        }
    });
};

// ==========================================
// 🚨 ENTERPRISE UPGRADE: UNIVERSAL PINCH-TO-ZOOM ENGINE
// ==========================================
// Mobile browsers strictly block CSS touch-zoom if the HTML Viewport is locked.
// This AI-powered observer watches the DOM. Whenever ANY PDF viewer opens, it instantly 
// unlocks the hardware viewport, allowing flawless pinch-to-zoom. When closed, it locks it back!
document.addEventListener('DOMContentLoaded', () => {
    const toggleZoom = (enable) => {
        const vp = document.querySelector('meta[name="viewport"]');
        if (vp) {
            if (enable) vp.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes, viewport-fit=cover');
            else vp.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
        }
    };

    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.addedNodes) {
                mutation.addedNodes.forEach((node) => {
                    if (node.id === 'in-app-pdf-viewer' || node.id === 'in-app-excel-viewer') {
                        toggleZoom(true);
                        document.body.style.overflow = 'hidden';
                        if (window.Utils && window.Utils.hideToast) window.Utils.hideToast();
                        if (node.id === 'in-app-pdf-viewer' && !node._doubleTapZoomBound) {
                            node._doubleTapZoomBound = true;
                            let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
                            node.addEventListener('touchend', (ev) => {
                                if (ev.touches.length > 0 || ev.changedTouches.length !== 1) return;
                                const content = node.querySelector('#pdf-preview-content');
                                if (!content || !content.contains(ev.target)) return;
                                const t = ev.changedTouches[0];
                                const now = Date.now();
                                if (now - lastTapTime < 320 && Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY) < 35) {
                                    lastTapTime = 0;
                                    const canvases = content.querySelectorAll('canvas');
                                    if (!canvases.length) return;
                                    const zoomed = content.dataset.dtZoomed !== '1';
                                    content.dataset.dtZoomed = zoomed ? '1' : '0';
                                    const rect = content.getBoundingClientRect();
                                    const relX = (content.scrollLeft + (t.clientX - rect.left)) / Math.max(1, content.scrollWidth);
                                    const relY = (content.scrollTop + (t.clientY - rect.top)) / Math.max(1, content.scrollHeight);
                                    content.style.alignItems = zoomed ? 'flex-start' : 'center';
                                    canvases.forEach(c => {
                                        if (!c.dataset.baseW) { c.dataset.baseW = c.offsetWidth || parseFloat(c.style.width) || 320; c.dataset.baseH = c.offsetHeight || parseFloat(c.style.height) || 450; }
                                        const bw = parseFloat(c.dataset.baseW), bh = parseFloat(c.dataset.baseH);
                                        c.style.maxWidth = zoomed ? 'none' : '100%';
                                        c.style.width = (zoomed ? bw * 2 : bw) + 'px';
                                        c.style.height = (zoomed ? bh * 2 : bh) + 'px';
                                    });
                                    requestAnimationFrame(() => {
                                        content.scrollLeft = Math.max(0, relX * content.scrollWidth - (t.clientX - rect.left));
                                        content.scrollTop = Math.max(0, relY * content.scrollHeight - (t.clientY - rect.top));
                                    });
                                } else {
                                    lastTapTime = now;
                                    lastTapX = t.clientX;
                                    lastTapY = t.clientY;
                                }
                            }, { passive: true });
                        }
                        if (node.id === 'in-app-pdf-viewer' && !node._doubleTapZoomBound) {
                            node._doubleTapZoomBound = true;
                            let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
                            node.addEventListener('touchend', (ev) => {
                                if (ev.touches.length > 0 || ev.changedTouches.length !== 1) return;
                                const content = node.querySelector('#pdf-preview-content');
                                if (!content || !content.contains(ev.target)) return;
                                const t = ev.changedTouches[0];
                                const now = Date.now();
                                if (now - lastTapTime < 320 && Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY) < 35) {
                                    lastTapTime = 0;
                                    const canvases = content.querySelectorAll('canvas');
                                    if (!canvases.length) return;
                                    const zoomed = content.dataset.dtZoomed !== '1';
                                    content.dataset.dtZoomed = zoomed ? '1' : '0';
                                    const rect = content.getBoundingClientRect();
                                    const relX = (content.scrollLeft + (t.clientX - rect.left)) / Math.max(1, content.scrollWidth);
                                    const relY = (content.scrollTop + (t.clientY - rect.top)) / Math.max(1, content.scrollHeight);
                                    content.style.alignItems = zoomed ? 'flex-start' : 'center';
                                    canvases.forEach(c => {
                                        if (!c.dataset.baseW) { c.dataset.baseW = c.offsetWidth || parseFloat(c.style.width) || 320; c.dataset.baseH = c.offsetHeight || parseFloat(c.style.height) || 450; }
                                        const bw = parseFloat(c.dataset.baseW), bh = parseFloat(c.dataset.baseH);
                                        c.style.maxWidth = zoomed ? 'none' : '100%';
                                        c.style.width = (zoomed ? bw * 2 : bw) + 'px';
                                        c.style.height = (zoomed ? bh * 2 : bh) + 'px';
                                    });
                                    requestAnimationFrame(() => {
                                        content.scrollLeft = Math.max(0, relX * content.scrollWidth - (t.clientX - rect.left));
                                        content.scrollTop = Math.max(0, relY * content.scrollHeight - (t.clientY - rect.top));
                                    });
                                } else {
                                    lastTapTime = now;
                                    lastTapX = t.clientX;
                                    lastTapY = t.clientY;
                                }
                            }, { passive: true });
                        }
                        if (node.id === 'in-app-pdf-viewer' && !node._doubleTapZoomBound) {
                            node._doubleTapZoomBound = true;
                            let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
                            node.addEventListener('touchend', (ev) => {
                                if (ev.touches.length > 0 || ev.changedTouches.length !== 1) return;
                                const content = node.querySelector('#pdf-preview-content');
                                if (!content || !content.contains(ev.target)) return;
                                const t = ev.changedTouches[0];
                                const now = Date.now();
                                if (now - lastTapTime < 320 && Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY) < 35) {
                                    lastTapTime = 0;
                                    const canvases = content.querySelectorAll('canvas');
                                    if (!canvases.length) return;
                                    const zoomed = content.dataset.dtZoomed !== '1';
                                    content.dataset.dtZoomed = zoomed ? '1' : '0';
                                    const rect = content.getBoundingClientRect();
                                    const relX = (content.scrollLeft + (t.clientX - rect.left)) / Math.max(1, content.scrollWidth);
                                    const relY = (content.scrollTop + (t.clientY - rect.top)) / Math.max(1, content.scrollHeight);
                                    content.style.alignItems = zoomed ? 'flex-start' : 'center';
                                    canvases.forEach(c => {
                                        if (!c.dataset.baseW) { c.dataset.baseW = c.offsetWidth || parseFloat(c.style.width) || 320; c.dataset.baseH = c.offsetHeight || parseFloat(c.style.height) || 450; }
                                        const bw = parseFloat(c.dataset.baseW), bh = parseFloat(c.dataset.baseH);
                                        c.style.maxWidth = zoomed ? 'none' : '100%';
                                        c.style.width = (zoomed ? bw * 2 : bw) + 'px';
                                        c.style.height = (zoomed ? bh * 2 : bh) + 'px';
                                    });
                                    requestAnimationFrame(() => {
                                        content.scrollLeft = Math.max(0, relX * content.scrollWidth - (t.clientX - rect.left));
                                        content.scrollTop = Math.max(0, relY * content.scrollHeight - (t.clientY - rect.top));
                                    });
                                } else {
                                    lastTapTime = now;
                                    lastTapX = t.clientX;
                                    lastTapY = t.clientY;
                                }
                            }, { passive: true });
                        }
                    } else if (node.id === 'sollo-pdf-date-modal' || node.id === 'sollo-item-date-modal') {
                        if (window.Utils && window.Utils.hideToast) window.Utils.hideToast();
                    }
                });
            }
            if (mutation.removedNodes) {
                mutation.removedNodes.forEach((node) => {
                    if (node.id === 'in-app-pdf-viewer' || node.id === 'in-app-excel-viewer' || node.id === 'sollo-pdf-date-modal' || node.id === 'sollo-item-date-modal' || (node.id && node.id.startsWith('ai-analytics-modal-'))) {
                        if (node.id === 'in-app-pdf-viewer' || node.id === 'in-app-excel-viewer') toggleZoom(false);
                        if (window.Utils && window.Utils.hideToast) window.Utils.hideToast();
                        if (!document.querySelector('.bottom-sheet.open, .activity-screen.open, #in-app-pdf-viewer, #in-app-excel-viewer, #sollo-pdf-date-modal, #sollo-item-date-modal, [id^="ai-analytics-modal-"]')) {
                            document.body.style.overflow = '';
                        }
                    }
                });
            }
        });
    });
    
    if (document.body) observer.observe(document.body, { childList: true });
});

// ==========================================
// NEW CODE: GLOBAL MAP
// ==========================================
// 2. Attach to window so index.html onclick="Utils..." buttons don't break!
window.Utils = Utils;
// ==========================================
// 🚀 FINTECH UTILS: STRICT RUPEE FORMATTER
// ==========================================
// Overrides default formatting to enforce the Indian Numbering System globally
if (!window.Utils) window.Utils = {};

window.Utils.formatMoney = (amount) => {
    const num = parseFloat(amount);
    if (isNaN(num)) return '₹ 0.00';
    return '₹ ' + num.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};
window.executeExpenseLedgerPDF = async () => {
    try {
        let range = { from: '', to: '', label: 'All Time' };
        if (window.Utils && typeof window.Utils.pickPdfDateRange === 'function') {
            const picked = await window.Utils.pickPdfDateRange('Expense Ledger Statement');
            if (!picked) return;
            range = picked;
        }
        const firmId = (window.app && window.app.state) ? window.app.state.firmId : 'firm1';
        const allExpenses = (await window.getAllRecords('expenses', 'firmId', firmId).catch(() => [])) || [];
        const filtered = allExpenses.filter(e => {
            if (firmId && e.firmId && e.firmId !== firmId) return false;
            if (range.from && (!e.date || e.date < range.from)) return false;
            if (range.to && (!e.date || e.date > range.to)) return false;
            return true;
        });
        if (filtered.length === 0) {
            if (window.Utils) window.Utils.showToast('⚠️ No expenses found for the selected period.');
            return;
        }
        if (window.Utils) window.Utils.showToast('⚡ Generating Expense Ledger PDF...');
        filtered.sort((a, b) => window.Utils.safeDate(a.date) - window.Utils.safeDate(b.date));
        const biz = await window.getRecordById('businessProfile', firmId) || {};
        const allAccounts = (await window.getAllRecords('accounts').catch(() => [])) || [];
        const allSales = (await window.getAllRecords('sales', 'firmId', firmId).catch(() => [])) || [];
        const allPurch = (await window.getAllRecords('purchases', 'firmId', firmId).catch(() => [])) || [];
        const brandColor = localStorage.getItem('sollo_brand_color') && localStorage.getItem('sollo_brand_color') !== '#000000' ? localStorage.getItem('sollo_brand_color') : '#0061a4';
        const bizLoc = [biz.address, biz.city, biz.state].filter(Boolean).join(', ') + (biz.pincode ? ' - ' + biz.pincode : '');
        const fmt = (n) => '₹' + (parseFloat(n) || 0).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
        const resolveLinked = (rawRef) => {
            if (!rawRef) return '-';
            const links = String(rawRef).split(',').map(x => x.trim()).filter(Boolean);
            const labels = links.map(link => {
                const sDoc = allSales.find(s => s.id === link || s.invoiceNo === link || s.orderNo === link || (s.id && s.id.endsWith(link)));
                if (sDoc) {
                    const b = (sDoc.invoiceNo || '').trim();
                    const o = (sDoc.orderNo || '').trim();
                    return (b && o && b !== o) ? `${b} | Ord: ${o}` : (b || o || String(sDoc.id).slice(-4).toUpperCase());
                }
                const pDoc = allPurch.find(p => p.id === link || p.poNo === link || p.invoiceNo === link || p.orderNo === link || (p.id && p.id.endsWith(link)));
                if (pDoc) {
                    const b = (pDoc.invoiceNo || pDoc.poNo || '').trim();
                    const o = (pDoc.orderNo || '').trim();
                    return (b && o && b !== o) ? `${b} | PO: ${o}` : (b || o || String(pDoc.id).slice(-4).toUpperCase());
                }
                return link.startsWith('sollo-') ? link.slice(-4).toUpperCase() : link;
            });
            return [...new Set(labels)].join(', ');
        };
        const catMap = {};
        let totalAmt = 0;
        const regBody = [
            [{text: 'DATE', style: 'th'}, {text: 'VOUCHER NO.', style: 'th'}, {text: 'CATEGORY & NOTES', style: 'th'}, {text: 'PAID FROM', style: 'th'}, {text: 'LINKED DOC', style: 'th'}, {text: 'AMOUNT', style: 'th', alignment: 'right'}]
        ];
        filtered.forEach((e, idx) => {
            const amt = parseFloat(e.amount) || 0;
            totalAmt += amt;
            const cat = e.category || 'Uncategorized';
            if (!catMap[cat]) catMap[cat] = { amt: 0, count: 0 };
            catMap[cat].amt += amt;
            catMap[cat].count += 1;
            const rowBg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
            const accObj = allAccounts.find(a => String(a.id) === String(e.accountId));
            const accName = (window.isCashAccountId ? window.isCashAccountId(e.accountId) : (!e.accountId || e.accountId === 'cash')) ? 'Cash Drawer' : (accObj ? accObj.name : 'Bank');
            const catStack = [{text: cat, bold: true, fontSize: 8.5, color: '#0f172a'}];
            if (e.notes) catStack.push({text: String(e.notes), fontSize: 7.5, color: '#64748b', margin: [0, 1, 0, 0]});
            regBody.push([
                {text: window.Utils.formatDateDisplay(e.date), fontSize: 8.5, margin: [0, 4, 0, 4], fillColor: rowBg, color: '#475569'},
                {text: e.expenseNo || String(e.id).slice(-6).toUpperCase(), fontSize: 8.5, bold: true, margin: [0, 4, 0, 4], fillColor: rowBg},
                {stack: catStack, margin: [0, 4, 0, 4], fillColor: rowBg},
                {text: accName, fontSize: 8.5, margin: [0, 4, 0, 4], fillColor: rowBg, color: '#334155'},
                {text: resolveLinked(e.linkedInvoice), fontSize: 8, margin: [0, 4, 0, 4], fillColor: rowBg, color: '#0061a4'},
                {text: fmt(amt), fontSize: 8.5, alignment: 'right', color: '#dc2626', bold: true, margin: [0, 4, 0, 4], fillColor: rowBg}
            ]);
        });
        regBody.push([
            {text: `TOTAL (${filtered.length} Entries)`, colSpan: 5, alignment: 'right', style: 'th', color: '#ffffff', fillColor: '#dc2626'},
            {}, {}, {}, {},
            {text: fmt(totalAmt), alignment: 'right', style: 'th', color: '#ffffff', fillColor: '#dc2626'}
        ]);
        const rankedCats = Object.entries(catMap).sort((a, b) => b[1].amt - a[1].amt);
        const catBody = [
            [{text: 'CATEGORY', style: 'th'}, {text: 'ENTRIES', style: 'th', alignment: 'center'}, {text: '% SHARE', style: 'th', alignment: 'center'}, {text: 'AMOUNT', style: 'th', alignment: 'right'}]
        ];
        rankedCats.forEach(([cat, info], idx) => {
            const pct = totalAmt > 0 ? ((info.amt / totalAmt) * 100).toFixed(1) : '0.0';
            const rowBg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
            catBody.push([
                {text: cat, fontSize: 8.5, bold: true, margin: [0, 4, 0, 4], fillColor: rowBg},
                {text: String(info.count), fontSize: 8.5, alignment: 'center', margin: [0, 4, 0, 4], fillColor: rowBg},
                {text: `${pct}%`, fontSize: 8.5, alignment: 'center', margin: [0, 4, 0, 4], fillColor: rowBg},
                {text: fmt(info.amt), fontSize: 8.5, alignment: 'right', color: '#dc2626', bold: true, margin: [0, 4, 0, 4], fillColor: rowBg}
            ]);
        });
        const periodLabel = range.label || (range.from || range.to ? `${range.from ? window.Utils.formatDateDisplay(range.from) : 'Start'} to ${range.to ? window.Utils.formatDateDisplay(range.to) : 'Present'}` : 'All Time');
        const docDefinition = {
            pageSize: 'A4',
            pageMargins: [32, 42, 32, 36],
            defaultStyle: { font: 'Roboto', fontSize: 9.5, color: '#1e293b' },
            styles: {
                header: { fontSize: 20, bold: true, color: '#0f172a', letterSpacing: 0.5 },
                subHeader: { fontSize: 16, bold: true, color: brandColor, alignment: 'right', letterSpacing: 0.8 },
                th: { bold: true, fillColor: brandColor, color: '#ffffff', margin: [0, 5, 0, 5], fontSize: 8.5 }
            },
            background: function () { return { canvas: [ { type: 'rect', x: 0, y: 0, w: 595.28, h: 7, color: brandColor } ] }; },
            footer: function (currentPage, pageCount) {
                return {
                    columns: [
                        { text: `Generated on ${window.Utils.formatDateDisplay(window.Utils.getLocalDate())} • SOLLO ERP`, fontSize: 8, color: '#94a3b8' },
                        { text: `Page ${currentPage} of ${pageCount}`, alignment: 'right', fontSize: 8, bold: true, color: '#64748b' }
                    ],
                    margin: [32, 10, 32, 0]
                };
            },
            content: [
                {
                    columns: [
                        {
                            width: '*',
                            stack: [
                                (biz.logo && biz.logo.startsWith('data:image')) ? { image: biz.logo, fit: [120, 48], margin: [0, 0, 0, 8] } : null,
                                { text: biz.name || 'Company Name', style: 'header' },
                                bizLoc ? { text: bizLoc, fontSize: 8.5, color: '#64748b', margin: [0, 2, 0, 0] } : null,
                                biz.gst ? { text: 'GSTIN: ' + biz.gst, fontSize: 8.5, bold: true, color: '#334155', margin: [0, 2, 0, 0] } : null
                            ].filter(Boolean)
                        },
                        {
                            width: 220,
                            stack: [
                                { text: 'EXPENSE LEDGER', style: 'subHeader' },
                                { text: `Period: ${periodLabel}`, alignment: 'right', fontSize: 9.5, bold: true, color: '#475569', margin: [0, 3, 0, 0] },
                                { text: `${filtered.length} Entries • Total: ${fmt(totalAmt)}`, alignment: 'right', fontSize: 8.5, bold: true, color: '#dc2626', margin: [0, 2, 0, 0] }
                            ]
                        }
                    ],
                    margin: [0, 0, 0, 18]
                },
                { text: 'EXPENSE REGISTER', fontSize: 10, bold: true, color: brandColor, margin: [0, 0, 0, 6] },
                {
                    table: { headerRows: 1, dontBreakRows: true, widths: ['auto', 'auto', '*', 'auto', 'auto', 'auto'], body: regBody },
                    layout: {
                        hLineWidth: function (i, node) { return (i === 0 || i === 1 || i === node.table.body.length - 1 || i === node.table.body.length) ? 1.2 : 0.5; },
                        vLineWidth: function () { return 0; },
                        hLineColor: function (i, node) { return (i === 0 || i === 1 || i === node.table.body.length - 1 || i === node.table.body.length) ? brandColor : '#cbd5e1'; },
                        paddingLeft: function() { return 5; }, paddingRight: function() { return 5; }
                    },
                    margin: [0, 0, 0, 18]
                },
                { text: 'CATEGORY-WISE BREAKDOWN', fontSize: 10, bold: true, color: brandColor, margin: [0, 0, 0, 6] },
                {
                    table: { headerRows: 1, dontBreakRows: true, widths: ['*', 'auto', 'auto', 'auto'], body: catBody },
                    layout: {
                        hLineWidth: function (i, node) { return (i === 0 || i === 1 || i === node.table.body.length) ? 1.2 : 0.5; },
                        vLineWidth: function () { return 0; },
                        hLineColor: function (i, node) { return (i === 0 || i === 1 || i === node.table.body.length) ? brandColor : '#cbd5e1'; },
                        paddingLeft: function() { return 6; }, paddingRight: function() { return 6; }
                    }
                }
            ]
        };
        window.Utils.processVectorPDF(docDefinition, `Expense_Ledger_${window.Utils.getLocalDate()}.pdf`, `Here is the Expense Ledger Statement (${periodLabel}).`);
    } catch (error) {
        console.error('Expense Ledger PDF Error:', error);
        if (window.Utils) window.Utils.alertModal(error.message, 'Engine Failed');
    }
};


// ==========================================
// SHARED BILL-BALANCE ALLOCATION ENGINE (Single Source of Truth)
// Strict Bill-to-Payment Linking: Applies explicit invoiceRef / linkedInvoice / allocationMap first.
// ==========================================
window.computeBillAllocations = ({ docs = [], receipts = [], isSales = true }) => {
    const partyField = isSales ? 'customerId' : 'supplierId';
    const validDocs = (docs || []).filter(d => d && d.status !== 'Open' && d.status !== 'Cancelled');
    const regularDocs = validDocs.filter(d => d.documentType !== 'return');
    const returnDocs = validDocs.filter(d => d.documentType === 'return');

    const mAdd = (a, b) => (window.Money && typeof window.Money.add === 'function') ? window.Money.add(a, b) : Math.round(((a || 0) + (b || 0)) * 100) / 100;
    const returnMap = {};
    returnDocs.forEach(d => {
        const pId = String(d[partyField] || '');
        const retRef = d.orderNo || d.originalRef || d.invoiceNo;
        if (pId && retRef) {
            const key = `${pId}_${String(retRef)}`;
            returnMap[key] = mAdd(returnMap[key] || 0, Math.abs(parseFloat(d.grandTotal) || 0));
        }
    });

    const paymentMap = {};
    (receipts || []).forEach(r => {
        if (!r || !r.ledgerId) return;
        const legacyRef = r.invoiceRef || r.linkedInvoice;
        if (!legacyRef) return;
        const amt = Math.abs(parseFloat(r.amount) || 0);
        const impact = isSales ? (r.type === 'in' ? amt : -amt) : (r.type === 'out' ? amt : -amt);
        if (impact === 0) return;

        const refs = String(legacyRef).split(',').map(x => x.trim()).filter(Boolean);
        if (refs.length === 0) return;

        const sign = Math.sign(impact);
        let rem = Math.abs(impact);
        const lId = String(r.ledgerId);

        refs.forEach(ref => {
            const linkedDoc = regularDocs.find(d => String(d[partyField]) === lId && (String(d.id) === ref || String(d.invoiceNo || '') === ref || String(d.poNo || '') === ref || String(d.orderNo || '') === ref || (ref.length >= 6 && String(d.id).endsWith(ref))));
            const uRefs = [...new Set([linkedDoc?.orderNo, linkedDoc?.invoiceNo, linkedDoc?.poNo, linkedDoc?.id, ref].filter(Boolean).map(String))];
            const retAmt = uRefs.reduce((s, k) => s + (returnMap[`${lId}_${k}`] || 0), 0);
            let applyAmt = 0;
            if (r.allocationMap && r.allocationMap[ref] !== undefined) {
                applyAmt = Math.abs(parseFloat(r.allocationMap[ref]) || 0);
                rem -= applyAmt;
            } else {
                const alreadyPaid = uRefs.reduce((s, k) => s + (paymentMap[`${lId}_${k}`] || 0), 0);
                const docTotal = linkedDoc ? Math.max(0, Math.abs(parseFloat(linkedDoc.grandTotal) || 0) - retAmt - Math.max(0, alreadyPaid)) : (Math.abs(impact) / refs.length);
                applyAmt = Math.min(docTotal, Math.max(0, rem));
                if (applyAmt > 0) rem -= applyAmt;
            }
            if (applyAmt > 0) {
                paymentMap[`${lId}_${ref}`] = (paymentMap[`${lId}_${ref}`] || 0) + (applyAmt * sign);
            }
        });

        if (rem > 0.01 && refs[0] && !(r.allocationMap && Object.keys(r.allocationMap).length > 0)) {
            paymentMap[`${lId}_${refs[0]}`] = (paymentMap[`${lId}_${refs[0]}`] || 0) + (rem * sign);
        }
    });

    const getDocBalance = (doc) => {
        const pId = String(doc[partyField] || '');
        const uRefs = [...new Set([doc.orderNo, doc.invoiceNo, doc.poNo, doc.id].filter(Boolean).map(String))];
        const paid = uRefs.reduce((s, ref) => mAdd(s, paymentMap[`${pId}_${ref}`] || 0), 0);
        const returned = uRefs.reduce((s, ref) => mAdd(s, returnMap[`${pId}_${ref}`] || 0), 0);
        const total = Math.abs(parseFloat(doc.grandTotal) || 0);
        const balance = Math.max(0, mAdd(mAdd(total, -returned), -paid));
        return { total, paid, returned, balance };
    };

    return { paymentMap, returnMap, regularDocs, getDocBalance };
};
window.fuzzyMatch = Utils.fuzzyMatch;
