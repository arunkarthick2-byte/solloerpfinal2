// ==========================================
// SOLLO ERP - UI & ANIMATION CONTROLLER (v6.1 Enterprise)
// ==========================================
window.escHtml = (str) => String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
window.fmtINR = (n) => (parseFloat(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
if (!document._solloVTPatched) {
    const _nativeVT = typeof document.startViewTransition === 'function' ? document.startViewTransition.bind(document) : null;
    let _activeVT = null;
    let _vtTimer = null;
    const _clearAllMorphNames = () => {
        document.querySelectorAll('[style*="view-transition-name"]').forEach(el => {
            el.style.viewTransitionName = '';
        });
        document.documentElement.classList.remove('morph-open', 'morph-close', 'morph-close-row', 'morph-close-sheet', 'slide-left', 'slide-right');
    };
    window._solloSkipActiveVT = () => {
        if (_vtTimer) { clearTimeout(_vtTimer); _vtTimer = null; }
        if (_activeVT) { try { _activeVT.skipTransition(); } catch (e) {} _activeVT = null; }
        _clearAllMorphNames();
    };
    document.startViewTransition = function(callback) {
        if (_vtTimer) { clearTimeout(_vtTimer); _vtTimer = null; }
        if (_activeVT) { try { _activeVT.skipTransition(); } catch (e) {} _activeVT = null; }
        const fallback = () => {
            _clearAllMorphNames();
            try { if (typeof callback === 'function') callback(); } catch (e) { console.error(e); }
            _clearAllMorphNames();
            return { ready: Promise.resolve(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve(), skipTransition: () => {} };
        };
        if (!_nativeVT || document.hidden) return fallback();
        try {
            const seen = new Set();
            document.querySelectorAll('[style*="view-transition-name"]').forEach(el => {
                const n = el.style.viewTransitionName;
                if (!n || n === 'none') return;
                if (seen.has(n)) el.style.viewTransitionName = '';
                else seen.add(n);
            });
            const vt = _nativeVT(() => {
                try { if (typeof callback === 'function') callback(); } catch (e) { console.error(e); }
            });
            _activeVT = vt;
            _vtTimer = setTimeout(() => {
                if (_activeVT === vt) {
                    try { vt.skipTransition(); } catch (e) {}
                    _activeVT = null;
                    _clearAllMorphNames();
                }
            }, 700);
            if (vt && vt.finished && typeof vt.finished.finally === 'function') {
                vt.finished.finally(() => {
                    if (_vtTimer) { clearTimeout(_vtTimer); _vtTimer = null; }
                    if (_activeVT === vt) _activeVT = null;
                });
            }
            return vt;
        } catch (err) {
            return fallback();
        }
    };
    document._solloVTPatched = true;
}

const UI = {
    
        // ==========================================
    // ENTERPRISE UPGRADE: NATIVE TRANSITION ENGINE
    // ==========================================
    awaitAnim: (element, fallbackMs = 350) => {
        return new Promise(resolve => {
            if (!element) return resolve();
            let fired = false;
            const handler = () => {
                if (fired) return;
                fired = true;
                element.removeEventListener('transitionend', handler);
                resolve();
            };
            element.addEventListener('transitionend', handler);
            setTimeout(handler, fallbackMs); // Safety fallback for older browsers
        });
    },

    // --- PREMIUM UX: NATIVE HAPTICS & SCROLL NAV ---
    triggerHaptic: (type = 'light') => {
        if (localStorage.getItem('sollo_haptics') === 'false') return;
        if (!navigator.vibrate) return;
        const now = Date.now();
        if ((type === 'light' || type === 'medium') && UI._lastHapticAt && (now - UI._lastHapticAt) < 35) return;
        UI._lastHapticAt = now;
        try {
            if (type === 'light') navigator.vibrate(8);
            else if (type === 'medium') navigator.vibrate(15);
            else if (type === 'success') navigator.vibrate([12, 45, 18]);
            else if (type === 'error') navigator.vibrate([20, 35, 20, 35, 18]);
            else if (type === 'heavy' || type === 'delete') navigator.vibrate([22, 40, 22]);
        } catch (e) {}
    },

    initPremiumUX: () => {
        // ENTERPRISE UPGRADE: Native Cursor Freedom!
        // Auto-select has been disabled so you can easily tap and edit specific digits on mobile dialpads!

        // 🚨 ENTERPRISE FIX: Save the clicked card for the Container Transform Morph!
        // (Predictive Database Fetch has been removed here to permanently kill UI stuttering!)
        document.addEventListener('pointerdown', (e) => {
            const clickedRow = e.target.closest('tr.tap-target, tr[onclick], .cpd-row, .ded-clickable-row, .cpd-click-row, .dash-fulfillment-row, .premium-row, .list-card, .virtual-item, li.tap-target, li[onclick], div.tap-target[onclick], div.tap-target[data-sollo-action]');
            const rawCard = clickedRow || e.target.closest('.m3-card.tap-target, .m3-card[onclick], .m3-card[data-action]');
            const clickedCard = (rawCard && !rawCard.closest('.activity-header, .sheet-header')) ? rawCard : null;
            UI.state.lastClickedCard = clickedCard || null;
            const tappedEl = clickedRow || e.target.closest('.tap-target, button, .premium-row, .list-card, .m3-card[data-action], [onclick]');
            UI.state.lastTappedTrigger = tappedEl || null;
            UI.state.lastTappedAt = tappedEl ? Date.now() : 0;
        }, { passive: true, capture: true });
        
        // 🚨 ENTERPRISE UPGRADE: DYNAMIC MOBILE KEYBOARD ENGINE
        // This intercepts every input globally the millisecond it is tapped! 
        // It guarantees dynamically added Invoice Rows get the proper Numpad and strict Date Locks.
        document.addEventListener('focusin', (e) => {
            if (e.target.tagName !== 'INPUT') return;
            
            // DISABLED: Let the native mobile keyboard show "Done" naturally!
            // if (!e.target.getAttribute('enterkeyhint')) e.target.setAttribute('enterkeyhint', 'next');
            
            if (e.target.type === 'number') {
                if (!e.target.getAttribute('inputmode')) e.target.setAttribute('inputmode', 'decimal');
            }
            else if (e.target.type === 'date') {
                const dateId = String(e.target.id || '').toLowerCase();
                const isFilterOrReportDate = dateId.includes('start-date') || dateId.includes('end-date') || dateId.includes('from-date') || dateId.includes('to-date') || !e.target.closest('#form-sales, #form-purchase, #form-expense, #form-payment-in, #form-payment-out, #form-stock-adjustment, #form-contra-transfer');
                if (!isFilterOrReportDate && window.Utils && typeof window.Utils.getLocalDate === 'function') {
                    e.target.setAttribute('max', window.Utils.getLocalDate());
                } else {
                    e.target.removeAttribute('max');
                }
            }
            
            // 🚨 ENTERPRISE FIX: The Dynamic Dictionary Shield! 
            // Disables autocorrect globally, even on dynamically generated invoice rows!
            if (e.target.type === 'text') {
                const id = (e.target.id || '').toLowerCase();
                if (id.includes('name') || id.includes('particular') || id.includes('city')) {
                    if (!e.target.hasAttribute('spellcheck')) {
                        e.target.setAttribute('spellcheck', 'false');
                        e.target.setAttribute('autocorrect', 'off');
                        e.target.setAttribute('autocomplete', 'off');
                    }
                }
            }
        }, { capture: true });

        // 🚨 ENTERPRISE FIX: The iOS Ghost Keyboard Shield! (V3 Optimized)
        // Safely repaints the layout without violently throwing users to the top of the invoice form!
        document.addEventListener('focusout', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                setTimeout(() => {
                    const activeTag = (document.activeElement || {}).tagName;
                    if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
                        // Secretly nudge the scroll by 1 pixel to force Safari to repaint the screen without losing the user's place!
                        // window.scrollBy(0, 1);   <-- DISABLED TO FIX STUTTER
                        // window.scrollBy(0, -1);  <-- DISABLED TO FIX STUTTER
                    }
                }, 50);
            }
        });

        // 🚨 ENTERPRISE FIX 5 & 6 CONSOLIDATED: High-Performance Form Event Engine
        document.addEventListener('input', (e) => {
            const target = e.target;
            if (!target) return;

            // 1. Dirty Form Tracker (ignore synthetic events from Ghost Render Shield)
            if (e.isTrusted && target.closest('form, #sheet-document-formats') && !target.closest('.search-bar')) window.isFormDirty = true;

            // 2. Auto-Expanding Notes & Textareas
            if (target.tagName === 'TEXTAREA') {
                target.style.height = 'auto';
                target.style.height = (target.scrollHeight) + 'px';
                return;
            }

            if (target.tagName === 'INPUT') {
                const id = (target.id || '').toLowerCase();
                
                // 3. Smart Uppercase Engine for Tax IDs
                if (!id.includes('search') && (id.includes('gst') || id.includes('ifsc') || id.includes('pan')) && target.type === 'text') {
                    const start = target.selectionStart;
                    target.value = target.value.toUpperCase();
                    if (start !== null) target.setSelectionRange(start, start);
                }

                // 4. GLOBAL DECIMAL SANITIZER (Replaces messy inline oninput code!)
                if (target.getAttribute('inputmode') === 'decimal' || target.classList.contains('row-qty') || target.classList.contains('row-rate')) {
                    
                    // 🚨 GBOARD SHIELD: Do not aggressively sanitize during backspace operations!
                    // This prevents the JS from rewriting the input while the keyboard is trying to delete, ending the "whole word delete" bug.
                    if (e.inputType !== 'deleteContentBackward' && e.inputType !== 'deleteWordBackward') {
                        const start = target.selectionStart;
                        const oldVal = target.value;
                        const newVal = target.value.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
                        
                        // Only update the DOM if the value actually required sanitization (saves CPU)
                        if (oldVal !== newVal) {
                            target.value = newVal;
                            // Restore cursor to prevent jumping to the end of the line
                            if (start !== null) target.setSelectionRange(start - 1, start - 1);
                        }
                    }

                    // 5. GLOBAL AUTO-CALCULATOR
                    // Automatically trigger the correct math engine based on where the user is typing!
                    if (target.closest('#form-sales') && window.UI && typeof window.UI.calcSalesTotals === 'function') {
                        window.UI.calcSalesTotals();
                    } else if (target.closest('#form-purchase') && window.UI && typeof window.UI.calcPurchaseTotals === 'function') {
                        window.UI.calcPurchaseTotals();
                    } else if (target.id === 'split-cash' || target.id === 'split-bank') {
                        if (typeof window.calcSplit === 'function') window.calcSplit();
                    }
                }
            }
        });

        // ENTERPRISE FIX 7: Smart Error Finder (Auto-scrolls to missing required fields!)
        document.addEventListener('invalid', (e) => {
            e.preventDefault(); 
            const target = e.target;
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            // 🚀 INLINE VALIDATION: Soft red background and inline text instead of a jarring popup
            target.style.borderColor = 'var(--md-error)';
            target.style.backgroundColor = 'rgba(186, 26, 26, 0.04)';
            
            // Remove any existing inline error message to prevent duplicates
            const existingError = target.parentNode.querySelector('.inline-error-msg');
            if (existingError) existingError.remove();

            // Inject the soft error message directly below the input
            const errorMsg = document.createElement('div');
            errorMsg.className = 'inline-error-msg';
            errorMsg.style.cssText = 'color: var(--md-error); font-size: 11px; font-weight: 700; margin-top: 4px; animation: nativeFadeIn 0.2s ease;';
            errorMsg.innerText = "⚠️ This field is required.";
            target.parentNode.appendChild(errorMsg);

            // Clean up the error visually the exact moment the user starts typing again!
            target.addEventListener('input', function clearError() {
                target.style.borderColor = '';
                target.style.backgroundColor = '';
                if (errorMsg.parentNode) errorMsg.remove();
                target.removeEventListener('input', clearError);
            });

            if (window.UI) window.UI.triggerHaptic('heavy');
        }, true);

        // (beforeunload exit guard is handled in app.js with open-form check)

        window.isFormDirty = false;
        document.addEventListener('submit', (e) => {
            if (e.defaultPrevented && e.target && e.target.dataset && e.target.dataset.submitting !== '1') return;
            const submitBtn = e.target.querySelector('button[type="submit"]');
            if (submitBtn) {
                if (submitBtn.classList.contains('btn-loading')) {
                    e.preventDefault();
                    return;
                }
                if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
                    document.activeElement.blur();
                }
                const originalText = submitBtn.innerHTML;
                submitBtn.setAttribute('data-original-text', originalText);
                submitBtn.style.width = submitBtn.offsetWidth + 'px';
                submitBtn.classList.add('btn-loading');
                submitBtn.innerHTML = `<svg style="width: 20px; height: 20px; animation: spin 1s linear infinite; color: white;" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" stroke-opacity="0.25"></circle><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>`;
                setTimeout(() => {
                    if (submitBtn.classList.contains('btn-loading')) {
                        submitBtn.disabled = false;
                        submitBtn.classList.remove('btn-loading');
                        submitBtn.innerHTML = submitBtn.getAttribute('data-original-text') || originalText;
                        submitBtn.style.width = '';
                        submitBtn.style.opacity = '1';
                    }
                }, 10000);
            }
        });
    },

    // ==========================================
    // 🚨 ENTERPRISE UPGRADE: SMART CHIPS & NUMPAD
    // ==========================================

    openNumpad: (inputElement, labelText) => {
        // Force native keyboard to hide first so they don't overlap!
        if (document.activeElement) document.activeElement.blur();
        if (UI.state.activeNumpadInput && UI.state.activeNumpadInput !== inputElement) {
            UI.state.activeNumpadInput.classList.remove('numpad-focused');
        }

        // Manually add the focus highlight class instead
        inputElement.classList.add('numpad-focused');
        
        UI.state.activeNumpadInput = inputElement;
        UI.state.numpadJustOpened = true;
        document.getElementById('numpad-label').innerText = labelText || "Enter Value";
        const liveValEl = document.getElementById('numpad-live-val');
        if (liveValEl) liveValEl.innerText = inputElement.value || '0';
        document.getElementById('custom-numpad').classList.add('active');
        document.body.classList.add('sollo-keypad-open');
        document.body.classList.add('numpad-open');
        setTimeout(() => {
            inputElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 300);
    },
    closeNumpad: () => {
        document.getElementById('custom-numpad').classList.remove('active');
        document.body.classList.remove('numpad-open');
        if (UI.state.activeNumpadInput) {
            UI.state.activeNumpadInput.classList.remove('numpad-focused');
            UI.state.activeNumpadInput.blur();
        }
        UI.state.activeNumpadInput = null;
        const active = document.activeElement;
        if (!active || !['INPUT', 'TEXTAREA'].includes(active.tagName)) {
            document.body.classList.remove('sollo-keypad-open');
        }
    },

    numpadPress: (key) => {
        const input = UI.state.activeNumpadInput;
        if (!input) return;
        
        // 🚀 TACTILE MECHANICAL HAPTIC THUD
        if (window.UI && window.UI.triggerHaptic) {
            window.UI.triggerHaptic(key === 'DONE' ? 'medium' : 'light');
        }
        if (key === 'DONE' && typeof window.playPopSound === 'function') window.playPopSound();
        else if (typeof window.playTickSound === 'function') window.playTickSound();

        if (key === 'DONE') {
            UI.closeNumpad();
            return;
        }

        let currentVal = String(input.value);

        // 🚨 CRITICAL UX FIX: If this is the very first key pressed after opening, wipe the old number clean!
        // (Unless they pressed Backspace, in which case we just delete one digit normally)
        if (UI.state.numpadJustOpened && key !== 'BKSP') {
            currentVal = ''; 
        }
        UI.state.numpadJustOpened = false; // Turn off the flag after the first tap

        if (key === 'CLEAR') {
            input.value = '0';
            UI.state.numpadJustOpened = true;
            const liveEl = document.getElementById('numpad-live-val');
            if (liveEl) liveEl.innerText = '0';
            input.dispatchEvent(new Event('input', { bubbles: true }));
            return;
        }
        if (key === 'NEXT') {
            const scope = input.closest('.activity-screen.open, .bottom-sheet.open') || document;
            const fields = Array.from(scope.querySelectorAll('input.row-qty, input.row-rate, input[onclick*="openNumpad"], input[inputmode="decimal"]')).filter(el => !el.disabled && el.offsetParent !== null && !el.closest('.hidden'));
            const idx = fields.indexOf(input);
            if (idx > -1 && idx + 1 < fields.length) {
                const nextEl = fields[idx + 1];
                const nextLbl = nextEl.classList.contains('row-qty') ? 'Quantity' : (nextEl.classList.contains('row-rate') ? 'Rate (₹)' : (nextEl.closest('.form-group')?.querySelector('label')?.innerText || nextEl.placeholder || 'Enter Value'));
                UI.openNumpad(nextEl, nextLbl);
            } else {
                UI.closeNumpad();
            }
            return;
        }
        if (key === 'BKSP') {
            let sliced = currentVal.slice(0, -1);
            input.value = (sliced === '' || sliced === '-') ? '0' : sliced;
        } else {
            if (key === '.' && currentVal.includes('.')) return; 
            if (key === '.' && currentVal === '') {
                input.value = '0.';
            } else if (currentVal === '0' && key !== '.') {
                input.value = key;
            } else {
                input.value = currentVal + key;
            }
        }
        
        // 🚨 ENTERPRISE FIX: Enforce HTML 'Max' limits on the Custom Numpad!
        if (input.hasAttribute('max')) {
            const maxVal = parseFloat(input.getAttribute('max'));
            if (parseFloat(input.value) > maxVal) {
                input.value = maxVal; // Hard-cap the visual number instantly
                if (window.Utils) window.Utils.showToast(`Maximum allowed is ${maxVal}`);
                if (window.UI) window.UI.triggerHaptic('heavy');
            }
        }
        
        const liveEl = document.getElementById('numpad-live-val');
        if (liveEl) liveEl.innerText = input.value || '0';
        // Force the app's calculation engine to recalculate the totals instantly!
        input.dispatchEvent(new Event('input', { bubbles: true }));
    },

    // --- ENTERPRISE UPGRADE: SYSTEM-AWARE DARK MODE ---
    initTheme: function() {
        const metaTheme = document.getElementById('meta-theme-color');
        const savedTheme = localStorage.getItem('sollo_theme_preference');
        const systemPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

        // 🚨 BUG FIX: Respect the user's manual choice FIRST. If none exists, fallback to the OS!
        const spEl = document.getElementById('splash-screen');
        const splashActive = !!(spEl && !spEl.classList.contains('hidden') && !spEl.classList.contains('fade-out'));
        if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
            document.body.classList.add('dark-mode');
            if (metaTheme && !splashActive) metaTheme.setAttribute('content', '#000000');
        } else {
            document.body.classList.remove('dark-mode');
            if (metaTheme && !splashActive) metaTheme.setAttribute('content', '#F7F9FC');
        }

        // The Live OS Listener: Only auto-switch if the user HAS NOT manually locked a preference
        if (window.matchMedia) {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
                if (!localStorage.getItem('sollo_theme_preference')) {
                    if (event.matches) {
                        document.body.classList.add('dark-mode');
                        if (metaTheme) metaTheme.setAttribute('content', '#000000');
                    } else {
                        document.body.classList.remove('dark-mode');
                        if (metaTheme) metaTheme.setAttribute('content', '#ffffff');
                    }
                }
            });
        }
    },

    toggleDarkMode: function() {
        const applyToggle = () => {
            const isDark = document.body.classList.toggle('dark-mode');
            localStorage.setItem('sollo_theme_preference', isDark ? 'dark' : 'light');
            UI.setStatusBarColor(isDark ? '#121212' : '#FFFFFF');
            UI._dashDirty = true;
            if (UI._lastChartData) UI._pendingChartData = UI._lastChartData;
            if (document.getElementById('tab-dashboard') && document.getElementById('tab-dashboard').classList.contains('active-screen')) {
                if (typeof window.UI.renderDashboard === 'function') window.UI.renderDashboard();
            }
        };
        if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('medium');
        if (!document.startViewTransition) {
            applyToggle();
            return;
        }
        const xy = window._solloLastTapXY || { x: window.innerWidth - 48, y: 56 };
        const maxR = Math.hypot(Math.max(xy.x, window.innerWidth - xy.x), Math.max(xy.y, window.innerHeight - xy.y));
        document.documentElement.classList.add('sollo-theme-ripple');
        const vt = document.startViewTransition(applyToggle);
        vt.ready.then(() => {
            document.documentElement.animate(
                { clipPath: [`circle(0px at ${xy.x}px ${xy.y}px)`, `circle(${Math.ceil(maxR)}px at ${xy.x}px ${xy.y}px)`] },
                { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
            );
        }).catch(() => {});
        vt.finished.finally(() => {
            document.documentElement.classList.remove('sollo-theme-ripple');
        });
    },

    triggerError: (elementId) => {
        const el = document.getElementById(elementId);
        if (el) {
            el.classList.remove('shake-error');
            void el.offsetWidth; 
            el.classList.add('shake-error');
            if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('error');
            if (typeof window.playErrorSound === 'function') window.playErrorSound();
            setTimeout(() => el.classList.remove('shake-error'), 500);
        }
    },

    resetStatusBarColor: () => {
        const isDark = document.body.classList.contains('dark-mode');
        UI.setStatusBarColor(isDark ? '#121212' : '#FFFFFF');
    },
    setStatusBarColor: (color) => {
        const hex = String(color || '#FFFFFF').trim();
        const metaTheme = document.getElementById('meta-theme-color');
        if (metaTheme) metaTheme.setAttribute('content', hex);
        if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.StatusBar) {
            const sb = window.Capacitor.Plugins.StatusBar;
            const clean = hex.replace('#', '');
            let isLightBg = !document.body.classList.contains('dark-mode');
            if (/^[0-9a-fA-F]{6}$/.test(clean)) {
                const r = parseInt(clean.slice(0, 2), 16);
                const g = parseInt(clean.slice(2, 4), 16);
                const b = parseInt(clean.slice(4, 6), 16);
                isLightBg = ((r * 299) + (g * 587) + (b * 114)) / 1000 > 140;
            }
            const safeHex = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : (isLightBg ? '#FFFFFF' : '#121212');
            sb.setOverlaysWebView({ overlay: false }).catch(() => {});
            sb.setBackgroundColor({ color: safeHex }).catch(() => {});
            sb.setStyle({ style: isLightBg ? 'LIGHT' : 'DARK' }).catch(() => {});
            if (window.SolloNativeBars && window.SolloNativeBars.setNavBar) {
                const isSplash = safeHex.toLowerCase() === '#070d1b';
                const navDark = isSplash || document.body.classList.contains('dark-mode');
                const navHex = isSplash ? '#070d1b' : (navDark ? '#121212' : '#FFFFFF');
                try { window.SolloNativeBars.setNavBar(navHex, !navDark); } catch (e) {}
            }
        }
    },


    // --- NATIVE SCROLLING (ENTERPRISE INFINITE SCROLL) ---
    renderVirtualList: (container, dataArray, renderRowFn, emptyStateHTML) => {
        if (!container) return;
        
        // Stop any leftover animation frames
        if (container.renderToken) cancelAnimationFrame(container.renderToken);

        if (!dataArray || dataArray.length === 0) {
            container.innerHTML = emptyStateHTML;
            if (container._scrollHandler && container._scrollParent) {
                container._scrollParent.removeEventListener('scroll', container._scrollHandler);
            }
            return;
        }
        
        // 🚨 1. PROGRESSIVE BATCH RENDERER (Infinite Scroll)
        // Completely eliminates the "cut off at the bottom" scrollbar bug!
        const CHUNK_SIZE = 25; 
        let currentIndex = 0;
        
        // Draw the first batch immediately
        const initialChunk = dataArray.slice(0, CHUNK_SIZE);
        container.innerHTML = initialChunk.map(item => renderRowFn(item)).join('');
        currentIndex = CHUNK_SIZE;

        const scrollParent = container.closest('.main-content, .activity-content, .bottom-sheet, [style*="overflow-y: auto"]') || window;
        container._scrollParent = scrollParent; 

        // 🚨 2. THROTTLED SCROLL OBSERVER
        if (container._scrollHandler) {
            scrollParent.removeEventListener('scroll', container._scrollHandler);
        }
        
        let isFetching = false;
        
        container._scrollHandler = () => {
            if (currentIndex >= dataArray.length || isFetching) return;
            
            const scrollTop = (scrollParent === window) ? window.scrollY : scrollParent.scrollTop;
            const viewportHeight = (scrollParent === window) ? window.innerHeight : scrollParent.clientHeight;
            const scrollHeight = (scrollParent === window) ? document.documentElement.scrollHeight : scrollParent.scrollHeight;

            // If user scrolls within 600px of the bottom, instantly append the next batch
            if (scrollTop + viewportHeight >= scrollHeight - 600) {
                isFetching = true;
                // Use requestAnimationFrame so we don't freeze the scrolling thread
                requestAnimationFrame(() => {
                    const nextChunk = dataArray.slice(currentIndex, currentIndex + CHUNK_SIZE);
                    
                    // High-performance DOM insertion
                    const fragment = document.createElement('div');
                    fragment.innerHTML = nextChunk.map(item => renderRowFn(item)).join('');
                    
                    while (fragment.firstChild) {
                        container.appendChild(fragment.firstChild);
                    }
                    
                    currentIndex += CHUNK_SIZE;
                    isFetching = false;
                });
            }
        };
        
        scrollParent.addEventListener('scroll', container._scrollHandler, { passive: true });
    },
    // --- END OF NEW CODE ---
    
    // ==========================================
    // LIVE BANK BALANCE CALCULATOR
    // ==========================================
    renderBankBalances: () => {
        const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
        const accFirmMatch = (r) => !activeFirmId || !r.firmId || String(r.firmId) === String(activeFirmId);
        const accounts = (UI.state.rawData.accounts || []).filter(accFirmMatch);
        const receipts = (UI.state.rawData.cashbook || []).filter(accFirmMatch);
        const container = document.getElementById('bank-balances-container');
        if (!container) return;
        const defaultCashId = window.getCashAccountId ? window.getCashAccountId(activeFirmId || 'firm1') : 'cash';
        const isCashIdFn = window.isCashAccountId || ((id) => !id || String(id) === 'cash' || String(id).startsWith('cash_'));
        const displayAccounts = [...accounts];
        if (!displayAccounts.find(a => String(a.id) === defaultCashId || isCashIdFn(a.id))) {
            displayAccounts.unshift({ id: defaultCashId, name: 'Cash Drawer', type: 'Cash', openingBalance: 0 });
        }
        const toP = (v) => Math.round((parseFloat(v) || 0) * 100);
        const fromP = (p) => { const n = Math.round(p) / 100; return Object.is(n, -0) ? 0 : n; };
        const balanceMap = {};
        receipts.forEach(r => {
            const targetId = isCashIdFn(r.accountId) ? defaultCashId : String(r.accountId);
            if (!balanceMap[targetId]) balanceMap[targetId] = 0;
            const amtP = Math.abs(toP(r.amount));
            if (r.type === 'in') balanceMap[targetId] += amtP;
            else if (r.type === 'out') balanceMap[targetId] -= amtP;
        });
        let html = '';
        let totalLiquidPaise = 0;
        displayAccounts.forEach(acc => {
            const accKey = String(acc.id);
            const balPaise = toP(acc.openingBalance) + (balanceMap[accKey] || 0);
            let balance = fromP(balPaise);
            totalLiquidPaise += balPaise;
            const color = balance >= 0 ? 'var(--md-success)' : 'var(--md-error)';
            const clickAction = `app.openAccountLedger('${accKey}')`;
            const isCash = isCashIdFn(accKey) || String(acc.type || '').toLowerCase() === 'cash';
            const icon = isCash ? 'payments' : 'account_balance';
            const safeAccName = (window.Utils && window.Utils.sanitizeHTML) ? window.Utils.sanitizeHTML(acc.name) : (window.escHtml ? window.escHtml(acc.name) : acc.name);
            const rawAccNo = String(acc.accountNumber || '').trim();
            const maskedAccNo = rawAccNo ? (rawAccNo.length > 4 ? '••••' + rawAccNo.slice(-4) : rawAccNo) : '';
            const rawSub = isCash ? (isCashIdFn(accKey) ? 'Cash Drawer' : 'Cash Account') : ((acc.type || 'Bank') + (maskedAccNo ? ' • ' + maskedAccNo : ' Account'));
            const safeSub = (window.Utils && window.Utils.sanitizeHTML) ? window.Utils.sanitizeHTML(rawSub) : (window.escHtml ? window.escHtml(rawSub) : rawSub);
            const iconBg = isCash ? 'rgba(20, 108, 46, 0.08)' : 'rgba(0, 97, 164, 0.08)';
            const iconColor = isCash ? '#16a34a' : '#0061a4';
            html += `
                <div class="m3-card tap-target" onclick="${clickAction}" style="display: flex; align-items: center; gap: 16px; padding: 16px; margin-bottom: 10px; border-radius: 12px; border: 1px solid var(--md-outline-variant); background: var(--md-surface); box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                    <div class="icon-circle" style="background: ${iconBg}; color: ${iconColor}; width: 44px; height: 44px; flex-shrink: 0; border-radius: 10px; display: flex; justify-content: center; align-items: center; box-shadow: none;">
                        <span class="material-symbols-outlined" style="font-size: 22px;">${icon}</span>
                    </div>
                    <div style="flex: 1; min-width: 0; overflow: hidden;">
                        <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 4px;">${safeAccName}</strong>
                        <small style="font-size: 12px; font-weight: 600; color: var(--md-text-muted);">${safeSub}</small>
                    </div>
                    <div style="text-align: right; flex-shrink: 0; display: flex; align-items: center; gap: 8px;">
                        <strong style="font-size: 16px; color: ${color};">&#8377;${balance.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</strong>
                        <span class="material-symbols-outlined" style="color: var(--md-outline); font-size: 20px;">chevron_right</span>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
        const totalLiquid = fromP(totalLiquidPaise);
        const totalBadge = document.getElementById('ws-bank-total-badge');
        if (totalBadge) {
            totalBadge.textContent = `${totalLiquid < 0 ? '-' : ''}\u20B9${Math.abs(totalLiquid).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            totalBadge.style.color = totalLiquid >= 0 ? 'var(--md-success)' : 'var(--md-error)';
        }
        const firmMatch = (r) => !activeFirmId || !r.firmId || String(r.firmId) === String(activeFirmId);
        const setCount = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = Number(val || 0).toLocaleString('en-IN'); };
        const firmLedgers = (UI.state.rawData.ledgers || []).filter(firmMatch);
        setCount('ws-count-products', (UI.state.rawData.items || []).filter(firmMatch).length);
        setCount('ws-count-customers', firmLedgers.filter(l => String(l.type || '').toLowerCase() === 'customer').length);
        setCount('ws-count-suppliers', firmLedgers.filter(l => String(l.type || '').toLowerCase() === 'supplier').length);
        setCount('ws-count-contacts', firmLedgers.length);
        setCount('ws-count-expenses', (UI.state.rawData.expenses || []).filter(firmMatch).length);
        if (typeof window.getAllRecords === 'function') {
            window.getAllRecords('adjustments').then(rows => {
                setCount('ws-count-adjustments', (rows || []).filter(firmMatch).length);
            }).catch(() => {});
        }
    },

    updateSettingsHealth: () => {
        const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
        const raw = (UI.state && UI.state.rawData) ? UI.state.rawData : {};
        const firmMatch = (r) => !activeFirmId || !r.firmId || String(r.firmId) === String(activeFirmId);
        const ageEl = document.getElementById('settings-backup-age');
        if (ageEl) {
            const firmBackupKey = `sollo_last_backup_${activeFirmId || 'firm1'}`;
            const rawTs = parseInt(localStorage.getItem(firmBackupKey) || localStorage.getItem('sollo_last_backup') || '0', 10);
            if (!rawTs || isNaN(rawTs)) {
                ageEl.textContent = 'Last Backup: Never (Overdue!)';
                ageEl.style.color = 'var(--md-error)';
            } else {
                const days = Math.max(0, Math.floor((Date.now() - rawTs) / 86400000));
                ageEl.textContent = days === 0 ? 'Last Backup: Today' : (days === 1 ? 'Last Backup: Yesterday' : (days > 7 ? `Last Backup: ${days}d ago (Overdue!)` : `Last Backup: ${days}d ago`));
                ageEl.style.color = days <= 7 ? 'var(--md-success)' : 'var(--md-error)';
            }
        }
        const gAccEl = document.getElementById('settings-google-account');
        const gDiscBtn = document.getElementById('btn-cloud-disconnect');
        const gEmail = localStorage.getItem('sollo_google_email') || '';
        const gNativeOn = localStorage.getItem('sollo_native_google_connected') === '1';
        const gHasToken = typeof gapi !== 'undefined' && gapi.client && gapi.client.getToken && gapi.client.getToken() !== null;
        const gConnected = !!(gEmail || gNativeOn || gHasToken);
        if (gAccEl) {
            gAccEl.textContent = gEmail ? gEmail : (gConnected ? 'Google Drive Connected' : 'Not connected');
            gAccEl.style.color = gConnected ? 'var(--md-on-surface)' : 'var(--md-text-muted)';
        }
        if (gDiscBtn) {
            gDiscBtn.classList.toggle('hidden', !gConnected);
        }
        const sumEl = document.getElementById('settings-db-summary');
        if (sumEl) {
            const bills = (raw.sales || []).filter(firmMatch).length + (raw.purchases || []).filter(firmMatch).length;
            const items = (raw.items || []).filter(firmMatch).length;
            const parties = (raw.ledgers || []).filter(firmMatch).length;
            sumEl.textContent = `${bills.toLocaleString('en-IN')} Bills • ${items.toLocaleString('en-IN')} Items • ${parties.toLocaleString('en-IN')} Parties`;
        }
        const trashEl = document.getElementById('settings-trash-count');
        if (trashEl && typeof window.getAllRecords === 'function') {
            window.getAllRecords('trash').then(rows => {
                const cnt = (rows || []).filter(firmMatch).length;
                trashEl.textContent = cnt.toLocaleString('en-IN');
                trashEl.classList.toggle('hidden', cnt <= 0);
            }).catch(() => {});
        }
        const storTxt = document.getElementById('settings-storage-text');
        const storBar = document.getElementById('settings-storage-bar');
        if (storTxt && storBar && navigator.storage && navigator.storage.estimate) {
            navigator.storage.estimate().then(est => {
                const usedBytes = est.usage || 0;
                const quotaBytes = est.quota || 0;
                const fmtSize = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
                const pct = quotaBytes > 0 ? Math.min(100, (usedBytes / quotaBytes) * 100) : 0;
                storTxt.textContent = quotaBytes > 0 ? `${fmtSize(usedBytes)} / ${fmtSize(quotaBytes)} (${pct.toFixed(1)}%)` : `${fmtSize(usedBytes)} used`;
                storBar.style.width = Math.max(pct > 0 ? 2 : 0, pct).toFixed(1) + '%';
                storBar.style.background = pct >= 90 ? 'var(--md-error)' : (pct >= 75 ? '#f59e0b' : 'var(--md-primary)');
            }).catch(() => { storTxt.textContent = 'Unavailable'; });
        }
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
    _syncBodyOverflow: () => {
        if (!document.querySelector('.bottom-sheet.open, .activity-screen.open, #sheet-party-due-aging, #in-app-pdf-viewer, #in-app-excel-viewer, [id^="ai-analytics-modal-"]')) {
            document.body.style.overflow = '';
        } else {
            document.body.style.overflow = 'hidden';
        }
    },
    showSuccess: () => {
        window.isFormDirty = false;
        if (typeof window._solloSkipActiveVT === 'function') window._solloSkipActiveVT();
        if (UI.state) {
            UI.state.lastClickedCard = null;
            UI.state.lastOpenedCard = null;
            UI.state.lastTappedTrigger = null;
        }
        document.querySelectorAll('.activity-screen, .bottom-sheet, [id^="ai-analytics-modal-"], .sub-modal-overlay').forEach(el => {
            el._morphSource = null;
        });
        document.querySelectorAll('.btn-loading').forEach(btn => {
            btn.classList.remove('btn-loading');
            btn.classList.add('btn-success');
            setTimeout(() => {
                btn.classList.remove('btn-success');
                if (btn.hasAttribute('data-original-text')) {
                    btn.innerHTML = btn.getAttribute('data-original-text');
                    btn.style.width = '';
                }
            }, 400);
        });
        const el = document.getElementById('success-animation');
        if (el) {
            if (!document.getElementById('sollo-gpay-style')) {
                const st = document.createElement('style');
                st.id = 'sollo-gpay-style';
                st.textContent = '@keyframes solloGpayPop{0%{transform:scale(0.45);opacity:0}70%{transform:scale(1.08);opacity:1}100%{transform:scale(1);opacity:1}}@keyframes solloGpayRing{0%{transform:scale(0.85);opacity:0.75}100%{transform:scale(1.55);opacity:0}}@keyframes solloGpayTick{100%{stroke-dashoffset:0}}@keyframes solloGpayLabel{0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:translateY(0)}}';
                document.head.appendChild(st);
            }
            clearTimeout(UI._successFadeTimer);
            clearTimeout(UI._successHideTimer);
            const isDark = document.body.classList.contains('dark-mode');
            el.style.cssText = `position:fixed;inset:0;width:100vw;height:100vh;background:${isDark ? '#0f1115' : '#ffffff'};z-index:2000001;display:flex;justify-content:center;align-items:center;pointer-events:none;opacity:1;transition:opacity 0.22s ease;`;
            el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:16px;"><div style="position:relative;width:92px;height:92px;display:flex;align-items:center;justify-content:center;"><span style="position:absolute;inset:0;border-radius:50%;border:3px solid #22c55e;opacity:0;animation:solloGpayRing 0.65s cubic-bezier(0.22,1,0.36,1) 0.1s forwards;"></span><div style="width:84px;height:84px;border-radius:50%;background:linear-gradient(135deg,#22c55e,#16a34a);box-shadow:0 12px 28px rgba(22,163,74,0.35);display:flex;align-items:center;justify-content:center;animation:solloGpayPop 0.36s cubic-bezier(0.34,1.56,0.64,1) forwards;"><svg viewBox="0 0 52 52" style="width:44px;height:44px;"><path d="M13.5 27.5l8 8 17-17.5" fill="none" stroke="#ffffff" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" style="stroke-dasharray:54;stroke-dashoffset:54;animation:solloGpayTick 0.32s cubic-bezier(0.22,1,0.36,1) 0.16s forwards;"/></svg></div></div><div style="font-size:18px;font-weight:800;letter-spacing:-0.2px;color:${isDark ? '#f8fafc' : '#0f172a'};opacity:0;animation:solloGpayLabel 0.28s ease 0.2s forwards;">Saved</div></div>`;
            el.classList.remove('hidden');
            UI._successFadeTimer = setTimeout(() => {
                el.style.opacity = '0';
                UI._successHideTimer = setTimeout(() => { el.classList.add('hidden'); el.style.display = 'none'; }, 220);
            }, 920);
        }
    },
    showDeleted: () => {
        window.isFormDirty = false;
        if (typeof window._solloSkipActiveVT === 'function') window._solloSkipActiveVT();
        if (UI.state) {
            UI.state.lastClickedCard = null;
            UI.state.lastOpenedCard = null;
            UI.state.lastTappedTrigger = null;
        }
        document.querySelectorAll('.activity-screen, .bottom-sheet, [id^="ai-analytics-modal-"], .sub-modal-overlay').forEach(s => {
            s._morphSource = null;
        });
        const el = document.getElementById('success-animation');
        if (!el) return;
        if (!document.getElementById('sollo-gpay-style')) {
            const st = document.createElement('style');
            st.id = 'sollo-gpay-style';
            st.textContent = '@keyframes solloGpayPop{0%{transform:scale(0.45);opacity:0}70%{transform:scale(1.08);opacity:1}100%{transform:scale(1);opacity:1}}@keyframes solloGpayRing{0%{transform:scale(0.85);opacity:0.75}100%{transform:scale(1.55);opacity:0}}@keyframes solloGpayTick{100%{stroke-dashoffset:0}}@keyframes solloGpayLabel{0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:translateY(0)}}';
            document.head.appendChild(st);
        }
        clearTimeout(UI._successFadeTimer);
        clearTimeout(UI._successHideTimer);
        if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('delete');
        if (typeof window.playDeleteSound === 'function') window.playDeleteSound();
        const isDark = document.body.classList.contains('dark-mode');
        el.style.cssText = `position:fixed;inset:0;width:100vw;height:100vh;background:${isDark ? '#0f1115' : '#ffffff'};z-index:2000001;display:flex;justify-content:center;align-items:center;pointer-events:none;opacity:1;transition:opacity 0.22s ease;`;
        el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:16px;"><div style="position:relative;width:92px;height:92px;display:flex;align-items:center;justify-content:center;"><span style="position:absolute;inset:0;border-radius:50%;border:3px solid #ef4444;opacity:0;animation:solloGpayRing 0.65s cubic-bezier(0.22,1,0.36,1) 0.1s forwards;"></span><div style="width:84px;height:84px;border-radius:50%;background:linear-gradient(135deg,#ef4444,#b91c1c);box-shadow:0 12px 28px rgba(185,28,28,0.35);display:flex;align-items:center;justify-content:center;animation:solloGpayPop 0.36s cubic-bezier(0.34,1.56,0.64,1) forwards;"><span class="material-symbols-outlined" style="font-size:40px;color:#ffffff;">delete</span></div></div><div style="font-size:18px;font-weight:800;letter-spacing:-0.2px;color:${isDark ? '#f8fafc' : '#0f172a'};opacity:0;animation:solloGpayLabel 0.28s ease 0.2s forwards;">Deleted</div></div>`;
        el.classList.remove('hidden');
        UI._successFadeTimer = setTimeout(() => {
            el.style.opacity = '0';
            UI._successHideTimer = setTimeout(() => { el.classList.add('hidden'); el.style.display = 'none'; }, 220);
        }, 920);
    },

    hideSplash: () => {
        const splash = document.getElementById('splash-screen');
        if (splash && !splash.dataset.hiding) {
            splash.dataset.hiding = '1';
            const elapsed = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 1750;
            const waitMs = Math.max(1200, Math.round(2100 - elapsed));
            setTimeout(() => {
                if (UI.safeResizeChart) {
                    try { UI.safeResizeChart(false); } catch (e) {}
                }
                splash.classList.add('splash-content-out');
                setTimeout(() => {
                    UI.resetStatusBarColor();
                    const dash = document.getElementById('tab-dashboard');
                    if (dash) {
                        dash.classList.add('dashboard-reveal');
                        setTimeout(() => dash.classList.remove('dashboard-reveal'), 420);
                    }
                    splash.style.pointerEvents = 'none';
                    splash.classList.add('fade-out');
                    setTimeout(() => splash.classList.add('hidden'), 300);
                }, 120);
            }, waitMs);
        }
    },

    switchTab: (tabId, title, navElement, direction = null) => {
        const bttTab = document.getElementById('sollo-back-to-top');
        if (bttTab) bttTab.classList.remove('visible');
        const doSwitch = () => {
            document.querySelectorAll('.screen-section').forEach(el => {
                el.classList.remove('active-screen');
                el.classList.add('hidden'); 
            });

            const target = document.getElementById(tabId);
            if(target) {
                target.classList.remove('hidden');
                target.classList.add('active-screen');
                try {
                    localStorage.setItem('sollo_last_tab', JSON.stringify({ tabId: tabId, title: title || '', navId: navElement && navElement.id ? navElement.id : '', ts: Date.now() }));
                } catch (e) {}
            }

            if (navElement) {
                document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
                navElement.classList.add('active');
            }

            UI.state.applyDashboardDateToDocuments = false;
            
            const resetNavState = () => {
                const bNav = document.querySelector('.bottom-nav');
                if (bNav) bNav.classList.remove('nav-hidden');
                const mainContainer = document.querySelector('.main-content');
                if (mainContainer) {
                    mainContainer.scrollTop = (tabId === 'tab-dashboard' && typeof window._savedDashScroll === 'number') ? window._savedDashScroll : 0;
                }
            };
            resetNavState();

            if (tabId === 'tab-dashboard') UI.renderDashboard(false);
            else if (tabId === 'tab-documents') { UI.applyFilters('sales'); UI.applyFilters('purchases'); }
            else if (tabId === 'tab-cashbook') UI.applyFilters('cashbook');
            else if (tabId === 'tab-expenses') UI.applyFilters('expenses');
            else if (tabId === 'tab-masters') UI.applyFilters('masters');
            else if (tabId === 'tab-timeline') UI.applyFilters('timeline');
            else if (tabId === 'tab-menu' && UI.updateSettingsHealth) UI.updateSettingsHealth();
        };

        if (document.startViewTransition) {
            if (direction && direction !== 'none') document.documentElement.classList.add(`slide-${direction}`);
            const transition = document.startViewTransition(doSwitch);
            transition.finished.catch(() => {}).finally(() => {
                document.documentElement.classList.remove('slide-left', 'slide-right');
                const bNav = document.querySelector('.bottom-nav');
                if (bNav) bNav.classList.remove('nav-hidden');
                const mainContainer = document.querySelector('.main-content');
                if (mainContainer) {
                    mainContainer.scrollTop = (tabId === 'tab-dashboard' && typeof window._savedDashScroll === 'number') ? window._savedDashScroll : 0;
                    if (tabId === 'tab-dashboard') window._savedDashScroll = null;
                }
                if (tabId === 'tab-dashboard' && UI.safeResizeChart) {
                    requestAnimationFrame(() => UI.safeResizeChart());
                }
            });
        } else {
            doSwitch();
            const bNav = document.querySelector('.bottom-nav');
            if (bNav) bNav.classList.remove('nav-hidden');
            const mainContainer = document.querySelector('.main-content');
            if (mainContainer) {
                mainContainer.scrollTop = (tabId === 'tab-dashboard' && typeof window._savedDashScroll === 'number') ? window._savedDashScroll : 0;
                if (tabId === 'tab-dashboard') window._savedDashScroll = null;
            }
            if (tabId === 'tab-dashboard' && UI.safeResizeChart) {
                requestAnimationFrame(() => UI.safeResizeChart());
            }
        }
    },


    openActivity: (activityId) => {
        const a = document.getElementById(activityId);
        if(!a) return;
        if (a.classList.contains('open')) {
            const currentZ = parseInt(window.getComputedStyle(a).zIndex, 10) || 0;
            let highestOtherZ = 0;
            document.querySelectorAll('.activity-screen.open, .bottom-sheet.open, #sheet-party-due-aging').forEach(el => {
                if (el === a) return;
                const z = parseInt(window.getComputedStyle(el).zIndex, 10) || 0;
                if (z > highestOtherZ) highestOtherZ = z;
            });
            if (highestOtherZ >= currentZ) {
                if (window.pushSolloHistoryState) window.pushSolloHistoryState();
                const bttBtn = document.getElementById('sollo-back-to-top');
                if (bttBtn) bttBtn.classList.remove('visible');
                a.style.zIndex = Math.max(4000, highestOtherZ) + 10;
                document.body.style.overflow = 'hidden';
                const scrollArea = a.querySelector('.activity-content');
                if (scrollArea) scrollArea.scrollTop = 0;
                a.style.transition = 'none';
                a.classList.remove('open');
                void a.offsetWidth;
                a.style.transition = '';
                requestAnimationFrame(() => {
                    a.classList.add('open');
                });
            }
            return;
        }
        if (window.pushSolloHistoryState) window.pushSolloHistoryState();
        const bttBtn = document.getElementById('sollo-back-to-top');
        if (bttBtn) bttBtn.classList.remove('visible');
        const mainScrollEl = document.querySelector('.main-content');
        if (mainScrollEl) a.dataset.prevMainScroll = String(mainScrollEl.scrollTop);
        // 🚨 STABILITY FIX: The Ghost Scroll Shield!
        // Prevent newly opened forms from starting halfway scrolled down!
        const scrollArea = a.querySelector('.activity-content');
        if (scrollArea) scrollArea.scrollTop = 0;

        const applyOpen = () => {
            let highestZ = 4000;
            document.querySelectorAll('.activity-screen.open, .bottom-sheet.open, #sheet-party-due-aging').forEach(el => {
                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                if (!isNaN(z) && z > highestZ) highestZ = z;
            });
            a.style.zIndex = highestZ + 10;

            a.classList.remove('hidden'); 
            a.style.display = 'flex'; 
            document.body.style.overflow = 'hidden';
            void a.offsetWidth; 
            
            requestAnimationFrame(() => {
                a.classList.add('open');
            });
            
            if (activityId === 'activity-sales-form') {
                UI.state.activeActivity = 'sales';
            } else if (activityId === 'activity-purchase-form') {
                UI.state.activeActivity = 'purchase';
            } else if (activityId === 'activity-payment-in-form' && (!window.app || !window.app.state.currentReceiptId)) {
                const disp = document.getElementById('pay-in-bills-display');
                if (disp) { disp.innerText = 'Advance / On Account'; disp.style.color = 'var(--md-text-muted)'; }
            } else if (activityId === 'activity-payment-out-form' && (!window.app || !window.app.state.currentReceiptId)) {
                const disp = document.getElementById('pay-out-bills-display');
                if (disp) { disp.innerText = 'Advance / On Account'; disp.style.color = 'var(--md-text-muted)'; }
            }
        };

        const rawTap = (UI.state.lastTappedTrigger && (Date.now() - (UI.state.lastTappedAt || 0) < 2500)) ? UI.state.lastTappedTrigger : null;
        const recentTap = (rawTap && !rawTap.closest('.drilldown-close-btn, [onclick*="closeActivity"], [onclick*="closeBottomSheet"]')) ? rawTap : null;
        const morphCard = (UI.state.lastClickedCard && UI.state.lastClickedCard.isConnected && UI.state.lastClickedCard.offsetParent !== null) ? UI.state.lastClickedCard : ((recentTap && recentTap.isConnected && recentTap.offsetParent !== null) ? recentTap : null);
        UI.state.lastClickedCard = null;
        UI.state.lastTappedTrigger = null;
        if (document.startViewTransition && morphCard) {
            const card = morphCard;
            a._morphSource = card;
            UI.state.lastOpenedCard = card;
            let highestZ = 4000;
            document.querySelectorAll('.activity-screen.open, .bottom-sheet.open, #sheet-party-due-aging').forEach(el => {
                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                if (!isNaN(z) && z > highestZ) highestZ = z;
            });
            if (activityId === 'activity-sales-form') UI.state.activeActivity = 'sales';
            else if (activityId === 'activity-purchase-form') UI.state.activeActivity = 'purchase';
            else if (activityId === 'activity-payment-in-form' && (!window.app || !window.app.state.currentReceiptId)) {
                const disp = document.getElementById('pay-in-bills-display');
                if (disp) { disp.innerText = 'Advance / On Account'; disp.style.color = 'var(--md-text-muted)'; }
            } else if (activityId === 'activity-payment-out-form' && (!window.app || !window.app.state.currentReceiptId)) {
                const disp = document.getElementById('pay-out-bills-display');
                if (disp) { disp.innerText = 'Advance / On Account'; disp.style.color = 'var(--md-text-muted)'; }
            }
            a.style.zIndex = highestZ + 10;
            a.classList.remove('hidden');
            a.style.display = 'flex';
            document.body.style.overflow = 'hidden';
            requestAnimationFrame(() => {
                if (!a.isConnected || a.classList.contains('open')) return;
                const morphSeq = (UI._morphSeq = (UI._morphSeq || 0) + 1);
                document.documentElement.classList.remove('morph-close', 'morph-close-row', 'morph-close-sheet');
                document.documentElement.classList.add('morph-open');
                card.style.viewTransitionName = 'app-morph';
                a.style.viewTransitionName = '';
                const transition = document.startViewTransition(() => {
                    card.style.viewTransitionName = '';
                    a.style.viewTransitionName = 'app-morph';
                    a.style.setProperty('transition', 'none', 'important');
                    a.style.setProperty('animation', 'none', 'important');
                    a.classList.add('open');
                });
                const clearActOpen = () => {
                    if (UI._morphSeq === morphSeq) document.documentElement.classList.remove('morph-open');
                    a.style.viewTransitionName = '';
                    a.style.removeProperty('transition');
                    a.style.removeProperty('animation');
                };
                transition.finished.then(clearActOpen).catch(() => {
                    card.style.viewTransitionName = '';
                    clearActOpen();
                });
            });
        } else {
            a._morphSource = null;
            applyOpen();
        }
    },

    closeActivity: async (activityId) => {
        // 🚨 BUG FIX: Force the custom Numpad to close if the user exits the screen!
        if (typeof UI !== 'undefined' && UI.closeNumpad) {
            UI.closeNumpad();
        }

        // 🚨 STABILITY FIX: The Orphaned Keyboard & Ghost Calendar Shield!
        if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
            document.activeElement.blur();
        }
        if (typeof flatpickr !== 'undefined') {
            // Safely shut down the JavaScript memory instance, not just the CSS class!
            document.querySelectorAll('.flatpickr-input').forEach(el => {
                if (el._flatpickr && el._flatpickr.isOpen) el._flatpickr.close();
            });
            // Failsafe visual cleanup
            document.querySelectorAll('.flatpickr-calendar.open').forEach(p => p.classList.remove('open'));
        }

        if ((activityId.includes('-form') || activityId === 'activity-business-profile') && window.isFormDirty) {
            const isInvoice = activityId === 'activity-sales-form' || activityId === 'activity-purchase-form';
            const msg = isInvoice ? "Discard this document? All unsaved items will be permanently lost." : "Discard unsaved changes?";
            const isConfirmed = await window.Utils.confirmModal(msg, "Discard", true);
            if (!isConfirmed) {
                window.history.pushState({ internalRoute: true }, '');
                return;
            }
        }

        window.isFormDirty = false;
        window.softwareBackLock = true;
        const a = document.getElementById(activityId);
        if(!a) { window.softwareBackLock = false; return; }

        const bttClose = document.getElementById('sollo-back-to-top');
        if (bttClose) bttClose.classList.remove('visible');
        const savedMainScroll = a.dataset.prevMainScroll !== undefined ? parseInt(a.dataset.prevMainScroll, 10) : null;
        const restoreMainScroll = () => {
            const mc = document.querySelector('.main-content');
            if (mc && savedMainScroll !== null && !isNaN(savedMainScroll)) mc.scrollTop = savedMainScroll;
        };
        const applyClose = async () => {
            a.classList.remove('open');
            await UI.awaitAnim(a, 95);
            if (!a.classList.contains('open')) {
                a.classList.add('hidden');
                a.style.display = '';
                a.style.zIndex = '';
            }
            UI._syncBodyOverflow();
            restoreMainScroll();
            requestAnimationFrame(restoreMainScroll);
            window.softwareBackLock = false;
            
            if (activityId === 'activity-sales-form' || activityId === 'activity-purchase-form') {
                UI.state.activeActivity = null;
                window.salesObservableItems = null;
                window.purchaseObservableItems = null;
            }
            if ((activityId === 'activity-payment-in-form' || activityId === 'activity-payment-out-form') && window.app && window.app.state) {
                window.app.state.currentReceiptId = null;
            }
            
            // 🚨 STABILITY FIX: Auto-Heal the Parent Invoice!
            // If we just closed a nested menu (like a Payment or Expense), and an invoice is sitting underneath, instantly refresh its data!
            if (activityId !== 'activity-sales-form' && activityId !== 'activity-purchase-form') {
                if (window.app && window.app.state.currentEditId && UI.state.activeActivity) {
                    window.app.populateEditForm(UI.state.activeActivity, window.app.state.currentEditId);
                }
            }
        };

        const successAnimEl = document.getElementById('success-animation');
        const isSuccessShowing = !!(successAnimEl && !successAnimEl.classList.contains('hidden'));
        const closeCard = !isSuccessShowing ? ((a._morphSource && a._morphSource.isConnected) ? a._morphSource : ((UI.state.lastOpenedCard && UI.state.lastOpenedCard.isConnected) ? UI.state.lastOpenedCard : null)) : null;
        a._morphSource = null;
        if (document.startViewTransition && closeCard) {
            const card = closeCard;
            const scrollContainer = document.querySelector('.main-content');
            const currentScroll = (savedMainScroll !== null && !isNaN(savedMainScroll)) ? savedMainScroll : (scrollContainer ? scrollContainer.scrollTop : 0);
            const morphSeq = (UI._morphSeq = (UI._morphSeq || 0) + 1);
            document.documentElement.classList.remove('morph-open', 'morph-close-row', 'morph-close-sheet');
            document.documentElement.classList.add('morph-close');
            const isRowClose = card.matches('.item-entry-card, .list-card, .virtual-item, .m3-card:not(.ws-create-card), .report-btn, .setting-btn, .master-action-btn, .premium-row, .cpd-row, .ded-clickable-row, .cpd-click-row, .dash-fulfillment-row, div.tap-target[onclick]:not(.capsule-btn):not(.dash-bento-card), div.tap-target[data-sollo-action], li, tr');
            if (isRowClose) {
                document.documentElement.classList.add('morph-close-row');
                void card.offsetHeight;
            }
            a.style.viewTransitionName = 'app-morph';
            if (card.isConnected) card.style.viewTransitionName = '';
            const transition = document.startViewTransition(() => {
                a.style.viewTransitionName = '';
                a.style.setProperty('transition', 'none', 'important');
                a.style.setProperty('animation', 'none', 'important');
                a.classList.remove('open');
                a.classList.add('hidden');
                a.style.display = '';
                a.style.zIndex = '';
                window.softwareBackLock = false;
                if (scrollContainer) scrollContainer.scrollTop = currentScroll;
                if (card.isConnected && card.offsetParent !== null) card.style.viewTransitionName = 'app-morph';
                if (activityId === 'activity-sales-form' || activityId === 'activity-purchase-form') {
                    UI.state.activeActivity = null;
                    window.salesObservableItems = null;
                    window.purchaseObservableItems = null;
                }
                if ((activityId === 'activity-payment-in-form' || activityId === 'activity-payment-out-form') && window.app && window.app.state) {
                    window.app.state.currentReceiptId = null;
                }
            });
            const clearActClose = () => {
                if (UI._morphSeq === morphSeq) document.documentElement.classList.remove('morph-close', 'morph-close-row', 'morph-close-sheet');
                if (card.isConnected) card.style.viewTransitionName = '';
                a.style.viewTransitionName = '';
                a.style.removeProperty('transition');
                a.style.removeProperty('animation');
                if (UI.state.lastOpenedCard === card) UI.state.lastOpenedCard = null;
                if (activityId !== 'activity-sales-form' && activityId !== 'activity-purchase-form') {
                    if (window.app && window.app.state.currentEditId && UI.state.activeActivity) {
                        window.app.populateEditForm(UI.state.activeActivity, window.app.state.currentEditId);
                    }
                }
                UI._syncBodyOverflow();
                restoreMainScroll();
                requestAnimationFrame(restoreMainScroll);
                window.softwareBackLock = false;
            };
            transition.finished.then(clearActClose).catch(clearActClose);
        } else {
            applyClose();
        }
    },

    toggleDeleteButton: (type, show) => {
        const btnMap = {
            'sales': 'btn-delete-sales', 'purchase': 'btn-delete-purchase',
            'product': 'btn-delete-product', 'ledger': 'btn-delete-ledger',
            'expense': 'btn-delete-expense', 'receipt-in': 'btn-delete-receipt-in',
            'receipt-out': 'btn-delete-receipt-out', 'account': 'btn-delete-account',
            'adjustment': 'btn-delete-adjustment', 'contra': 'btn-delete-contra'
        };
        const btnId = btnMap[type];
        if (!btnId) return;

        const btn = document.getElementById(btnId);
        if (btn) {
            if (show) {
                btn.classList.remove('hidden');
                btn.style.setProperty('display', 'flex', 'important');
            } else {
                btn.classList.add('hidden');
                btn.style.setProperty('display', 'none', 'important');
            }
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
        const actionBtn = document.getElementById('btn-master-action');
        if (actionBtn) {
            if (type === 'trash') {
                actionBtn.innerText = 'Empty All';
                actionBtn.style.color = 'var(--md-error)';
                actionBtn.style.fontWeight = '800';
                actionBtn.style.fontSize = '13.5px';
                actionBtn.onclick = () => { if (window.app && window.app.emptyRecycleBin) window.app.emptyRecycleBin(); };
                actionBtn.classList.remove('hidden');
            } else {
                actionBtn.onclick = null;
                actionBtn.classList.add('hidden');
            }
        }
        UI.openActivity('activity-master-view');
        
        const container = document.getElementById('master-list-container');
        // UPGRADE 3: Premium Shimmer Loaders instead of the old circular spinner
        container.innerHTML = `
            <div style="padding: 8px 0;">
                <div class="skeleton-card"></div>
                <div class="skeleton-card" style="animation-delay: 0.1s"></div>
                <div class="skeleton-card" style="animation-delay: 0.2s"></div>
                <div class="skeleton-card" style="animation-delay: 0.3s"></div>
                <div class="skeleton-card" style="animation-delay: 0.4s"></div>
            </div>
        `;
        
        if (type === 'adjustments') {
            const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            const latestAdj = (await getAllRecords('adjustments').catch(() => [])) || [];
            UI.state.rawData.adjustments = latestAdj.filter(a => !activeFirmId || a.firmId === activeFirmId);
            const badge = document.getElementById('sum-masters');
            if (badge) badge.style.display = 'none';
        }

        const searchInput = document.getElementById('search-master-view');
        if (searchInput) {
            // FIX: Restore the search bar for Products, Customers, etc.
            if (searchInput.parentElement) searchInput.parentElement.style.display = 'flex'; 
            searchInput.value = '';
            searchInput.placeholder = 'Search';
        }
        
        // actionBtn visibility handled at top of openMasterView

        // UPGRADE: Show 3-Dot menu only for Products, Customers, and Suppliers
        const moreOptionsBtn = document.getElementById('master-more-options');
        if (moreOptionsBtn) {
            if (['products', 'customers', 'suppliers'].includes(type)) moreOptionsBtn.classList.remove('hidden');
            else moreOptionsBtn.classList.add('hidden');
        }
        const addMasterBtn = document.getElementById('master-add-btn');
        if (addMasterBtn) {
            if (type === 'trash' || type === 'pay-in' || type === 'pay-out') addMasterBtn.classList.add('hidden');
            else addMasterBtn.classList.remove('hidden');
        }

        const filterSelect = document.getElementById('filter-master-view');
        const sortSelect = document.getElementById('sort-master-view');
        
        // FIX: Populate the Master View Dropdowns immediately when the screen opens so they are never empty!
        if (filterSelect) {
            // 🚨 SOLLO FIX: Wipe polluted filter memory when switching between Customers and Products!
            if (UI.state.activeFilters) UI.state.activeFilters['masters'] = 'All';
            
            if (type === 'customers' || type === 'suppliers' || type === 'contacts') {
                let extraContactsFilters = type === 'contacts' ? `<option value="Customers Only">Customers Only</option><option value="Suppliers Only">Suppliers Only</option><option value="Has Phone">Has Phone Number</option><option value="No Phone">Missing Phone Number</option>` : '';
                filterSelect.innerHTML = `<option value="All">All Parties</option><option value="To Receive">To Receive (Due)</option><option value="To Pay">To Pay (Due)</option><option value="Advance">Advance (Paid / Received)</option><option value="AdvancePool">Advance Pool</option><option value="Settled">Settled / Zero Balance</option><option value="GST">GST (Registered)</option><option value="Non-GST">Non-GST (Unregistered)</option>${extraContactsFilters}`;
                if(sortSelect) sortSelect.innerHTML = `<option value="name-asc">A to Z</option><option value="name-desc">Z to A</option><option value="bal-desc">Balance: High to Low</option><option value="bal-asc">Balance: Low to High</option>`;
            } else if (type === 'pay-in' || type === 'pay-out') {
                filterSelect.innerHTML = `<option value="All">All Modes</option><option value="Cash">Cash Only</option><option value="Bank">Bank / Online Only</option>`;
                if(sortSelect) sortSelect.innerHTML = `<option value="date-desc">Newest First</option><option value="date-asc">Oldest First</option>`;
            } else if (type === 'adjustments') {
                filterSelect.innerHTML = `<option value="All">All Adjustments</option><option value="Additions">Additions (+)</option><option value="Deductions">Deductions (-)</option><option value="GST Pool">GST Pool Only</option><option value="Non-GST Pool">Non-GST Pool Only</option>`;
                if(sortSelect) { sortSelect.innerHTML = `<option value="date-desc">Newest First</option><option value="date-asc">Oldest First</option><option value="name-asc">Product A to Z</option><option value="name-desc">Product Z to A</option>`; sortSelect.value = 'date-desc'; }
                if (UI.state.activeSorts) UI.state.activeSorts['masters'] = 'date-desc';
            } else if (type === 'trash') {
                filterSelect.innerHTML = `<option value="All">All Trashed Items</option>`;
                if(sortSelect) sortSelect.innerHTML = `<option value="date-desc">Recently Deleted</option>`;
            } else {
                filterSelect.innerHTML = `<option value="All">All Products</option><option value="In Stock">Stock Available</option><option value="Low Stock">Low Stock Alert</option><option value="Out of Stock">Out of Stock</option><option value="GST Stock">Has GST Stock</option><option value="Non-GST Stock">Has Non-GST Stock</option>`;
                if(sortSelect) sortSelect.innerHTML = `<option value="name-asc">A to Z</option><option value="name-desc">Z to A</option><option value="stock-asc">Lowest Stock First</option><option value="stock-desc">Highest Stock First</option><option value="val-desc">Highest Stock Value</option>`;
            }
            filterSelect.value = 'All';
            const defaultSort = ['pay-in', 'pay-out', 'adjustments', 'trash'].includes(type) ? 'date-desc' : 'name-asc';
            if (sortSelect) sortSelect.value = defaultSort;
            UI.state.activeSorts = UI.state.activeSorts || {};
            UI.state.activeSorts['masters'] = defaultSort;
        }

        UI.applyFilters('masters'); 
    },

    renderRowWiseItem: (title, subtitle, rightText, rightSub, icon, iconColor, onClickAction) => {
        // Automatically tint the background to match the icon color!
        const bgTint = iconColor.includes('success') || iconColor === '#16a34a' ? 'rgba(20, 108, 46, 0.08)' : (iconColor.includes('error') || iconColor === '#ba1a1a' ? 'rgba(186, 26, 26, 0.08)' : 'rgba(0, 97, 164, 0.08)');
        
        return `
        <div class="m3-card tap-target virtual-item" style="padding: 14px 16px; margin-bottom: 10px; border-radius: 12px; background: var(--md-surface); border: 1px solid var(--md-outline-variant); display: flex; align-items: center; gap: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);" onclick="${onClickAction}">
            <div class="icon-circle" style="width: 44px; height: 44px; background: ${bgTint}; color: ${iconColor}; border-radius: 10px; display: flex; justify-content: center; align-items: center; flex-shrink: 0; box-shadow: none;">
                <span class="material-symbols-outlined" style="font-size: 22px;">${icon}</span>
            </div>
            <div style="flex: 1; min-width: 0; overflow: hidden;">
                <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 4px;">${title}</strong>
                <small style="font-size: 12px; font-weight: 600; color: var(--md-text-muted); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${subtitle}</small>
            </div>
            <div style="text-align: right; flex-shrink: 0;">
                <strong style="font-size: 16px; color: ${iconColor}; display: block; margin-bottom: 4px;">${rightText}</strong>
                <small style="font-size: 11px; font-weight: 700; color: var(--md-text-muted);">${rightSub}</small>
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
        const shippedInput = document.getElementById(`${type}-shipped-date`);
        
        // Reset visibility and editability by default
        if (shippedGroup) shippedGroup.classList.add('hidden');
        if (completedGroup) completedGroup.classList.add('hidden');
        if (shippedInput) shippedInput.disabled = false;
        
        // Show Shipped/Dispatch Date only once Shipped (Completed is handled below)
        if (status === 'Shipped') {
            if (shippedGroup) shippedGroup.classList.remove('hidden');
            
            // 🚨 ENTERPRISE FIX: Auto-set Dispatched Date to Today if either the hidden input OR mobile box is blank!
            const isMobileBlank = shippedInput && shippedInput._flatpickr && shippedInput._flatpickr.mobileInput && !shippedInput._flatpickr.mobileInput.value;
            if (shippedInput && (!shippedInput.value || isMobileBlank)) {
                const todayStr = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                shippedInput.value = todayStr;
                // Force both Flatpickr and its mobile input clone to display today's date!
                if (shippedInput._flatpickr) {
                    shippedInput._flatpickr.setDate(todayStr, false);
                    if (shippedInput._flatpickr.mobileInput) shippedInput._flatpickr.mobileInput.value = todayStr;
                }
            }
        }
        
        if (status === 'Completed') {
            // Keep the shipped date visible to retain history, but let them edit it!
            if (shippedGroup) {
                shippedGroup.classList.remove('hidden');
                if (shippedInput) shippedInput.disabled = false; 
            }
            
            // 🚨 RESTORED: Show Completed Date for both Sales AND Purchases!
            if (completedGroup) { 
                completedGroup.classList.remove('hidden');
            }
            
            // 🚨 ENTERPRISE FIX: Aggressive "Auto-Healing" Last Payment Radar
            const completedInput = document.getElementById(`${type}-completed-date`);
            const mainDateInput = document.getElementById(`${type}-date`);
            
            if (completedInput) {
                // Default to whatever is already saved, or today if completely blank
                let bestDate = completedInput.value || ((window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0]);
                
                // Scan the Cashbook for the absolute latest payment made against this document
                try {
                    const currentId = window.app && window.app.state ? window.app.state.currentEditId : null;
                    const invoiceNo = document.getElementById(`${type}-invoice-no`) ? document.getElementById(`${type}-invoice-no`).value : null;
                    const poNo = document.getElementById(`${type}-po-no`) ? document.getElementById(`${type}-po-no`).value : null;
                    const orderNo = document.getElementById(`${type}-order-no`) ? document.getElementById(`${type}-order-no`).value : null;
                    
                    if (currentId || invoiceNo || orderNo || poNo) {
                        const linkedPayments = (UI.state.rawData.cashbook || []).filter(c => {
                            const refs = String(c.invoiceRef || c.linkedInvoice || '').split(',').map(r => r.trim());
                            return (currentId && refs.includes(currentId)) || 
                                   (invoiceNo && refs.includes(invoiceNo)) || 
                                   (poNo && refs.includes(poNo)) || 
                                   (orderNo && refs.includes(orderNo));
                        });
                        
                        if (linkedPayments.length > 0) {
                            // Sort chronologically to find the newest payment
                            linkedPayments.sort((a,b) => new Date(b.date || 0) - new Date(a.date || 0));
                            if (linkedPayments[0].date) {
                                // 🚨 THE FIX: Force the date to update if the payment is newer than the saved DB date!
                                if (!completedInput.value || new Date(linkedPayments[0].date) > new Date(completedInput.value)) {
                                    bestDate = linkedPayments[0].date;
                                }
                            }
                        }
                    }
                } catch (e) {
                    console.warn("Could not calculate last payment date, falling back to today.");
                }
                
                // Chronological Coherence for Advances
                if (shippedInput && shippedInput.value && new Date(bestDate) < new Date(shippedInput.value)) {
                    bestDate = shippedInput.value; 
                } else if (mainDateInput && mainDateInput.value && new Date(bestDate) < new Date(mainDateInput.value)) {
                    bestDate = mainDateInput.value; 
                }
                
                completedInput.value = bestDate;
                // 🚨 CRITICAL FIX: Force both Flatpickr and its mobile input clone to draw the date!
                if (completedInput._flatpickr) {
                    completedInput._flatpickr.setDate(bestDate, false);
                    if (completedInput._flatpickr.mobileInput) completedInput._flatpickr.mobileInput.value = bestDate;
                }
            }
        }
    },

    calcSalesTotals: () => {
        UI.calculateDocumentTotals('sales');
    },

    calcPurchaseTotals: () => {
        UI.calculateDocumentTotals('purchase');
    },

    calculateDocumentTotals: (prefix) => {
        const isSales = prefix === 'sales';
        const typeEl = document.getElementById(`${prefix}-invoice-type`);
        const isGST = typeEl ? typeEl.value !== 'Non-GST' : true;

        const safeNum = (val) => (window.Utils && window.Utils.safeNumber) ? window.Utils.safeNumber(val) : (parseFloat(String(val || '0').replace(/,/g, '')) || 0);

        const rows = document.querySelectorAll(`#${prefix}-items-body .item-entry-card:not([data-removing="1"])`);
        
        // 1. Calculate Gross Subtotal
        const M = window.Money;
        let rawSubtotal = 0;
        rows.forEach(tr => {
            const qty = safeNum(tr.querySelector('.row-qty').value);
            const rate = safeNum(tr.querySelector('.row-rate').value);
            const lineTotal = M ? M.mul(rate, qty) : (Math.round((qty * rate) * 100) / 100);
            rawSubtotal = M ? M.add(rawSubtotal, lineTotal) : (Math.round((rawSubtotal + lineTotal) * 100) / 100);
        });

        // 2. Parse Global Discount
        const discountInput = Math.abs(safeNum((document.getElementById(`${prefix}-discount`) || {}).value));
        const discountTypeEl = document.getElementById(`${prefix}-discount-type`);
        const discountType = discountTypeEl ? discountTypeEl.value : '\u20B9';
        
        let globalDiscountAmt = discountType === '%' 
            ? Math.round((rawSubtotal * (discountInput / 100)) * 100) / 100 
            : discountInput;
        
        globalDiscountAmt = M ? M.round(globalDiscountAmt) : (Math.round(globalDiscountAmt * 100) / 100);
        if (rawSubtotal < 0 && globalDiscountAmt > 0) globalDiscountAmt = -globalDiscountAmt;
        if (Math.abs(globalDiscountAmt) > Math.abs(rawSubtotal)) globalDiscountAmt = rawSubtotal;

        const discountRatio = rawSubtotal !== 0 ? (globalDiscountAmt / rawSubtotal) : 0;

        // 3. APPLY ENTERPRISE DISCOUNT LOGIC (Pre-Tax vs Post-Tax)
        const logic = localStorage.getItem('sollo_discount_logic') || 'pre_tax';
        
        let finalSubtotal = 0;
        let totalGst = 0;
        let totalQtyCount = 0;
        const rowQtyByItem = {};
        rows.forEach(tr => {
            const qVal = Math.abs(safeNum(tr.querySelector('.row-qty').value));
            totalQtyCount += qVal;
            const rid = tr.querySelector('.row-item-id')?.value;
            if (rid) rowQtyByItem[String(rid)] = (rowQtyByItem[String(rid)] || 0) + qVal;
        });
        const isSalesReturnDoc = isSales && window.app && window.app.state && window.app.state.currentDocType === 'return';
        const masterItems = (UI.state && UI.state.rawData && UI.state.rawData.items) || [];
        rows.forEach(tr => {
            const qty = safeNum(tr.querySelector('.row-qty').value);
            const rate = safeNum(tr.querySelector('.row-rate').value);
            const rawGst = safeNum(tr.querySelector('.row-gst').value);
            const gstPercent = isGST ? rawGst : 0;
            const gstBadge = tr.querySelector('.row-gst-badge');
            if (gstBadge) {
                gstBadge.style.display = isGST ? 'inline-block' : 'none';
                if (isGST) gstBadge.textContent = `${rawGst}% GST`;
            }
            const baseAmount = M ? M.mul(rate, qty) : (qty * rate);
            let taxableBase = baseAmount;
            let discountedBase = M ? M.sub(baseAmount, M.mul(baseAmount, discountRatio)) : (baseAmount - (baseAmount * discountRatio));
            if (logic === 'pre_tax') {
                taxableBase = discountedBase;
            }
            const gstAmount = M ? M.pct(taxableBase, gstPercent) : (taxableBase * (gstPercent / 100));
            const roundedDiscountedBase = M ? M.round(discountedBase) : (Math.round(discountedBase * 100) / 100);
            const roundedGst = M ? M.round(gstAmount) : (Math.round(gstAmount * 100) / 100);
            const rowTotal = window.Money ? window.Money.add(roundedDiscountedBase, roundedGst) : (roundedDiscountedBase + roundedGst);
            const rowTotalEl = tr.querySelector('.row-total');
            if (rowTotalEl) {
                rowTotalEl.innerText = rowTotal.toFixed(2);
            }
            finalSubtotal = window.Money ? window.Money.add(finalSubtotal, roundedDiscountedBase) : (finalSubtotal + roundedDiscountedBase);
            totalGst = window.Money ? window.Money.add(totalGst, roundedGst) : (totalGst + roundedGst);
            if (isSales) {
                const buyPriceInput = tr.querySelector('.row-item-buyprice');
                const buyPrice = buyPriceInput ? (parseFloat(buyPriceInput.value) || 0) : 0;
                const marginSpan = tr.querySelector('.live-margin');
                if (marginSpan) {
                    const effectiveRate = rate - (rate * discountRatio);
                    const profitAmt = effectiveRate - buyPrice;
                    const marginPercent = effectiveRate > 0 ? ((profitAmt / effectiveRate) * 100).toFixed(1) : 0;
                    marginSpan.innerText = `Margin: ${marginPercent}% (\u20B9${profitAmt.toFixed(2)}/unit)`;
                    marginSpan.style.color = profitAmt < 0 ? 'var(--md-error)' : 'var(--md-success)';
                }
                const stockPill = tr.querySelector('.live-stock-pill');
                if (stockPill) {
                    const rid = tr.querySelector('.row-item-id')?.value;
                    const dbItem = rid ? masterItems.find(it => String(it.id) === String(rid)) : null;
                    if (dbItem && !dbItem.skipStockTracking) {
                        const rawG = parseFloat(dbItem.stockGst);
                        const rawN = parseFloat(dbItem.stockNonGst);
                        let avail = isGST ? (isNaN(rawG) ? (parseFloat(dbItem.stock) || 0) : rawG) : (isNaN(rawN) ? 0 : rawN);
                        const editId = (window.app && window.app.state) ? window.app.state.currentEditId : null;
                        if (editId) {
                            const existingDoc = ((UI.state && UI.state.rawData && UI.state.rawData.sales) || []).find(s => String(s.id) === String(editId));
                            if (existingDoc && existingDoc.status !== 'Open' && existingDoc.status !== 'Cancelled' && existingDoc.documentType !== 'return') {
                                const oldIsGST = existingDoc.invoiceType !== 'Non-GST';
                                if (oldIsGST === isGST) {
                                    const oldQty = (existingDoc.items || []).filter(i => String(i.itemId || i.id) === String(rid)).reduce((sum, i) => sum + Math.abs(parseFloat(i.qty) || 0), 0);
                                    avail += oldQty;
                                }
                            }
                        }
                        const reqQty = rowQtyByItem[String(rid)] || 0;
                        const availFmt = Number.isInteger(avail) ? String(avail) : avail.toFixed(2);
                        const poolLbl = isGST ? 'GST' : 'Non-GST';
                        const isShort = !isSalesReturnDoc && reqQty > avail + 0.0001;
                        stockPill.textContent = isShort ? `Low Stock: ${availFmt} (${poolLbl})` : `Stock: ${availFmt} (${poolLbl})`;
                        stockPill.style.color = isShort ? 'var(--md-error)' : 'var(--md-text-muted)';
                    } else {
                        stockPill.textContent = '';
                    }
                }
            }
        });

        // 4. Calculate Final Totals
        const freight = window.Money ? window.Money.round(safeNum((document.getElementById(`${prefix}-freight`) || {}).value)) : safeNum((document.getElementById(`${prefix}-freight`) || {}).value);
        const exactTotal = window.Money ? window.Money.add(finalSubtotal, totalGst, freight) : (finalSubtotal + totalGst + freight);
        
        const roundedTotal = Math.round(exactTotal);
        let roundOff = window.Money ? window.Money.sub(roundedTotal, exactTotal) : (roundedTotal - exactTotal);
        if (Math.abs(roundOff) < 0.01) roundOff = 0;

        // 5. Inject Results into the UI
        const subtotalEl = document.getElementById(`${prefix}-subtotal`);
        if (subtotalEl) {
            subtotalEl.dataset.rawValue = rawSubtotal.toFixed(2);
            const currSub = parseFloat(subtotalEl.innerText.replace(/[^\d.-]/g, '')) || 0;
            if (window.animateCurrency) window.animateCurrency(`${prefix}-subtotal`, currSub, rawSubtotal, 300);
            else subtotalEl.innerHTML = `&#8377;${rawSubtotal.toFixed(2)}`;
        }
        
        const gstTotalEl = document.getElementById(`${prefix}-gst-total`);
        if (gstTotalEl) {
            gstTotalEl.dataset.rawValue = totalGst.toFixed(2);
            const currGst = parseFloat(gstTotalEl.innerText.replace(/[^\d.-]/g, '')) || 0;
            if (window.animateCurrency) window.animateCurrency(`${prefix}-gst-total`, currGst, totalGst, 300);
            else gstTotalEl.innerHTML = `&#8377;${totalGst.toFixed(2)}`;
        }
        
        // ==========================================
        // 🚨 SMART GST ENGINE: IGST vs CGST/SGST SPLIT
        // ==========================================
        let isIGST = false;
        
        // 1. Identify Interstate transaction from Company State vs Party State / GSTIN
        const partyId = (document.getElementById(`${prefix}-${prefix === 'sales' ? 'customer' : 'supplier'}-id`) || {}).value;
        const party = (UI.state.rawData.ledgers || []).find(l => String(l.id) === String(partyId));
        const bizState = (document.getElementById('profile-state') || {}).value || window.AppState?.profileState || '';
        const bizGst = (document.getElementById('profile-gst') || {}).value || window.AppState?.profileGst || '';
        
        if (party) {
            const partyState = (party.state || '').trim().toLowerCase();
            const companyState = bizState.trim().toLowerCase();
            const partyGst = (party.gst || '').trim();

            // Check by 2-digit GST state code if available, otherwise check state name
            if (partyGst.length >= 2 && bizGst.length >= 2) {
                isIGST = partyGst.substring(0, 2) !== bizGst.substring(0, 2);
            } else if (partyState && companyState) {
                isIGST = partyState !== companyState;
            }
        }

        const roundedTotalGst = window.Money ? window.Money.round(totalGst) : (Math.round(totalGst * 100) / 100);
        const roundedCgst = isIGST ? 0 : (window.Money ? window.Money.fromPaise(Math.round(window.Money.toPaise(roundedTotalGst) / 2)) : (Math.round((roundedTotalGst / 2) * 100) / 100));
        const roundedSgst = isIGST ? 0 : (window.Money ? window.Money.sub(roundedTotalGst, roundedCgst) : (roundedTotalGst - roundedCgst));
        const roundedIgst = isIGST ? roundedTotalGst : 0;

        // 2. Update Tax Display Elements
        const cgstRow = document.getElementById(`${prefix}-cgst-row`);
        const sgstRow = document.getElementById(`${prefix}-sgst-row`);
        const igstRow = document.getElementById(`${prefix}-igst-row`);

        const cgstEl = document.getElementById(`${prefix}-cgst-total`);
        const sgstEl = document.getElementById(`${prefix}-sgst-total`);
        const igstEl = document.getElementById(`${prefix}-igst-total`);

        const gstRow = gstTotalEl ? gstTotalEl.parentElement : null;
        if (!isGST) {
            if (gstRow) gstRow.style.display = 'none';
            if (cgstRow) cgstRow.style.display = 'none';
            if (sgstRow) sgstRow.style.display = 'none';
            if (igstRow) igstRow.style.display = 'none';
        } else if (isIGST) {
            if (gstRow) gstRow.style.display = 'flex';
            if (cgstRow) cgstRow.style.display = 'none';
            if (sgstRow) sgstRow.style.display = 'none';
            if (igstRow) igstRow.style.display = 'flex';
            if (igstEl) igstEl.innerHTML = `&#8377;${window.fmtINR(roundedIgst)}`;
        } else {
            if (gstRow) gstRow.style.display = 'flex';
            if (cgstRow) cgstRow.style.display = 'flex';
            if (sgstRow) sgstRow.style.display = 'flex';
            if (igstRow) igstRow.style.display = 'none';
            if (cgstEl) cgstEl.innerHTML = `&#8377;${window.fmtINR(roundedCgst)}`;
            if (sgstEl) sgstEl.innerHTML = `&#8377;${window.fmtINR(roundedSgst)}`;
        }
        
        const roundOffEl = document.getElementById(`${prefix}-round-off`);
        if (roundOffEl) roundOffEl.innerText = `${roundOff > 0 ? '+' : ''}${roundOff.toFixed(2)}`;
        
        const grandTotalEl = document.getElementById(`${prefix}-grand-total`);
        if (grandTotalEl) {
            grandTotalEl.dataset.rawValue = roundedTotal.toFixed(2);
            const currentVal = parseFloat(grandTotalEl.innerText.replace(/[^\d.-]/g, '')) || 0;
            if (window.animateCurrency) window.animateCurrency(`${prefix}-grand-total`, currentVal, roundedTotal, 300);
            else grandTotalEl.innerHTML = `&#8377;${roundedTotal.toFixed(2)}`;
        }
        
        const stickyTotal = document.getElementById(`${prefix}-sticky-total`);
        if (stickyTotal) {
            const currentStickyVal = parseFloat(stickyTotal.innerText.replace(/[^\d.-]/g, '')) || 0;
            if (window.animateCurrency) window.animateCurrency(`${prefix}-sticky-total`, currentStickyVal, roundedTotal, 300);
            else stickyTotal.innerHTML = `&#8377;${roundedTotal.toFixed(2)}`;
            if (Math.abs(currentStickyVal - roundedTotal) > 0.005) {
                stickyTotal.classList.remove('sollo-total-pulse');
                void stickyTotal.offsetWidth;
                stickyTotal.classList.add('sollo-total-pulse');
            }
        }
        const stickyMeta = document.getElementById(`${prefix}-sticky-meta`);
        if (stickyMeta) {
            const qtyDisp = Number.isInteger(totalQtyCount) ? String(totalQtyCount) : totalQtyCount.toFixed(2);
            stickyMeta.textContent = rows.length > 0 ? `${rows.length} item${rows.length === 1 ? '' : 's'} • ${qtyDisp} qty` : '';
        }
        
        UI.updateInstallmentTracker(prefix);

    },
    
        // ==========================================
    // ENTERPRISE UPGRADE: EXPLICIT TRACKER ENGINE
    // ==========================================
    updateInstallmentTracker: (prefix) => {
        const historyList = document.getElementById(`${prefix}-payment-history-list`);
        const tracker = document.getElementById(`${prefix}-installment-tracker`);
        const grandTotalEl = document.getElementById(`${prefix}-grand-total`);
        const card = document.getElementById(`${prefix}-payment-history-card`);
        
        if (!card || card.classList.contains('hidden') || !historyList) {
            if (tracker) tracker.style.display = 'none';
            return;
        }

        let paidPaise = 0;
        Array.from(historyList.children).forEach(row => {
            const match = row.innerText.match(/(?:\+|-)?\s*(?:₹|Rs\.?)\s*([\d,.]+)/i);
            if (match) {
                const amtP = Math.round((parseFloat(match[1].replace(/,/g, '')) || 0) * 100);
                if (row.innerText.includes('-₹')) paidPaise -= amtP;
                else paidPaise += amtP;
            }
        });
        const totalPaid = Math.round(paidPaise) / 100;
        const grandTotal = (grandTotalEl && grandTotalEl.dataset.rawValue !== undefined)
            ? (parseFloat(grandTotalEl.dataset.rawValue) || 0)
            : (parseFloat((grandTotalEl ? grandTotalEl.innerText : '0').replace(/[^\d.-]/g, '')) || 0);
        const balanceDue = Math.max(0, Math.round((grandTotal - totalPaid) * 100) / 100);
        const percent = grandTotal > 0 ? Math.min(100, (totalPaid / grandTotal) * 100) : 0;
        
        document.getElementById(`${prefix}-tracker-paid`).innerText = '₹' + window.fmtINR(totalPaid);
        document.getElementById(`${prefix}-tracker-due`).innerText = '₹' + window.fmtINR(balanceDue);
        document.getElementById(`${prefix}-tracker-bar`).style.width = percent + '%';
        
        if (tracker) tracker.style.display = 'block';
    },


    // ==========================================
    // 4. UNIVERSAL SEARCH & DYNAMIC FILTERS
    // ==========================================
    highlightText: (text, term) => {
        // 🚨 HIGHLIGHT FIX: Simply returns the plain sanitized text globally!
        if (!text) return '';
        return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    },


    applyFilters: (tab) => {
        const searchInput = tab === 'masters' ? document.getElementById('search-master-view') : document.getElementById(`search-${tab}`);
        const searchTerm = searchInput ? (searchInput.value || '').toLowerCase() : '';
        const clearBtn = document.getElementById(`clear-search-${tab}`);
        if (clearBtn) clearBtn.classList.toggle('hidden', !searchTerm.trim());
        if (UI.state._prevSearch && UI.state._prevSearch[tab] && !searchTerm.trim()) {
            const scroller = searchInput ? searchInput.closest('.main-content, .activity-content') : null;
            if (scroller) scroller.scrollTop = 0;
        }
        if (!UI.state._prevSearch) UI.state._prevSearch = {};
        UI.state._prevSearch[tab] = searchTerm.trim();
        
        const sortSelect = tab === 'masters' ? document.getElementById('sort-master-view') : document.getElementById(`sort-${tab}`);
        const sortOption = sortSelect ? sortSelect.value : null;
        
        const activeFilter = UI.state.activeFilters[tab];
        const filterDot = document.getElementById(`ws-filter-dot-${tab}`);
        if (filterDot) {
            const dStart = document.getElementById(`${tab}-start-date`);
            const dEnd = document.getElementById(`${tab}-end-date`);
            const nowStr = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
            const ny = parseInt(nowStr.split('-')[0], 10);
            const nm = parseInt(nowStr.split('-')[1], 10);
            const fyY = nm >= 4 ? ny : ny - 1;
            const defStart = `${fyY}-04-01`;
            const defEnd = `${fyY + 1}-03-31`;
            const fyInit = dStart && dStart.getAttribute('data-fy-set') === 'true';
            const hasCustomDate = fyInit && ((dStart && dStart.value !== defStart) || (dEnd && dEnd.value !== defEnd));
            const taxEl = document.getElementById(`${tab}-tax-filter`);
            const modeEl = tab === 'cashbook' ? document.getElementById('cashbook-mode-filter') : (tab === 'expenses' ? document.getElementById('expenses-mode-filter') : null);
            const dateBasisEl = tab === 'sales' ? document.getElementById('sales-date-basis') : null;
            const hasExtra = (taxEl && taxEl.value && taxEl.value !== 'All') || (modeEl && modeEl.value && modeEl.value !== 'All') || (dateBasisEl && dateBasisEl.value === 'invoice');
            const hasActive = (activeFilter && activeFilter !== 'All') || hasCustomDate || hasExtra;
            filterDot.classList.toggle('hidden', !hasActive);
        }
        
        let data = [];
        let containerId = '';
        let sumValue = 0;
        const chipMap = { sales: 'sales-history-container', purchases: 'purchase-history-container', cashbook: 'cashbook-container', masters: 'master-list-container', expenses: 'expense-history-container', timeline: 'timeline-list' };
        const chipTarget = chipMap[tab] ? document.getElementById(chipMap[tab]) : null;
        if (chipTarget && chipTarget.parentNode) {
            const chipId = `active-filter-chip-${tab}`;
            let chipWrap = document.getElementById(chipId);
            const chips = [];
            const chipStyle = 'display:inline-flex;align-items:center;gap:5px;padding:4px 10px 4px 12px;border-radius:999px;font-size:11.5px;font-weight:700;background:rgba(0,97,164,0.12);color:var(--md-primary);border:1px solid rgba(0,97,164,0.3);cursor:pointer;';
            if (activeFilter && activeFilter !== 'All' && !(tab === 'masters' && window.UI.state.suppressMasterFilterChip)) {
                const _odChipRaw = parseInt(localStorage.getItem('sollo_overdue_days'), 10);
                const _odChipDays = Number.isNaN(_odChipRaw) ? 15 : Math.max(0, _odChipRaw);
                const labelMap = { AwaitingDelivery: 'Paid — Awaiting Delivery', AdvanceSettle: 'Can Settle with Advance', AdvancePool: 'Advance Pool', Unallocated: 'Unallocated', Pending: 'Pending', Paid: 'Settled', Overdue: `Overdue (>${_odChipDays}d)`, 'Has Phone': 'Has Phone', 'No Phone': 'Missing Phone', Open: tab === 'purchases' ? 'Open / Not Received' : 'Open / Not Shipped' };
                const chipLabel = labelMap[activeFilter] || activeFilter;
                chips.push(`<span onclick="if('${tab}'==='masters'){const fm=document.getElementById('filter-master-view');if(fm)fm.value='All';}window.UI.state.activeFilters['${tab}']='All';window.UI.applyFilters('${tab}');" style="${chipStyle}">Filter: ${chipLabel} <span class="material-symbols-outlined" style="font-size:14px;line-height:1;">close</span></span>`);
            }
            if (tab === 'sales' || tab === 'purchases' || tab === 'cashbook' || tab === 'expenses' || tab === 'timeline') {
                const dStartEl = document.getElementById(`${tab}-start-date`);
                const dEndEl = document.getElementById(`${tab}-end-date`);
                const nowStr = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                const ny = parseInt(nowStr.split('-')[0], 10);
                const nm = parseInt(nowStr.split('-')[1], 10);
                const fyY = nm >= 4 ? ny : ny - 1;
                const defStart = `${fyY}-04-01`;
                const defEnd = `${fyY + 1}-03-31`;
                const sVal = dStartEl ? dStartEl.value : '';
                const eVal = dEndEl ? dEndEl.value : '';
                const fySet = dStartEl && dStartEl.getAttribute('data-fy-set') === 'true';
                const isCustomDate = fySet && (sVal !== defStart || eVal !== defEnd);
                if (isCustomDate) {
                    const fmtD = (d) => (window.Utils && window.Utils.formatDateDisplay) ? window.Utils.formatDateDisplay(d) : d;
                    let dateLabel = 'All Time';
                    if (sVal && eVal && sVal === eVal) dateLabel = (sVal === nowStr ? 'Today: ' : '') + fmtD(sVal);
                    else if (sVal && eVal) dateLabel = `${fmtD(sVal)} – ${fmtD(eVal)}`;
                    else if (sVal) dateLabel = `From ${fmtD(sVal)}`;
                    else if (eVal) dateLabel = `Up to ${fmtD(eVal)}`;
                    const grp = tab === 'purchases' ? 'purchase-quick-date' : `${tab}-quick-date`;
                    chips.push(`<span onclick="const fyBtn=document.querySelector('[data-group=&quot;${grp}&quot;][onclick*=&quot;fy&quot;]');if(fyBtn){fyBtn.click();}else{const s=document.getElementById('${tab}-start-date');const e=document.getElementById('${tab}-end-date');if(s)s.value='${defStart}';if(e)e.value='${defEnd}';}if(window.UI)window.UI.applyFilters('${tab}');" style="${chipStyle}">${dateLabel} <span class="material-symbols-outlined" style="font-size:14px;line-height:1;">close</span></span>`);
                }
                const extraId = tab === 'cashbook' ? 'cashbook-mode-filter' : (tab === 'expenses' ? 'expenses-mode-filter' : `${tab}-tax-filter`);
                const extraGrp = tab === 'cashbook' ? 'cashbook-mode-type' : (tab === 'expenses' ? 'expenses-mode-type' : `${tab}-tax-type`);
                const extraEl = document.getElementById(extraId);
                if (extraEl && extraEl.value && extraEl.value !== 'All') {
                    const extraLabel = extraEl.value === 'Bank' ? 'Bank / UPI' : extraEl.value;
                    chips.push(`<span onclick="const allBtn=document.querySelector('[data-group=&quot;${extraGrp}&quot;]');if(allBtn){allBtn.click();}else{const el=document.getElementById('${extraId}');if(el)el.value='All';}if(window.UI)window.UI.applyFilters('${tab}');" style="${chipStyle}">${extraLabel} <span class="material-symbols-outlined" style="font-size:14px;line-height:1;">close</span></span>`);
                }
                const basisEl = tab === 'sales' ? document.getElementById('sales-date-basis') : null;
                if (basisEl && basisEl.value === 'invoice') {
                    chips.push(`<span onclick="const profBtn=document.querySelector('[data-group=&quot;sales-date-basis-type&quot;]');if(profBtn){profBtn.click();}else{const el=document.getElementById('sales-date-basis');if(el)el.value='profit';}if(window.UI)window.UI.applyFilters('sales');" style="${chipStyle}">Invoice Date <span class="material-symbols-outlined" style="font-size:14px;line-height:1;">close</span></span>`);
                }
            }
            if (chips.length > 0) {
                if (!chipWrap) {
                    chipWrap = document.createElement('div');
                    chipWrap.id = chipId;
                    chipWrap.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 16px 4px 16px;';
                    chipTarget.parentNode.insertBefore(chipWrap, chipTarget);
                }
                chipWrap.innerHTML = chips.join('');
            } else if (chipWrap) {
                chipWrap.remove();
            }
        }

        // 🚨 ENTERPRISE FIX: DASHBOARD DATE PASS-THROUGH ENGINE
        let dashboardDateFilter = 'all';
        let dashboardCustomDate = '';
        if (UI.state.applyDashboardDateToDocuments) {
             const filterEl = document.getElementById('dashboard-date-filter');
             const customMonthEl = document.getElementById('dashboard-custom-month');
             dashboardDateFilter = filterEl ? filterEl.value : 'all';
             dashboardCustomDate = customMonthEl ? customMonthEl.value : '';
        }
        
        const todayStr = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
        const currentYear = parseInt(todayStr.split('-')[0], 10);
        const currentMonth = parseInt(todayStr.split('-')[1], 10) - 1;

        const isDateInRange = (dateStr) => {
            if (dashboardDateFilter === 'all') return true;
            if (!dateStr) return false;
            if (dashboardDateFilter === 'today') return dateStr === todayStr;
            
            const [yearStr, monthStr] = dateStr.split('-');
            const itemYear = parseInt(yearStr, 10);
            const itemMonth = parseInt(monthStr, 10) - 1;
            
            if (dashboardDateFilter === 'month') return itemMonth === currentMonth && itemYear === currentYear;
            
            if (dashboardDateFilter === 'last_month') {
                let targetMonth = currentMonth - 1;
                let targetYear = currentYear;
                if (targetMonth < 0) { targetMonth = 11; targetYear -= 1; }
                return itemMonth === targetMonth && itemYear === targetYear;
            }
            
            if (dashboardDateFilter === 'custom') {
                if (!dashboardCustomDate) return false; 
                const [cYear, cMonth] = dashboardCustomDate.split('-');
                return itemYear === parseInt(cYear, 10) && itemMonth === (parseInt(cMonth, 10) - 1);
            }
            
            if (dashboardDateFilter === 'year') {
                const fyStartYear = currentMonth >= 3 ? currentYear : currentYear - 1;
                return dateStr >= `${fyStartYear}-04-01` && dateStr <= `${fyStartYear + 1}-03-31`;
            }
            return true;
        };

        // Cashbook Map logic for True Balances (WITH REFUND & COLLISION FIX)
        const paymentMap = {};
        const floatingPools = {};
        const ledgerTotalPaid = {}; 
        const ledgerExplicitlyLinked = {}; 

        if (tab === 'sales' || tab === 'purchases') {
            // STRICT ERP LOGIC: Scope document lookup strictly to the active tab & party to prevent Sales/Purchase number collisions!
            const docMap = {};
            const partyDocMap = {};
            const activeTabDocs = tab === 'sales' ? (UI.state.rawData.sales || []) : (UI.state.rawData.purchases || []);
            const activePartyKey = tab === 'sales' ? 'customerId' : 'supplierId';
            activeTabDocs.forEach(d => {
                const pid = String(d[activePartyKey] || '');
                const refsToIndex = [d.id, d.invoiceNo, d.poNo, d.orderNo].filter(Boolean).map(String);
                refsToIndex.forEach(ref => {
                    docMap[ref] = d;
                    if (pid) partyDocMap[`${pid}_${ref}`] = d;
                });
            });

            // ENTERPRISE FIX: We MUST pre-calculate Returns BEFORE processing explicit payments so refund money isn't blackholed!
            const globalReturnMap = {};
            UI.state.rawData.sales.forEach(d => { if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo) globalReturnMap['sales_' + d.orderNo] = (globalReturnMap['sales_' + d.orderNo] || 0) + Math.abs(parseFloat(d.grandTotal) || 0); });
            UI.state.rawData.purchases.forEach(d => { if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo) globalReturnMap['purchases_' + d.orderNo] = (globalReturnMap['purchases_' + d.orderNo] || 0) + Math.abs(parseFloat(d.grandTotal) || 0); });

            // 🚨 ELITE UPGRADE: GLOBAL TAX-AWARE AUTO-FIFO ENGINE
            // floatingPools initialized above for Sales & Purchases AdvanceSettle filter

            // 1. 🚨 LEGACY FIX: Give Opening Balances to the Non-GST Pool by default
            UI.state.rawData.ledgers.forEach(l => {
                let ob = parseFloat(l.openingBalance) || 0;
                const bType = (l.balanceType || '').toLowerCase();
                if (tab === 'sales' && (bType.includes('pay') || bType.includes('credit'))) floatingPools[`${l.id}_Non`] = (floatingPools[`${l.id}_Non`] || 0) + ob;
                if (tab === 'purchases' && (bType.includes('receive') || bType.includes('debit'))) floatingPools[`${l.id}_Non`] = (floatingPools[`${l.id}_Non`] || 0) + ob;
            });

            // 2. Process Cashbook explicitly, AND collect floating advances
            UI.state.rawData.cashbook.forEach(c => {
                if (c.ledgerId) {
                    let amt = parseFloat(c.amount) || 0;
                    if (tab === 'sales') amt = c.type === 'in' ? amt : -amt;
                    if (tab === 'purchases') amt = c.type === 'out' ? amt : -amt;
                    
                    // Legacy Support for old DB
                    const legacyRef = c.invoiceRef || c.linkedInvoice;
                    
                    // Determine Tax Pool (Fall back to Legacy checking)
                    let isNon = c.taxPool === 'Non-GST';
                    
                    // 🚨 THE ULTIMATE FIX: Treat 'All' tags from old receipts as Non-GST advances too!
                    if (!c.taxPool || c.taxPool === 'All') {
                        // BUG FIX: Pure untagged legacy advances now default to Non-GST!
                        isNon = true;
                        // But if it has a linked history, we respect the original document type
                        if (legacyRef) {
                            const firstRef = String(legacyRef).split(',')[0].trim();
                            const linkedDoc = partyDocMap[`${c.ledgerId}_${firstRef}`] || docMap[firstRef];
                            if (linkedDoc && linkedDoc.invoiceType !== 'Non-GST') isNon = false;
                        }
                    }
                    const poolKey = isNon ? `${c.ledgerId}_Non` : `${c.ledgerId}_GST`;
                    floatingPools[poolKey] = (floatingPools[poolKey] || 0) + amt;

                    if (legacyRef) {
                        const refs = String(legacyRef).split(',').map(r => r.trim()).filter(Boolean);
                        let remainingAmt = amt;
                        
                        const matchedDocs = refs.map(ref => partyDocMap[`${c.ledgerId}_${ref}`] || docMap[ref] || { id: ref, grandTotal: Infinity, date: '1970-01-01' });
                        matchedDocs.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
                        
                        matchedDocs.forEach((doc, index) => {
                            if (Math.abs(remainingAmt) < 0.01) return; 
                            const key = `${c.ledgerId}_${doc.id}`;
                            const currentPaid = paymentMap[key] || 0;
                            
                            // 🚨 BUG FIX: Use the active Tab to determine the prefix and deduplicate refs so Credit/Debit Notes aren't double-counted!
                            const prefix = tab === 'sales' ? 'sales_' : 'purchases_';
                            const uniqueRetRefs = [...new Set([doc.orderNo, doc.poNo, doc.invoiceNo, doc.id].filter(Boolean).map(String))];
                            const returned = uniqueRetRefs.reduce((sum, ref) => sum + (globalReturnMap[prefix + ref] || 0), 0);
                            const docTotal = doc.grandTotal === Infinity ? Infinity : Math.max(0, (parseFloat(doc.grandTotal) || 0) - returned);
                            
                            let allocation = 0;
                            // 🚨 EXPLICIT MATH: Read the exact allocation from the database!
                            if (c.allocationMap && c.allocationMap[doc.id] !== undefined) {
                                allocation = parseFloat(c.allocationMap[doc.id]) || 0;
                            } else if (c.allocationMap && c.allocationMap[doc.invoiceNo || doc.poNo] !== undefined) {
                                allocation = parseFloat(c.allocationMap[doc.invoiceNo || doc.poNo]) || 0;
                            } else if (remainingAmt > 0) {
                                allocation = (index === matchedDocs.length - 1) ? remainingAmt : Math.min(Math.max(0, docTotal - currentPaid), remainingAmt);
                            } else {
                                allocation = Math.max(-currentPaid, remainingAmt); 
                            }
                            
                            if (Math.abs(allocation) > 0) {
                                paymentMap[key] = currentPaid + allocation;
                                floatingPools[poolKey] -= allocation; // Deduct explicit allocation from the floating pool
                                remainingAmt -= allocation;
                            }
                        });
                    }
                }
            });

            // 3. Strict Bill-to-Payment Linking (Unified via shared computeBillAllocations helper)
            if (window.computeBillAllocations) {
                const shared = window.computeBillAllocations({ docs: activeTabDocs, receipts: (UI.state.rawData.cashbook || []), isSales: tab === 'sales' });
                Object.keys(paymentMap).forEach(k => delete paymentMap[k]);
                Object.assign(paymentMap, shared.paymentMap);
            }
        }

        // ------------------ SALES ------------------
        if (tab === 'sales') {
            containerId = 'sales-history-container';

            // 🚀 ENTERPRISE UPGRADE: Optional Date Filters (Financial Year Default)
            const sStartEl = document.getElementById('sales-start-date');
            const sEndEl = document.getElementById('sales-end-date');
            
            if (sStartEl && !sStartEl.getAttribute('data-fy-set')) {
                const todayStr = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                const currentYear = parseInt(todayStr.split('-')[0], 10);
                const currentMonth = parseInt(todayStr.split('-')[1], 10); 
                const fyStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;
                
                sStartEl.value = `${fyStartYear}-04-01`;
                if (sEndEl) sEndEl.value = `${fyStartYear + 1}-03-31`;
                sStartEl.setAttribute('data-fy-set', 'true');
            }
            const sStart = sStartEl ? sStartEl.value : '';
            const sEnd = sEndEl ? sEndEl.value : '';
            
            // ENTERPRISE FIX: Create an O(1) Map for Returns to prevent an O(N^2) "Death Loop" that freezes the app while typing!
            const returnMap = {};
            UI.state.rawData.sales.forEach(d => {
                if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo) {
                    const retKey = `${d.customerId}_${d.orderNo}`;
                    returnMap[retKey] = (returnMap[retKey] || 0) + Math.abs(parseFloat(d.grandTotal) || 0);
                }
            });

            const activeSalesFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            const sDateBasis = (document.getElementById('sales-date-basis') || {}).value || 'profit';
            data = (UI.state.rawData.sales || []).filter(s => {
                if (activeSalesFirmId && s.firmId && String(s.firmId) !== String(activeSalesFirmId)) return false;
                const sEffectiveDate = (sDateBasis === 'invoice') ? (s.date || '') : ((window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date) || '');
                if (!isDateInRange(sEffectiveDate)) return false;
                const sDateDisp = (window.Utils && window.Utils.formatDateDisplay && s.date) ? window.Utils.formatDateDisplay(s.date) : (s.date || '');
                const sItemsTxt = Array.isArray(s.items) ? s.items.map(it => it.name || '').join(' ') : '';
                const saleSearchText = `${s.customerName || ''} ${s.invoiceNo || ''} ${s.orderNo || ''} ${sDateDisp} ${s.grandTotal || ''} ${window.fmtINR(s.grandTotal || 0)} ${sItemsTxt}`;
                const matchSearch = !searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, saleSearchText) : saleSearchText.toLowerCase().includes(searchTerm));
                let matchFilter = true;
                const uniqueRefs = [...new Set([s.orderNo, s.invoiceNo, s.id].filter(Boolean))];
                const paid = uniqueRefs.reduce((sum, ref) => sum + (paymentMap[`${s.customerId}_${ref}`] || 0), 0);
                const returnTotal = uniqueRefs.reduce((sum, ref) => sum + (returnMap[`${s.customerId}_${ref}`] || 0), 0);
                const balance = Math.max(0, Math.abs(parseFloat(s.grandTotal) || 0) - paid - returnTotal);
                
                if (activeFilter === 'Open') matchFilter = s.status === 'Open' || s.status === 'Unpaid';
                else if (activeFilter === 'Completed') matchFilter = balance <= 0.01 && s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'return';
                else if (activeFilter === 'Shipped') matchFilter = s.status === 'Shipped';
                else if (activeFilter === 'Cancelled') matchFilter = s.status === 'Cancelled';
                else if (activeFilter === 'To Receive') matchFilter = balance > 0.01 && s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'return';
                else if (activeFilter === 'AdvanceSettle') matchFilter = balance > 0.01 && s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'return' && (floatingPools[s.invoiceType === 'Non-GST' ? `${s.customerId}_Non` : `${s.customerId}_GST`] || 0) > 0.01;
                else if (activeFilter === 'Overdue') {
                    matchFilter = false;
                    if (!s.overdueDismissed && balance > 0.01 && s.status !== 'Open' && s.status !== 'Completed' && s.status !== 'Cancelled' && s.documentType !== 'return') {
                        const baseDate = s.shippedDate ? s.shippedDate : s.date;
                        if (baseDate) {
                            const parts = baseDate.split('-'); 
                            const invoiceDate = new Date(parts[0], parts[1] - 1, parts[2]); 
                            const tParts = todayStr.split('-');
                            const todayDate = new Date(tParts[0], tParts[1] - 1, tParts[2]);
                            const exactDays = Math.floor((todayDate - invoiceDate) / (1000 * 60 * 60 * 24));
                            const _odRaw = parseInt(localStorage.getItem('sollo_overdue_days'), 10);
                            const _odLimit = Number.isNaN(_odRaw) ? 15 : Math.max(0, _odRaw);
                            if (exactDays > _odLimit) matchFilter = true;
                        }
                    }
                }
                else if (activeFilter === 'GST') matchFilter = s.invoiceType !== 'Non-GST';
                else if (activeFilter === 'Non-GST') matchFilter = s.invoiceType === 'Non-GST';
                
                // 🚨 Strict Date Boundary Checker (Docs Tab)
                let matchDate = true;
                if (sStart && sEnd && sEffectiveDate) matchDate = (sEffectiveDate >= sStart && sEffectiveDate <= sEnd);
                else if (sStart && sEffectiveDate) matchDate = (sEffectiveDate >= sStart);
                else if (sEnd && sEffectiveDate) matchDate = (sEffectiveDate <= sEnd);
                const sTaxVal = (document.getElementById('sales-tax-filter') || {}).value || 'All';
                if (sTaxVal === 'GST' && s.invoiceType === 'Non-GST') return false;
                if (sTaxVal === 'Non-GST' && s.invoiceType !== 'Non-GST') return false;
                return matchSearch && matchFilter && matchDate;
            });

            data.forEach(s => sumValue += (s.documentType === 'return' ? -Math.abs(parseFloat(s.grandTotal) || 0) : Math.abs(parseFloat(s.grandTotal) || 0)));
            if (document.getElementById('sum-sales')) document.getElementById('sum-sales').innerText = `${data.length} • \u20B9${window.fmtINR(sumValue)}`;

            // BULLETPROOF SORTING: Prevents WebView crashes!
            const _sd = (d) => (window.Utils && window.Utils.safeDate) ? (d ? window.Utils.safeDate(d) : new Date(0)) : new Date(d || 0);
            if(sortOption === 'date-desc') data.sort((a,b) => _sd(b.date) - _sd(a.date));
            if(sortOption === 'date-asc') data.sort((a,b) => _sd(a.date) - _sd(b.date));
            if(sortOption === 'amt-desc') data.sort((a,b) => (parseFloat(b.grandTotal) || 0) - (parseFloat(a.grandTotal) || 0));
            if(sortOption === 'amt-asc') data.sort((a,b) => (parseFloat(a.grandTotal) || 0) - (parseFloat(b.grandTotal) || 0));
            // NEW CODE: Smart Document Sorting (Order No primary, Invoice No fallback)
            if(sortOption === 'doc-desc') data.sort((a,b) => String(b.orderNo || b.invoiceNo || '').localeCompare(String(a.orderNo || a.invoiceNo || ''), undefined, {numeric: true, sensitivity: 'base'}));
            if(sortOption === 'doc-asc') data.sort((a,b) => String(a.orderNo || a.invoiceNo || '').localeCompare(String(b.orderNo || b.invoiceNo || ''), undefined, {numeric: true, sensitivity: 'base'}));
            if (searchTerm.trim()) {
                const q = searchTerm.trim();
                const scoreSale = (x) => {
                    const name = String(x.customerName || '').toLowerCase();
                    const inv = String(x.invoiceNo || '').toLowerCase();
                    const ord = String(x.orderNo || '').toLowerCase();
                    if (inv === q || ord === q || name === q) return 4;
                    if (name.startsWith(q) || inv.startsWith(q) || ord.startsWith(q)) return 3;
                    if (name.includes(q) || inv.includes(q) || ord.includes(q)) return 2;
                    return 1;
                };
                data.sort((a, b) => scoreSale(b) - scoreSale(a));
            }
            const container = document.getElementById(containerId);
            if (container) {
                const emptyHTML = searchTerm.trim() ? `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; text-align: center; background: transparent; margin: 16px;">
                    <span class="material-symbols-outlined" style="font-size: 42px; color: var(--md-text-muted); opacity: 0.6; margin-bottom: 12px;">search_off</span>
                    <strong style="font-size: 17px; color: var(--md-on-surface); margin-bottom: 6px;">No matching sales</strong>
                    <p style="font-size: 13px; color: var(--md-text-muted); margin: 0 0 18px 0;">No invoices found for "${window.escHtml(searchTerm.trim())}".</p>
                    <button class="tap-target" onclick="const el=document.getElementById('search-sales'); if(el){el.value=''; UI.applyFilters('sales');}" style="background: var(--md-surface-variant); color: var(--md-on-surface); border: 1px solid var(--md-outline-variant); padding: 10px 20px; border-radius: 999px; font-weight: 700; font-size: 13px;">Clear Search</button>
                </div>` : `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; text-align: center; background: transparent; margin: 16px;">
                    <div style="width: 80px; height: 80px; border-radius: 24px; background: linear-gradient(135deg, rgba(0, 97, 164, 0.1), rgba(0, 97, 164, 0.02)); display: flex; align-items: center; justify-content: center; margin-bottom: 20px; box-shadow: inset 0 2px 4px rgba(255,255,255,0.5);">
                        <span style="font-size: 40px;">🚀</span>
                    </div>
                    <strong style="font-size: 20px; color: var(--md-on-surface); margin-bottom: 8px; letter-spacing: -0.5px;">You're ready for business!</strong>
                    <p style="font-size: 14px; color: var(--md-text-muted); margin: 0 0 28px 0; line-height: 1.5; max-width: 280px;">Create your first sales invoice to start tracking your revenue and unlock your dashboard insights.</p>
                    <button class="tap-target" onclick="app.openForm('sales', null, 'invoice')" style="background: var(--md-primary); color: #ffffff; border: none; padding: 14px 28px; border-radius: 28px; font-weight: 700; font-size: 15px; display: flex; align-items: center; gap: 8px; box-shadow: 0 8px 20px -6px rgba(0, 97, 164, 0.4);">
                        <span class="material-symbols-outlined" style="font-size: 20px;">add</span> Create First Invoice
                    </button>
                </div>`;

                UI.renderVirtualList(container, data, (s) => {
                    const isReturn = s.documentType === 'return';
                    const uniqueRefs = [...new Set([s.orderNo, s.invoiceNo, s.id].filter(Boolean))];
                    const explicitPaid = uniqueRefs.reduce((sum, ref) => sum + (paymentMap[`${s.customerId}_${ref}`] || 0), 0);
                    // 🚨 NEW: Include returns to calculate correct raw balance!
                    const returned = uniqueRefs.reduce((sum, ref) => sum + (returnMap[`${s.customerId}_${ref}`] || 0), 0);
                    
                    const paid = explicitPaid + returned;
                    // 🚨 NEW: Calculate the raw balance to detect Overpayments / Advances!
                    const rawBalance = (parseFloat(s.grandTotal) || 0) - paid;
                    const balance = Math.max(0, rawBalance);
                    const isDue = balance > 0.01 && !isReturn;
                    
                    let statusText = 'Paid';
                    let statusColor = '#146c2e'; // Green
                    let statusBg = 'rgba(20, 108, 46, 0.1)'; 

                    if (s.status === 'Cancelled') {
                        statusText = 'Cancelled';
                        statusColor = '#73777f';
                        statusBg = 'rgba(115, 119, 127, 0.1)';
                    } else if (s.status === 'Open') {
                        statusText = 'Draft';
                        statusColor = '#73777f';
                        statusBg = 'rgba(115, 119, 127, 0.1)';
                    } else if (rawBalance < -0.01 && !isReturn) {
                        statusText = `Advance: \u20B9${window.fmtINR(Math.abs(rawBalance))}`;
                        statusColor = '#0284c7'; 
                        statusBg = 'rgba(2, 132, 199, 0.1)';
                    } else if (isDue) {
                        // 🚨 BUG FIX: True Math Shield! Never show "Paid" if money is still owed!
                        if (paid > 0.01) {
                            statusText = `Partial: \u20B9${window.fmtINR(balance)}`;
                            statusColor = '#ea580c'; 
                            statusBg = 'rgba(234, 88, 12, 0.1)';
                        } else {
                            statusText = `Due: \u20B9${window.fmtINR(balance)}`;
                            statusColor = '#ba1a1a'; 
                            statusBg = 'rgba(186, 26, 26, 0.1)';
                        }
                    } else if (isReturn) {
                        statusText = 'Credit Note';
                        statusColor = '#7c3aed';
                        statusBg = 'rgba(124, 58, 237, 0.1)';
                    } else if (s.status === 'Completed' || balance <= 0.01) {
                        statusText = 'Paid';
                        statusColor = '#146c2e';
                        statusBg = 'rgba(20, 108, 46, 0.1)';
                    }
                    
                    // 🚨 ENTERPRISE UX: DASHBOARD SYNCED PULSING DOT
                    let isOverdue = false;
                    let exactDays = 0;
                    const isDismissedBill = s.overdueDismissed === true;
                    if (!isDismissedBill && balance > 0.01 && s.status !== 'Open' && s.status !== 'Unpaid' && s.status !== 'Completed' && s.status !== 'Cancelled' && !isReturn) {
                        const baseDate = s.shippedDate ? s.shippedDate : s.date;
                        if (baseDate) {
                            const parts = baseDate.split('-'); 
                            const invoiceDate = new Date(parts[0], parts[1] - 1, parts[2]); 
                            const todayStr = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                            const tParts = todayStr.split('-');
                            const todayDate = new Date(tParts[0], tParts[1] - 1, tParts[2]);
                            exactDays = Math.floor((todayDate - invoiceDate) / (1000 * 60 * 60 * 24));
                            const _odRaw = parseInt(localStorage.getItem('sollo_overdue_days'), 10);
                            const _odLimit = Number.isNaN(_odRaw) ? 15 : Math.max(0, _odRaw);
                            if (exactDays > _odLimit) {
                                isOverdue = true;
                            }
                        }
                    }
                    const attentionClass = isOverdue ? 'requires-attention' : '';
                    
                    const unshippedHTML = (s.status === 'Unpaid' && !isReturn) ? `<span style="color:#d97706; font-size:10.5px; font-weight:700; background:rgba(245, 127, 23, 0.12); padding:2px 8px; border-radius:999px; line-height:1.35; display:inline-flex; align-items:center; white-space:nowrap;">Not Shipped</span>` : '';
                    const overdueHTML = isOverdue ? `<span style="color:var(--md-error); font-size:10.5px; font-weight:700; background:rgba(186, 26, 26, 0.1); padding:2px 8px; border-radius:999px; line-height:1.35; display:inline-flex; align-items:center; white-space:nowrap;">${exactDays}d overdue</span>` : '';
                    const warningHTML = unshippedHTML + overdueHTML;
                    
                    return `
                    <div class="m3-card tap-target list-card ${attentionClass}" style="padding: 13px 16px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); border: 1px solid var(--md-outline-variant);" data-sollo-action="invoice-overview" data-type="sales" data-id="${window.escAttr(s.id)}">
                        <div style="display: flex; flex-direction: column; gap: 6px;">
                            <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
                                <strong style="flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--md-on-surface); font-size: 15px; font-weight: 700; line-height: 1.25;">${window.escHtml(s.customerName || 'Unknown Party')} ${isReturn ? '<span style="color:var(--md-error); font-size:12px; font-weight:bold;">(CR)</span>' : ''}</strong>
                                <strong style="flex-shrink: 0; font-size: 16px; color: ${isReturn ? 'var(--md-error)' : 'var(--md-on-surface)'}; line-height: 1.2; font-variant-numeric: tabular-nums;">${isReturn ? '-' : ''}\u20B9${window.fmtINR(Math.abs(parseFloat(s.grandTotal) || parseFloat(s.amount) || 0))}</strong>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
                                <span style="flex: 1; min-width: 0; color: var(--md-text-muted); font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${window.escHtml(((s.invoiceNo || '').trim() && (s.orderNo || '').trim() && (s.invoiceNo || '').trim() !== (s.orderNo || '').trim()) ? `${(s.invoiceNo || '').trim()} • ${/^ord\b/i.test((s.orderNo || '').trim()) ? (s.orderNo || '').trim() : 'Ord: ' + (s.orderNo || '').trim()}` : ((s.invoiceNo || s.orderNo || '').trim() || 'Draft'))}</span>
                                <span style="flex-shrink: 0; background: ${statusBg}; color: ${statusColor}; padding: 2px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 700; line-height: 1.35; display: inline-flex; align-items: center; white-space: nowrap;">${statusText}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 2px;">
                                <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-width: 0;">
                                    <span style="font-size: 11.5px; font-weight: 600; color: var(--md-text-muted); opacity: 0.9; white-space: nowrap;">${window.Utils.formatDateDisplay(s.date) || 'Unknown Date'}</span>
                                    ${warningHTML}
                                </div>
                                <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                                    <div class="tap-target" title="Share on WhatsApp" onpointerdown="event.stopPropagation();" data-sollo-action="share-doc-wa" data-type="sales" data-id="${window.escAttr(s.id)}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(22, 163, 74, 0.1); color: #16a34a; display: inline-flex; align-items: center; justify-content: center; padding: 0;">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="currentColor" viewBox="0 0 16 16"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c-.003 1.396.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c.003-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.626-2.957 6.584-6.592 6.584z"/><path d="M11.606 10.605c-.204-.582-1.083-1.235-1.229-1.235-.145 0-.348-.09-.504.145-.157.235-.582.726-.708.871-.126.145-.252.181-.456.091-.204-.09-.769-.283-1.464-.897-.542-.48-1.033-1.15-1.161-1.396-.126-.246.046-.33.155-.429.098-.088.204-.236.31-.354.105-.118.156-.199.251-.336.096-.135.048-.255 0-.344-.047-.09-.456-1.102-.624-1.51-.164-.396-.328-.344-.456-.344-.127 0-.274-.004-.421-.004-.147 0-.387.054-.591.29-.204.236-.779.761-.779 1.854 0 1.094.799 2.15 1.954 3.69 1.405 2.016 3.42 2.825 5.568 3.518.528.17 1.05.295 1.488.375.52.096 1.007.069 1.391-.019.43-.097 1.229-.502 1.401-.987.172-.485.172-.897.121-.987-.05-.09-.176-.145-.38-.235z"/></svg>
                                    </div>
                                    <div class="tap-target" title="Generate PDF" onpointerdown="event.stopPropagation();" data-sollo-action="gen-doc-pdf" data-type="sales" data-id="${window.escAttr(s.id)}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(186, 26, 26, 0.09); color: var(--md-error); display: inline-flex; align-items: center; justify-content: center; padding: 0;">
                                        <span class="material-symbols-outlined" style="font-size: 18px;">picture_as_pdf</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }, emptyHTML);
            }
        }

        // ------------------ PURCHASES ------------------
        else if (tab === 'purchases') {
            containerId = 'purchase-history-container';

            // 🚀 ENTERPRISE UPGRADE: Optional Date Filters (Financial Year Default)
            const pStartEl = document.getElementById('purchases-start-date');
            const pEndEl = document.getElementById('purchases-end-date');
            
            if (pStartEl && !pStartEl.getAttribute('data-fy-set')) {
                const todayStr = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                const currentYear = parseInt(todayStr.split('-')[0], 10);
                const currentMonth = parseInt(todayStr.split('-')[1], 10); 
                const fyStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;
                
                pStartEl.value = `${fyStartYear}-04-01`;
                if (pEndEl) pEndEl.value = `${fyStartYear + 1}-03-31`;
                pStartEl.setAttribute('data-fy-set', 'true');
            }
            const pStart = pStartEl ? pStartEl.value : '';
            const pEnd = pEndEl ? pEndEl.value : '';
            
            // ENTERPRISE FIX: Create the missing Return Map for Purchases so Debit Notes actually reduce supplier debt!
            const purchaseReturnMap = {};
            UI.state.rawData.purchases.forEach(d => {
                if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo) {
                    const rk = `${String(d.supplierId || '')}_${String(d.orderNo)}`;
                    purchaseReturnMap[rk] = (purchaseReturnMap[rk] || 0) + Math.abs(parseFloat(d.grandTotal) || 0);
                }
            });

            const activePurchFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            data = (UI.state.rawData.purchases || []).filter(p => {
                if (activePurchFirmId && p.firmId && String(p.firmId) !== String(activePurchFirmId)) return false;
                if (!isDateInRange(p.date)) return false;
                const pDateDisp = (window.Utils && window.Utils.formatDateDisplay && p.date) ? window.Utils.formatDateDisplay(p.date) : (p.date || '');
                const pItemsTxt = Array.isArray(p.items) ? p.items.map(it => it.name || '').join(' ') : '';
                const purchSearchText = `${p.supplierName || ''} ${p.invoiceNo || ''} ${p.poNo || ''} ${p.orderNo || ''} ${pDateDisp} ${p.grandTotal || ''} ${window.fmtINR(p.grandTotal || 0)} ${pItemsTxt}`;
                const matchSearch = !searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, purchSearchText) : purchSearchText.toLowerCase().includes(searchTerm));
                let matchFilter = true;
                const uniqueRefs = [...new Set([p.orderNo, p.poNo, p.invoiceNo, p.id].filter(Boolean))];
                const paid = uniqueRefs.reduce((sum, ref) => sum + (paymentMap[`${p.supplierId}_${ref}`] || 0), 0);
                const returnTotal = uniqueRefs.reduce((sum, ref) => sum + (purchaseReturnMap[`${String(p.supplierId || '')}_${ref}`] || 0), 0);
                const balance = Math.max(0, Math.abs(parseFloat(p.grandTotal) || 0) - paid - returnTotal);

                // ENTERPRISE FIX: The "Ghost Penny" Shield for Purchases!
                if (activeFilter === 'To Pay') matchFilter = balance > 0.01 && p.status !== 'Open' && p.status !== 'Cancelled' && p.documentType !== 'return';
                else if (activeFilter === 'AwaitingDelivery') matchFilter = balance <= 0.01 && p.status === 'Unpaid' && p.documentType !== 'return';
                else if (activeFilter === 'AdvanceSettle') matchFilter = balance > 0.01 && p.status !== 'Open' && p.status !== 'Cancelled' && p.documentType !== 'return' && (floatingPools[p.invoiceType === 'Non-GST' ? `${p.supplierId}_Non` : `${p.supplierId}_GST`] || 0) > 0.01;
                else if (activeFilter === 'Overdue') {
                    matchFilter = false;
                    if (balance > 0.01 && p.status !== 'Open' && p.status !== 'Completed' && p.status !== 'Cancelled' && p.documentType !== 'return') {
                        const baseDate = p.shippedDate ? p.shippedDate : p.date;
                        if (baseDate) {
                            const parts = baseDate.split('-');
                            const billDate = new Date(parts[0], parts[1] - 1, parts[2]);
                            const todayIso = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                            const tParts = todayIso.split('-');
                            const todayDate = new Date(tParts[0], tParts[1] - 1, tParts[2]);
                            const exactDays = Math.floor((todayDate - billDate) / (1000 * 60 * 60 * 24));
                            const _odRaw = parseInt(localStorage.getItem('sollo_overdue_days'), 10);
                            const _odLimit = Number.isNaN(_odRaw) ? 15 : Math.max(0, _odRaw);
                            if (exactDays > _odLimit) matchFilter = true;
                        }
                    }
                }
                else if (activeFilter === 'Open') matchFilter = p.status === 'Open' || p.status === 'Unpaid';
                else if (activeFilter === 'Completed') matchFilter = balance <= 0.01 && p.status !== 'Open' && p.status !== 'Cancelled' && p.documentType !== 'return';
                else if (activeFilter === 'Cancelled') matchFilter = p.status === 'Cancelled';
                else if (activeFilter === 'GST') matchFilter = p.invoiceType !== 'Non-GST';
                else if (activeFilter === 'Non-GST') matchFilter = p.invoiceType === 'Non-GST';

                // 🚨 Strict Date Boundary Checker (Docs Tab)
                let matchDate = true;
                if (pStart && pEnd && p.date) matchDate = (p.date >= pStart && p.date <= pEnd);
                else if (pStart && p.date) matchDate = (p.date >= pStart);
                else if (pEnd && p.date) matchDate = (p.date <= pEnd);
                const pTaxVal = (document.getElementById('purchases-tax-filter') || {}).value || 'All';
                if (pTaxVal === 'GST' && p.invoiceType === 'Non-GST') return false;
                if (pTaxVal === 'Non-GST' && p.invoiceType !== 'Non-GST') return false;
                return matchSearch && matchFilter && matchDate;
            });

            data.forEach(p => sumValue += (p.documentType === 'return' ? -Math.abs(parseFloat(p.grandTotal) || 0) : Math.abs(parseFloat(p.grandTotal) || 0)));
            if (document.getElementById('sum-purchases')) document.getElementById('sum-purchases').innerText = `${data.length} • \u20B9${window.fmtINR(sumValue)}`;

            // BULLETPROOF SORTING: Prevents WebView crashes!
            const _sd = (d) => (window.Utils && window.Utils.safeDate) ? (d ? window.Utils.safeDate(d) : new Date(0)) : new Date(d || 0);
            if(sortOption === 'date-desc') data.sort((a,b) => _sd(b.date) - _sd(a.date));
            if(sortOption === 'date-asc') data.sort((a,b) => _sd(a.date) - _sd(b.date));
            if(sortOption === 'amt-desc') data.sort((a,b) => (parseFloat(b.grandTotal) || 0) - (parseFloat(a.grandTotal) || 0));
            if(sortOption === 'amt-asc') data.sort((a,b) => (parseFloat(a.grandTotal) || 0) - (parseFloat(b.grandTotal) || 0));
            // NEW CODE: Smart Document Sorting (Order/PO No primary, Invoice No fallback)
            if(sortOption === 'doc-desc') data.sort((a,b) => String(b.orderNo || b.poNo || b.invoiceNo || '').localeCompare(String(a.orderNo || a.poNo || a.invoiceNo || ''), undefined, {numeric: true, sensitivity: 'base'}));
            if(sortOption === 'doc-asc') data.sort((a,b) => String(a.orderNo || a.poNo || a.invoiceNo || '').localeCompare(String(b.orderNo || b.poNo || b.invoiceNo || ''), undefined, {numeric: true, sensitivity: 'base'}));
            if (searchTerm.trim()) {
                const q = searchTerm.trim();
                const scorePurch = (x) => {
                    const name = String(x.supplierName || '').toLowerCase();
                    const inv = String(x.invoiceNo || x.poNo || '').toLowerCase();
                    const ord = String(x.orderNo || '').toLowerCase();
                    if (inv === q || ord === q || name === q) return 4;
                    if (name.startsWith(q) || inv.startsWith(q) || ord.startsWith(q)) return 3;
                    if (name.includes(q) || inv.includes(q) || ord.includes(q)) return 2;
                    return 1;
                };
                data.sort((a, b) => scorePurch(b) - scorePurch(a));
            }
            const container = document.getElementById(containerId);
            if (container) {
                const emptyHTML = searchTerm.trim() ? `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; text-align: center; background: transparent; margin: 16px;">
                    <span class="material-symbols-outlined" style="font-size: 42px; color: var(--md-text-muted); opacity: 0.6; margin-bottom: 12px;">search_off</span>
                    <strong style="font-size: 17px; color: var(--md-on-surface); margin-bottom: 6px;">No matching purchases</strong>
                    <p style="font-size: 13px; color: var(--md-text-muted); margin: 0 0 18px 0;">No bills found for "${window.escHtml(searchTerm.trim())}".</p>
                    <button class="tap-target" onclick="const el=document.getElementById('search-purchases'); if(el){el.value=''; UI.applyFilters('purchases');}" style="background: var(--md-surface-variant); color: var(--md-on-surface); border: 1px solid var(--md-outline-variant); padding: 10px 20px; border-radius: 999px; font-weight: 700; font-size: 13px;">Clear Search</button>
                </div>` : `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; text-align: center; background: transparent; margin: 16px;">
                    <div style="width: 80px; height: 80px; border-radius: 24px; background: linear-gradient(135deg, rgba(245, 127, 23, 0.1), rgba(245, 127, 23, 0.02)); display: flex; align-items: center; justify-content: center; margin-bottom: 20px; box-shadow: inset 0 2px 4px rgba(255,255,255,0.5);">
                        <span style="font-size: 40px;">📦</span>
                    </div>
                    <strong style="font-size: 20px; color: var(--md-on-surface); margin-bottom: 8px; letter-spacing: -0.5px;">Stock up your inventory</strong>
                    <p style="font-size: 14px; color: var(--md-text-muted); margin: 0 0 28px 0; line-height: 1.5; max-width: 280px;">Record your first purchase bill to track expenses and automatically update your warehouse stock.</p>
                    <button class="tap-target" onclick="app.openForm('purchase', null, 'invoice')" style="background: #f57f17; color: #ffffff; border: none; padding: 14px 28px; border-radius: 28px; font-weight: 700; font-size: 15px; display: flex; align-items: center; gap: 8px; box-shadow: 0 8px 20px -6px rgba(245, 127, 23, 0.4);">
                        <span class="material-symbols-outlined" style="font-size: 20px;">add</span> Record Purchase
                    </button>
                </div>`;

                UI.renderVirtualList(container, data, (p) => {
                    const isReturn = p.documentType === 'return';
                    const uniqueRefs = [...new Set([p.orderNo, p.poNo, p.invoiceNo, p.id].filter(Boolean))];
                    const explicitPaid = uniqueRefs.reduce((sum, ref) => sum + (paymentMap[`${p.supplierId}_${ref}`] || 0), 0);
                    // 🚨 NEW: Include returns to calculate correct raw balance!
                    const returned = uniqueRefs.reduce((sum, ref) => sum + (purchaseReturnMap[`${String(p.supplierId || '')}_${ref}`] || 0), 0);
                    
                    const paid = explicitPaid + returned;
                    // 🚨 NEW: Calculate the raw balance to detect Overpayments / Advances!
                    const rawBalance = (parseFloat(p.grandTotal) || 0) - paid;
                    const balance = Math.max(0, rawBalance);
                    const isDue = balance > 0.01 && !isReturn;
                    
                    let statusText = 'Paid';
                    let statusColor = '#146c2e'; // Green
                    let statusBg = 'rgba(20, 108, 46, 0.1)'; 

                    if (p.status === 'Cancelled') {
                        statusText = 'Cancelled';
                        statusColor = '#73777f';
                        statusBg = 'rgba(115, 119, 127, 0.1)';
                    } else if (p.status === 'Open') {
                        statusText = 'Draft PO';
                        statusColor = '#73777f';
                        statusBg = 'rgba(115, 119, 127, 0.1)';
                    } else if (rawBalance < -0.01 && !isReturn) {
                        statusText = `Advance: \u20B9${window.fmtINR(Math.abs(rawBalance))}`;
                        statusColor = '#0284c7'; 
                        statusBg = 'rgba(2, 132, 199, 0.1)';
                    } else if (isDue) {
                        // 🚨 BUG FIX: True Math Shield! Never show "Paid" if money is still owed!
                        if (paid > 0.01) {
                            statusText = `Partial: \u20B9${window.fmtINR(balance)}`;
                            statusColor = '#ea580c'; 
                            statusBg = 'rgba(234, 88, 12, 0.1)';
                        } else {
                            statusText = `To Pay: \u20B9${window.fmtINR(balance)}`;
                            statusColor = '#ba1a1a'; 
                            statusBg = 'rgba(186, 26, 26, 0.1)';
                        }
                    } else if (isReturn) {
                        statusText = 'Debit Note';
                        statusColor = '#7c3aed';
                        statusBg = 'rgba(124, 58, 237, 0.1)';
                    } else if (p.status === 'Completed' || balance <= 0.01) {
                        statusText = 'Paid';
                        statusColor = '#146c2e';
                        statusBg = 'rgba(20, 108, 46, 0.1)';
                    }

                    // 🚨 ENTERPRISE UX: DASHBOARD SYNCED PULSING DOT
                            const attentionClass = (p.status === 'Open') ? 'requires-attention' : '';
                            
                            // 🚨 ENTERPRISE UX: Fixed-height structural grid for perfect uniformity!
                            const warningHTML = (p.status === 'Unpaid' && !isReturn) ? `<span style="color:#d97706; font-size:10.5px; font-weight:700; background:rgba(245, 127, 23, 0.12); padding:2px 8px; border-radius:999px; line-height:1.35; display:inline-flex; align-items:center; white-space:nowrap;">Not Received</span>` : '';
                            
                            return `
<div class="m3-card tap-target list-card ${attentionClass}" style="padding: 13px 16px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); border: 1px solid var(--md-outline-variant);" data-sollo-action="invoice-overview" data-type="purchase" data-id="${window.escAttr(p.id)}">
    <div style="display: flex; flex-direction: column; gap: 6px;">
        <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <strong style="flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--md-on-surface); font-size: 15px; font-weight: 700; line-height: 1.25;">${window.escHtml(p.supplierName || 'Unknown Party')} ${isReturn ? '<span style="color:var(--md-error); font-size:12px; font-weight:bold;">(DR)</span>' : ''}</strong>
            <strong style="flex-shrink: 0; font-size: 16px; color: ${isReturn ? 'var(--md-success)' : 'var(--md-on-surface)'}; line-height: 1.2; font-variant-numeric: tabular-nums;">${isReturn ? '-' : ''}\u20B9${window.fmtINR(Math.abs(parseFloat(p.grandTotal) || parseFloat(p.amount) || 0))}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
            <span style="flex: 1; min-width: 0; color: var(--md-text-muted); font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${window.escHtml((((p.invoiceNo || p.poNo || '').trim()) && (p.orderNo || '').trim() && ((p.invoiceNo || p.poNo || '').trim()) !== (p.orderNo || '').trim()) ? `${(p.invoiceNo || p.poNo || '').trim()} • ${/^po\b/i.test((p.orderNo || '').trim()) ? (p.orderNo || '').trim() : 'PO: ' + (p.orderNo || '').trim()}` : (((p.invoiceNo || p.poNo || p.orderNo || '').trim()) || 'Draft'))}</span>
            <span style="flex-shrink: 0; background: ${statusBg}; color: ${statusColor}; padding: 2px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 700; line-height: 1.35; display: inline-flex; align-items: center; white-space: nowrap;">${statusText}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 2px;">
            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-width: 0;">
                <span style="font-size: 11.5px; font-weight: 600; color: var(--md-text-muted); opacity: 0.9; white-space: nowrap;">${window.Utils.formatDateDisplay(p.date) || 'Unknown Date'}</span>
                ${warningHTML}
            </div>
            <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <div class="tap-target" title="Share on WhatsApp" onpointerdown="event.stopPropagation();" data-sollo-action="share-doc-wa" data-type="purchases" data-id="${window.escAttr(p.id)}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(22, 163, 74, 0.1); color: #16a34a; display: inline-flex; align-items: center; justify-content: center; padding: 0;">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="currentColor" viewBox="0 0 16 16"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c-.003 1.396.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c.003-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.626-2.957 6.584-6.592 6.584z"/><path d="M11.606 10.605c-.204-.582-1.083-1.235-1.229-1.235-.145 0-.348-.09-.504.145-.157.235-.582.726-.708.871-.126.145-.252.181-.456.091-.204-.09-.769-.283-1.464-.897-.542-.48-1.033-1.15-1.161-1.396-.126-.246.046-.33.155-.429.098-.088.204-.236.31-.354.105-.118.156-.199.251-.336.096-.135.048-.255 0-.344-.047-.09-.456-1.102-.624-1.51-.164-.396-.328-.344-.456-.344-.127 0-.274-.004-.421-.004-.147 0-.387.054-.591.29-.204.236-.779.761-.779 1.854 0 1.094.799 2.15 1.954 3.69 1.405 2.016 3.42 2.825 5.568 3.518.528.17 1.05.295 1.488.375.52.096 1.007.069 1.391-.019.43-.097 1.229-.502 1.401-.987.172-.485.172-.897.121-.987-.05-.09-.176-.145-.38-.235z"/></svg>
                </div>
                <div class="tap-target" title="Generate PDF" onpointerdown="event.stopPropagation();" data-sollo-action="gen-doc-pdf" data-type="purchase" data-id="${window.escAttr(p.id)}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(186, 26, 26, 0.09); color: var(--md-error); display: inline-flex; align-items: center; justify-content: center; padding: 0;">
                    <span class="material-symbols-outlined" style="font-size: 18px;">picture_as_pdf</span>
                </div>
            </div>
        </div>
    </div>
</div>`;
                }, emptyHTML);
            }
        }

        // ------------------ ROW-WISE MASTERS ------------------
        else if (tab === 'masters') {
            containerId = 'master-list-container';
            const activeTab = UI.state.activeMasterTab || 'products';
            const filterSelect = document.getElementById('filter-master-view');
            const activeMasterFilter = filterSelect ? filterSelect.value : 'All';

            const container = document.getElementById(containerId);
            if (!container) return;

            const emptyHTML = `
            <div class="empty-state" style="text-align: center; padding: 40px 20px;">
                <svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="var(--md-outline-variant)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:16px;">
                    <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <strong style="font-size: 18px; color: var(--md-on-surface); display:block;">No records found</strong>
                <p style="margin: 8px 0 0 0; color: var(--md-text-muted);">Try adjusting your search or filters.</p>
            </div>`;

            const splitBalances = {};
            const advPoolMap = {};
            const activeFirmIdForMaster = (window.app && window.app.state) ? window.app.state.firmId : null;
            const masterFirmMatch = (r) => !activeFirmIdForMaster || !r.firmId || String(r.firmId) === String(activeFirmIdForMaster);
            if (activeTab === 'customers' || activeTab === 'suppliers' || activeTab === 'contacts') {
                (UI.state.rawData.ledgers || []).forEach(l => {
                    if (!masterFirmMatch(l)) return;
                    const isCustomer = String(l.type).toLowerCase() === 'customer';
                    const lIdStr = String(l.id);
                    const ob = Math.abs(parseFloat(l.openingBalance) || 0);
                    const balType = (l.balanceType || '').toLowerCase();
                    const isAdv = isCustomer ? (balType.includes('pay') || balType.includes('credit')) : (balType.includes('receive') || balType.includes('debit'));
                    let trueBalGST = 0;
                    let trueBalNonGST = !isAdv ? ob : -ob;
                    const relatedDocs = (isCustomer ? UI.state.rawData.sales : UI.state.rawData.purchases) || [];
                    relatedDocs.forEach(d => {
                        if (masterFirmMatch(d) && String(isCustomer ? d.customerId : d.supplierId) === lIdStr && d.status !== 'Open' && d.status !== 'Cancelled') {
                            const amt = Math.abs(parseFloat(d.grandTotal) || 0);
                            const impact = (d.documentType === 'return' ? -amt : amt);
                            if (d.invoiceType === 'Non-GST') trueBalNonGST += impact;
                            else trueBalGST += impact;
                        }
                    });
                    (UI.state.rawData.cashbook || []).forEach(r => {
                        if (masterFirmMatch(r) && String(r.ledgerId) === lIdStr) {
                            let isNonGstReceipt = r.taxPool === 'Non-GST';
                            const legacyRef = r.invoiceRef || r.linkedInvoice;
                            if (!r.taxPool || r.taxPool === 'All') {
                                isNonGstReceipt = true;
                                if (legacyRef) {
                                    const firstRef = String(legacyRef).split(',')[0].trim();
                                    const linkedDoc = relatedDocs.find(d => String(d.id) === firstRef || d.invoiceNo === firstRef || d.poNo === firstRef || d.orderNo === firstRef || String(d.id).endsWith(firstRef));
                                    if (linkedDoc && linkedDoc.invoiceType !== 'Non-GST') isNonGstReceipt = false;
                                }
                            }
                            const amt = Math.abs(parseFloat(r.amount) || 0);
                            const impact = isCustomer ? (r.type === 'in' ? -amt : amt) : (r.type === 'in' ? amt : -amt);
                            if (isNonGstReceipt) trueBalNonGST += impact;
                            else trueBalGST += impact;
                        }
                    });
                    const trueBalance = trueBalGST + trueBalNonGST;
                    const pRetMap = {};
                    relatedDocs.forEach(d => {
                        if (masterFirmMatch(d) && String(isCustomer ? d.customerId : d.supplierId) === lIdStr && d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo) {
                            pRetMap[d.orderNo] = (pRetMap[d.orderNo] || 0) + Math.abs(parseFloat(d.grandTotal) || 0);
                        }
                    });
                    const pPayMap = {};
                    (UI.state.rawData.cashbook || []).forEach(c => {
                        if (masterFirmMatch(c) && String(c.ledgerId) === lIdStr && (c.invoiceRef || c.linkedInvoice)) {
                            const cAmt = Math.abs(parseFloat(c.amount) || 0);
                            const imp = isCustomer ? (c.type === 'in' ? cAmt : -cAmt) : (c.type === 'out' ? cAmt : -cAmt);
                            if (imp > 0) {
                                const refs = String(c.invoiceRef || c.linkedInvoice).split(',').map(x => x.trim()).filter(Boolean);
                                let remP = imp;
                                refs.forEach(ref => {
                                    const lDoc = relatedDocs.find(d => String(d.id) === ref || d.invoiceNo === ref || d.poNo === ref || d.orderNo === ref || String(d.id).endsWith(ref));
                                    const retA = [lDoc?.orderNo, lDoc?.invoiceNo, lDoc?.poNo, lDoc?.id, ref].filter(Boolean).reduce((s, r) => s + (pRetMap[r] || 0), 0);
                                    let appA = (c.allocationMap && c.allocationMap[ref] !== undefined) ? (parseFloat(c.allocationMap[ref]) || 0) : Math.min(lDoc ? Math.max(0, Math.abs(parseFloat(lDoc.grandTotal) || 0) - retA) : (imp / refs.length), remP);
                                    if (appA > 0) { remP -= appA; pPayMap[ref] = (pPayMap[ref] || 0) + appA; }
                                });
                                if (remP > 0.01 && refs[0] && !(c.allocationMap && Object.keys(c.allocationMap).length > 0)) pPayMap[refs[0]] = (pPayMap[refs[0]] || 0) + remP;
                            }
                        }
                    });
                    let pDebtG = 0, pDebtN = 0;
                    relatedDocs.forEach(d => {
                        if (masterFirmMatch(d) && String(isCustomer ? d.customerId : d.supplierId) === lIdStr && d.documentType !== 'return' && d.status !== 'Open' && d.status !== 'Cancelled') {
                            const uRefs = [...new Set([d.orderNo, d.invoiceNo, d.poNo, d.id].filter(Boolean).map(String))];
                            const ePaid = uRefs.reduce((s, r) => s + (pPayMap[r] || 0), 0);
                            const eRet = uRefs.reduce((s, r) => s + (pRetMap[r] || 0), 0);
                            const dBal = Math.max(0, Math.abs(parseFloat(d.grandTotal) || 0) - ePaid - eRet);
                            if (dBal > 0.01) { if (d.invoiceType === 'Non-GST') pDebtN += dBal; else pDebtG += dBal; }
                        }
                    });
                    advPoolMap[l.id] = Math.max(0, pDebtG - trueBalGST) + Math.max(0, pDebtN - trueBalNonGST);
                    splitBalances[l.id] = {
                        gst: trueBalGST,
                        non: trueBalNonGST,
                        total: trueBalance
                    };
                });
            }
            const getBal = (id, type) => splitBalances[id] ? splitBalances[id].total : 0;
            if (activeTab === 'products') {
                const buildItemSearchText = (i) => `${i.name || ''} ${i.sku || ''} ${i.hsn || ''} ${i.uom || ''} ${i.category || ''} ${i.barcode || ''} ${i.description || ''}`;
                data = (UI.state.rawData.items || []).filter(i => {
                    if (!masterFirmMatch(i)) return false;
                    const itemSearchText = buildItemSearchText(i);
                    const matchSearch = !searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, itemSearchText) : itemSearchText.toLowerCase().includes(searchTerm));
                    let matchFilter = true;
                    const rawGst = parseFloat(i.stockGst);
                    const rawNon = parseFloat(i.stockNonGst);
                    const gst = isNaN(rawGst) ? (parseFloat(i.stock) || 0) : rawGst;
                    const non = isNaN(rawNon) ? 0 : rawNon;
                    const tot = parseFloat(i.stock) || 0;
                    const min = parseFloat(i.minStock) || 0;
                    if (activeMasterFilter === 'In Stock') matchFilter = tot > 0;
                    else if (activeMasterFilter === 'Out of Stock') matchFilter = !i.skipStockTracking && tot <= 0;
                    else if (activeMasterFilter === 'Low Stock') matchFilter = !i.skipStockTracking && min > 0 && tot <= min;
                    else if (activeMasterFilter === 'GST Stock') matchFilter = gst > 0;
                    else if (activeMasterFilter === 'Non-GST Stock') matchFilter = non > 0;
                    return matchSearch && matchFilter;
                });
                if (sortOption === 'name-asc') {
                    if (searchTerm && typeof window.fuzzyScore === 'function') {
                        data.sort((a, b) => {
                            const sa = window.fuzzyScore(searchTerm, buildItemSearchText(a));
                            const sb = window.fuzzyScore(searchTerm, buildItemSearchText(b));
                            if (sb !== sa) return sb - sa;
                            return (a.name || '').localeCompare(b.name || '');
                        });
                    } else {
                        data.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                    }
                }
                if(sortOption === 'name-desc') data.sort((a,b) => (b.name || '').localeCompare(a.name || ''));
                if(sortOption === 'val-desc') data.sort((a,b) => ((parseFloat(b.stock) || 0) * (parseFloat(b.buyPrice) || 0)) - ((parseFloat(a.stock) || 0) * (parseFloat(a.buyPrice) || 0)));
                if(sortOption === 'stock-asc' || sortOption === 'stock-desc') {
                    data.sort((a,b) => {
                        const getVal = (item) => {
                            if (activeMasterFilter === 'GST Stock') return isNaN(parseFloat(item.stockGst)) ? (parseFloat(item.stock) || 0) : parseFloat(item.stockGst);
                            if (activeMasterFilter === 'Non-GST Stock') return parseFloat(item.stockNonGst) || 0;
                            return parseFloat(item.stock) || 0;
                        };
                        return sortOption === 'stock-asc' ? getVal(a) - getVal(b) : getVal(b) - getVal(a);
                    });
                }

                // 🚀 ENTERPRISE UPGRADE: Dynamic Warehouse Valuation
                let totalValuation = 0;
                data.forEach(i => {
                    if (i.skipStockTracking) return;
                    const stock = parseFloat(i.stock) || 0;
                    const buy = parseFloat(i.buyPrice) || 0;
                    if (stock > 0) totalValuation += (stock * buy);
                });
                const badge = document.getElementById('sum-masters');
                if (badge) {
                    badge.style.display = 'block';
                    badge.innerText = `Value: \u20B9${window.fmtINR(totalValuation)}`;
                    badge.style.color = '#f57f17';
                    badge.style.background = 'rgba(245, 127, 23, 0.12)';
                }

                UI.renderVirtualList(container, data, (i) => {
                    const currentStock = parseFloat(i.stock) || 0;
                    const minStock = parseFloat(i.minStock) || 0;
                    const isLowStock = !i.skipStockTracking && minStock > 0 && currentStock <= minStock;
                    const rawGst = parseFloat(i.stockGst);
                    const rawNon = parseFloat(i.stockNonGst);
                    const gstStock = isNaN(rawGst) ? currentStock : rawGst;
                    const nonGstStock = isNaN(rawNon) ? 0 : rawNon;
                    let primaryStockLabel = `Tot: ${currentStock}`;
                    if (activeMasterFilter === 'GST Stock') primaryStockLabel = `GST: ${gstStock}`;
                    else if (activeMasterFilter === 'Non-GST Stock') primaryStockLabel = `Non-GST: ${nonGstStock}`;
                    const safeUom = window.escHtml ? window.escHtml(String(i.uom || '')) : String(i.uom || '');
                    const safeName = String(i.name || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
                    return `
                    <div class="m3-card tap-target" style="padding: 12px 16px; margin-bottom: 10px; border-radius: 12px; background: var(--md-surface); border: 1px solid var(--md-outline-variant); position: relative; overflow: hidden;" onclick="if(window.triggerItemLedgerFromForm) window.triggerItemLedgerFromForm('${i.id}', '${safeName}')">
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                            <div style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0;">
                                <div class="icon-circle" style="width: 42px; height: 42px; background: rgba(0, 97, 164, 0.08); color: ${isLowStock ? 'var(--md-error)' : 'var(--md-primary)'}; border-radius: 10px; display: flex; justify-content: center; align-items: center; flex-shrink: 0; box-shadow: none;">
                                    <span class="material-symbols-outlined" style="font-size: 21px;">inventory_2</span>
                                </div>
                                <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center;">
                                    <strong style="font-size: 15px; color: var(--md-on-surface); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; margin-bottom: 4px;">${UI.highlightText(i.name || 'Unnamed Product', searchTerm)}</strong>
                                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                                        <span style="font-size: 11px; font-weight: 700; color: ${isLowStock ? 'var(--md-error)' : 'var(--md-primary)'}; background: ${isLowStock ? 'rgba(186, 26, 26, 0.1)' : 'rgba(0, 97, 164, 0.1)'}; padding: 2px 8px; border-radius: 999px; line-height: 1.3; display: inline-flex; align-items: center;">${primaryStockLabel}${safeUom ? ' ' + safeUom : ''}</span>
                                        <span style="font-size: 11px; color: var(--md-text-muted); font-weight: 600;">GST: ${gstStock} | Non: ${nonGstStock}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div style="display: flex; flex-direction: column; align-items: flex-end; justify-content: center; flex-shrink: 0;">
                                <div style="text-align: right;">
                                    <strong style="font-size: 15.5px; color: var(--md-on-surface); display: block; line-height: 1.15; font-variant-numeric: tabular-nums;">₹${window.fmtINR(i.sellPrice)}</strong>
                                    <small style="font-size: 10.5px; color: var(--md-text-muted); font-weight: 600; font-variant-numeric: tabular-nums;">Buy: ₹${window.fmtINR(i.buyPrice)}</small>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }, emptyHTML);
            } 
            else if (activeTab === 'customers' || activeTab === 'suppliers' || activeTab === 'contacts') {
                const typeFilter = activeTab === 'customers' ? 'customer' : (activeTab === 'suppliers' ? 'supplier' : 'all');

                const normPhoneSearch = (p) => {
                    const d = String(p || '').replace(/\D/g, '').replace(/^0+/, '');
                    return (d.length > 10 && d.startsWith('91')) ? d.slice(2) : d;
                };
                const qPhoneTerm = normPhoneSearch(searchTerm);
                data = (UI.state.rawData.ledgers || []).filter(l => {
                    if (!masterFirmMatch(l)) return false;
                    const safeType = String(l.type).toLowerCase();
                    const lPhoneNorm = normPhoneSearch(l.phone);
                    const partySearchText = `${l.name || ''} ${l.phone || ''} ${lPhoneNorm} ${l.city || ''} ${l.gst || ''}`;
                    const matchPhoneDigits = Boolean(qPhoneTerm && lPhoneNorm && lPhoneNorm.includes(qPhoneTerm));
                    const matchSearch = (typeFilter === 'all' || safeType === typeFilter) && (!searchTerm || matchPhoneDigits || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, partySearchText) : partySearchText.toLowerCase().includes(searchTerm)));
                    let matchFilter = true;
                    const bal = getBal(l.id, l.type);

                    const spFilter = splitBalances[l.id] || { gst: 0, non: 0, total: 0 };
                    if (activeMasterFilter === 'To Receive') matchFilter = safeType === 'customer' && (bal > 0.01 || spFilter.gst > 0.01 || spFilter.non > 0.01);
                    else if (activeMasterFilter === 'To Pay') matchFilter = safeType === 'supplier' && (bal > 0.01 || spFilter.gst > 0.01 || spFilter.non > 0.01);
                    else if (activeMasterFilter === 'Advance') matchFilter = (bal < -0.01 || spFilter.gst < -0.01 || spFilter.non < -0.01);
                    else if (activeMasterFilter === 'AdvancePool') matchFilter = (advPoolMap[l.id] || 0) > 0.01;
                    else if (activeMasterFilter === 'GST') matchFilter = l.gst && l.gst.trim() !== '';
                    else if (activeMasterFilter === 'Settled') matchFilter = Math.abs(bal) <= 0.01 && Math.abs(spFilter.gst) <= 0.01 && Math.abs(spFilter.non) <= 0.01;
                    else if (activeMasterFilter === 'Non-GST') matchFilter = !l.gst || l.gst.trim() === '';
                    
                    // 🚀 ENTERPRISE UPGRADE: Context-Aware Address Book Filters
                    else if (activeTab === 'contacts' && activeMasterFilter === 'Customers Only') matchFilter = safeType === 'customer';
                    else if (activeTab === 'contacts' && activeMasterFilter === 'Suppliers Only') matchFilter = safeType === 'supplier';
                    else if (activeTab === 'contacts' && activeMasterFilter === 'Has Phone') matchFilter = String(l.phone || '').replace(/[^0-9+]/g, '').length >= 7;
                    else if (activeTab === 'contacts' && activeMasterFilter === 'No Phone') matchFilter = String(l.phone || '').replace(/[^0-9+]/g, '').length < 7;
                    
                    return matchSearch && matchFilter;
                });
                
                if(sortOption === 'name-asc') data.sort((a,b) => (a.name || '').localeCompare(b.name || ''));
                if(sortOption === 'name-desc') data.sort((a,b) => (b.name || '').localeCompare(a.name || ''));
                if(sortOption === 'bal-desc') data.sort((a,b) => getBal(b.id, b.type) - getBal(a.id, a.type));
                if(sortOption === 'bal-asc') data.sort((a,b) => getBal(a.id, a.type) - getBal(b.id, b.type));

                // 🚀 ENTERPRISE UPGRADE: Dynamic Debt/Receivable Badge
                let totalDue = 0;
                data.forEach(l => {
                    const bal = getBal(l.id, l.type);
                    if (bal > 0.01) totalDue += bal;
                });
                
                const badge = document.getElementById('sum-masters');
                if (badge) {
                    if (activeTab === 'customers' && activeMasterFilter === 'To Receive') {
                        badge.style.display = 'block';
                        badge.innerText = `Receivables: \u20B9${window.fmtINR(totalDue)}`;
                        badge.style.color = 'var(--md-error)';
                        badge.style.background = 'rgba(186, 26, 26, 0.12)';
                    } else if (activeTab === 'suppliers' && activeMasterFilter === 'To Pay') {
                        badge.style.display = 'block';
                        badge.innerText = `Payables: \u20B9${window.fmtINR(totalDue)}`;
                        badge.style.color = 'var(--md-error)';
                        badge.style.background = 'rgba(186, 26, 26, 0.12)';
                    } else if (activeTab === 'contacts') {
                        // 🚀 ENTERPRISE UPGRADE: Dynamic Total Contacts Badge
                        badge.style.display = 'block';
                        badge.innerText = `Total Contacts: ${data.length}`;
                        badge.style.color = 'var(--md-primary)';
                        badge.style.background = 'rgba(0, 97, 164, 0.12)';
                    } else {
                        badge.style.display = 'none'; // Cleanly hides the badge in normal views
                    }
                }

                UI.renderVirtualList(container, data, (l) => {
                    const isCustomer = String(l.type).toLowerCase() === 'customer';
                    const split = splitBalances[l.id] || { gst: 0, non: 0, total: 0 };
                    let bal = split.total;
                    
                    let balText = '\u20B90.00';
                    let balColor = 'var(--md-text-muted)';
                    let statusBadge = '';
                    let taxInfo = '';

                    // 🚨 ENTERPRISE FIX: Uniform Layout Engine
                    // Moves tax breakdown to the left column to prevent right-side vertical expansion
                    const fmtIn = (v) => '\u20B9' + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    const fmtShort = (v) => '\u20B9' + Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: 0 });
                    if (bal > 0.01) {
                        balText = fmtIn(bal);
                        balColor = 'var(--md-error)';
                        statusBadge = `<span style="background:rgba(186, 26, 26, 0.12); color:var(--md-error); padding:1px 7px; border-radius:999px; font-size:10px; font-weight:700; line-height:1.35; display:inline-flex; align-items:center; white-space:nowrap;">To ${isCustomer ? 'Receive' : 'Pay'}</span>`;
                    }
                    else if (bal < -0.01) {
                        balText = fmtIn(bal);
                        balColor = 'var(--md-success)';
                        statusBadge = `<span style="background:rgba(20, 108, 46, 0.12); color:var(--md-success); padding:1px 7px; border-radius:999px; font-size:10px; font-weight:700; line-height:1.35; display:inline-flex; align-items:center; white-space:nowrap;">Advance</span>`;
                    }
                    const rowIcon = isCustomer ? 'person' : 'storefront';
                    const rowColor = isCustomer ? '#0061a4' : '#ba1a1a';
                    const splitParts = [];
                    if (split.gst > 0.01) splitParts.push(`<span style="color:var(--md-error);">GST ${fmtShort(split.gst)}</span>`);
                    else if (split.gst < -0.01) splitParts.push(`<span style="color:var(--md-success);">GST Adv ${fmtShort(split.gst)}</span>`);
                    if (split.non > 0.01) splitParts.push(`<span style="color:var(--md-error);">Non-GST ${fmtShort(split.non)}</span>`);
                    else if (split.non < -0.01) splitParts.push(`<span style="color:var(--md-success);">Non-GST Adv ${fmtShort(split.non)}</span>`);
                    const advPoolAmt = advPoolMap[l.id] || 0;
                    if (advPoolAmt > 0.01) splitParts.push(`<span style="color:#0284c7;">Adv Pool ${fmtShort(advPoolAmt)}</span>`);
                    const taxHtml = splitParts.join(' <span style="color:var(--md-outline);">•</span> ');
                    const safeName = String(l.name || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
                    const cleanPhone = String(l.phone || '').replace(/[^0-9+]/g, '');
                    const phoneDigits = cleanPhone.replace(/\D/g, '').replace(/^0+/, '');
                    const callBtn = (phoneDigits && phoneDigits !== '91' && phoneDigits.length >= 7) ? `
                        <a href="tel:${cleanPhone}" class="tap-target" onpointerdown="event.stopPropagation();" onclick="event.stopPropagation();" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(22, 163, 74, 0.1); color: #16a34a; display: flex; align-items: center; justify-content: center; text-decoration: none;">
                            <span class="material-symbols-outlined" style="font-size: 17px;">call</span>
                        </a>` : '';
                    return `
                    <div class="m3-card tap-target" style="position: relative; overflow: hidden;" data-sollo-action="open-party-ledger" data-id="${window.escAttr ? window.escAttr(l.id) : l.id}" data-type="${window.escAttr ? window.escAttr(l.type) : l.type}" data-name="${window.escAttr ? window.escAttr(l.name || '') : safeName}">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <div class="icon-circle" style="width: 40px; height: 40px; background: rgba(0, 97, 164, 0.08); color: ${rowColor}; border-radius: 10px; display: flex; justify-content: center; align-items: center; flex-shrink: 0; box-shadow: none;">
                                <span class="material-symbols-outlined" style="font-size: 20px;">${rowIcon}</span>
                            </div>
                            <div style="flex: 1; min-width: 0; padding-right: 6px; display: flex; flex-direction: column; justify-content: center;">
                                <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25; font-weight: 700; margin-bottom: 3px;">${UI.highlightText(l.name || 'Unnamed Party', searchTerm)}</strong>
                                <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                                    <small style="color: var(--md-text-muted); font-size: 12px; font-weight: 600; white-space: nowrap;">${UI.highlightText(l.phone || 'No Phone', searchTerm)}</small>
                                    ${statusBadge}
                                </div>
                                ${taxHtml ? `<div style="font-size: 11px; font-weight: 700; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums;">${taxHtml}</div>` : ''}
                            </div>
                            
                            <div style="text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; justify-content: center; gap: 6px;">
                                <strong style="font-size: 15px; color: ${balColor}; line-height: 1.1;">${balText}</strong>
                                <div style="display: flex; gap: 10px; align-items: center;">
                                    ${callBtn}
                                    <div class="tap-target" title="Statement PDF" onpointerdown="event.stopPropagation();" data-sollo-action="khata-pdf" data-id="${window.escAttr ? window.escAttr(l.id) : l.id}" data-type="${window.escAttr ? window.escAttr(l.type) : l.type}" data-name="${window.escAttr ? window.escAttr(l.name || '') : safeName}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(186, 26, 26, 0.09); color: var(--md-error); display: flex; align-items: center; justify-content: center;">
                                        <span class="material-symbols-outlined" style="font-size: 18px;">picture_as_pdf</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }, emptyHTML);
            }
            else if (activeTab === 'pay-in' || activeTab === 'pay-out') {
                const targetType = activeTab === 'pay-in' ? 'in' : 'out';
                data = (UI.state.rawData.cashbook || []).filter(c => {
                    if (!masterFirmMatch(c)) return false;
                    const paySearchText = `${c.desc || ''} ${c.ledgerName || ''} ${c.mode || ''} ${c.receiptNo || ''} ${c.amount || ''}`;
                    const matchSearch = c.type === targetType && (!searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, paySearchText) : paySearchText.toLowerCase().includes(searchTerm)));
                    let matchFilter = true;
                    if (activeMasterFilter === 'Cash') matchFilter = (c.mode || '').toLowerCase() === 'cash';
                    if (activeMasterFilter === 'Bank') matchFilter = (c.mode || '').toLowerCase() !== 'cash';
                    return matchSearch && matchFilter && !(c.desc || '').startsWith('Expense');
                });
                if (sortOption === 'date-asc') data.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
                else if (sortOption === 'amt-desc') data.sort((a, b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0));
                else if (sortOption === 'amt-asc') data.sort((a, b) => (parseFloat(a.amount) || 0) - (parseFloat(b.amount) || 0));
                else data.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

                UI.renderVirtualList(container, data, (c) => {
                    return UI.renderRowWiseItem(
                        c.desc || 'Transaction', 
                        `${window.Utils.formatDateDisplay(c.date)} | ${c.mode || 'Cash'}`, 
                        `${targetType === 'in' ? '+' : '-'}\u20B9${(parseFloat(c.amount) || 0).toFixed(2)}`, 
                        targetType === 'in' ? 'Received' : 'Paid', 
                        targetType === 'in' ? 'arrow_downward' : 'arrow_upward', 
                        targetType === 'in' ? 'var(--md-success)' : 'var(--md-error)', 
                        `app.openReceipt('${c.id}', '${targetType}')`
                    );
                }, emptyHTML);
            }
            else if (activeTab === 'trash') {
                const trashData = UI.state.rawData.trash || [];
                const emptyAllBtn = document.getElementById('btn-master-action');
                if (emptyAllBtn) emptyAllBtn.classList.toggle('hidden', trashData.length === 0);
                const trashBadge = document.getElementById('sum-masters');
                if (trashBadge) {
                    if (trashData.length > 0) {
                        trashBadge.style.display = 'block';
                        trashBadge.innerText = `${trashData.length} Item${trashData.length === 1 ? '' : 's'}`;
                        trashBadge.style.color = 'var(--md-error)';
                        trashBadge.style.background = 'rgba(186, 26, 26, 0.12)';
                    } else {
                        trashBadge.style.display = 'none';
                    }
                }
                data = trashData.filter(t => {
                    const matchMod = activeMasterFilter === 'All' || String(t._module || '').toLowerCase() === String(activeMasterFilter).toLowerCase();
                    const trashText = `${t.name || ''} ${t.desc || ''} ${t.invoiceNo || ''} ${t.poNo || ''} ${t.expenseNo || ''} ${t.customerName || ''} ${t.supplierName || ''} ${t.category || ''} ${t.amount || ''}`;
                    const matchSearch = !searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, trashText) : trashText.toLowerCase().includes(searchTerm));
                    return matchMod && matchSearch;
                });
                if (sortOption === 'date-asc') data.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
                else data.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
                
                UI.renderVirtualList(container, data, (t) => {
                    const displayTitle = t.name || t.desc || t.invoiceNo || t.poNo || t.expenseNo || t.category || 'Deleted Item';
                    return `<div class="m3-card" style="padding: 12px 16px !important; margin-bottom: 0 !important; border-radius: 0 !important; background: var(--md-surface); border-bottom: 1px solid var(--md-outline-variant) !important; box-shadow: none !important; display: flex; align-items: center; justify-content: space-between; gap: 12px;"><div class="icon-circle" style="width: 40px; height: 40px; background: rgba(186, 26, 26, 0.08); color: var(--md-error); border-radius: 10px; display: flex; justify-content: center; align-items: center; flex-shrink: 0; box-shadow: none;"><span class="material-symbols-outlined" style="font-size: 20px;">delete</span></div><div style="flex: 1; min-width: 0; padding-right: 8px;"><strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25; font-weight: 700;">${UI.highlightText(displayTitle, searchTerm)}</strong><small style="color: var(--md-text-muted); display: block; margin-top: 3px; font-size: 12px; font-weight: 600;">${window.Utils.formatDateDisplay(t.date) || 'Unknown Date'} | ${String(t._module || '').toUpperCase()}</small></div><div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;"><div class="tap-target" onclick="app.restoreRecord('${t.id}', '${t._module}')" style="width: 34px; height: 34px; border-radius: 8px; background: rgba(0, 97, 164, 0.08); color: var(--md-primary); display: flex; align-items: center; justify-content: center;"><span class="material-symbols-outlined" style="font-size: 19px;">restore</span></div><div class="tap-target" onclick="app.permanentlyDeleteRecord('${t.id}')" style="width: 34px; height: 34px; border-radius: 8px; background: rgba(186, 26, 26, 0.08); color: var(--md-error); display: flex; align-items: center; justify-content: center;"><span class="material-symbols-outlined" style="font-size: 19px;">delete_forever</span></div></div></div>`;
                }, emptyHTML);
            }
            else if (activeTab === 'adjustments') {
                const adjList = (UI.state.rawData.adjustments || []).filter(a => !activeFirmIdForMaster || a.firmId === activeFirmIdForMaster);
                const products = (UI.state.rawData.items || []).filter(p => !activeFirmIdForMaster || p.firmId === activeFirmIdForMaster);
                data = adjList.filter(adj => {
                    const prod = products.find(p => String(p.id) === String(adj.itemId));
                    const adjSearchText = `${prod ? prod.name : ''} ${adj.notes || ''} ${adj.reason || ''}`;
                    const matchSearch = !searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, adjSearchText) : adjSearchText.toLowerCase().includes(searchTerm));
                    let matchFilter = true;
                    if (activeMasterFilter === 'Additions') matchFilter = adj.type === 'add';
                    else if (activeMasterFilter === 'Deductions') matchFilter = adj.type !== 'add';
                    else if (activeMasterFilter === 'GST Pool') matchFilter = adj.pool === 'gst';
                    else if (activeMasterFilter === 'Non-GST Pool') matchFilter = adj.pool === 'nongst' || adj.pool === 'non-gst';
                    return matchSearch && matchFilter;
                });
                if (sortOption === 'date-asc') data.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
                else if (sortOption === 'name-asc' || sortOption === 'name-desc') {
                    const getName = (adj) => { const p = products.find(pr => String(pr.id) === String(adj.itemId)); return p ? (p.name || '') : ''; };
                    data.sort((a, b) => sortOption === 'name-asc' ? getName(a).localeCompare(getName(b)) : getName(b).localeCompare(getName(a)));
                } else {
                    data.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
                }
                UI.renderVirtualList(container, data, (adj) => {
                    const prod = products.find(p => String(p.id) === String(adj.itemId));
                    const prodName = prod ? prod.name : 'Deleted Product';
                    const safeProdName = window.Utils.sanitizeHTML(prodName);
                    const safeNotes = window.Utils.sanitizeHTML(adj.notes || 'No Reason Provided');
                    const sign = adj.type === 'add' ? '+' : '-';
                    const color = adj.type === 'add' ? 'var(--md-success)' : 'var(--md-error)';
                    const isGST = adj.pool === 'gst';
                    const poolBadge = adj.pool ? `<span style="background: ${isGST ? 'rgba(0, 97, 164, 0.08)' : 'rgba(245, 127, 23, 0.08)'}; color: ${isGST ? 'var(--md-primary)' : '#d84315'}; padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 800; border: 1px solid ${isGST ? 'rgba(0, 97, 164, 0.2)' : 'rgba(245, 127, 23, 0.2)'}; display: inline-block;">${isGST ? 'GST POOL' : 'NON-GST POOL'}</span>` : '';
                    const rowIcon = adj.type === 'add' ? 'library_add' : 'remove_circle_outline';
                    const iconColor = adj.type === 'add' ? 'var(--md-success)' : 'var(--md-error)';
                    const iconBg = adj.type === 'add' ? 'rgba(20, 108, 46, 0.1)' : 'rgba(186, 26, 26, 0.1)';
                    return `
                        <div class="m3-card tap-target" data-sollo-action="item-ledger" data-id="${window.escAttr ? window.escAttr(adj.itemId) : ''}" data-name="${window.escAttr ? window.escAttr(prodName) : ''}" style="padding: 14px 16px; margin-bottom: 8px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); border: 1px solid var(--md-outline-variant); cursor: pointer;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                            <div class="icon-circle" style="width: 40px; height: 40px; background: ${iconBg}; color: ${iconColor}; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                                <span class="material-symbols-outlined" style="font-size: 20px;">${rowIcon}</span>
                            </div>
                            <div style="flex: 1; min-width: 0; padding-right: 8px;">
                                <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; font-weight: 700;">${safeProdName}</strong>
                                <small style="color: var(--md-text-muted); display: block; margin-top: 4px; font-size: 12px; font-weight: 600;">${window.Utils.formatDateDisplay(adj.date)} | ${safeNotes}</small>
                                ${poolBadge ? `<div style="margin-top: 6px;">${poolBadge}</div>` : ''}
                            </div>
                            <div style="text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; justify-content: center;">
                                <strong style="font-size: 16px; color: ${color}; line-height: 1.2;">${sign}${parseFloat(adj.qty).toFixed(2)}</strong>
                            </div>
                        </div>
                    </div>`;
                }, emptyHTML);
            }
        }

        // ------------------ EXPENSES ------------------
        else if (tab === 'expenses') {
            containerId = 'expense-history-container';

            // 🚀 ENTERPRISE UPGRADE: Optional Date Filters (Financial Year Default)
            const eStartEl = document.getElementById('expenses-start-date');
            const eEndEl = document.getElementById('expenses-end-date');
            
            if (eStartEl && !eStartEl.getAttribute('data-fy-set')) {
                const todayStr = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                const currentYear = parseInt(todayStr.split('-')[0], 10);
                const currentMonth = parseInt(todayStr.split('-')[1], 10); 
                const fyStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;
                
                eStartEl.value = `${fyStartYear}-04-01`;
                if (eEndEl) eEndEl.value = `${fyStartYear + 1}-03-31`;
                eStartEl.setAttribute('data-fy-set', 'true');
            }
            const eStart = eStartEl ? eStartEl.value : '';
            const eEnd = eEndEl ? eEndEl.value : '';

            const activeExpFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            const expCashAccIds = new Set([window.getCashAccountId ? window.getCashAccountId(activeExpFirmId) : 'cash', 'cash']);
            (UI.state.rawData.accounts || []).forEach(a => {
                if (String(a.type || '').toLowerCase() === 'cash' && a.id !== undefined && a.id !== null) expCashAccIds.add(String(a.id));
            });
            data = (UI.state.rawData.expenses || []).filter(e => {
                if (activeExpFirmId && e.firmId && String(e.firmId) !== String(activeExpFirmId)) return false;
                const eDateDisp = (window.Utils && window.Utils.formatDateDisplay && e.date) ? window.Utils.formatDateDisplay(e.date) : (e.date || '');
                const expSearchText = `${e.category || ''} ${e.notes || ''} ${e.mode || ''} ${e.expenseNo || ''} ${eDateDisp} ${e.amount || ''}`;
                const matchSearch = !searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, expSearchText) : expSearchText.toLowerCase().includes(searchTerm));
                let matchFilter = true;
                if (activeFilter !== 'All') matchFilter = e.category === activeFilter;
                const expModeVal = (document.getElementById('expenses-mode-filter') || {}).value || 'All';
                const expAccKey = e.accountId !== undefined && e.accountId !== null ? String(e.accountId) : '';
                const isExpCash = (expAccKey && expCashAccIds.has(expAccKey)) || (!expAccKey && String(e.mode || 'Cash').toLowerCase() === 'cash');
                if (expModeVal === 'Cash' && !isExpCash) matchFilter = false;
                if (expModeVal === 'Bank' && isExpCash) matchFilter = false;
                let matchDate = true;
                if (eStart && eEnd && e.date) matchDate = (e.date >= eStart && e.date <= eEnd);
                else if (eStart && e.date) matchDate = (e.date >= eStart);
                else if (eEnd && e.date) matchDate = (e.date <= eEnd);
                return matchSearch && matchFilter && matchDate;
            });
            data.forEach(e => sumValue += Math.abs(parseFloat(e.amount) || 0));
            if (document.getElementById('sum-expenses')) document.getElementById('sum-expenses').innerText = `\u20B9${window.fmtINR(sumValue)}`;

            // BULLETPROOF SORTING: Prevents WebView crashes!
            const _sd = (d) => (window.Utils && window.Utils.safeDate) ? (d ? window.Utils.safeDate(d) : new Date(0)) : new Date(d || 0);
            if(sortOption === 'date-desc') data.sort((a,b) => _sd(b.date) - _sd(a.date));
            if(sortOption === 'date-asc') data.sort((a,b) => _sd(a.date) - _sd(b.date));
            if(sortOption === 'amt-desc') data.sort((a,b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0));
            // NEW: Added Low to High sorting for expenses
            if(sortOption === 'amt-asc') data.sort((a,b) => (parseFloat(a.amount) || 0) - (parseFloat(b.amount) || 0));

            const container = document.getElementById(containerId);
            if (container) {
                const emptyHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; text-align: center; background: transparent; margin: 16px;">
                    <div style="width: 72px; height: 72px; border-radius: 50%; background: rgba(186, 26, 26, 0.08); display: flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                        <span class="material-symbols-outlined" style="font-size: 36px; color: var(--md-error);">account_balance_wallet</span>
                    </div>
                    <strong style="font-size: 18px; color: var(--md-on-surface); margin-bottom: 8px;">No Expenses Logged</strong>
                    <p style="font-size: 14px; color: var(--md-text-muted); margin: 0 0 24px 0; line-height: 1.4;">You haven't recorded any expenses that match these filters yet.</p>
                    <button class="tap-target" onclick="app.openForm('expense')" style="background: var(--md-error); color: #ffffff; border: none; padding: 12px 24px; border-radius: 24px; font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(186, 26, 26, 0.2);">
                        <span class="material-symbols-outlined" style="font-size: 18px;">add</span> Log New Expense
                    </button>
                </div>`;

                UI.renderVirtualList(container, data, (e) => {
                    let displayLink = e.linkedInvoice;
                    if (displayLink) {
                        const links = String(displayLink || '').split(',').map(x => x.trim()).filter(x => x);
                        const displayNames = links.map(linkId => {
                            const sDoc = (UI.state.rawData.sales || []).find(s => String(s.id) === linkId || s.invoiceNo === linkId || s.orderNo === linkId || String(s.id || '').endsWith(linkId));
                            const pDoc = (UI.state.rawData.purchases || []).find(p => String(p.id) === linkId || p.poNo === linkId || p.invoiceNo === linkId || p.orderNo === linkId || String(p.id || '').endsWith(linkId));
                            if (sDoc) {
                                const b = (sDoc.invoiceNo || '').trim();
                                const o = (sDoc.orderNo || '').trim();
                                return (b && o && b !== o) ? `${b} | Ord: ${o}` : (b || o || String(sDoc.id || '').slice(-4).toUpperCase());
                            }
                            if (pDoc) {
                                const b = (pDoc.invoiceNo || pDoc.poNo || '').trim();
                                const o = (pDoc.orderNo || '').trim();
                                return (b && o && b !== o) ? `${b} | PO: ${o}` : (b || o || String(pDoc.id || '').slice(-4).toUpperCase());
                            }
                            return linkId.startsWith('sollo-') ? linkId.slice(-4).toUpperCase() : linkId;
                        });
                        displayLink = [...new Set(displayNames)].join(', ');
                    }
                    
                    return `
                    <div class="m3-card tap-target" style="padding: 14px 16px; margin-bottom: 8px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); border: 1px solid var(--md-outline-variant);" data-sollo-action="open-expense" data-id="${window.escAttr(e.id)}">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
                            <div class="icon-circle" style="width: 40px; height: 40px; background: rgba(186, 26, 26, 0.1); color: var(--md-error); border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                                <span class="material-symbols-outlined" style="font-size: 20px;">account_balance_wallet</span>
                            </div>
                            <div style="flex: 1; min-width: 0; padding-right: 8px;">
                                <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; font-weight: 700;">${e.expenseNo ? window.escHtml(e.expenseNo) + ' - ' : ''}${window.escHtml(e.category || 'General Expense')}</strong>
                                <small style="color: var(--md-text-muted); display: block; margin-top: 4px; font-size: 12px; font-weight: 600;">${window.Utils.formatDateDisplay(e.date) || ''} ${displayLink ? `| <span style="color:var(--md-primary);">🔗 ${window.escHtml(displayLink)}</span>` : ''}</small>
                                ${e.notes ? `<small style="display: block; margin-top: 4px; color: var(--md-text-muted); font-size: 12px;">${window.escHtml(e.notes)}</small>` : ''}
                            </div>
                            <div style="text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between;">
                                <strong style="font-size: 16px; color: var(--md-error); line-height: 1.2; font-variant-numeric: tabular-nums;">-\u20B9${window.fmtINR(e.amount)}</strong>
                                <div style="display: flex; justify-content: flex-end; align-items: center; margin-top: 6px;">
                                    <div class="tap-target" title="Generate PDF" onpointerdown="event.stopPropagation();" data-sollo-action="gen-expense-pdf" data-id="${window.escAttr(e.id)}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(186, 26, 26, 0.09); color: var(--md-error); display: flex; align-items: center; justify-content: center;">
                                        <span class="material-symbols-outlined" style="font-size: 18px;">picture_as_pdf</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }, emptyHTML);
            }
        }

        // ------------------ CASHBOOK ------------------
        else if (tab === 'cashbook') {
            // ENTERPRISE FIX: CPU Thrashing Shield!
            if (!searchTerm) {
                UI.renderBankBalances(); 
            }
            
            containerId = 'cashbook-container';
            
            // 🚀 ENTERPRISE UPGRADE: Optional Date Filters!
            const cbStartEl = document.getElementById('cashbook-start-date');
            const cbEndEl = document.getElementById('cashbook-end-date');
            
            // 🚨 SOLLO FIX: Auto-Inject Financial Year on First Load!
            // Prevents the Bank Tab from overloading by defaulting to April 1st - March 31st!
            if (cbStartEl && !cbStartEl.getAttribute('data-fy-set')) {
                const todayStr = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                const currentYear = parseInt(todayStr.split('-')[0], 10);
                const currentMonth = parseInt(todayStr.split('-')[1], 10);
                const fyStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;
                cbStartEl.value = `${fyStartYear}-04-01`;
                if (cbEndEl) cbEndEl.value = `${fyStartYear + 1}-03-31`;
                cbStartEl.setAttribute('data-fy-set', 'true');
            }

            const cbStart = cbStartEl ? cbStartEl.value : '';
            const cbEnd = cbEndEl ? cbEndEl.value : '';
            const getUnallocatedAmt = (c) => {
                const sMode = String(c.mode || '').toLowerCase();
                const sLed = String(c.ledgerName || '').toLowerCase();
                if (!c.ledgerId || c.isAutoGenerated || sMode.includes('expense') || sMode.includes('contra') || sLed.includes('expense') || c.ledgerId === 'contra-transfer' || c.ledgerId === 'internal-expense') return 0;
                const amt = parseFloat(c.amount) || 0;
                if (amt <= 0.01) return 0;
                const lRef = c.invoiceRef || c.linkedInvoice;
                if (!lRef) return amt;
                const refs = String(lRef).split(',').map(x => x.trim()).filter(Boolean);
                if (refs.length === 0) return amt;
                const allDocs = (UI.state.rawData.sales || []).concat(UI.state.rawData.purchases || []);
                let rem = amt;
                refs.forEach(ref => {
                    const lDoc = allDocs.find(d => d.id === ref || d.invoiceNo === ref || d.poNo === ref || d.orderNo === ref || String(d.id).endsWith(ref));
                    let appA = (c.allocationMap && c.allocationMap[ref] !== undefined) ? (parseFloat(c.allocationMap[ref]) || 0) : ((lDoc && c.allocationMap && c.allocationMap[lDoc.id] !== undefined) ? (parseFloat(c.allocationMap[lDoc.id]) || 0) : Math.min(lDoc ? (parseFloat(lDoc.grandTotal) || 0) : (amt / refs.length), rem));
                    if (appA > 0) rem -= appA;
                });
                return Math.max(0, rem);
            };

            const clearCbBtn = document.getElementById('clear-search-cashbook');
            if (clearCbBtn) clearCbBtn.classList.toggle('hidden', !searchTerm);
            const activeCbFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            const cashAccIds = new Set([window.getCashAccountId ? window.getCashAccountId(activeCbFirmId) : 'cash', 'cash']);
            (UI.state.rawData.accounts || []).forEach(a => {
                if (String(a.type || '').toLowerCase() === 'cash' && a.id !== undefined && a.id !== null) cashAccIds.add(String(a.id));
            });
            data = (UI.state.rawData.cashbook || []).filter(c => {
                if (activeCbFirmId && c.firmId && String(c.firmId) !== String(activeCbFirmId)) return false;
                const cDateDisp = (window.Utils && window.Utils.formatDateDisplay && c.date) ? window.Utils.formatDateDisplay(c.date) : (c.date || '');
                const cbSearchText = `${c.desc || ''} ${c.mode || ''} ${c.ledgerName || ''} ${c.receiptNo || ''} ${cDateDisp} ${c.amount || ''}`;
                const matchSearch = !searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, cbSearchText) : cbSearchText.toLowerCase().includes(searchTerm));
                let matchFilter = true;
                const safeMode = String(c.mode || '').toLowerCase();
                const safeLedger = String(c.ledgerName || '').toLowerCase();
                const isExpense = safeMode.includes('expense') || safeLedger.includes('expense');
                if (activeFilter === 'In') {
                    matchFilter = c.type === 'in';
                } else if (activeFilter === 'Out') {
                    matchFilter = c.type === 'out' && !isExpense;
                } else if (activeFilter === 'Expense') {
                    matchFilter = isExpense;
                } else if (activeFilter === 'Unallocated') {
                    matchFilter = getUnallocatedAmt(c) > 0.01;
                }
                let matchDate = true;
                if (cbStart && cbEnd && c.date) matchDate = (c.date >= cbStart && c.date <= cbEnd);
                else if (cbStart && c.date) matchDate = (c.date >= cbStart);
                else if (cbEnd && c.date) matchDate = (c.date <= cbEnd);
                const cbModeVal = (document.getElementById('cashbook-mode-filter') || {}).value || 'All';
                const accKey = c.accountId !== undefined && c.accountId !== null ? String(c.accountId) : '';
                const isCashEntry = (accKey && cashAccIds.has(accKey)) || (!accKey && safeMode.includes('cash')) || safeMode === 'cash';
                if (cbModeVal === 'Cash' && !isCashEntry) return false;
                if (cbModeVal === 'Bank' && isCashEntry) return false;
                return matchSearch && matchFilter && matchDate;
            });
            const cbCountBadge = document.getElementById('cashbook-count-badge');
            if (cbCountBadge) cbCountBadge.textContent = `${data.length}`;
            let totalIn = 0;
            let totalOut = 0;
            data.forEach(c => {
                const amt = Math.abs(parseFloat(c.amount) || 0);
                if (c.type === 'in') {
                    totalIn += amt;
                } else {
                    totalOut += amt;
                }
            });

            // Update the new dedicated UI cards with smooth rolling animations
            const inCard = document.getElementById('cashbook-total-in');
            const outCard = document.getElementById('cashbook-total-out');
            
            if (inCard) {
                const currentIn = parseFloat(inCard.innerText.replace(/[^\d.-]/g, '')) || 0;
                if (window.animateCurrency) window.animateCurrency('cashbook-total-in', currentIn, totalIn, 800);
                else inCard.innerText = `₹${totalIn.toLocaleString('en-IN', {minimumFractionDigits: 2})}`;
            }
            if (outCard) {
                const currentOut = parseFloat(outCard.innerText.replace(/[^\d.-]/g, '')) || 0;
                if (window.animateCurrency) window.animateCurrency('cashbook-total-out', currentOut, totalOut, 800);
                else outCard.innerText = `₹${totalOut.toLocaleString('en-IN', {minimumFractionDigits: 2})}`;
            }
            const netCard = document.getElementById('cashbook-total-net');
            if (netCard) {
                const netVal = totalIn - totalOut;
                const curNet = parseFloat(netCard.dataset.animVal || netCard.innerText.replace(/[^\d.-]/g, '')) || 0;
                if (window.animateCurrency) window.animateCurrency('cashbook-total-net', curNet, netVal, 500, true);
                else netCard.textContent = `${netVal < 0 ? '-' : '+'}\u20B9${Math.abs(netVal).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                netCard.style.color = netVal >= 0 ? 'var(--md-success)' : 'var(--md-error)';
            }

            // (Legacy #sum-cashbook badge removed; totals render in netCard above)

            // BULLETPROOF SORTING: Prevents WebView crashes!
            const _sd = (d) => (window.Utils && window.Utils.safeDate) ? (d ? window.Utils.safeDate(d) : new Date(0)) : new Date(d || 0);
            if(sortOption === 'date-desc') data.sort((a,b) => _sd(b.date) - _sd(a.date));
            if(sortOption === 'date-asc') data.sort((a,b) => _sd(a.date) - _sd(b.date));

            const container = document.getElementById(containerId);
            if (container) {
                const emptyHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; text-align: center; background: transparent; margin: 16px;">
                    <div style="width: 72px; height: 72px; border-radius: 50%; background: rgba(0, 97, 164, 0.08); display: flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                        <span class="material-symbols-outlined" style="font-size: 36px; color: var(--md-primary);">account_balance</span>
                    </div>
                    <strong style="font-size: 18px; color: var(--md-on-surface); margin-bottom: 8px;">No Bank Transactions</strong>
                    <p style="font-size: 14px; color: var(--md-text-muted); margin: 0; line-height: 1.4;">No transactions match your current bank or cashbook filters.</p>
                </div>`;

                // 🚨 O(1) ENGINE: Pre-build an ultra-fast hash map of all documents BEFORE looping through receipts!
                const fastDocMap = {};
                UI.state.rawData.sales.forEach(s => {
                    const b = (s.invoiceNo || '').trim();
                    const o = (s.orderNo || '').trim();
                    const label = (b && o && b !== o) ? `${b} | Ord: ${o}` : (b || o || String(s.id).slice(-4).toUpperCase());
                    fastDocMap[s.id] = label;
                    if(s.invoiceNo) fastDocMap[s.invoiceNo] = label;
                    if(s.orderNo) fastDocMap[s.orderNo] = label;
                });
                UI.state.rawData.purchases.forEach(p => {
                    const b = (p.invoiceNo || p.poNo || '').trim();
                    const o = (p.orderNo || '').trim();
                    const label = (b && o && b !== o) ? `${b} | PO: ${o}` : (b || o || String(p.id).slice(-4).toUpperCase());
                    fastDocMap[p.id] = label;
                    if(p.poNo) fastDocMap[p.poNo] = label;
                    if(p.invoiceNo) fastDocMap[p.invoiceNo] = label;
                    if(p.orderNo) fastDocMap[p.orderNo] = label;
                });
                UI.state.rawData.expenses.forEach(e => {
                    const label = e.expenseNo || 'EXP';
                    fastDocMap[e.id] = label;
                    if(e.expenseNo) fastDocMap[e.expenseNo] = label;
                    if(e.linkedInvoice) {
                        const eLinks = String(e.linkedInvoice).split(',').map(x => x.trim());
                        const eNames = eLinks.map(el => fastDocMap[el] || (el.startsWith('sollo-') ? el.slice(-4).toUpperCase() : el));
                        fastDocMap[e.id + '_links'] = label + ' (🔗 ' + eNames.join(', ') + ')';
                        fastDocMap[e.expenseNo + '_links'] = label + ' (🔗 ' + eNames.join(', ') + ')';
                    }
                });

                UI.renderVirtualList(container, data, (t) => {
                    let displayLink = '';
                    const refData = t.invoiceRef || t.linkedInvoice;
                    if (refData) {
                        const links = String(refData).split(',').map(x => x.trim()).filter(x => x);
                        const displayNames = links.map(linkId => {
                            // Instant O(1) lookup! Zero lagging.
                            if (fastDocMap[linkId + '_links']) return fastDocMap[linkId + '_links'];
                            if (fastDocMap[linkId]) return (/^\d+$/.test(fastDocMap[linkId]) ? 'DOC-' + fastDocMap[linkId] : fastDocMap[linkId]);
                            if (linkId.includes('sales')) return 'INV-' + linkId.slice(-4).toUpperCase();
                            if (linkId.includes('purchase')) return 'PO-' + linkId.slice(-4).toUpperCase();
                            return linkId.startsWith('sollo-') ? linkId.slice(-4).toUpperCase() : (/^\d+$/.test(linkId) ? 'DOC-' + linkId : linkId);
                        });
                        displayLink = [...new Set(displayNames)].join(', ');
                    }

                    const safeMode = String(t.mode || '').toLowerCase();
                    const safeLedger = String(t.ledgerName || '').toLowerCase();
                    const isExpense = safeMode.includes('expense') || safeLedger.includes('expense');
                    
                    const esc = (v) => window.escHtml ? window.escHtml(String(v || '')) : String(v || '');
                    const thirdLine = isExpense
                        ? ''
                        : `<small style="display: block; margin-top: 4px; color: var(--md-text-muted); font-size: 12px;">Party: <strong style="color:var(--md-primary)">${esc(t.ledgerName || 'N/A')}</strong> | Mode: ${esc(t.mode || 'Cash')}</small>`;
                    const unallocAmt = getUnallocatedAmt(t);
                    const unallocBadge = unallocAmt > 0.01 ? `<span style="display:inline-block; margin-top:4px; padding:2px 7px; border-radius:4px; font-size:10px; font-weight:800; background:rgba(2, 132, 199, 0.12); color:#0284c7;">${refData ? 'Excess Adv' : 'Unlinked Adv'}: ₹${window.fmtINR(unallocAmt)}</span>` : '';
                    const isMoneyIn = t.type === 'in';
                    const icon = isMoneyIn ? 'arrow_downward' : 'arrow_upward';
                    const rowColor = isMoneyIn ? 'var(--md-success)' : 'var(--md-error)';
                    const iconBg = isMoneyIn ? 'rgba(20, 108, 46, 0.1)' : 'rgba(186, 26, 26, 0.1)';
                    return `
                    <div class="m3-card tap-target" style="padding: 14px 16px; margin-bottom: 8px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); border: 1px solid var(--md-outline-variant);" data-sollo-action="open-receipt" data-id="${window.escAttr(t.id)}" data-type="${window.escAttr(t.type)}">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
                            <div class="icon-circle" style="width: 40px; height: 40px; background: ${iconBg}; color: ${rowColor}; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                                <span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span>
                            </div>
                            <div style="flex: 1; min-width: 0; padding-right: 8px;">
                                <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; font-weight: 700;">${t.receiptNo ? esc(t.receiptNo) + ' - ' : ''}${esc(t.desc || 'Transaction')}</strong>
                                <small style="color: var(--md-text-muted); display: block; margin-top: 4px; font-size: 12px; font-weight: 600;">${window.Utils.formatDateDisplay(t.date)} ${displayLink ? `| <span style="color:var(--md-primary);">🔗 ${displayLink}</span>` : ''}</small>
                                ${thirdLine}
                                ${unallocBadge}
                            </div>
                            <div style="text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between;">
                                <strong style="font-size: 16px; color: ${rowColor}; line-height: 1.2; font-variant-numeric: tabular-nums;">${isMoneyIn ? '+' : '-'}\u20B9${window.fmtINR(t.amount)}</strong>
                                <div style="display: flex; justify-content: flex-end; align-items: center; margin-top: 6px;">
                                    <div class="tap-target" title="Generate PDF" onpointerdown="event.stopPropagation();" data-sollo-action="gen-receipt-pdf" data-id="${window.escAttr(t.id)}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(186, 26, 26, 0.09); color: var(--md-error); display: flex; align-items: center; justify-content: center;">
                                        <span class="material-symbols-outlined" style="font-size: 18px;">picture_as_pdf</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }, emptyHTML);
            }
        }

        // ------------------ TIMELINE ------------------
        else if (tab === 'timeline') {
            containerId = 'timeline-list';
            
            // 🚀 ENTERPRISE UPGRADE: Optional Date Filters (Financial Year Default)
            const tStartEl = document.getElementById('timeline-start-date');
            const tEndEl = document.getElementById('timeline-end-date');
            
            // 🚨 SOLLO FIX: Auto-Inject Financial Year on First Load!
            if (tStartEl && !tStartEl.getAttribute('data-fy-set')) {
                const todayStr = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                const currentYear = parseInt(todayStr.split('-')[0], 10);
                const currentMonth = parseInt(todayStr.split('-')[1], 10); 
                const fyStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;
                
                tStartEl.value = `${fyStartYear}-04-01`;
                if (tEndEl) tEndEl.value = `${fyStartYear + 1}-03-31`;
                tStartEl.setAttribute('data-fy-set', 'true');
            }
            
            const startDate = tStartEl ? tStartEl.value : '';
            const endDate = tEndEl ? tEndEl.value : '';
            if (UI.state.ledgerViewMode === 'party' && Array.isArray(UI.state.rawData.timelineFull)) {
                const tlTaxEl = document.getElementById('timeline-tax-filter');
                const tlTaxPool = (tlTaxEl && (tlTaxEl.value === 'GST' || tlTaxEl.value === 'Non-GST')) ? tlTaxEl.value : 'All';
                let poolRun = 0;
                const poolTimeline = [];
                UI.state.rawData.timelineFull.forEach(item => {
                    if (tlTaxPool !== 'All' && item._taxPool !== tlTaxPool) return;
                    poolRun += (item.impact || 0);
                    poolTimeline.push(Object.assign({}, item, { runningBalance: poolRun }));
                });
                UI.state.rawData.timeline = poolTimeline;
                const balEl = document.getElementById('report-party-balance');
                if (balEl && window._activeLedgerMeta) {
                    const asOfRows = endDate ? poolTimeline.filter(r => r.id === 'open-bal' || (r.date && r.date <= endDate)) : poolTimeline;
                    const pBal = asOfRows.length > 0 ? asOfRows[asOfRows.length - 1].runningBalance : 0;
                    const fmtBal = '\u20B9' + Math.abs(pBal).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    const pLabel = tlTaxPool === 'All' ? 'Closing Balance:' : `Closing Balance (${tlTaxPool}):`;
                    const isCust = window._activeLedgerMeta.isCustomer;
                    let pBadge = 'SETTLED';
                    let pBg = '#475569';
                    let pShadow = 'rgba(71,85,105,0.3)';
                    let pColor = 'var(--md-text-muted)';
                    if ((isCust && pBal > 0.01) || (!isCust && pBal < -0.01)) {
                        pBadge = isCust ? 'TO RECEIVE' : 'TO PAY';
                        pBg = '#dc2626';
                        pShadow = 'rgba(220,38,38,0.3)';
                        pColor = 'var(--md-on-surface)';
                    } else if ((isCust && pBal < -0.01) || (!isCust && pBal > 0.01)) {
                        pBadge = 'ADVANCE';
                        pBg = '#16a34a';
                        pShadow = 'rgba(22,163,74,0.3)';
                        pColor = 'var(--md-on-surface)';
                    }
                    balEl.innerHTML = `${pLabel}<br><span style="font-size: 16px;">${fmtBal}</span> <br><span style="display:inline-block; margin-top:6px; margin-bottom:2px; background:${pBg}; color:#ffffff !important; padding:4px 10px; border-radius:6px; font-weight:900; font-size:11px; letter-spacing:0.5px; box-shadow:0 2px 4px ${pShadow};">${pBadge}</span>` + (window._activeLedgerMeta.subText || '');
                    balEl.style.color = pColor;
                }
            }

            const isLedgerStatementMode = (UI.state.ledgerViewMode === 'party' || UI.state.ledgerViewMode === 'account');
            const timelineSource = (isLedgerStatementMode && window.Utils && typeof window.Utils.filterTimelineByDateRange === 'function' && (startDate || endDate))
                ? window.Utils.filterTimelineByDateRange(UI.state.rawData.timeline || [], { from: startDate, to: endDate }).timeline
                : (UI.state.rawData.timeline || []);
            if (UI.state.ledgerViewMode === 'account') {
                const balEl = document.getElementById('report-party-balance');
                if (balEl) {
                    const accClosing = timelineSource.length > 0 ? (parseFloat(timelineSource[timelineSource.length - 1].runningBalance) || 0) : 0;
                    balEl.innerText = `Bal: \u20B9${accClosing.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                    balEl.style.color = accClosing >= 0 ? 'var(--md-success)' : 'var(--md-error)';
                }
            }
            data = timelineSource.filter(t => {
                const descStr = t.desc || t.type || '';
                // STRICT ERP LOGIC: Allow accountants to instantly search the global timeline by exact Transaction Amount or Balance!
                const tDateDisp = (window.Utils && window.Utils.formatDateDisplay && t.date) ? window.Utils.formatDateDisplay(t.date) : (t.date || '');
                const tlSearchText = `${descStr} ${t.ref || ''} ${t.partyName || ''} ${tDateDisp} ${t.amount || 0} ${t.runningBalance || 0}`;
                const matchSearch = !searchTerm || (window.fuzzyMatch ? window.fuzzyMatch(searchTerm, tlSearchText) : tlSearchText.toLowerCase().includes(searchTerm));
                let matchFilter = true;
                let matchDate = true;

                if (!isLedgerStatementMode) {
                    if (startDate && endDate && t.date) {
                        if (t.id === 'open-bal') matchDate = true;
                        else matchDate = (t.date >= startDate && t.date <= endDate);
                    } else if (startDate && t.date) {
                        if (t.id === 'open-bal') matchDate = true;
                        else matchDate = (t.date >= startDate);
                    } else if (endDate && t.date) {
                        if (t.id === 'open-bal') matchDate = true;
                        else matchDate = (t.date <= endDate);
                    }
                }
                
                if (activeFilter === 'Money In') {
                    const rec = (UI.state.rawData.cashbook || []).find(c => String(c.id) === String(t.id));
                    if (rec) matchFilter = rec.type === 'in';
                    else if (t.hasOwnProperty('isInvoice')) matchFilter = false;
                    else matchFilter = String(t.type).toUpperCase() === 'IN';
                } else if (activeFilter === 'Money Out') {
                    const rec = (UI.state.rawData.cashbook || []).find(c => String(c.id) === String(t.id));
                    if (rec) matchFilter = rec.type === 'out';
                    else if (t.hasOwnProperty('isInvoice')) matchFilter = false;
                    else matchFilter = String(t.type).toUpperCase() === 'OUT';
                } else if (activeFilter === 'Expenses') {
                    matchFilter = descStr.toLowerCase().includes('expense');
                }
                if (UI.state.ledgerViewMode === 'account') {
                    const accTaxEl = document.getElementById('timeline-tax-filter');
                    const accTaxPool = (accTaxEl && (accTaxEl.value === 'GST' || accTaxEl.value === 'Non-GST')) ? accTaxEl.value : 'All';
                    if (accTaxPool !== 'All' && t._taxPool !== accTaxPool) matchFilter = false;
                }
                return matchSearch && matchFilter && matchDate;
            });
            const tlSort = (UI.state.activeSorts && UI.state.activeSorts['timeline']) ? UI.state.activeSorts['timeline'] : 'date-desc';
            data.sort((a, b) => {
                if (tlSort === 'amt-desc') return Math.abs(parseFloat(b.amount) || 0) - Math.abs(parseFloat(a.amount) || 0);
                if (tlSort === 'amt-asc') return Math.abs(parseFloat(a.amount) || 0) - Math.abs(parseFloat(b.amount) || 0);
                if (a.id === 'open-bal' && b.id !== 'open-bal') return tlSort === 'date-asc' ? -1 : 1;
                if (b.id === 'open-bal' && a.id !== 'open-bal') return tlSort === 'date-asc' ? 1 : -1;
                const dateA = a.date || '';
                const dateB = b.date || '';
                if (dateA !== dateB) return tlSort === 'date-asc' ? (dateA < dateB ? -1 : 1) : (dateA < dateB ? 1 : -1);
                const timeA = parseInt(String(a.id || '').split('-').pop(), 10) || 0;
                const timeB = parseInt(String(b.id || '').split('-').pop(), 10) || 0;
                return tlSort === 'date-asc' ? (timeA - timeB) : (timeB - timeA);
            });

            const container = document.getElementById(containerId);
            if (container) {
                const emptyHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; text-align: center; background: transparent; margin: 16px;">
                    <div style="width: 72px; height: 72px; border-radius: 50%; background: rgba(0, 97, 164, 0.08); display: flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                        <span class="material-symbols-outlined" style="font-size: 36px; color: var(--md-primary);">history</span>
                    </div>
                    <strong style="font-size: 18px; color: var(--md-on-surface); margin-bottom: 8px;">No Timeline Records</strong>
                    <p style="font-size: 14px; color: var(--md-text-muted); margin: 0; line-height: 1.4;">No historical records or transactions match your current filters.</p>
                </div>`;

                UI.renderVirtualList(container, data, (t) => {
                    let displayLink = '';
                    const refData = t.invoiceRef || t.linkedInvoice;
                    if (refData) {
                        const links = String(refData).split(',').map(x => x.trim()).filter(x => x);
                        const displayNames = links.map(linkId => {
                            const sDoc = (UI.state.rawData.sales || []).find(s => String(s.id) === linkId || s.invoiceNo === linkId || s.orderNo === linkId || String(s.id || '').endsWith(linkId));
                            const pDoc = (UI.state.rawData.purchases || []).find(p => String(p.id) === linkId || p.poNo === linkId || p.invoiceNo === linkId || p.orderNo === linkId || String(p.id || '').endsWith(linkId));
                            if (sDoc) {
                                const b = (sDoc.invoiceNo || '').trim();
                                const o = (sDoc.orderNo || '').trim();
                                return (b && o && b !== o) ? `${b} | Ord: ${o}` : (b || o || String(sDoc.id || '').slice(-4).toUpperCase());
                            }
                            if (pDoc) {
                                const b = (pDoc.invoiceNo || pDoc.poNo || '').trim();
                                const o = (pDoc.orderNo || '').trim();
                                return (b && o && b !== o) ? `${b} | PO: ${o}` : (b || o || String(pDoc.id || '').slice(-4).toUpperCase());
                            }
                            return linkId.startsWith('sollo-') ? linkId.slice(-4).toUpperCase() : linkId;
                        });
                        displayLink = [...new Set(displayNames)].join(', ');
                    }

                    // 🚨 ENTERPRISE FIX: Context-Aware Ledger Rendering!
                    const reportViewer = document.getElementById('activity-report-viewer');
                    // Check if it's NOT hidden, because .open might not be attached yet during the slide-in animation!
                    const isReportViewer = reportViewer && !reportViewer.classList.contains('hidden');
                    
                    if (isReportViewer || UI.state.ledgerViewMode === 'account' || UI.state.ledgerViewMode === 'party') {
                        const balText = document.getElementById('report-party-balance').innerText || '';
                        const isAccountLedger = UI.state.ledgerViewMode === 'account' || balText.startsWith('Bal:') || balText.includes('Available Balance');
                        
                        if (isAccountLedger) {
                            // 🏦 ACCOUNT LEDGER RENDER
                            const isPaymentOut = t.impact < 0;
                            const icon = t.id === 'open-bal' ? 'account_balance' : (isPaymentOut ? 'arrow_upward' : 'arrow_downward');
                            const iconBg = t.id === 'open-bal' ? 'rgba(0, 97, 164, 0.1)' : (isPaymentOut ? 'rgba(186, 26, 26, 0.1)' : 'rgba(20, 108, 46, 0.1)');
                            const iconColor = t.id === 'open-bal' ? '#0061a4' : (isPaymentOut ? '#ba1a1a' : '#2e7d32');
                            const amtColor = isPaymentOut ? 'var(--md-error)' : 'var(--md-success)';
                            const sign = isPaymentOut ? '-' : '+';
                            
                            let clickAction = '';
                            let tapClass = '';
                            let pdfAction = `window.Utils.showToast('PDF not available for opening balance')`;

                            if (t.id !== 'open-bal') {
                                tapClass = 'tap-target';
                                const type = isPaymentOut ? 'out' : 'in';
                                clickAction = `onclick="app.openReceipt('${t.id}', '${type}')"`;
                                
                                if (String(t.id).startsWith('exp-rec-') || (t.desc || '').toLowerCase().includes('expense')) {
                                    const expId = String(t.id).replace('exp-rec-', '');
                                    clickAction = `onclick="app.openForm('expense', '${expId}')"`;
                                    pdfAction = `if(window.Utils) window.Utils.generateExpenseVoucherPDF('${expId}')`;
                                } else {
                                    pdfAction = `if(window.app) window.app.generateReceiptPDF('${t.id}')`;
                                }
                            }

                            return `
                            <div class="m3-card ${tapClass}" ${clickAction} style="padding: 14px 16px; margin-bottom: 8px;">
                                <div style="display: flex; align-items: flex-start; gap: 12px;">
                                    <div class="icon-circle" style="background: ${iconBg}; color: ${iconColor}; width: 40px; height: 40px; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                                        <span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span>
                                    </div>
                                    <div style="flex: 1; min-width: 0; padding-right: 8px;">
                                        <strong class="large-text" style="display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${window.escHtml(t.desc)}</strong>
                                        <small style="color: var(--md-text-muted); display: block; margin-top: 2px;">${window.Utils.formatDateDisplay(t.date)} ${t.partyName ? '| ' + window.escHtml(t.partyName) : ''}</small>
                                        ${t.ref ? `<div style="color: var(--md-text-muted); font-size: 11px; margin-top: 4px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis; white-space: normal; line-height: 1.4;">Ref: ${window.escHtml(t.ref)}</div>` : ''}
                                    </div>
                                    <div style="text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between;">
                                        <div>
                                            <strong style="font-size: 14px; color: ${amtColor}; font-variant-numeric: tabular-nums;">${sign}\u20B9${window.fmtINR(Math.abs(t.amount || 0))}</strong><br>
                                            <small style="color: var(--md-text-muted); font-variant-numeric: tabular-nums;">Bal: \u20B9${window.fmtINR(t.runningBalance)}</small>
                                        </div>
                                        ${t.id !== 'open-bal' ? `
                                        <div style="display: flex; justify-content: flex-end; align-items: center; margin-top: 6px;">
                                            <div class="tap-target" title="Generate PDF" onpointerdown="event.stopPropagation();" onclick="event.stopPropagation(); ${pdfAction}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(186, 26, 26, 0.09); color: var(--md-error); display: flex; align-items: center; justify-content: center;">
                                                <span class="material-symbols-outlined" style="font-size: 18px;">picture_as_pdf</span>
                                            </div>
                                        </div>` : ''}
                                    </div>
                                </div>
                            </div>`;
                        } else {
                            const sDoc = (UI.state.rawData.sales || []).find(s => String(s.id) === String(t.id));
                            const pDoc = !sDoc ? (UI.state.rawData.purchases || []).find(p => String(p.id) === String(t.id)) : null;
                            const isDoc = Boolean(sDoc || pDoc);
                            const isReturnDoc = (sDoc && sDoc.documentType === 'return') || (pDoc && pDoc.documentType === 'return');
                            const isPayment = !isDoc && t.id !== 'open-bal';
                            const isSupplierView = (window._activeLedgerMeta && typeof window._activeLedgerMeta.isCustomer === 'boolean')
                                ? !window._activeLedgerMeta.isCustomer
                                : ((window._activeLedgerParty && String(window._activeLedgerParty.type).toLowerCase() === 'supplier') || balText.includes('TO PAY'));
                            const increasesBalance = typeof t.impact === 'number' ? (isSupplierView ? t.impact < 0 : t.impact > 0) : Boolean(t.isInvoice);
                            const icon = t.id === 'open-bal' ? 'account_balance' : (isReturnDoc ? 'assignment_return' : (isPayment ? 'payments' : 'receipt_long'));
                            const iconBg = t.id === 'open-bal' ? 'rgba(0, 97, 164, 0.1)' : (increasesBalance ? 'rgba(186, 26, 26, 0.1)' : 'rgba(20, 108, 46, 0.1)');
                            const iconColor = t.id === 'open-bal' ? '#0061a4' : (increasesBalance ? '#ba1a1a' : '#2e7d32');
                            const amtColor = t.id === 'open-bal' ? 'var(--md-on-surface)' : (increasesBalance ? 'var(--md-error)' : 'var(--md-success)');
                            
                            let clickAction = '';
                            let tapClass = '';
                            let pdfAction = `window.Utils.showToast('PDF not available for opening balance')`;

                            if (t.id !== 'open-bal') {
                                tapClass = 'tap-target';
                                if (isPayment) {
                                    const rec = (UI.state.rawData.cashbook || []).find(c => String(c.id) === String(t.id));
                                    if (rec) clickAction = `onclick="app.openReceipt('${t.id}', '${rec.type}')"`;
                                    pdfAction = `if(window.app) window.app.generateReceiptPDF('${t.id}')`;
                                } else {
                                    let doc = (UI.state.rawData.sales || []).find(s => String(s.id) === String(t.id));
                                    let formType = 'sales';
                                    if (!doc) { doc = (UI.state.rawData.purchases || []).find(p => String(p.id) === String(t.id)); formType = 'purchase'; }
                                    if (doc) {
                                        // 🚨 UX FIX: Route to the Read-Only Overview Screen!
                                        clickAction = `onclick="window.openInvoiceOverview('${formType}', '${t.id}')"`;
                                        pdfAction = `if(window.app){ window.app.state.currentEditId = '${t.id}'; window.app.generatePDF('${formType}'); }`;
                                    }
                                }
                            }

                            return `
                            <div class="m3-card ${tapClass}" ${clickAction} style="padding: 14px 16px; margin-bottom: 8px;">
                                <div style="display: flex; align-items: flex-start; gap: 12px;">
                                    <div class="icon-circle" style="background: ${iconBg}; color: ${iconColor}; width: 40px; height: 40px; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                                        <span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span>
                                    </div>
                                    <div style="flex: 1; min-width: 0; padding-right: 8px;">
                                        <strong class="large-text" style="display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${window.escHtml(t.desc)}</strong>
                                        <small style="color: var(--md-text-muted); display: block; margin-top: 2px;">${window.Utils.formatDateDisplay(t.date)}</small>
                                    </div>
                                    <div style="text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between;">
                                        <div>
                                            <strong style="font-size: 14px; color: ${amtColor}; font-variant-numeric: tabular-nums;">${t.id === 'open-bal' ? '' : (increasesBalance ? '+' : '-')}\u20B9${window.fmtINR(Math.abs(parseFloat(t.amount) || 0))}</strong><br>
                                            <small style="color: var(--md-text-muted); font-variant-numeric: tabular-nums;">Bal: \u20B9${window.fmtINR(Math.abs(parseFloat(t.runningBalance) || 0))}${Math.abs(parseFloat(t.runningBalance) || 0) > 0.01 ? ((parseFloat(t.runningBalance) || 0) > 0 ? ' Dr' : ' Cr') : ''}</small>
                                        </div>
                                        ${t.id !== 'open-bal' ? `
                                        <div style="display: flex; justify-content: flex-end; align-items: center; margin-top: 6px;">
                                            <div class="tap-target" title="Generate PDF" onpointerdown="event.stopPropagation();" onclick="event.stopPropagation(); ${pdfAction}" style="width: 28px; height: 28px; border-radius: 8px; background: rgba(186, 26, 26, 0.09); color: var(--md-error); display: flex; align-items: center; justify-content: center;">
                                                <span class="material-symbols-outlined" style="font-size: 18px;">picture_as_pdf</span>
                                            </div>
                                        </div>` : ''}
                                    </div>
                                </div>
                            </div>`;
                        }
                    } else {
                        // 🌍 GLOBAL TIMELINE RENDER
                        const safeType = String(t.type).toUpperCase();
                        const isMoneyIn = safeType === 'IN';
                        const sign = isMoneyIn ? '+' : '-';
                        const color = isMoneyIn ? 'var(--md-success)' : 'var(--md-error)';
                        
                        const icon = isMoneyIn ? 'arrow_downward' : 'arrow_upward';
                        const iconBg = isMoneyIn ? 'rgba(20, 108, 46, 0.1)' : 'rgba(186, 26, 26, 0.1)';
                        const iconColor = isMoneyIn ? '#2e7d32' : '#ba1a1a';
                        
                        const title = t.desc || (t.party ? `${isMoneyIn ? 'Sale' : 'Purchase'} - ${t.party}` : 'Transaction');
                        const qtyText = t.qty ? ` | ${t.qty}` : '';
                        const subtitle1 = window.Utils.formatDateDisplay(t.date);
                        const subtitle2 = t.ref ? `Ref: ${t.ref}${qtyText}` : `Mode: ${t.mode || 'Cash'}${qtyText}`;
                        
                        // 🚨 FIX: ALWAYS show the exact financial amount on the right side!
                        const safeAmount = Math.abs(parseFloat(t.amount) || parseFloat(t.grandTotal) || 0);
                        const rightVal = `${sign}\u20B9${window.fmtINR(safeAmount)}`;

                        // 🚀 DYNAMIC PDF & CLICK LOGIC (Auto-detects document type)
                        let clickAction = '';
                        let pdfAction = `window.Utils.showToast('PDF not available for this record')`;
                        
                        if (t.hasOwnProperty('isInvoice') || (UI.state.rawData.sales || []).some(s => String(s.id) === String(t.id)) || (UI.state.rawData.purchases || []).some(p => String(p.id) === String(t.id))) {
                            let doc = (UI.state.rawData.sales || []).find(s => String(s.id) === String(t.id));
                            let formType = 'sales';
                            if (!doc) { doc = (UI.state.rawData.purchases || []).find(p => String(p.id) === String(t.id)); formType = 'purchase'; }
                            if (doc) {
                                clickAction = `onclick="window.openInvoiceOverview('${formType}', '${t.id}')"`;
                                pdfAction = `if(window.app){ window.app.state.currentEditId = '${t.id}'; window.app.generatePDF('${formType}'); }`;
                            }
                        } else if (title.toLowerCase().includes('expense')) {
                            clickAction = `onclick="app.openForm('expense', '${t.id}')"`;
                            pdfAction = `if(window.Utils) window.Utils.generateExpenseVoucherPDF('${t.id}')`;
                        } else {
                            const rec = (UI.state.rawData.cashbook || []).find(c => String(c.id) === String(t.id));
                            if (rec) {
                                clickAction = `onclick="app.openReceipt('${t.id}', '${rec.type}')"`;
                                pdfAction = `if(window.app) window.app.generateReceiptPDF('${t.id}')`;
                            }
                        }
                        const safeTitle = window.escHtml ? window.escHtml(String(title || '')) : String(title || '');
                        const safeSub2 = window.escHtml ? window.escHtml(String(subtitle2 || '')) : String(subtitle2 || '');
                        return `
                        <div class="m3-card tap-target" ${clickAction} style="padding: 16px; margin-bottom: 8px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); border: 1px solid var(--md-outline-variant); display: flex; flex-direction: column; gap: 12px; cursor: pointer;">
                            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
                                <div class="icon-circle" style="width: 40px; height: 40px; background: ${iconBg}; color: ${iconColor}; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                                    <span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span>
                                </div>
                                <div style="flex: 1; min-width: 0; padding-right: 8px;">
                                    <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; font-weight: 700;">${safeTitle}</strong>
                                    <div style="color: var(--md-text-muted); margin-top: 4px; font-size: 12px; font-weight: 600; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis; white-space: normal; line-height: 1.4;">${subtitle1} | ${safeSub2}</div>
                                </div>
                                <div style="text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; justify-content: flex-start;">
                                    <strong style="font-size: 16px; color: ${color}; line-height: 1.2;">${rightVal}</strong>
                                </div>
                            </div>
                        </div>`;
                    }
                }, emptyHTML);
            }
        }
    },

    // ==========================================
    // 5. TRUE PROFIT DASHBOARD & DATE FILTERS
    // ==========================================
    renderDashboard: (force = true) => {
        if (force && typeof window._refreshChartFullList === 'function' && document.getElementById('sheet-chart-full-list')?.classList.contains('open')) window._refreshChartFullList();
        const filterEl = document.getElementById('dashboard-date-filter');
        const customMonthEl = document.getElementById('dashboard-custom-month');
        const dateFilter = filterEl ? filterEl.value : 'all';
        const todayStr = typeof Utils !== 'undefined' && Utils.getLocalDate ? Utils.getLocalDate() : new Date().toISOString().split('T')[0];
        const dashSig = `${(window.app && window.app.state && window.app.state.firmId) || 'firm1'}|${dateFilter}|${customMonthEl ? customMonthEl.value : ''}|${localStorage.getItem('sollo_overdue_days') || ''}|${todayStr}`;
        if (!force && !UI._dashDirty && UI._lastDashSig === dashSig) return;
        UI._dashDirty = false;
        UI._lastDashSig = dashSig;
        
        // ENTERPRISE FIX: Absolute Timezone-Safe Date Math
        const currentYear = parseInt(todayStr.split('-')[0], 10);
        const currentMonth = parseInt(todayStr.split('-')[1], 10) - 1;

        const isDateInRange = (dateStr) => {
            if (dateFilter === 'all') return true;
            if (!dateStr) return false;
            if (dateFilter === 'today') return dateStr === todayStr;
            
            const [yearStr, monthStr, dayStr] = dateStr.split('-');
            const itemYear = parseInt(yearStr, 10);
            const itemMonth = parseInt(monthStr, 10) - 1;
            
            if (dateFilter === 'month') return itemMonth === currentMonth && itemYear === currentYear;
            
            // NEW ENGINE: Instantly jumps to the previous calendar month
            if (dateFilter === 'last_month') {
                let targetMonth = currentMonth - 1;
                let targetYear = currentYear;
                if (targetMonth < 0) { targetMonth = 11; targetYear -= 1; }
                return itemMonth === targetMonth && itemYear === targetYear;
            }
            
            // NEW ENGINE: Reads the exact month selected from the native HTML picker!
            if (dateFilter === 'custom') {
                /* 🚨 FIX: If they select "Specific Month" but haven't picked a date yet, 
                   show NO DATA instead of dumping All-Time data into the chart! */
                if (!customMonthEl || !customMonthEl.value) return false; 
                const [cYear, cMonth] = customMonthEl.value.split('-');
                return itemYear === parseInt(cYear, 10) && itemMonth === (parseInt(cMonth, 10) - 1);
            }
            
            if (dateFilter === 'year') {
                const fyStartYear = currentMonth >= 3 ? currentYear : currentYear - 1;
                return dateStr >= `${fyStartYear}-04-01` && dateStr <= `${fyStartYear + 1}-03-31`;
            }
            return true;
        };

        // ENTERPRISE FIX: Secure Data Isolation (Prevent Multi-Firm Data Leaks)
        const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;

        const sales = UI.state.rawData.sales.filter(s => !activeFirmId || s.firmId === activeFirmId);
        const purchases = UI.state.rawData.purchases.filter(p => !activeFirmId || p.firmId === activeFirmId);
        const expenses = UI.state.rawData.expenses.filter(e => !activeFirmId || e.firmId === activeFirmId);
        const cashbook = UI.state.rawData.cashbook.filter(c => !activeFirmId || c.firmId === activeFirmId);

        let totalSales = 0, outputGst = 0, totalPurchases = 0, inputGst = 0, totalExpenses = 0;
        let cogs = 0; 

        // 🚨 ELITE UPGRADE: DASHBOARD TAX-AWARE AUTO-FIFO ENGINE
        const paymentMap = {};
        if (!window.computeBillAllocations) {
        const floatingPools = {}; 
        const dashSalesDocMap = {};
        const dashPartySalesDocMap = {};
        
        sales.forEach(d => {
            const cid = String(d.customerId || '');
            [d.id, d.invoiceNo, d.orderNo].filter(Boolean).map(String).forEach(ref => {
                dashSalesDocMap[ref] = d;
                if (cid) dashPartySalesDocMap[`${cid}_${ref}`] = d;
            });
        });

        const dashReturnMap = {};
        sales.forEach(d => { if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo) dashReturnMap[d.orderNo] = (dashReturnMap[d.orderNo] || 0) + Math.abs(parseFloat(d.grandTotal) || 0); });
        UI.state.rawData.ledgers.forEach(l => {
            let ob = parseFloat(l.openingBalance) || 0;
            const bType = (l.balanceType || '').toLowerCase();
            if (String(l.type).toLowerCase() === 'customer' && (bType.includes('pay') || bType.includes('credit'))) floatingPools[`${l.id}_Non`] = (floatingPools[`${l.id}_Non`] || 0) + ob;
        });

        // 2. Process Cashbook explicitly, AND collect floating advances
        cashbook.forEach(c => {
            if (c.ledgerId) {
                let amt = c.type === 'in' ? (parseFloat(c.amount) || 0) : -(parseFloat(c.amount) || 0);
                
                const legacyRef = c.invoiceRef || c.linkedInvoice;
                
                let isNon = c.taxPool === 'Non-GST';
                if (!isNon && legacyRef) {
                    const firstRef = String(legacyRef).split(',')[0].trim();
                    const linkedDoc = dashPartySalesDocMap[`${c.ledgerId}_${firstRef}`] || dashSalesDocMap[firstRef];
                    if (linkedDoc && linkedDoc.invoiceType === 'Non-GST') isNon = true;
                }
                const poolKey = isNon ? `${c.ledgerId}_Non` : `${c.ledgerId}_GST`;
                floatingPools[poolKey] = (floatingPools[poolKey] || 0) + amt;

                if (legacyRef) {
                    const refs = String(legacyRef).split(',').map(r => r.trim()).filter(Boolean);
                    let remainingAmt = amt;
                    
                    const matchedDocs = refs.map(ref => dashPartySalesDocMap[`${c.ledgerId}_${ref}`] || dashSalesDocMap[ref] || { id: ref, grandTotal: Infinity, date: '1970-01-01' });
                    matchedDocs.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
                    
                    matchedDocs.forEach((doc, index) => {
                        if (Math.abs(remainingAmt) < 0.01) return; 
                        const key = `${c.ledgerId}_${doc.id}`;
                        const currentPaid = paymentMap[key] || 0;
                        const docRetRefs = [...new Set([doc.orderNo, doc.invoiceNo, doc.id].filter(Boolean).map(String))];
                        const docReturned = docRetRefs.reduce((sum, rKey) => sum + (dashReturnMap[rKey] || 0), 0);
                        const docTotal = doc.grandTotal === Infinity ? Infinity : Math.max(0, (parseFloat(doc.grandTotal) || 0) - docReturned);
                        
                        let allocation = 0;
                        // 🚨 EXPLICIT MATH: Read the exact allocation from the database!
                        if (c.allocationMap && c.allocationMap[doc.id] !== undefined) {
                            allocation = parseFloat(c.allocationMap[doc.id]) || 0;
                        } else if (c.allocationMap && c.allocationMap[doc.invoiceNo || doc.poNo] !== undefined) {
                            allocation = parseFloat(c.allocationMap[doc.invoiceNo || doc.poNo]) || 0;
                        } else if (remainingAmt > 0) {
                            allocation = Math.min(Math.max(0, docTotal - currentPaid), remainingAmt);
                        } else {
                            allocation = Math.max(-currentPaid, remainingAmt); 
                        }
                        
                        if (Math.abs(allocation) > 0) {
                            paymentMap[key] = currentPaid + allocation;
                            floatingPools[poolKey] -= allocation;
                            remainingAmt -= allocation;
                        }
                    });
                }
            }
        });

        } else {
            const shared = window.computeBillAllocations({ docs: sales, receipts: cashbook, isSales: true });
            Object.assign(paymentMap, shared.paymentMap);
        }

        window._revenueBucketList = [];
        let gstNetSales = 0, gstCogs = 0, nonGstNetSales = 0, nonGstCogs = 0;
        sales.forEach(s => {
            // 🚨 ENTERPRISE FIX: Block Cancelled Invoices from artificially inflating the Dashboard!
            const pDate = window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date;
            if(s.status !== 'Open' && s.status !== 'Cancelled' && isDateInRange(pDate)) {
                window._revenueBucketList.push(s);
                const isReturn = s.documentType === 'return';
                const modifier = isReturn ? -1 : 1;
                const isGST = s.invoiceType !== 'Non-GST';
                const absGrand = Math.abs(parseFloat(s.grandTotal) || 0);
                const absGst = Math.abs(parseFloat(s.totalGst) || 0);
                // UX FIX: Show Full Invoice Value (including GST) so it matches your Sales Tab
                totalSales += absGrand * modifier;
                outputGst += absGst * modifier;
                const netLineSales = (absGrand - absGst) * modifier;
                if (isGST) gstNetSales += netLineSales;
                else nonGstNetSales += netLineSales;
                (s.items || []).forEach(item => {
                    const historicalCost = Math.abs(parseFloat(item.buyPrice) || 0);
                    const lineCogs = (Math.abs(parseFloat(item.qty) || 0) * historicalCost) * modifier;
                    cogs += lineCogs;
                    if (isGST) gstCogs += lineCogs;
                    else nonGstCogs += lineCogs;
                });
            }
        });
        purchases.forEach(p => { 
            if (p.status !== 'Open' && p.status !== 'Cancelled' && isDateInRange(p.date)) { 
                const isReturn = p.documentType === 'return';
                const modifier = isReturn ? -1 : 1;
                // 🚨 SOLLO FIX: Calculate Gross Purchases so the chart visually matches Gross Sales!
                totalPurchases += Math.abs(parseFloat(p.grandTotal) || 0) * modifier; 
                inputGst += Math.abs(parseFloat(p.totalGst) || 0) * modifier; 
            } 
        });
        
        // --- CLEAN DASHBOARD: CALCULATE TOTAL EXPENSES (Hidden from UI) ---
        expenses.forEach(e => { 
            if(isDateInRange(e.date)) {
                totalExpenses += parseFloat(e.amount) || 0; 
            }
        });
        
        // Ensure the old expense container is completely hidden to keep the UI clean
        const expenseContainer = document.getElementById('expense-ledger-container');
        if (expenseContainer) expenseContainer.style.display = 'none';

        // 🚨 ENTERPRISE UPGRADE: CATCHING INDIRECT INCOME, INDIRECT EXPENSES & STOCK GAINS/LOSSES
        let indirectIncome = 0;
        let indirectExpense = 0;
        const dashPartyIdSet = new Set();
        (UI.state.rawData.ledgers || []).forEach(l => { if (l.id !== undefined && l.id !== null) dashPartyIdSet.add(String(l.id)); });
        (UI.state.rawData.sales || []).forEach(s => { if (s.customerId !== undefined && s.customerId !== null) dashPartyIdSet.add(String(s.customerId)); });
        (UI.state.rawData.purchases || []).forEach(p => { if (p.supplierId !== undefined && p.supplierId !== null) dashPartyIdSet.add(String(p.supplierId)); });
        cashbook.forEach(c => {
            if (isDateInRange(c.date) && !c.invoiceRef && !c.linkedInvoice) {
                // STRICT ERP LOGIC: Prevent deleted customers from artificially inflating Net Profit!
                const isCustomerOrSupplier = c.ledgerId !== undefined && c.ledgerId !== null && dashPartyIdSet.has(String(c.ledgerId));
                const ledgerName = (c.ledgerName || '').toLowerCase();
                const isInternalOrContra = c.ledgerId === 'contra-transfer' || c.ledgerId === 'internal-expense' || c.mode === 'Contra' || c.mode === 'Expense' || String(c.id || '').startsWith('contra-') || String(c.id || '').startsWith('exp-rec-');
                if (!isCustomerOrSupplier && !isInternalOrContra && !ledgerName.includes('cash drawer') && !ledgerName.includes('advance')) {
                    if (c.type === 'in') {
                        indirectIncome += parseFloat(c.amount) || 0;
                    } else if (c.type === 'out') {
                        // 🚨 FIX 1: The Cashbook Blackhole! Catches manual 'Money Out' that bypassed the official Expense form!
                        indirectExpense += parseFloat(c.amount) || 0;
                    }
                }
            }
        });
        // Calculate exact inventory value changes from manual adjustments
        let stockLoss = 0;
        let stockGain = 0;
        if (UI.state.rawData.adjustments) {
            UI.state.rawData.adjustments.forEach(adj => {
                if ((!activeFirmId || adj.firmId === activeFirmId) && isDateInRange(adj.date)) {
                    const product = (UI.state.rawData.items || []).find(i => String(i.id) === String(adj.itemId));
                    if (product && product.skipStockTracking) return;
                    const historicalCost = parseFloat(adj.buyPrice) || (product ? parseFloat(product.buyPrice) || 0 : 0);
                    const value = Math.abs(parseFloat(adj.qty) || 0) * Math.abs(historicalCost);
                    if (adj.type === 'reduce') {
                        stockLoss += value;
                    } else if (adj.type === 'add') {
                        // 🚨 FIX 2: Found Stock! If you manually add lost inventory, it mathematically reduces your COGS!
                        stockGain += value;
                    }
                }
            });
        }
        // 🚀 TRUE ACCRUAL PROFIT ENGINE (Matches Advanced PnL)
        const netRevenue = (totalSales - outputGst) + indirectIncome;
        // Gross Margin = Net Revenue minus Cost of Goods Sold (COGS) + Stock Gains
        const grossMargin = netRevenue - cogs + stockGain;
        // True Net Profit = Gross Margin minus Expenses and Stock Losses
        const totalOperatingCosts = totalExpenses + indirectExpense + stockLoss;
        const trueNetProfit = grossMargin - totalOperatingCosts;
        const gstGrossProfit = gstNetSales - gstCogs;
        const nonGstGrossProfit = nonGstNetSales - nonGstCogs;
        window._netProfitBreakdown = { totalSales, outputGst, indirectIncome, netRevenue, cogs, stockGain, grossMargin, totalExpenses, indirectExpense, stockLoss, totalOperatingCosts, trueNetProfit, gstNetSales, gstCogs, gstGrossProfit, nonGstNetSales, nonGstCogs, nonGstGrossProfit };

        // UPGRADE 1: Enterprise Live Count-Up Animation Engine
        const salesEl = document.getElementById('dash-total-sales');
        const curSalesVal = salesEl ? (parseFloat(salesEl.innerText.replace(/[^\d.-]/g, '')) || 0) : 0;
        window.animateCurrency('dash-total-sales', curSalesVal, totalSales, 380);
        const netProfitEl = document.getElementById('dash-net-profit');
        if(netProfitEl) {
            const curProfitVal = parseFloat(netProfitEl.innerText.replace(/[^\d.-]/g, '')) || 0;
            window.animateCurrency('dash-net-profit', curProfitVal, trueNetProfit, 450);
            netProfitEl.style.color = trueNetProfit >= 0 ? 'var(--md-success)' : 'var(--md-error)';
        }
        
        if(document.getElementById('profit-breakdown')) document.getElementById('profit-breakdown').innerText = `Gross: \u20B9${grossMargin.toLocaleString('en-IN', {maximumFractionDigits: 0})} | Exp: \u20B9${totalOperatingCosts.toLocaleString('en-IN', {maximumFractionDigits: 0})}`;
        
        // NEW: Operational Order Volume Tracking (Open, Shipped, Completed)
        let openOrders = 0, shippedOrders = 0, completedOrders = 0;
        let openCount = 0, shippedCount = 0, completedCount = 0;
        window._fulfillmentBuckets = { Open: [], Shipped: [], Completed: [] };
        sales.forEach(s => {
            if (s.status === 'Cancelled') return;
            const isReturn = s.documentType === 'return';
            const modifier = isReturn ? -1 : 1;
            const val = (parseFloat(s.grandTotal) || 0) * modifier;
            if (s.status === 'Open' || s.status === 'Unpaid') {
                openOrders += val;
                if (!isReturn) openCount++;
                window._fulfillmentBuckets.Open.push(s);
            } else if (isDateInRange(window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date)) {
                if (s.status === 'Shipped') {
                    shippedOrders += val;
                    if (!isReturn) shippedCount++;
                    window._fulfillmentBuckets.Shipped.push(s);
                } else if (s.status === 'Completed') {
                    completedOrders += val;
                    if (!isReturn) completedCount++;
                    window._fulfillmentBuckets.Completed.push(s);
                }
            }
        });
        const totalPipeOrders = openCount + shippedCount + completedCount;
        const pOpenEl = document.getElementById('dash-prog-open');
        const pShipEl = document.getElementById('dash-prog-shipped');
        const pCompEl = document.getElementById('dash-prog-completed');
        if (pOpenEl && pShipEl && pCompEl) {
            pOpenEl.style.width = totalPipeOrders > 0 ? ((openCount / totalPipeOrders) * 100).toFixed(1) + '%' : '0%';
            pShipEl.style.width = totalPipeOrders > 0 ? ((shippedCount / totalPipeOrders) * 100).toFixed(1) + '%' : '0%';
            pCompEl.style.width = totalPipeOrders > 0 ? ((completedCount / totalPipeOrders) * 100).toFixed(1) + '%' : '0%';
        }
        if (document.getElementById('sheet-fulfillment-bucket') && window._activeFulfillmentBucket && window.app && typeof window.app.openFulfillmentBucketModal === 'function') {
            window.app.openFulfillmentBucketModal(window._activeFulfillmentBucket.statusKey, window._activeFulfillmentBucket.title, true);
        }
        const animPipe = (wrapId, valId, count, target, color, bg) => {
            const w = document.getElementById(wrapId);
            if (!w) return;
            const prevEl = document.getElementById(valId);
            const prevVal = prevEl ? (parseFloat(prevEl.dataset.animVal || prevEl.innerText.replace(/[^\d.-]/g, '')) || 0) : 0;
            w.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 8px;"><span style="font-size: 11px; color: ${color}; background: ${bg}; padding: 2px 8px; border-radius: 999px; font-weight: 800;">${count} Orders</span><strong id="${valId}" style="font-size: 15px; color: ${color}; font-weight: 800; font-variant-numeric: tabular-nums;">₹${prevVal.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</strong></span>`;
            const nextEl = document.getElementById(valId);
            if (nextEl) nextEl.dataset.animVal = String(prevVal);
            if (window.animateCurrency) window.animateCurrency(valId, prevVal, target, 360);
        };
        animPipe('dash-orders-open', 'dash-orders-open-val', openCount, openOrders, 'var(--md-error)', 'rgba(186, 26, 26, 0.08)');
        animPipe('dash-orders-shipped', 'dash-orders-shipped-val', shippedCount, shippedOrders, '#f57f17', 'rgba(245, 127, 23, 0.1)');
        animPipe('dash-orders-completed', 'dash-orders-completed-val', completedCount, completedOrders, 'var(--md-success)', 'rgba(20, 108, 46, 0.08)');
        
        
        // ==========================================
        // ENTERPRISE UPGRADE: AI TREND ANALYSIS
        // ==========================================
        const aiCard = document.getElementById('dash-ai-insights');
        const aiText = document.getElementById('ai-insight-text');
        if (aiCard && aiText) {
            aiCard.style.display = 'block';
            aiCard.style.cursor = 'pointer';
            const pad2 = (n) => String(n).padStart(2, '0');
            const tParts = todayStr.split('-').map(Number);
            const todayDay = tParts[2] || 1;
            const periodNames = { today: 'Today', month: 'This Month', last_month: 'Last Month', year: 'This Year', all: 'All Time' };
            let aiPeriodLabel = periodNames[dateFilter] || 'All Time';
            if (dateFilter === 'custom' && customMonthEl && customMonthEl.value) {
                const [cy, cm] = customMonthEl.value.split('-').map(Number);
                const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                aiPeriodLabel = `${mNames[cm - 1] || ''} ${cy}`;
            }
            let prevSales = 0;
            let fullPrevSales = 0;
            let fullPrevLabel = '';
            let prevLabel = '';
            let elapsedDays = 1;
            const sumSalesRange = (startIso, endIso) => {
                let sum = 0;
                sales.forEach(s => {
                    const pDate = String((window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date) || '').slice(0, 10);
                    if (s.status !== 'Open' && s.status !== 'Cancelled' && pDate && pDate >= startIso && pDate <= endIso) {
                        sum += (s.documentType === 'return' ? -1 : 1) * Math.abs(parseFloat(s.grandTotal) || 0);
                    }
                });
                return sum;
            };
            if (dateFilter === 'today') {
                const yDate = new Date(tParts[0], (tParts[1] || 1) - 1, todayDay - 1);
                const yStr = `${yDate.getFullYear()}-${pad2(yDate.getMonth() + 1)}-${pad2(yDate.getDate())}`;
                prevSales = sumSalesRange(yStr, yStr);
                prevLabel = 'yesterday';
                elapsedDays = 1;
            } else if (dateFilter === 'month') {
                let pm = currentMonth - 1, py = currentYear;
                if (pm < 0) { pm = 11; py -= 1; }
                const pmMaxDay = new Date(py, pm + 1, 0).getDate();
                const fairDay = Math.min(todayDay, pmMaxDay);
                prevSales = sumSalesRange(`${py}-${pad2(pm + 1)}-01`, `${py}-${pad2(pm + 1)}-${pad2(fairDay)}`);
                fullPrevSales = sumSalesRange(`${py}-${pad2(pm + 1)}-01`, `${py}-${pad2(pm + 1)}-${pad2(pmMaxDay)}`);
                fullPrevLabel = 'full last month';
                prevLabel = 'same time last month';
                elapsedDays = Math.max(1, todayDay);
            } else if (dateFilter === 'last_month') {
                let pm = currentMonth - 2, py = currentYear;
                while (pm < 0) { pm += 12; py -= 1; }
                const pmEnd = new Date(py, pm + 1, 0).getDate();
                prevSales = sumSalesRange(`${py}-${pad2(pm + 1)}-01`, `${py}-${pad2(pm + 1)}-${pad2(pmEnd)}`);
                prevLabel = 'prior month';
                let lm = currentMonth - 1, ly = currentYear;
                if (lm < 0) { lm = 11; ly -= 1; }
                elapsedDays = new Date(ly, lm + 1, 0).getDate();
            } else if (dateFilter === 'year') {
                const fyStartY = currentMonth >= 3 ? currentYear : currentYear - 1;
                const prevFyStart = `${fyStartY - 1}-04-01`;
                const prevFySameDay = `${(tParts[0] - 1)}-${pad2(tParts[1])}-${pad2(Math.min(todayDay, new Date(tParts[0] - 1, tParts[1], 0).getDate()))}`;
                prevSales = sumSalesRange(prevFyStart, prevFySameDay);
                fullPrevSales = sumSalesRange(prevFyStart, `${fyStartY}-03-31`);
                fullPrevLabel = 'full last FY';
                prevLabel = 'same time last FY';
                const fyStartDt = new Date(fyStartY, 3, 1);
                const curDt = new Date(tParts[0], (tParts[1] || 1) - 1, todayDay);
                elapsedDays = Math.max(1, Math.floor((curDt - fyStartDt) / 86400000) + 1);
            } else if (dateFilter === 'custom' && customMonthEl && customMonthEl.value) {
                const [cy, cm] = customMonthEl.value.split('-').map(Number);
                let pm = cm - 2, py = cy;
                if (pm < 0) { pm = 11; py -= 1; }
                const pmEnd = new Date(py, pm + 1, 0).getDate();
                prevSales = sumSalesRange(`${py}-${pad2(pm + 1)}-01`, `${py}-${pad2(pm + 1)}-${pad2(pmEnd)}`);
                prevLabel = 'prior month';
                elapsedDays = new Date(cy, cm, 0).getDate();
            }
            const netMarginPct = netRevenue > 0 ? (trueNetProfit / netRevenue) * 100 : 0;
            const expRatioPct = totalSales > 0 ? (totalOperatingCosts / totalSales) * 100 : 0;
            const dailyRunRate = totalSales / Math.max(1, elapsedDays);
            let growthPct = null;
            if (prevLabel && prevSales > 0 && totalSales > 0) growthPct = ((totalSales - prevSales) / prevSales) * 100;
            let fullGrowthPct = null;
            if (fullPrevSales > 0 && totalSales > 0) fullGrowthPct = ((totalSales - fullPrevSales) / fullPrevSales) * 100;
            const fmtShort = (n) => `₹${Math.abs(parseFloat(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
            let headline = '';
            if (growthPct !== null) {
                if (growthPct >= 0) {
                    headline = `Sales pace is up <strong style="background:rgba(22,163,74,0.12);color:#15803d;padding:2px 7px;border-radius:6px;font-weight:800;">+${growthPct.toFixed(1)}%</strong> vs ${prevLabel} • Net margin <strong style="color:${trueNetProfit >= 0 ? '#15803d' : '#dc2626'};">${netMarginPct.toFixed(1)}%</strong>.`;
                } else {
                    headline = `Sales pace is down <strong style="background:rgba(220,38,38,0.12);color:#dc2626;padding:2px 7px;border-radius:6px;font-weight:800;">${growthPct.toFixed(1)}%</strong> vs ${prevLabel} • Net margin <strong style="color:${trueNetProfit >= 0 ? '#15803d' : '#dc2626'};">${netMarginPct.toFixed(1)}%</strong>.`;
                }
            } else if (totalSales > 0) {
                headline = `${aiPeriodLabel} sales: <strong style="background:rgba(25,118,210,0.1);color:var(--md-primary);padding:2px 7px;border-radius:6px;font-weight:800;">${fmtShort(totalSales)}</strong> • Net margin <strong style="color:${trueNetProfit >= 0 ? '#15803d' : '#dc2626'};">${netMarginPct.toFixed(1)}%</strong>.`;
            } else if (fullPrevSales > 0) {
                headline = `You made <strong style="background:rgba(25,118,210,0.1);color:var(--md-primary);padding:2px 7px;border-radius:6px;font-weight:800;">${fmtShort(fullPrevSales)}</strong> ${fullPrevLabel}. Log your first sale to beat your record!`;
            } else if (prevSales > 0 && prevLabel) {
                headline = `You made <strong style="background:rgba(25,118,210,0.1);color:var(--md-primary);padding:2px 7px;border-radius:6px;font-weight:800;">${fmtShort(prevSales)}</strong> ${prevLabel}. Log your first sale for ${aiPeriodLabel.toLowerCase()}.`;
            } else {
                headline = `Log your sales to unlock AI Executive Brief insights.`;
            }
            if (fullPrevSales > 0 && totalSales > 0) {
                const gap = fullPrevSales - totalSales;
                const fullLine = gap > 0
                    ? `vs ${fullPrevLabel} (${fmtShort(fullPrevSales)}): <strong style="color:#dc2626;">${fullGrowthPct.toFixed(1)}%</strong> • <strong>${fmtShort(gap)}</strong> left to beat`
                    : `Beat ${fullPrevLabel} (${fmtShort(fullPrevSales)}) by <strong style="color:#15803d;">+${fullGrowthPct.toFixed(1)}% (+${fmtShort(-gap)})</strong>`;
                headline += `<span style="display:block;margin-top:5px;font-size:12px;color:var(--md-text-muted);">${fullLine}</span>`;
            }
            aiText.innerHTML = headline;
            const aiRow = aiCard.querySelector('.dash-ai-row');
            if (aiRow && !document.getElementById('ai-insight-chevron')) {
                aiRow.insertAdjacentHTML('beforeend', '<span id="ai-insight-chevron" class="material-symbols-outlined" style="font-size:20px;color:var(--md-outline);align-self:center;flex-shrink:0;">chevron_right</span>');
            }
            const monthTotalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
            window._aiBriefSnapshot = { aiPeriodLabel, totalSales, totalPurchases, totalExpenses, prevSales, prevLabel, fullPrevSales, fullPrevLabel, growthPct, fullGrowthPct, dailyRunRate, elapsedDays, monthTotalDays, dateFilter, trueNetProfit, netRevenue, grossMargin, cogs, netMarginPct, totalOperatingCosts, expRatioPct, openCount, openOrders };
            window._openAiExecutiveBrief = () => {
                if (!window.UI || typeof window.UI.openBottomSheet !== 'function') return;
                const prevSheet = document.getElementById('sheet-ai-executive-brief');
                if (prevSheet) prevSheet.remove();
                const d = window._aiBriefSnapshot || {};
                const escAi = (t) => (window.Utils && window.Utils.sanitizeHTML) ? window.Utils.sanitizeHTML(t) : String(t || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
                const fmtAi = (n) => `₹${(parseFloat(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                const fmtC = (n) => `₹${Math.abs(parseFloat(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
                const custMap = {}, prodMap = {}, expMap = {};
                let invCount = 0, gstSales = 0, nonGstSales = 0;
                sales.forEach(s => {
                    const pDate = window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date;
                    if (s.status === 'Open' || s.status === 'Cancelled' || !isDateInRange(pDate)) return;
                    const isRet = s.documentType === 'return';
                    const mult = isRet ? -1 : 1;
                    const amt = mult * Math.abs(parseFloat(s.grandTotal) || 0);
                    if (!isRet) invCount += 1;
                    if (s.invoiceType === 'Non-GST') nonGstSales += amt; else gstSales += amt;
                    const cName = String(s.customerName || 'Walk-in Customer').trim();
                    custMap[cName] = (custMap[cName] || 0) + amt;
                    if (Array.isArray(s.items)) {
                        s.items.forEach(it => {
                            const pName = String(it.name || 'Item').trim();
                            const unitP = parseFloat(it.rate) || parseFloat(it.price) || 0;
                            const lineAmt = mult * Math.abs((parseFloat(it.qty) || 0) * unitP);
                            prodMap[pName] = (prodMap[pName] || 0) + lineAmt;
                        });
                    }
                });
                expenses.forEach(e => {
                    if (!isDateInRange(e.date)) return;
                    const cat = String(e.category || 'Uncategorized').trim();
                    expMap[cat] = (expMap[cat] || 0) + Math.abs(parseFloat(e.amount) || 0);
                });
                let cashInPeriod = 0;
                const purchPayMap = {};
                const purchRetMap = {};
                purchases.forEach(p => {
                    if (p.documentType === 'return' && p.status !== 'Open' && p.status !== 'Cancelled' && p.orderNo) {
                        purchRetMap[p.orderNo] = (purchRetMap[p.orderNo] || 0) + Math.abs(parseFloat(p.grandTotal) || 0);
                    }
                });
                cashbook.forEach(c => {
                    const isContra = c.ledgerId === 'contra-transfer' || c.ledgerId === 'internal-expense' || c.mode === 'Contra' || c.mode === 'Expense' || String(c.id || '').startsWith('contra-') || String(c.id || '').startsWith('exp-rec-');
                    if (isContra || !c.ledgerId) return;
                    if (c.type === 'in' && isDateInRange(c.date)) cashInPeriod += Math.abs(parseFloat(c.amount) || 0);
                    const pAmt = (c.type === 'out' ? 1 : -1) * (parseFloat(c.amount) || 0);
                    if (c.allocationMap && typeof c.allocationMap === 'object') {
                        Object.keys(c.allocationMap).forEach(k => {
                            const v = parseFloat(c.allocationMap[k]) || 0;
                            if (Math.abs(v) > 0) purchPayMap[`${c.ledgerId}_${k}`] = (purchPayMap[`${c.ledgerId}_${k}`] || 0) + v;
                        });
                    } else {
                        const refStr = c.invoiceRef || c.linkedInvoice || '';
                        if (refStr) {
                            const firstRef = String(refStr).split(',')[0].trim();
                            if (firstRef) purchPayMap[`${c.ledgerId}_${firstRef}`] = (purchPayMap[`${c.ledgerId}_${firstRef}`] || 0) + pAmt;
                        }
                    }
                });
                let pendingPayables = 0, unpaidBillCount = 0;
                purchases.forEach(p => {
                    if (p.status === 'Open' || p.status === 'Cancelled' || p.documentType === 'return' || p.status === 'Completed') return;
                    const refs = [...new Set([p.orderNo, p.poNo, p.invoiceNo, p.id].filter(Boolean))];
                    const paid = refs.reduce((s, r) => s + (purchPayMap[`${p.supplierId}_${r}`] || 0), 0) + refs.reduce((s, r) => s + (purchRetMap[r] || 0), 0);
                    const bal = Math.max(0, Math.abs(parseFloat(p.grandTotal) || 0) - paid);
                    if (bal > 0.01) { pendingPayables += bal; unpaidBillCount += 1; }
                });
                const topCusts = Object.entries(custMap).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
                const topProds = Object.entries(prodMap).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
                const topExps = Object.entries(expMap).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
                const odList = Array.isArray(window._overdueBucketList) ? window._overdueBucketList : [];
                const odTotal = odList.reduce((s, x) => s + (parseFloat(x.balance) || 0), 0);
                const allItems = ((window.UI.state.rawData && window.UI.state.rawData.items) || []).filter(i => (!activeFirmId || !i.firmId || String(i.firmId) === String(activeFirmId)) && !i.skipStockTracking);
                const outStock = allItems.filter(i => (parseFloat(i.stock) || 0) <= 0);
                const lowStock = allItems.filter(i => { const st = parseFloat(i.stock) || 0; const minSt = parseFloat(i.minStock) || 5; return st > 0 && st <= minSt; });
                const aov = invCount > 0 ? (d.totalSales / invCount) : 0;
                const grossMarginPct = d.netRevenue > 0 ? (d.grossMargin / d.netRevenue) * 100 : 0;
                const collRatePct = d.totalSales > 0 ? Math.min(999, (cashInPeriod / d.totalSales) * 100) : 0;
                const projMonthEnd = (d.dateFilter === 'month' && d.dailyRunRate > 0) ? (d.dailyRunRate * d.monthTotalDays) : 0;
                const actions = [];
                if (odList.length > 0) actions.push(`Follow up on ${odList.length} overdue invoice${odList.length === 1 ? '' : 's'} totaling ${fmtC(odTotal)}.`);
                if (outStock.length > 0 || lowStock.length > 0) actions.push(`Reorder ${outStock.length + lowStock.length} stock item${(outStock.length + lowStock.length) === 1 ? '' : 's'} (${[...outStock, ...lowStock].slice(0, 2).map(x => escAi(x.name)).join(', ')}).`);
                if (topCusts[0] && d.totalSales > 0 && ((topCusts[0][1] / d.totalSales) * 100) >= 35) actions.push(`High concentration: ${escAi(topCusts[0][0])} contributes ${((topCusts[0][1] / d.totalSales) * 100).toFixed(0)}% of period sales.`);
                if (d.expRatioPct >= 25 && d.totalSales > 0) actions.push(`Operating costs are ${d.expRatioPct.toFixed(1)}% of sales — review ${topExps[0] ? escAi(topExps[0][0]) : 'top expenses'}.`);
                if (actions.length === 0) actions.push(`Healthy margins (${d.netMarginPct.toFixed(1)}%) with no overdue or stock alerts.`);
                const paceBadge = d.growthPct !== null
                    ? `<span style="font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;background:${d.growthPct >= 0 ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)'};color:${d.growthPct >= 0 ? '#15803d' : '#dc2626'};">${d.growthPct >= 0 ? '+' : ''}${d.growthPct.toFixed(1)}% vs ${escAi(d.prevLabel)}</span>`
                    : `<span style="font-size:11px;font-weight:700;padding:3px 8px;border-radius:999px;background:var(--md-surface-variant);color:var(--md-text-muted);">${escAi(d.aiPeriodLabel)}</span>`;
                const renderRank = (arr, denom, color) => arr.length === 0 ? `<div style="font-size:12px;color:var(--md-text-muted);">No records in this period</div>` : arr.map(([name, val], i) => {
                    const pct = denom > 0 ? ((val / denom) * 100).toFixed(1) : '0.0';
                    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:5px 0;${i < arr.length - 1 ? 'border-bottom:1px solid var(--md-outline-variant);' : ''}"><span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12.5px;color:var(--md-on-surface);">${i + 1}. ${escAi(name)}</span><strong style="flex-shrink:0;font-size:12.5px;color:${color};font-variant-numeric:tabular-nums;">${fmtC(val)} <span style="font-weight:600;color:var(--md-text-muted);">(${pct}%)</span></strong></div>`;
                }).join('');
                const briefHtml = `<div id="sheet-ai-executive-brief" class="bottom-sheet drilldown-sheet hidden" data-no-swipe="true" data-remove-on-close="true"><div style="flex:1 1 auto;overflow-y:auto;background:var(--md-surface);position:relative;padding:0;"><div class="sheet-sticky-glass sheet-sticky-flush"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;"><div style="flex:1;min-width:0;"><strong style="display:block;font-size:17px;font-weight:700;color:var(--md-on-surface);">AI Executive Brief</strong><small style="display:block;font-size:11.5px;color:var(--md-text-muted);margin-top:2px;">${escAi(d.aiPeriodLabel)} • Fair Pace &amp; Health Audit</small></div><button type="button" class="tap-target drilldown-close-btn" aria-label="Close" onclick="if(window.UI) window.UI.closeBottomSheet('sheet-ai-executive-brief')"><span class="material-symbols-outlined" style="font-size:20px;font-weight:700;">close</span></button></div></div><div style="padding:14px 16px 28px 16px;display:flex;flex-direction:column;gap:12px;"><div class="m3-card tap-target" onclick="if(window.UI){window.UI.openChartDrilldown('sales');}" style="padding:14px 16px;border-radius:14px;border:1px solid var(--md-outline-variant);margin:0;cursor:pointer;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;"><strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:#16a34a;">Sales Pace &amp; Forecast</strong>${paceBadge}</div><strong style="display:block;font-size:20px;font-weight:800;color:var(--md-on-surface);font-variant-numeric:tabular-nums;">${fmtAi(d.totalSales)}</strong><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--md-outline-variant);font-size:12px;"><div><span style="color:var(--md-text-muted);display:block;">Invoices &amp; AOV</span><strong>${invCount} • ${fmtC(aov)}</strong></div><div><span style="color:var(--md-text-muted);display:block;">${projMonthEnd > 0 ? 'Month-End Est.' : 'Daily Run-Rate'}</span><strong>${projMonthEnd > 0 ? fmtC(projMonthEnd) : `${fmtC(d.dailyRunRate)}/day`}</strong></div><div><span style="color:var(--md-text-muted);display:block;">GST / Non-GST</span><strong>${fmtC(gstSales)} / ${fmtC(nonGstSales)}</strong></div><div><span style="color:var(--md-text-muted);display:block;">Prior Pace</span><strong>${d.prevSales > 0 ? fmtC(d.prevSales) : '—'}</strong></div></div>${d.fullPrevSales > 0 ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--md-outline-variant);"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;margin-bottom:6px;"><span style="color:var(--md-text-muted);">Target (${escAi(d.fullPrevLabel)}: ${fmtC(d.fullPrevSales)})</span><strong style="color:${d.totalSales >= d.fullPrevSales ? '#15803d' : '#dc2626'};">${d.totalSales >= d.fullPrevSales ? `+${fmtC(d.totalSales - d.fullPrevSales)} ahead` : `${fmtC(d.fullPrevSales - d.totalSales)} to beat`}</strong></div><div class="da-share-track"><span class="da-share-fill" style="width:${Math.min(100, Math.max(2, (d.totalSales / d.fullPrevSales) * 100)).toFixed(1)}%;background:${d.totalSales >= d.fullPrevSales ? '#16a34a' : '#6366f1'};"></span></div></div>` : ''}</div><div class="m3-card tap-target" onclick="if(window.app && window.app.openNetProfitModal){window.app.openNetProfitModal('True Net Profit');}" style="padding:14px 16px;border-radius:14px;border:1px solid var(--md-outline-variant);margin:0;cursor:pointer;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;"><strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:#6366f1;">Profitability Breakdown</strong><span style="font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;background:${d.trueNetProfit >= 0 ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)'};color:${d.trueNetProfit >= 0 ? '#15803d' : '#dc2626'};">${d.netMarginPct.toFixed(1)}% Net</span></div><strong style="display:block;font-size:20px;font-weight:800;color:${d.trueNetProfit >= 0 ? 'var(--md-success)' : 'var(--md-error)'};font-variant-numeric:tabular-nums;">${d.trueNetProfit < 0 ? '-' : ''}${fmtAi(Math.abs(d.trueNetProfit))}</strong><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--md-outline-variant);font-size:12px;"><div><span style="color:var(--md-text-muted);display:block;">Gross Margin</span><strong>${fmtC(d.grossMargin)} (${grossMarginPct.toFixed(1)}%)</strong></div><div><span style="color:var(--md-text-muted);display:block;">COGS</span><strong>${fmtC(d.cogs)}</strong></div><div><span style="color:var(--md-text-muted);display:block;">Operating Costs</span><strong>${fmtC(d.totalOperatingCosts)} (${d.expRatioPct.toFixed(1)}%)</strong></div><div><span style="color:var(--md-text-muted);display:block;">Purchases</span><strong>${fmtC(d.totalPurchases)}</strong></div></div></div><div class="m3-card tap-target" onclick="if(${odList.length} > 0 && window.app && window.app.openOverdueBucketModal){window.app.openOverdueBucketModal('Overdue Collections');}else if(window.UI){window.UI.openChartDrilldown('sales');}" style="padding:14px 16px;border-radius:14px;border:1px solid var(--md-outline-variant);margin:0;cursor:pointer;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;"><strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:${odList.length > 0 ? '#dc2626' : '#16a34a'};">Cash &amp; Collections</strong><span style="font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;background:${odList.length > 0 ? 'rgba(220,38,38,0.12)' : 'rgba(22,163,74,0.12)'};color:${odList.length > 0 ? '#dc2626' : '#15803d'};">${odList.length > 0 ? `${odList.length} Overdue` : 'All Clear'}</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;"><div><span style="color:var(--md-text-muted);display:block;">Overdue Dues</span><strong style="color:${odList.length > 0 ? 'var(--md-error)' : 'var(--md-on-surface)'};">${odList.length > 0 ? fmtC(odTotal) : '₹0'}</strong></div><div><span style="color:var(--md-text-muted);display:block;">Collection Rate</span><strong>${collRatePct.toFixed(0)}% (${fmtC(cashInPeriod)})</strong></div><div><span style="color:var(--md-text-muted);display:block;">Open Pipeline</span><strong>${d.openCount || 0} • ${fmtC(d.openOrders || 0)}</strong></div><div><span style="color:var(--md-text-muted);display:block;">Unpaid Purchases</span><strong>${unpaidBillCount} • ${fmtC(pendingPayables)}</strong></div></div></div><div class="m3-card" style="padding:14px 16px;border-radius:14px;border:1px solid var(--md-outline-variant);margin:0;"><strong style="display:block;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:#16a34a;margin-bottom:6px;">Top 3 Customers</strong>${renderRank(topCusts, d.totalSales, '#16a34a')}<strong style="display:block;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:var(--md-primary);margin:12px 0 6px 0;">Top 3 Products</strong>${renderRank(topProds, d.totalSales, 'var(--md-primary)')}<strong style="display:block;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:#dc2626;margin:12px 0 6px 0;">Top 3 Expenses</strong>${renderRank(topExps, d.totalExpenses, '#dc2626')}</div><div class="m3-card" style="padding:14px 16px;border-radius:14px;border:1px solid var(--md-outline-variant);margin:0;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;"><strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:#6366f1;">Actionable Recommendations</strong><span style="font-size:11px;font-weight:700;color:${(outStock.length + lowStock.length) > 0 ? '#d97706' : '#15803d'};">${outStock.length} Out • ${lowStock.length} Low Stock</span></div><div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;line-height:1.45;color:var(--md-on-surface);">${actions.map(a => `<div style="display:flex;gap:8px;align-items:flex-start;"><span style="color:#6366f1;font-weight:800;">•</span><span>${a}</span></div>`).join('')}</div></div></div></div></div>`;
                document.body.insertAdjacentHTML('beforeend', briefHtml);
                window.UI.openBottomSheet('sheet-ai-executive-brief', aiCard);
            };
            aiCard.onclick = () => { if (window._openAiExecutiveBrief) window._openAiExecutiveBrief(); };
        }
        // ==========================================

        // --- OVERDUE REMINDERS SAFELY INSIDE THE FUNCTION ---
        // ENTERPRISE FIX: O(1) Return Map to prevent Dashboard rendering from lagging on huge databases!
        const dashboardReturnMap = {};
        sales.forEach(d => {
            if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo && d.customerId) {
                const retKey = `${d.customerId}_${d.orderNo}`;
                dashboardReturnMap[retKey] = (dashboardReturnMap[retKey] || 0) + Math.abs(parseFloat(d.grandTotal) || 0);
            }
        });

        const overdueSales = sales.filter(s => {
            // 🚨 BUG FIX: Prevent Cancelled and manually Completed invoices from triggering false Overdue alarms!
            if (s.status === 'Open' || s.status === 'Unpaid' || s.status === 'Completed' || s.status === 'Cancelled' || s.documentType === 'return') return false;
            if (s.overdueDismissed === true) return false;
            
            // FIX: Check ALL references to catch cross-linked payments, and respect FIFO completion!
            const uniqueRefs = [...new Set([s.orderNo, s.invoiceNo, s.id].filter(Boolean))];
            const totalReceived = uniqueRefs.reduce((sum, ref) => sum + (paymentMap[`${s.customerId}_${ref}`] || 0), 0);
            
            // ENTERPRISE FIX: O(1) Instant Lookup instead of a nested loop!
            const returnTotal = uniqueRefs.reduce((sum, ref) => sum + (dashboardReturnMap[`${s.customerId}_${ref}`] || 0), 0);
            
            const balance = Math.max(0, (parseFloat(s.grandTotal) || 0) - totalReceived - returnTotal);
            // Consistent overdue threshold across Dashboard, Docs filter, and Universal Reports
            if (balance <= 0.01) return false;
            
            // 🚨 FIX: Start overdue calculation from Dispatched Date!
            const baseDate = s.shippedDate ? s.shippedDate : s.date;
            if (!baseDate) return false;
            // BULLETPROOF DATE MATH: Manually parse YYYY-MM-DD so old WebViews don't panic!
            const parts = baseDate.split('-'); 
            const invoiceDate = new Date(parts[0], parts[1] - 1, parts[2]); 
            
            // ENTERPRISE FIX: Safely recreate 'today' using the timezone-safe string!
            const tParts = todayStr.split('-');
            const todayDate = new Date(tParts[0], tParts[1] - 1, tParts[2]);
            
            const diffTime = todayDate - invoiceDate;
            if (diffTime < 0) return false; // Prevent future/post-dated invoices from being flagged!
            
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            const _odRaw = parseInt(localStorage.getItem('sollo_overdue_days'), 10);
            const overdueDaysLimit = Number.isNaN(_odRaw) ? 15 : Math.max(0, _odRaw);
            return diffDays > overdueDaysLimit;
        });

        // UPGRADE 2: Update Bottom Nav Notification Badge for Actionable Documents
        const pendingPurchases = purchases.filter(p => p.status === 'Open').length;
        const totalAlerts = overdueSales.length + pendingPurchases;
        const badgeEl = document.getElementById('badge-docs');
        if (badgeEl) {
            if (totalAlerts > 0) {
                badgeEl.innerText = totalAlerts;
                badgeEl.classList.remove('hidden');
            } else {
                badgeEl.classList.add('hidden');
            }
        }

        // UPGRADE 3: Native OS Home Screen App Badging
        if ('setAppBadge' in navigator) {
            if (totalAlerts > 0) {
                navigator.setAppBadge(totalAlerts).catch(e => console.error("Badging error", e));
            } else {
                navigator.clearAppBadge().catch(e => console.error("Badging clear error", e));
            }
        }

        const overdueContainer = document.getElementById('overdue-reminders-container');
        window._overdueBucketList = [];
        if (overdueContainer) {
            if (overdueSales.length > 0) {
                overdueContainer.classList.remove('hidden');
                const overdueItems = overdueSales.map(s => {
                    const uniqueRefs = [...new Set([s.orderNo, s.invoiceNo, s.id].filter(Boolean))];
                    const totalReceived = uniqueRefs.reduce((sum, ref) => sum + (paymentMap[`${s.customerId}_${ref}`] || 0), 0);
                    const returnTotal = uniqueRefs.reduce((sum, ref) => sum + (dashboardReturnMap[`${s.customerId}_${ref}`] || 0), 0);
                    const balance = Math.max(0, (parseFloat(s.grandTotal) || 0) - totalReceived - returnTotal);
                    const baseDate = s.shippedDate ? s.shippedDate : s.date;
                    const parts = baseDate.split('-');
                    const invoiceDate = new Date(parts[0], parts[1] - 1, parts[2]);
                    const tParts = todayStr.split('-');
                    const todayDate = new Date(tParts[0], tParts[1] - 1, tParts[2]);
                    const diffDays = Math.floor((todayDate - invoiceDate) / (1000 * 60 * 60 * 24));
                    const customer = (window.UI.state.rawData.ledgers || []).find(l => String(l.id) === String(s.customerId));
                    const phone = customer ? customer.phone : '';
                    const netBillTotal = Math.max(0, (parseFloat(s.grandTotal) || 0) - returnTotal);
                    const ovBill = (s.invoiceNo || '').trim();
                    const ovOrd = (s.orderNo || '').trim();
                    const ovDocNo = (ovBill && ovOrd && ovBill !== ovOrd) ? `${ovBill} • Ord: ${ovOrd}` : (ovBill || ovOrd || 'Draft');
                    return {
                        id: s.id,
                        customerName: s.customerName || 'Unknown Party',
                        docNo: ovDocNo,
                        date: s.date || '',
                        dateDisplay: (window.Utils && window.Utils.formatDateDisplay ? window.Utils.formatDateDisplay(s.date) : s.date) || 'Unknown Date',
                        diffDays,
                        balance,
                        billTotal: netBillTotal,
                        phone
                    };
                });
                window._overdueBucketList = overdueItems;
                const totalOverdueAmt = overdueItems.reduce((sum, x) => sum + x.balance, 0);
                const _odDashRaw = parseInt(localStorage.getItem('sollo_overdue_days'), 10);
                const _odDashDays = Number.isNaN(_odDashRaw) ? 15 : Math.max(0, _odDashRaw);
                const overdueTextEl = document.getElementById('overdue-text');
                if (overdueTextEl) overdueTextEl.innerText = `${overdueItems.length} invoice${overdueItems.length === 1 ? '' : 's'} pending over ${_odDashDays} days.`;
                document.getElementById('list-overdue').innerHTML = `
                    <div class="tap-target dash-fulfillment-row" onclick="if(window.app && window.app.openOverdueBucketModal) window.app.openOverdueBucketModal('Overdue Collections');" style="padding: 12px 16px; border-bottom: none !important; cursor: pointer;">
                        <span class="dash-fulfillment-label" style="gap: 12px;">
                            <span class="dash-stage-badge" style="background: rgba(186, 26, 26, 0.08); color: var(--md-error);">
                                <span class="material-symbols-outlined" style="font-size: 19px;">schedule</span>
                            </span>
                            <span style="font-weight: 700; font-size: 14.5px; color: var(--md-on-surface);">Pending &gt; ${_odDashDays} Days</span>
                        </span>
                        <span class="dash-fulfillment-value">
                            <span style="display: inline-flex; align-items: center; gap: 8px;">
                                <span style="font-size: 11px; color: var(--md-error); background: rgba(186, 26, 26, 0.08); padding: 2px 8px; border-radius: 999px; font-weight: 800;">${overdueItems.length} Overdue</span>
                                <strong style="font-size: 15px; color: var(--md-error); font-weight: 800; font-variant-numeric: tabular-nums;">₹${totalOverdueAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                            </span>
                        </span>
                    </div>`;
            } else {
                overdueContainer.classList.add('hidden');
            }
        }
        if (document.getElementById('sheet-overdue-bucket') && window.app && typeof window.app.openOverdueBucketModal === 'function') {
            window.app.openOverdueBucketModal(window._activeOverdueTitle || 'Overdue Collections', true);
        }

        const awaitingBanner = document.getElementById('home-awaiting-delivery-banner');
        const awaitingSub = document.getElementById('home-awaiting-delivery-sub');
        if (awaitingBanner && awaitingSub) {
            const pReceipts = (window.UI && window.UI.state && window.UI.state.rawData && window.UI.state.rawData.cashbook) || [];
            const pFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            const pRetMap = {};
            purchases.forEach(d => {
                if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo) {
                    const rk = `${String(d.supplierId || '')}_${String(d.orderNo)}`;
                    pRetMap[rk] = (pRetMap[rk] || 0) + Math.abs(parseFloat(d.grandTotal) || 0);
                }
            });
            const pBySuppRef = new Map();
            const pByAnyRef = new Map();
            purchases.forEach(d => {
                const sid = String(d.supplierId || '');
                const keys = [d.id, d.invoiceNo, d.poNo, d.orderNo].filter(Boolean).map(String);
                keys.forEach(k => {
                    if (!pBySuppRef.has(`${sid}_${k}`)) pBySuppRef.set(`${sid}_${k}`, d);
                    if (!pByAnyRef.has(k)) pByAnyRef.set(k, d);
                });
            });
            const pPayMap = {};
            pReceipts.forEach(r => {
                if (pFirmId && r.firmId !== pFirmId) return;
                const amt = parseFloat(r.amount) || 0;
                const imp = r.type === 'out' ? amt : -amt;
                const lRef = r.invoiceRef || r.linkedInvoice;
                if (lRef && imp > 0) {
                    const refs = String(lRef).split(',').map(x => x.trim()).filter(Boolean);
                    let rem = imp;
                    refs.forEach(ref => {
                        const ld = pBySuppRef.get(`${r.ledgerId || ''}_${ref}`) || pByAnyRef.get(ref) || purchases.find(d => String(d.id).endsWith(ref));
                        const uniquePRetRefs = [...new Set([ld?.orderNo, ld?.invoiceNo, ld?.poNo, ld?.id, ref].filter(Boolean).map(String))];
                        const retA = uniquePRetRefs.reduce((s, x) => s + (pRetMap[`${String(ld?.supplierId || r.ledgerId || '')}_${x}`] || 0), 0);
                        let ap = 0;
                        if (r.allocationMap && r.allocationMap[ref] !== undefined) {
                            ap = parseFloat(r.allocationMap[ref]) || 0;
                            rem -= ap;
                        } else {
                            const dt = ld ? Math.max(0, (parseFloat(ld.grandTotal) || 0) - retA) : (imp / refs.length);
                            ap = Math.min(dt, rem);
                            if (ap > 0) rem -= ap;
                        }
                        if (ap > 0) pPayMap[`${r.ledgerId}_${ref}`] = (pPayMap[`${r.ledgerId}_${ref}`] || 0) + ap;
                    });
                }
            });
            window._awaitingDeliveryList = [];
            let awaitingTotal = 0;
            purchases.forEach(p => {
                if (p.status !== 'Unpaid' || p.documentType === 'return') return;
                const uRefs = [...new Set([p.orderNo, p.invoiceNo, p.poNo, p.id].filter(Boolean).map(String))];
                const paidAmt = uRefs.reduce((s, ref) => s + (pPayMap[`${p.supplierId}_${ref}`] || 0), 0);
                const retAmt = uRefs.reduce((s, ref) => s + (pRetMap[`${String(p.supplierId || '')}_${ref}`] || 0), 0);
                const bal = Math.max(0, (parseFloat(p.grandTotal) || 0) - paidAmt - retAmt);
                if (bal <= 0.01) {
                    window._awaitingDeliveryList.push(p);
                    awaitingTotal += (parseFloat(p.grandTotal) || 0);
                }
            });
            const awaitingCount = window._awaitingDeliveryList.length;
            if (awaitingCount > 0) {
                awaitingBanner.classList.remove('hidden');
                awaitingSub.innerText = `${awaitingCount} ${awaitingCount === 1 ? 'bill' : 'bills'} • \u20B9${Math.round(awaitingTotal).toLocaleString('en-IN')} paid, awaiting goods`;
            } else {
                awaitingBanner.classList.add('hidden');
            }
            if (document.getElementById('sheet-awaiting-delivery') && window.app && typeof window.app.openAwaitingDeliveryModal === 'function') {
                window.app.openAwaitingDeliveryModal();
            }
        }
        // 🚨 SOLLO FIX: Trigger the Chart Engine to render the Financial Overview!
        if (typeof UI.updateChart === 'function') {
            UI.updateChart(totalSales, totalPurchases, totalExpenses);
        }
    }, // <-- ADDED THIS MISSING BRACKET AND COMMA!
    // ==========================================
    // NEW CODE: DYNAMIC CHART ENGINE
    // ==========================================
    chartInstance: null,
    chartMode: localStorage.getItem('sollo_dash_chart_mode') || 'summary',
    _chartHiddenSeries: {},
    setChartMode: (mode) => {
        const nextMode = (mode === 'trend' || mode === 'cashflow') ? mode : 'summary';
        if (UI.chartMode === nextMode) return;
        UI.chartMode = nextMode;
        try { localStorage.setItem('sollo_dash_chart_mode', UI.chartMode); } catch (e) {}
        UI._chartHiddenSeries = {};
        const container = document.querySelector('.dash-chart-container');
        const [s, p, e] = UI._lastChartData || [0, 0, 0];
        if (container) {
            container.classList.add('is-switching');
            clearTimeout(UI._chartSwitchTimer);
            UI._chartSwitchTimer = setTimeout(() => {
                UI.updateChart(s, p, e, false);
                requestAnimationFrame(() => container.classList.remove('is-switching'));
            }, 85);
        } else {
            UI.updateChart(s, p, e, false);
        }
    },
    _animateChartNetValue: (el, targetVal, instant = false) => {
        if (!el) return;
        if (UI._netRollRaf) { cancelAnimationFrame(UI._netRollRaf); UI._netRollRaf = null; }
        const end = parseFloat(targetVal) || 0;
        const start = typeof UI._lastNetVal === 'number' ? UI._lastNetVal : 0;
        UI._lastNetVal = end;
        if (instant || document.hidden || Math.abs(end - start) < 0.01) {
            el.textContent = UI._formatChartCurrency(end, false);
            return;
        }
        const duration = 280;
        const t0 = performance.now();
        const step = (now) => {
            const p = Math.min(1, (now - t0) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = UI._formatChartCurrency(start + (end - start) * eased, false);
            if (p < 1) UI._netRollRaf = requestAnimationFrame(step);
            else { UI._netRollRaf = null; el.textContent = UI._formatChartCurrency(end, false); }
        };
        UI._netRollRaf = requestAnimationFrame(step);
    },
    _getCrosshairPlugin: (isDark) => ({
        id: 'solloCrosshair',
        afterDatasetsDraw(chart) {
            const active = chart.tooltip && chart.tooltip._active;
            if (!active || !active.length) return;
            const x = active[0].element.x;
            const { top, bottom } = chart.chartArea;
            const c = chart.ctx;
            c.save();
            c.beginPath();
            c.setLineDash([4, 4]);
            c.lineWidth = 1.25;
            c.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(15, 23, 42, 0.28)';
            c.moveTo(x, top);
            c.lineTo(x, bottom);
            c.stroke();
            c.restore();
        }
    }),
    toggleChartSeries: (key) => {
        const mode = UI.chartMode;
        const keys = mode === 'cashflow' ? ['in', 'out'] : ['sales', 'purchases', 'expenses'];
        const currentlyHidden = !!UI._chartHiddenSeries[key];
        const visibleCount = keys.filter(k => !UI._chartHiddenSeries[k]).length;
        if (!currentlyHidden && visibleCount <= 1) return;
        UI._chartHiddenSeries[key] = !currentlyHidden;
        const [s, p, e] = UI._lastChartData || [0, 0, 0];
        UI.updateChart(s, p, e);
    },
    _renderChartLegend: (mode) => {
        const wrap = document.getElementById('dash-chart-legend-items');
        if (!wrap) return;
        const items = mode === 'cashflow'
            ? [{ key: 'in', label: 'Money In', color: '#146c2e' }, { key: 'out', label: 'Money Out', color: '#ba1a1a' }]
            : [{ key: 'sales', label: 'Sales', color: '#0061a4' }, { key: 'purchases', label: 'Purch', color: '#f57f17' }, { key: 'expenses', label: 'Exp', color: '#ba1a1a' }];
        wrap.innerHTML = items.map(it => {
            const hiddenCls = UI._chartHiddenSeries[it.key] ? ' is-hidden' : '';
            return `<button type="button" class="dash-legend-chip${hiddenCls}" onclick="if(window.UI) window.UI.toggleChartSeries('${it.key}')"><span style="width: 8px; height: 8px; border-radius: 50%; background: ${it.color}; display: inline-block;"></span>${it.label}</button>`;
        }).join('');
    },
    _formatChartCurrency: (value, compact = true) => {
        const num = parseFloat(value) || 0;
        const sign = num < 0 ? '-' : '';
        const abs = Math.abs(num);
        if (compact) {
            if (abs >= 10000000) return sign + '₹' + (abs / 10000000).toFixed(1) + 'Cr';
            if (abs >= 100000) return sign + '₹' + (abs / 100000).toFixed(1) + 'L';
            if (abs >= 1000) return sign + '₹' + (abs / 1000).toFixed(1) + 'k';
            return sign + '₹' + Math.round(abs);
        }
        return sign + '₹' + abs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    _getChartFilterStats: () => {
        const firmId = (window.app && window.app.state) ? window.app.state.firmId : null;
        const matchFirm = (r) => !firmId || !r.firmId || String(r.firmId) === String(firmId);
        const filterEl = document.getElementById('dashboard-date-filter');
        const filterVal = filterEl ? filterEl.value : 'month';
        const customMonthEl = document.getElementById('dashboard-custom-month');
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const curMonthKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
        const yDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        const yestStr = `${yDate.getFullYear()}-${pad(yDate.getMonth() + 1)}-${pad(yDate.getDate())}`;
        const pmDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const prevMonthKey = `${pmDate.getFullYear()}-${pad(pmDate.getMonth() + 1)}`;
        const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
        const fyStart = `${fyStartYear}-04-01`;
        const fyEnd = `${fyStartYear + 1}-03-31`;
        const inCurPeriod = (d) => {
            const ds = String(d || '').slice(0, 10);
            if (!ds) return false;
            if (filterVal === 'today') return ds === todayStr;
            if (filterVal === 'month') return ds.slice(0, 7) === curMonthKey;
            if (filterVal === 'last_month') return ds.slice(0, 7) === prevMonthKey;
            if (filterVal === 'custom' && customMonthEl && customMonthEl.value) return ds.slice(0, 7) === customMonthEl.value;
            if (filterVal === 'year' || filterVal === 'fy') return ds >= fyStart && ds <= fyEnd;
            return true;
        };
        const inPrevPeriod = (d) => {
            const ds = String(d || '').slice(0, 10);
            if (!ds) return false;
            if (filterVal === 'today') return ds === yestStr;
            if (filterVal === 'month') return ds.slice(0, 7) === prevMonthKey;
            return false;
        };
        const split = { salesGst: 0, salesNonGst: 0, purchGst: 0, purchNonGst: 0 };
        let prevSales = 0, prevPurch = 0, prevExp = 0;
        ((UI.state && UI.state.rawData && UI.state.rawData.sales) || []).forEach(s => {
            const pDate = window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date;
            if (!matchFirm(s) || s.status === 'Open' || s.status === 'Cancelled' || !pDate) return;
            const amt = (s.documentType === 'return' ? -1 : 1) * Math.abs(parseFloat(s.grandTotal) || 0);
            if (inCurPeriod(pDate)) {
                if (s.invoiceType === 'Non-GST') split.salesNonGst += amt;
                else split.salesGst += amt;
            }
            if (inPrevPeriod(pDate)) prevSales += amt;
        });
        ((UI.state && UI.state.rawData && UI.state.rawData.purchases) || []).forEach(p => {
            if (!matchFirm(p) || p.status === 'Open' || p.status === 'Cancelled' || !p.date) return;
            const amt = (p.documentType === 'return' ? -1 : 1) * Math.abs(parseFloat(p.grandTotal) || 0);
            if (inCurPeriod(p.date)) {
                if (p.invoiceType === 'Non-GST') split.purchNonGst += amt;
                else split.purchGst += amt;
            }
            if (inPrevPeriod(p.date)) prevPurch += amt;
        });
        ((UI.state && UI.state.rawData && UI.state.rawData.expenses) || []).forEach(e => {
            if (!matchFirm(e) || !e.date) return;
            if (inPrevPeriod(e.date)) prevExp += Math.abs(parseFloat(e.amount) || 0);
        });
        const hasPrev = filterVal === 'today' || filterVal === 'month';
        const prevLabel = filterVal === 'today' ? 'vs yest' : 'vs last mo';
        return { split, hasPrev, prevLabel, prevNet: prevSales - prevPurch - prevExp };
    },
    _getSixMonthTrendData: () => {
        const now = new Date();
        const months = [];
        const map = {};
        const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const entry = { key, label: names[d.getMonth()], sales: 0, salesGst: 0, salesNonGst: 0, purchases: 0, purchGst: 0, purchNonGst: 0, expenses: 0, cashIn: 0, cashOut: 0 };
            months.push(entry);
            map[key] = entry;
        }
        const prevDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        const prevPaceCutoff = `${months[4].key}-${String(Math.min(now.getDate(), prevDays)).padStart(2, '0')}`;
        const prevPace = { sales: 0, purchases: 0, expenses: 0, cashIn: 0, cashOut: 0 };
        const firmId = (window.app && window.app.state) ? window.app.state.firmId : null;
        const matchFirm = (r) => !firmId || !r.firmId || String(r.firmId) === String(firmId);
        ((UI.state && UI.state.rawData && UI.state.rawData.sales) || []).forEach(s => {
            const pDate = window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date;
            if (!matchFirm(s) || s.status === 'Open' || s.status === 'Cancelled' || !pDate) return;
            const dStr = String(pDate).slice(0, 10);
            const b = map[dStr.slice(0, 7)];
            if (b) {
                const amt = (s.documentType === 'return' ? -1 : 1) * Math.abs(parseFloat(s.grandTotal) || 0);
                b.sales += amt;
                if (s.invoiceType === 'Non-GST') b.salesNonGst += amt;
                else b.salesGst += amt;
                if (b === months[4] && dStr <= prevPaceCutoff) prevPace.sales += amt;
            }
        });
        ((UI.state && UI.state.rawData && UI.state.rawData.purchases) || []).forEach(p => {
            if (!matchFirm(p) || p.status === 'Open' || p.status === 'Cancelled' || !p.date) return;
            const dStr = String(p.date).slice(0, 10);
            const b = map[dStr.slice(0, 7)];
            if (b) {
                const amt = (p.documentType === 'return' ? -1 : 1) * Math.abs(parseFloat(p.grandTotal) || 0);
                b.purchases += amt;
                if (p.invoiceType === 'Non-GST') b.purchNonGst += amt;
                else b.purchGst += amt;
                if (b === months[4] && dStr <= prevPaceCutoff) prevPace.purchases += amt;
            }
        });
        ((UI.state && UI.state.rawData && UI.state.rawData.expenses) || []).forEach(e => {
            if (!matchFirm(e) || !e.date) return;
            const dStr = String(e.date).slice(0, 10);
            const b = map[dStr.slice(0, 7)];
            if (b) {
                const amt = Math.abs(parseFloat(e.amount) || 0);
                b.expenses += amt;
                b.cashOut += amt;
                if (b === months[4] && dStr <= prevPaceCutoff) {
                    prevPace.expenses += amt;
                    prevPace.cashOut += amt;
                }
            }
        });
        ((UI.state && UI.state.rawData && UI.state.rawData.cashbook) || []).forEach(r => {
            if (!matchFirm(r) || !r.date) return;
            const rid = String(r.id || '');
            const rMode = String(r.mode || '').toLowerCase();
            if (rid.startsWith('contra-') || rMode.includes('contra')) return;
            if (r.isAutoGenerated && !rid.startsWith('split-')) return;
            const dStr = String(r.date).slice(0, 10);
            const b = map[dStr.slice(0, 7)];
            if (b) {
                const amt = Math.abs(parseFloat(r.amount) || 0);
                if (r.type === 'in') b.cashIn += amt;
                else b.cashOut += amt;
                if (b === months[4] && dStr <= prevPaceCutoff) {
                    if (r.type === 'in') prevPace.cashIn += amt;
                    else prevPace.cashOut += amt;
                }
            }
        });
        const rnd = (n) => Math.round(n * 100) / 100;
        return {
            labels: months.map(m => m.label),
            sales: months.map(m => rnd(m.sales)),
            salesGst: months.map(m => rnd(m.salesGst)),
            salesNonGst: months.map(m => rnd(m.salesNonGst)),
            purchases: months.map(m => rnd(m.purchases)),
            purchGst: months.map(m => rnd(m.purchGst)),
            purchNonGst: months.map(m => rnd(m.purchNonGst)),
            expenses: months.map(m => rnd(m.expenses)),
            cashIn: months.map(m => rnd(m.cashIn)),
            cashOut: months.map(m => rnd(m.cashOut)),
            prevPace: {
                sales: rnd(prevPace.sales),
                purchases: rnd(prevPace.purchases),
                expenses: rnd(prevPace.expenses),
                cashIn: rnd(prevPace.cashIn),
                cashOut: rnd(prevPace.cashOut)
            }
        };
    },
    updateChart: (salesAmt, purchaseAmt, expenseAmt, skipAnim = false) => {
        let canvas = document.getElementById('dashboard-chart');
        if (!canvas) return;
        if (typeof Chart === 'undefined') {
            if (!window.chartRetryCount) window.chartRetryCount = 0;
            if (window.chartRetryCount < 10) {
                window.chartRetryCount++;
                setTimeout(() => {
                    if (window.UI && window.UI.updateChart) {
                        window.UI.updateChart(salesAmt, purchaseAmt, expenseAmt);
                    }
                }, 500);
            }
            return;
        }
        window.chartRetryCount = 0;
        try {
            if (Chart.register && Chart.registerables) {
                Chart.register(...Chart.registerables);
            }
            const mode = (UI.chartMode === 'trend' || UI.chartMode === 'cashflow') ? UI.chartMode : 'summary';
            document.querySelectorAll('.dash-chart-toggle-btn').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
            });
            UI._renderChartLegend(mode);
            const tapHint = document.getElementById('dash-chart-tap-hint');
            if (tapHint) tapHint.textContent = mode === 'summary' ? 'Tap bar to open' : '6M view';
            const container = canvas.parentElement;
            const cWidth = container ? container.clientWidth : 0;
            const cHeight = container ? container.clientHeight : 0;
            UI._lastChartData = [salesAmt, purchaseAmt, expenseAmt];
            if (document.hidden || cWidth < 100 || cHeight < 100) {
                UI._pendingChartData = [salesAmt, purchaseAmt, expenseAmt];
                return;
            }
            UI._pendingChartData = null;
            const isDark = document.body.classList.contains('dark-mode');
            if (UI.chartInstance) {
                try { UI.chartInstance.destroy(); } catch (e) {}
                UI.chartInstance = null;
            }
            const freshCanvas = document.createElement('canvas');
            freshCanvas.id = 'dashboard-chart';
            canvas.replaceWith(freshCanvas);
            const ctx = freshCanvas.getContext('2d');
            UI._chartDarkMode = isDark;
            UI._clearChartTooltip = () => {
                clearTimeout(UI._chartTooltipTimer);
                if (!UI.chartInstance) return;
                try {
                    UI.chartInstance.setActiveElements([]);
                    if (UI.chartInstance.tooltip && typeof UI.chartInstance.tooltip.setActiveElements === 'function') {
                        UI.chartInstance.tooltip.setActiveElements([], { x: 0, y: 0 });
                    }
                    UI.chartInstance.update('none');
                } catch (e) {}
            };
            freshCanvas.addEventListener('touchstart', (ev) => {
                clearTimeout(UI._chartTooltipTimer);
                const t = ev.touches && ev.touches[0];
                freshCanvas._tx = t ? t.clientX : 0;
                freshCanvas._ty = t ? t.clientY : 0;
                freshCanvas._wasDrag = false;
            }, { passive: true });
            freshCanvas.addEventListener('touchmove', (ev) => {
                const t = ev.touches && ev.touches[0];
                if (!t) return;
                if (Math.abs(t.clientX - (freshCanvas._tx || 0)) > 10 || Math.abs(t.clientY - (freshCanvas._ty || 0)) > 10) {
                    freshCanvas._wasDrag = true;
                    UI._clearChartTooltip();
                }
            }, { passive: true });
            freshCanvas.addEventListener('touchend', () => {
                clearTimeout(UI._chartTooltipTimer);
                UI._chartTooltipTimer = setTimeout(() => UI._clearChartTooltip(), 2500);
            }, { passive: true });
            if (!UI._chartDismissBound) {
                UI._chartDismissBound = true;
                const mc = document.querySelector('.main-content');
                if (mc) mc.addEventListener('scroll', () => { if (UI._clearChartTooltip) UI._clearChartTooltip(); }, { passive: true });
                document.addEventListener('touchstart', (ev) => {
                    if (ev.target && ev.target.id !== 'dashboard-chart' && UI._clearChartTooltip) UI._clearChartTooltip();
                }, { passive: true });
            }
            const gradH = Math.max(140, cHeight || 210);
            const gridColor = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.07)';
            const textColor = isDark ? '#c3c7cf' : '#64748b';
            const valueColor = isDark ? '#e2e8f0' : '#0f172a';
            const trendData = (mode === 'trend' || mode === 'cashflow') ? UI._getSixMonthTrendData() : null;
            const filterStats = mode === 'summary' ? UI._getChartFilterStats() : null;
            let netVal = 0;
            let marginPct = 0;
            let deltaPct = null;
            let deltaLabel = '';
            const netLabelEl = document.getElementById('dash-chart-net-label');
            if (mode === 'cashflow') {
                const totalIn = trendData.cashIn.reduce((a, b) => a + b, 0);
                const totalOut = trendData.cashOut.reduce((a, b) => a + b, 0);
                netVal = totalIn - totalOut;
                marginPct = totalIn > 0 ? ((netVal / totalIn) * 100) : 0;
                const curMoNet = (trendData.cashIn[5] || 0) - (trendData.cashOut[5] || 0);
                const prevMoNet = trendData.prevPace ? (trendData.prevPace.cashIn - trendData.prevPace.cashOut) : ((trendData.cashIn[4] || 0) - (trendData.cashOut[4] || 0));
                if (Math.abs(prevMoNet) > 0.01) {
                    deltaPct = ((curMoNet - prevMoNet) / Math.abs(prevMoNet)) * 100;
                    deltaLabel = 'vs last mo pace';
                }
                if (netLabelEl) netLabelEl.textContent = '6M Net Cashflow (In − Out)';
            } else if (mode === 'trend') {
                const netSales = trendData.sales.reduce((a, b) => a + b, 0);
                const netPurch = trendData.purchases.reduce((a, b) => a + b, 0);
                const netExp = trendData.expenses.reduce((a, b) => a + b, 0);
                netVal = netSales - netPurch - netExp;
                marginPct = netSales > 0 ? ((netVal / netSales) * 100) : 0;
                const curMoNet = (trendData.sales[5] || 0) - (trendData.purchases[5] || 0) - (trendData.expenses[5] || 0);
                const prevMoNet = trendData.prevPace ? (trendData.prevPace.sales - trendData.prevPace.purchases - trendData.prevPace.expenses) : ((trendData.sales[4] || 0) - (trendData.purchases[4] || 0) - (trendData.expenses[4] || 0));
                if (Math.abs(prevMoNet) > 0.01) {
                    deltaPct = ((curMoNet - prevMoNet) / Math.abs(prevMoNet)) * 100;
                    deltaLabel = 'vs last mo pace';
                }
                if (netLabelEl) netLabelEl.textContent = '6M Net Flow';
            } else {
                const sVal = parseFloat(salesAmt) || 0;
                const pVal = parseFloat(purchaseAmt) || 0;
                const eVal = parseFloat(expenseAmt) || 0;
                netVal = sVal - pVal - eVal;
                marginPct = sVal > 0 ? ((netVal / sVal) * 100) : 0;
                if (filterStats.hasPrev && Math.abs(filterStats.prevNet) > 0.01) {
                    deltaPct = ((netVal - filterStats.prevNet) / Math.abs(filterStats.prevNet)) * 100;
                    deltaLabel = filterStats.prevLabel;
                }
                if (netLabelEl) netLabelEl.textContent = 'Net Flow (Sales − Purch − Exp)';
            }
            const netValEl = document.getElementById('dash-chart-net-val');
            const marginPillEl = document.getElementById('dash-chart-margin-pill');
            const deltaPillEl = document.getElementById('dash-chart-delta-pill');
            if (netValEl) {
                UI._animateChartNetValue(netValEl, netVal, skipAnim);
                netValEl.style.color = netVal >= 0 ? 'var(--md-success)' : 'var(--md-error)';
            }
            if (marginPillEl) {
                marginPillEl.textContent = (marginPct >= 0 ? '+' : '') + marginPct.toFixed(1) + '%';
                marginPillEl.classList.toggle('is-negative', netVal < 0);
            }
            if (deltaPillEl) {
                if (deltaPct !== null && Number.isFinite(deltaPct)) {
                    const arrow = deltaPct >= 0 ? '↑ +' : '↓ ';
                    deltaPillEl.textContent = `${arrow}${deltaPct.toFixed(1)}% ${deltaLabel}`;
                    deltaPillEl.classList.toggle('is-negative', deltaPct < 0);
                    deltaPillEl.style.display = 'inline-flex';
                } else {
                    deltaPillEl.style.display = 'none';
                }
            }
            if (mode === 'cashflow') {
                const inArea = ctx.createLinearGradient(0, 0, 0, gradH);
                inArea.addColorStop(0, isDark ? 'rgba(34, 197, 94, 0.28)' : 'rgba(20, 108, 46, 0.22)');
                inArea.addColorStop(1, 'rgba(20, 108, 46, 0.0)');
                const outArea = ctx.createLinearGradient(0, 0, 0, gradH);
                outArea.addColorStop(0, isDark ? 'rgba(239, 68, 68, 0.22)' : 'rgba(186, 26, 26, 0.16)');
                outArea.addColorStop(1, 'rgba(186, 26, 26, 0.0)');
                const cfDatasets = [];
                if (!UI._chartHiddenSeries.in) {
                    cfDatasets.push({
                        label: 'Money In',
                        data: trendData.cashIn,
                        borderColor: '#146c2e',
                        backgroundColor: inArea,
                        fill: true,
                        tension: 0.36,
                        borderWidth: 2.5,
                        pointRadius: 3.5,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#146c2e'
                    });
                }
                if (!UI._chartHiddenSeries.out) {
                    cfDatasets.push({
                        label: 'Money Out',
                        data: trendData.cashOut,
                        borderColor: '#ba1a1a',
                        backgroundColor: outArea,
                        fill: true,
                        tension: 0.36,
                        borderWidth: 2.2,
                        pointRadius: 3.5,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#ba1a1a'
                    });
                }
                UI.chartInstance = new Chart(ctx, {
                    type: 'line',
                    data: { labels: trendData.labels, datasets: cfDatasets },
                    plugins: [UI._getCrosshairPlugin(isDark)],
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        animation: skipAnim ? false : { duration: 520, easing: 'easeOutQuart', delay: (c) => c.type === 'data' ? c.dataIndex * 45 : 0 },
                        interaction: { mode: 'index', intersect: false },
                        layout: { padding: { top: 8, right: 6, bottom: 0, left: 0 } },
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                backgroundColor: '#0f172a',
                                titleFont: { size: 12, weight: 'bold', family: 'Inter, sans-serif' },
                                bodyFont: { size: 12.5, weight: '600', family: 'Inter, sans-serif' },
                                padding: 10,
                                cornerRadius: 10,
                                usePointStyle: true,
                                callbacks: {
                                    label: (context) => ` ${context.dataset.label}: ${UI._formatChartCurrency(context.raw, false)}`,
                                    afterBody: (items) => {
                                        if (!items || !items.length) return '';
                                        const idx = items[0].dataIndex;
                                        const netM = (trendData.cashIn[idx] || 0) - (trendData.cashOut[idx] || 0);
                                        return `Net: ${UI._formatChartCurrency(netM, false)}`;
                                    }
                                }
                            }
                        },
                        scales: {
                            x: {
                                grid: { display: false },
                                border: { display: false },
                                ticks: { font: { size: 11.5, weight: '700', family: 'Inter, sans-serif' }, color: textColor }
                            },
                            y: {
                                beginAtZero: true,
                                suggestedMax: 100,
                                border: { display: false, dash: [4, 4] },
                                grid: { color: gridColor },
                                ticks: {
                                    maxTicksLimit: 5,
                                    callback: (value) => UI._formatChartCurrency(value, true),
                                    font: { size: 11, family: 'Inter, sans-serif' },
                                    color: textColor
                                }
                            }
                        }
                    }
                });
                return;
            }
            if (mode === 'trend') {
                const salesArea = ctx.createLinearGradient(0, 0, 0, gradH);
                salesArea.addColorStop(0, isDark ? 'rgba(59, 130, 246, 0.30)' : 'rgba(0, 97, 164, 0.22)');
                salesArea.addColorStop(1, 'rgba(0, 97, 164, 0.0)');
                const trendDatasets = [];
                if (!UI._chartHiddenSeries.sales) {
                    trendDatasets.push({
                        label: 'Sales',
                        _key: 'sales',
                        data: trendData.sales,
                        borderColor: '#0061a4',
                        backgroundColor: salesArea,
                        fill: true,
                        tension: 0.36,
                        borderWidth: 2.5,
                        pointRadius: 3.5,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#0061a4'
                    });
                }
                if (!UI._chartHiddenSeries.purchases) {
                    trendDatasets.push({
                        label: 'Purchases',
                        _key: 'purchases',
                        data: trendData.purchases,
                        borderColor: '#f57f17',
                        backgroundColor: 'transparent',
                        fill: false,
                        tension: 0.36,
                        borderWidth: 2.2,
                        pointRadius: 3,
                        pointHoverRadius: 5,
                        pointBackgroundColor: '#f57f17'
                    });
                }
                if (!UI._chartHiddenSeries.expenses) {
                    trendDatasets.push({
                        label: 'Expenses',
                        _key: 'expenses',
                        data: trendData.expenses,
                        borderColor: '#ba1a1a',
                        backgroundColor: 'transparent',
                        fill: false,
                        tension: 0.36,
                        borderWidth: 2,
                        borderDash: [4, 3],
                        pointRadius: 3,
                        pointHoverRadius: 5,
                        pointBackgroundColor: '#ba1a1a'
                    });
                }
                UI.chartInstance = new Chart(ctx, {
                    type: 'line',
                    data: { labels: trendData.labels, datasets: trendDatasets },
                    plugins: [UI._getCrosshairPlugin(isDark)],
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        animation: skipAnim ? false : { duration: 520, easing: 'easeOutQuart', delay: (c) => c.type === 'data' ? c.dataIndex * 45 : 0 },
                        interaction: { mode: 'index', intersect: false },
                        layout: { padding: { top: 8, right: 6, bottom: 0, left: 0 } },
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                backgroundColor: '#0f172a',
                                titleFont: { size: 12, weight: 'bold', family: 'Inter, sans-serif' },
                                bodyFont: { size: 12, weight: '600', family: 'Inter, sans-serif' },
                                padding: 10,
                                cornerRadius: 10,
                                usePointStyle: true,
                                callbacks: {
                                    label: (context) => {
                                        const idx = context.dataIndex;
                                        const k = context.dataset._key;
                                        const base = ` ${context.dataset.label}: ${UI._formatChartCurrency(context.raw, false)}`;
                                        if (k === 'sales') {
                                            return [base, `   GST ${UI._formatChartCurrency(trendData.salesGst[idx], true)} | Non-GST ${UI._formatChartCurrency(trendData.salesNonGst[idx], true)}`];
                                        }
                                        if (k === 'purchases') {
                                            return [base, `   GST ${UI._formatChartCurrency(trendData.purchGst[idx], true)} | Non-GST ${UI._formatChartCurrency(trendData.purchNonGst[idx], true)}`];
                                        }
                                        return base;
                                    },
                                    afterBody: (items) => {
                                        if (!items || !items.length) return '';
                                        const idx = items[0].dataIndex;
                                        const netM = (trendData.sales[idx] || 0) - (trendData.purchases[idx] || 0) - (trendData.expenses[idx] || 0);
                                        return `Net: ${UI._formatChartCurrency(netM, false)}`;
                                    }
                                }
                            }
                        },
                        scales: {
                            x: {
                                grid: { display: false },
                                border: { display: false },
                                ticks: { font: { size: 11.5, weight: '700', family: 'Inter, sans-serif' }, color: textColor }
                            },
                            y: {
                                beginAtZero: true,
                                suggestedMax: 100,
                                border: { display: false, dash: [4, 4] },
                                grid: { color: gridColor },
                                ticks: {
                                    maxTicksLimit: 5,
                                    callback: (value) => UI._formatChartCurrency(value, true),
                                    font: { size: 11, family: 'Inter, sans-serif' },
                                    color: textColor
                                }
                            }
                        }
                    }
                });
                return;
            }
            const gradientSales = ctx.createLinearGradient(0, 0, 0, gradH);
            gradientSales.addColorStop(0, 'rgba(0, 97, 164, 0.95)');
            gradientSales.addColorStop(1, 'rgba(0, 97, 164, 0.22)');
            const gradientPurchases = ctx.createLinearGradient(0, 0, 0, gradH);
            gradientPurchases.addColorStop(0, 'rgba(245, 127, 23, 0.95)');
            gradientPurchases.addColorStop(1, 'rgba(245, 127, 23, 0.22)');
            const gradientExpenses = ctx.createLinearGradient(0, 0, 0, gradH);
            gradientExpenses.addColorStop(0, 'rgba(186, 26, 26, 0.95)');
            gradientExpenses.addColorStop(1, 'rgba(186, 26, 26, 0.22)');
            const barEntries = [
                { key: 'sales', label: 'Sales', value: salesAmt, bg: gradientSales, border: '#0061a4' },
                { key: 'purchases', label: 'Purchases', value: purchaseAmt, bg: gradientPurchases, border: '#f57f17' },
                { key: 'expenses', label: 'Expenses', value: expenseAmt, bg: gradientExpenses, border: '#ba1a1a' }
            ].filter(b => !UI._chartHiddenSeries[b.key]);
            const barValueLabelsPlugin = {
                id: 'solloBarValueLabels',
                afterDatasetsDraw(chart) {
                    const { ctx: c } = chart;
                    const meta = chart.getDatasetMeta(0);
                    if (!meta || !meta.data) return;
                    c.save();
                    c.font = '700 11px Inter, sans-serif';
                    c.fillStyle = valueColor;
                    c.textAlign = 'center';
                    c.textBaseline = 'bottom';
                    meta.data.forEach((bar, idx) => {
                        const raw = chart.data.datasets[0].data[idx];
                        const label = UI._formatChartCurrency(raw, true);
                        const yPos = Math.max(14, bar.y - 6);
                        c.fillText(label, bar.x, yPos);
                    });
                    c.restore();
                }
            };
            UI.chartInstance = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: barEntries.map(b => b.label),
                    datasets: [{
                        label: 'Amount (₹)',
                        data: barEntries.map(b => b.value),
                        backgroundColor: barEntries.map(b => b.bg),
                        borderColor: barEntries.map(b => b.border),
                        borderWidth: { top: 2, right: 0, bottom: 0, left: 0 },
                        borderRadius: 10,
                        borderSkipped: false,
                        barPercentage: 0.48,
                        minBarLength: 8
                    }]
                },
                plugins: [barValueLabelsPlugin],
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: skipAnim ? false : { duration: 480, easing: 'easeOutQuart', delay: (c) => c.type === 'data' ? c.dataIndex * 75 : 0 },
                    interaction: { mode: 'index', intersect: false },
                    layout: { padding: { top: 22, right: 4, bottom: 0, left: 0 } },
                    onClick: (event, elements, chart) => {
                        if (freshCanvas._wasDrag) { freshCanvas._wasDrag = false; return; }
                        const hits = (chart && typeof chart.getElementsAtEventForMode === 'function')
                            ? chart.getElementsAtEventForMode(event, 'index', { intersect: false }, true)
                            : elements;
                        if (!hits || !hits.length) return;
                        const entry = barEntries[hits[0].index];
                        if (!entry) return;
                        if (window.UI && typeof window.UI.openChartDrilldown === 'function') {
                            window.UI.openChartDrilldown(entry.key);
                        }
                    },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: '#0f172a',
                            titleFont: { size: 12, family: 'Inter, sans-serif' },
                            bodyFont: { size: 13, weight: 'bold', family: 'Inter, sans-serif' },
                            padding: 12,
                            cornerRadius: 8,
                            displayColors: false,
                            callbacks: {
                                label: (context) => {
                                    const entry = barEntries[context.dataIndex];
                                    const totalLine = UI._formatChartCurrency(context.raw, false);
                                    if (entry && entry.key === 'sales') {
                                        return [totalLine, `GST: ${UI._formatChartCurrency(filterStats.split.salesGst, false)}`, `Non-GST: ${UI._formatChartCurrency(filterStats.split.salesNonGst, false)}`];
                                    }
                                    if (entry && entry.key === 'purchases') {
                                        return [totalLine, `GST: ${UI._formatChartCurrency(filterStats.split.purchGst, false)}`, `Non-GST: ${UI._formatChartCurrency(filterStats.split.purchNonGst, false)}`];
                                    }
                                    return totalLine;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { display: false },
                            border: { display: false },
                            ticks: { font: { size: 12, weight: '700', family: 'Inter, sans-serif' }, color: textColor }
                        },
                        y: {
                            beginAtZero: true,
                            suggestedMax: 100,
                            border: { display: false, dash: [4, 4] },
                            grid: { color: gridColor },
                            ticks: {
                                maxTicksLimit: 5,
                                callback: (value) => UI._formatChartCurrency(value, true),
                                font: { size: 11, family: 'Inter, sans-serif' },
                                color: textColor
                            }
                        }
                    }
                }
            });
        } catch (error) {
            console.error("Chart Rendering Error:", error);
        }
    },
    openChartDrilldown: (metricKey) => {
        const key = (metricKey === 'purchases' || metricKey === 'expenses') ? metricKey : 'sales';
        const prev = document.getElementById('sheet-chart-drilldown');
        if (prev) prev.remove();
        const firmId = (window.app && window.app.state) ? window.app.state.firmId : null;
        const matchFirm = (r) => !firmId || !r.firmId || String(r.firmId) === String(firmId);
        const filterEl = document.getElementById('dashboard-date-filter');
        const filterVal = filterEl ? filterEl.value : 'month';
        const customVal = document.getElementById('dashboard-custom-month') ? document.getElementById('dashboard-custom-month').value : '';
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const todayStr = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const curMonthKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
        const pmDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const prevMonthKey = `${pmDate.getFullYear()}-${pad(pmDate.getMonth() + 1)}`;
        const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
        const fyStart = `${fyStartYear}-04-01`;
        const fyEnd = `${fyStartYear + 1}-03-31`;
        const inPeriod = (d) => {
            const ds = String(d || '').slice(0, 10);
            if (!ds) return false;
            if (filterVal === 'today') return ds === todayStr;
            if (filterVal === 'month') return ds.slice(0, 7) === curMonthKey;
            if (filterVal === 'last_month') return ds.slice(0, 7) === prevMonthKey;
            if (filterVal === 'custom' && customVal) return ds.slice(0, 7) === customVal;
            if (filterVal === 'year' || filterVal === 'fy') return ds >= fyStart && ds <= fyEnd;
            return true;
        };
        const periodMap = { today: 'Today', month: 'This Month', last_month: 'Last Month', year: 'This Year', fy: 'This Year', all: 'All Time' };
        let periodLabel = periodMap[filterVal] || 'All Time';
        if (filterVal === 'custom' && customVal) {
            const [cy, cm] = customVal.split('-').map(Number);
            const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            periodLabel = `${mNames[cm - 1] || ''} ${cy}`;
        }
        const esc = (t) => (window.Utils && window.Utils.sanitizeHTML) ? window.Utils.sanitizeHTML(t) : String(t || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
        const qEsc = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        const fmt = (n) => `₹${(parseFloat(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        const fmtDate = (d) => (window.Utils && window.Utils.formatDateDisplay && d) ? window.Utils.formatDateDisplay(d) : (d || '-');
        const cfg = key === 'sales'
            ? { title: 'Sales Analysis', color: '#16a34a', topTitle: 'Top 5 Customers', empty: 'No sales recorded for this period.' }
            : (key === 'purchases'
                ? { title: 'Purchase Analysis', color: '#2563eb', topTitle: 'Top 5 Suppliers', empty: 'No purchases recorded for this period.' }
                : { title: 'Expense Analysis', color: '#dc2626', topTitle: 'Top 5 Categories', empty: 'No expenses recorded for this period.' });
        const raw = (UI.state && UI.state.rawData) ? UI.state.rawData : {};
        const recs = [];
        const groupMap = {};
        let totalAmt = 0, gstAmt = 0, nonGstAmt = 0, pendingCount = 0;
        if (key === 'sales') {
            (raw.sales || []).forEach(s => {
                const pDate = window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date;
                if (!matchFirm(s) || s.status === 'Open' || s.status === 'Cancelled' || !inPeriod(pDate)) return;
                const isRet = s.documentType === 'return';
                const amt = (isRet ? -1 : 1) * Math.abs(parseFloat(s.grandTotal) || 0);
                totalAmt += amt;
                if (s.invoiceType === 'Non-GST') nonGstAmt += amt; else gstAmt += amt;
                if (!isRet && (s.status === 'Unpaid' || s.status === 'Partial')) pendingCount += 1;
                const party = String(s.customerName || 'Walk-in Customer').trim();
                const docNo = String(s.invoiceNo || s.orderNo || 'Invoice').trim();
                const st = isRet ? 'Credit Note' : (s.status || 'Invoice');
                if (!groupMap[party]) groupMap[party] = { name: party, total: 0, count: 0 };
                groupMap[party].total += amt;
                groupMap[party].count += 1;
                recs.push({ id: s.id, docType: 'sales', title: party, sub: `${docNo} • ${st}`, date: pDate || '', amount: amt, isReturn: isRet, group: party });
            });
        } else if (key === 'purchases') {
            (raw.purchases || []).forEach(p => {
                if (!matchFirm(p) || p.status === 'Open' || p.status === 'Cancelled' || !inPeriod(p.date)) return;
                const isRet = p.documentType === 'return';
                const amt = (isRet ? -1 : 1) * Math.abs(parseFloat(p.grandTotal) || 0);
                totalAmt += amt;
                if (p.invoiceType === 'Non-GST') nonGstAmt += amt; else gstAmt += amt;
                if (!isRet && (p.status === 'Unpaid' || p.status === 'Partial')) pendingCount += 1;
                const party = String(p.supplierName || 'Unknown Supplier').trim();
                const docNo = String(p.invoiceNo || p.poNo || p.orderNo || 'Bill').trim();
                const st = isRet ? 'Debit Note' : (p.status === 'Unpaid' ? 'Not Received' : (p.status === 'Shipped' ? 'Received' : (p.status || 'Bill')));
                if (!groupMap[party]) groupMap[party] = { name: party, total: 0, count: 0 };
                groupMap[party].total += amt;
                groupMap[party].count += 1;
                recs.push({ id: p.id, docType: 'purchase', title: party, sub: `${docNo} • ${st}`, date: p.date || '', amount: amt, isReturn: isRet, group: party });
            });
        } else {
            (raw.expenses || []).forEach(e => {
                if (!matchFirm(e) || !inPeriod(e.date)) return;
                const amt = Math.abs(parseFloat(e.amount) || 0);
                totalAmt += amt;
                const cat = String(e.category || 'Uncategorized').trim();
                const expNo = String(e.expenseNo || '').trim();
                const note = String(e.notes || e.description || e.title || '').trim();
                const title = expNo && note ? `${expNo} • ${note}` : (note || expNo || cat);
                const mode = String(e.paymentMode || e.mode || 'Cash').trim();
                if (!groupMap[cat]) groupMap[cat] = { name: cat, total: 0, count: 0 };
                groupMap[cat].total += amt;
                groupMap[cat].count += 1;
                recs.push({ id: e.id || '', docType: 'expense', title, sub: `${cat} • ${mode}`, date: e.date || '', amount: amt, isReturn: false, group: cat });
            });
        }
        recs.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        const topList = Object.values(groupMap).filter(g => g.total > 0).sort((a, b) => b.total - a.total).slice(0, 5);
        const topMax = Math.max(1, ...topList.map(g => g.total));
        const kpiPills = key === 'expenses'
            ? `<span style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:var(--md-surface);border:1px solid var(--md-outline-variant);color:var(--md-on-surface);">Avg: ${UI._formatChartCurrency(recs.length ? totalAmt / recs.length : 0, true)}</span><span style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:var(--md-surface);border:1px solid var(--md-outline-variant);color:var(--md-text-muted);">Top: ${topList[0] ? `${esc(topList[0].name)} (${totalAmt > 0 ? Math.round((topList[0].total / totalAmt) * 100) : 0}%)` : '—'}</span>`
            : `<span style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:var(--md-surface);border:1px solid var(--md-outline-variant);color:var(--md-on-surface);">GST: ${UI._formatChartCurrency(gstAmt, true)}</span><span style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:var(--md-surface);border:1px solid var(--md-outline-variant);color:var(--md-text-muted);">Non-GST: ${UI._formatChartCurrency(nonGstAmt, true)}</span>${pendingCount > 0 ? `<span style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:rgba(220,38,38,0.1);color:var(--md-error);">${pendingCount} Pending</span>` : ''}`;
        const topHtml = topList.length === 0 ? '' : `<div style="padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); background: var(--md-surface);"><strong style="display: block; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; color: ${cfg.color}; margin-bottom: 8px;">${cfg.topTitle} (Tap to Filter)</strong>${topList.map((g, idx) => {
            const pct = totalAmt > 0 ? ((g.total / totalAmt) * 100).toFixed(1) : '0.0';
            const barW = Math.max(4, Math.min(100, (g.total / topMax) * 100)).toFixed(1);
            const sName = qEsc(g.name);
            return `<div class="tap-target" onclick="const inp=document.getElementById('chart-dd-search-input');if(inp){inp.value='${sName}';if(window._filterChartDrilldown)window._filterChartDrilldown('${sName}');}" style="display:flex;flex-direction:column;gap:5px;padding:7px 0;${idx < topList.length - 1 ? 'border-bottom:1px solid var(--md-outline-variant);' : ''}cursor:pointer;"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;"><div style="flex:1;min-width:0;"><strong style="display:block;font-size:13.5px;font-weight:600;color:var(--md-on-surface);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${idx + 1}. ${esc(g.name)}</strong><small style="display:block;font-size:11px;color:var(--md-text-muted);">${g.count} ${g.count === 1 ? 'entry' : 'entries'} • ${pct}%</small></div><strong style="flex-shrink:0;font-size:13.5px;font-weight:800;color:${cfg.color};font-variant-numeric:tabular-nums;">${fmt(g.total)}</strong></div><div class="da-share-track"><span class="da-share-fill" style="width:${barW}%;background:${cfg.color};"></span></div></div>`;
        }).join('')}</div>`;
        const renderRows = (list) => {
            if (!list || list.length === 0) return `<div style="padding: 28px 16px; text-align: center; font-size: 13px; color: var(--md-text-muted);">${cfg.empty}</div>`;
            return list.map(r => {
                const rId = qEsc(r.id);
                const rowClick = (r.docType === 'sales' || r.docType === 'purchase')
                    ? `if(window.openInvoiceOverview) window.openInvoiceOverview('${r.docType}', '${rId}')`
                    : (r.docType === 'expense' && r.id ? `if(window.app) window.app.openForm('expense', '${rId}')` : '');
                const amtColor = r.isReturn ? 'var(--md-error)' : cfg.color;
                return `<div class="${rowClick ? 'tap-target' : ''}" ${rowClick ? `onclick="${rowClick}"` : ''} style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--md-outline-variant);${rowClick ? 'cursor:pointer;' : ''}"><div style="flex:1;min-width:0;"><strong style="display:block;font-size:14px;font-weight:600;color:var(--md-on-surface);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(r.title)}</strong><small style="display:block;font-size:11.5px;color:var(--md-text-muted);margin-top:2px;">${esc(fmtDate(r.date))} • ${esc(r.sub)}</small></div><strong style="flex-shrink:0;font-size:14.5px;font-weight:800;color:${amtColor};font-variant-numeric:tabular-nums;">${r.amount < 0 ? '-' : ''}${fmt(Math.abs(r.amount))}</strong></div>`;
            }).join('');
        };
        window._filterChartDrilldown = (q) => {
            const host = document.getElementById('chart-dd-records-list');
            if (!host) return;
            const term = String(q || '').trim().toLowerCase();
            const clr = document.getElementById('chart-dd-search-clear');
            if (clr) clr.style.display = term ? 'inline-flex' : 'none';
            const filtered = !term ? recs : recs.filter(r => {
                const hay = `${r.title} ${r.sub} ${r.group} ${r.date} ${fmtDate(r.date)}`;
                return window.fuzzyMatch ? window.fuzzyMatch(term, hay) : hay.toLowerCase().includes(term);
            });
            host.innerHTML = renderRows(filtered);
            const fTotal = filtered.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
            const cntEl = document.getElementById('chart-dd-sub-count');
            const totEl = document.getElementById('chart-dd-summary-total');
            if (cntEl) cntEl.textContent = `${filtered.length} Record${filtered.length === 1 ? '' : 's'} • ${periodLabel}`;
            if (totEl) totEl.textContent = fmt(fTotal);
        };
        window._openChartFullList = () => {
            if (!window.UI || typeof window.UI.openBottomSheet !== 'function') return;
            const prevFl = document.getElementById('sheet-chart-full-list');
            if (prevFl) prevFl.remove();
            const isSales = key === 'sales';
            const isExp = key === 'expenses';
            const docType = isSales ? 'sales' : 'purchase';
            const flTitle = isSales ? 'Sales Full List' : (isExp ? 'Expense Full List' : 'Purchase Full List');
            const flPlaceholder = isExp ? 'Search category, note, or ref...' : 'Search party, bill, or order...';
            let retMap = {};
            let payMap = {};
            let listData = [];
            const buildData = () => {
                const liveRaw = (window.UI && window.UI.state && window.UI.state.rawData) ? window.UI.state.rawData : raw;
                retMap = {};
                payMap = {};
                if (!isExp) {
                    if (typeof window.computeBillAllocations === 'function') {
                        const sharedAlloc = window.computeBillAllocations({
                            docs: (liveRaw[key] || []).filter(matchFirm),
                            receipts: (liveRaw.cashbook || []).filter(matchFirm),
                            isSales
                        });
                        retMap = sharedAlloc.returnMap || {};
                        payMap = sharedAlloc.paymentMap || {};
                    } else {
                        const pField = isSales ? 'customerId' : 'supplierId';
                        (liveRaw[key] || []).forEach(d => {
                            if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo) {
                                const rk = `${String(d[pField] || '')}_${String(d.orderNo)}`;
                                retMap[rk] = (retMap[rk] || 0) + Math.abs(parseFloat(d.grandTotal) || 0);
                            }
                        });
                    }
                }
                listData = isExp
                    ? (liveRaw.expenses || []).filter(e => matchFirm(e) && inPeriod(e.date)).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
                    : (liveRaw[key] || []).filter(d => {
                        const effDate = isSales && window.getSaleProfitDate ? window.getSaleProfitDate(d) : d.date;
                        return matchFirm(d) && d.status !== 'Open' && d.status !== 'Cancelled' && inPeriod(effDate);
                    }).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
            };
            buildData();
            const renderCard = (d) => {
                if (isExp) {
                    let displayLink = d.linkedInvoice;
                    if (displayLink) {
                        const links = String(displayLink || '').split(',').map(x => x.trim()).filter(Boolean);
                        const names = links.map(linkId => {
                            const sDoc = (raw.sales || []).find(s => String(s.id) === linkId || s.invoiceNo === linkId || s.orderNo === linkId || String(s.id || '').endsWith(linkId));
                            const pDoc = (raw.purchases || []).find(p => String(p.id) === linkId || p.poNo === linkId || p.invoiceNo === linkId || p.orderNo === linkId || String(p.id || '').endsWith(linkId));
                            if (sDoc) {
                                const b = (sDoc.invoiceNo || '').trim(), o = (sDoc.orderNo || '').trim();
                                return (b && o && b !== o) ? `${b} | Ord: ${o}` : (b || o || String(sDoc.id || '').slice(-4).toUpperCase());
                            }
                            if (pDoc) {
                                const b = (pDoc.invoiceNo || pDoc.poNo || '').trim(), o = (pDoc.orderNo || '').trim();
                                return (b && o && b !== o) ? `${b} | PO: ${o}` : (b || o || String(pDoc.id || '').slice(-4).toUpperCase());
                            }
                            return linkId.startsWith('sollo-') ? linkId.slice(-4).toUpperCase() : linkId;
                        });
                        displayLink = [...new Set(names)].join(', ');
                    }
                    return `<div class="m3-card tap-target" style="padding:14px 16px;margin-bottom:8px;border-radius:12px;box-shadow:0 2px 4px rgba(0,0,0,0.04);border:1px solid var(--md-outline-variant);" data-sollo-action="open-expense" data-id="${window.escAttr(d.id)}"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;"><div class="icon-circle" style="width:40px;height:40px;background:rgba(186,26,26,0.1);color:var(--md-error);border-radius:50%;display:flex;justify-content:center;align-items:center;flex-shrink:0;"><span class="material-symbols-outlined" style="font-size:20px;">account_balance_wallet</span></div><div style="flex:1;min-width:0;padding-right:8px;"><strong style="font-size:15px;color:var(--md-on-surface);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;font-weight:700;">${d.expenseNo ? window.escHtml(d.expenseNo) + ' - ' : ''}${window.escHtml(d.category || 'General Expense')}</strong><small style="color:var(--md-text-muted);display:block;margin-top:4px;font-size:12px;font-weight:600;">${esc(fmtDate(d.date))}${displayLink ? ` | <span style="color:var(--md-primary);">🔗 ${window.escHtml(displayLink)}</span>` : ''}</small>${d.notes ? `<small style="display:block;margin-top:4px;color:var(--md-text-muted);font-size:12px;">${window.escHtml(d.notes)}</small>` : ''}</div><div style="text-align:right;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between;"><strong style="font-size:16px;color:var(--md-error);line-height:1.2;font-variant-numeric:tabular-nums;">-₹${window.fmtINR(d.amount)}</strong><div style="display:flex;justify-content:flex-end;align-items:center;margin-top:6px;"><div class="tap-target" title="Generate PDF" onpointerdown="event.stopPropagation();" data-sollo-action="gen-expense-pdf" data-id="${window.escAttr(d.id)}" style="width:28px;height:28px;border-radius:8px;background:rgba(186,26,26,0.09);color:var(--md-error);display:flex;align-items:center;justify-content:center;"><span class="material-symbols-outlined" style="font-size:18px;">picture_as_pdf</span></div></div></div></div></div>`;
                }
                const isRet = d.documentType === 'return';
                const partyKey = isSales ? d.customerId : d.supplierId;
                const partyName = isSales ? (d.customerName || 'Walk-in Customer') : (d.supplierName || 'Unknown Supplier');
                const refs = [...new Set([d.orderNo, d.poNo, d.invoiceNo, d.id].filter(Boolean))];
                const paid = refs.reduce((s, r) => s + (payMap[`${partyKey}_${r}`] || 0), 0) + refs.reduce((s, r) => s + (retMap[`${partyKey}_${r}`] || 0), 0);
                const rawBal = (parseFloat(d.grandTotal) || 0) - paid;
                const bal = Math.max(0, rawBal);
                let stText = 'Paid', stColor = '#146c2e', stBg = 'rgba(20, 108, 46, 0.1)';
                if (isRet) {
                    stText = isSales ? 'Credit Note' : 'Debit Note';
                    stColor = '#7c3aed';
                    stBg = 'rgba(124, 58, 237, 0.1)';
                } else if (rawBal < -0.01) {
                    stText = `Advance: ₹${window.fmtINR(Math.abs(rawBal))}`;
                    stColor = '#0284c7';
                    stBg = 'rgba(2, 132, 199, 0.1)';
                } else if (bal > 0.01) {
                    if (paid > 0.01) {
                        stText = `Partial: ₹${window.fmtINR(bal)}`;
                        stColor = '#ea580c';
                        stBg = 'rgba(234, 88, 12, 0.1)';
                    } else {
                        stText = `${isSales ? 'Due' : 'To Pay'}: ₹${window.fmtINR(bal)}`;
                        stColor = '#ba1a1a';
                        stBg = 'rgba(186, 26, 26, 0.1)';
                    }
                }
                const warnHtml = (d.status === 'Unpaid' && !isRet) ? `<span style="color:#d97706;font-size:10.5px;font-weight:700;background:rgba(245,127,23,0.12);padding:2px 8px;border-radius:999px;line-height:1.35;display:inline-flex;align-items:center;white-space:nowrap;">${isSales ? 'Not Shipped' : 'Not Received'}</span>` : '';
                const docLabel = isSales
                    ? (((d.invoiceNo || '').trim() && (d.orderNo || '').trim() && (d.invoiceNo || '').trim() !== (d.orderNo || '').trim()) ? `${(d.invoiceNo || '').trim()} • ${/^ord\b/i.test((d.orderNo || '').trim()) ? (d.orderNo || '').trim() : 'Ord: ' + (d.orderNo || '').trim()}` : ((d.invoiceNo || d.orderNo || '').trim() || 'Draft'))
                    : ((((d.invoiceNo || d.poNo || '').trim()) && (d.orderNo || '').trim() && ((d.invoiceNo || d.poNo || '').trim()) !== (d.orderNo || '').trim()) ? `${(d.invoiceNo || d.poNo || '').trim()} • ${/^po\b/i.test((d.orderNo || '').trim()) ? (d.orderNo || '').trim() : 'PO: ' + (d.orderNo || '').trim()}` : (((d.invoiceNo || d.poNo || d.orderNo || '').trim()) || 'Draft'));
                const amtVal = Math.abs(parseFloat(d.grandTotal) || parseFloat(d.amount) || 0);
                return `<div class="m3-card tap-target list-card" style="padding:13px 16px;border-radius:12px;box-shadow:0 2px 4px rgba(0,0,0,0.04);border:1px solid var(--md-outline-variant);" data-sollo-action="invoice-overview" data-type="${docType}" data-id="${window.escAttr(d.id)}"><div style="display:flex;flex-direction:column;gap:6px;"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;"><strong style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--md-on-surface);font-size:15px;font-weight:700;line-height:1.25;">${window.escHtml(partyName)} ${isRet ? `<span style="color:var(--md-error);font-size:12px;font-weight:bold;">(${isSales ? 'CR' : 'DR'})</span>` : ''}</strong><strong style="flex-shrink:0;font-size:16px;color:${isRet ? (isSales ? 'var(--md-error)' : 'var(--md-success)') : 'var(--md-on-surface)'};line-height:1.2;font-variant-numeric:tabular-nums;">${isRet ? '-' : ''}₹${window.fmtINR(amtVal)}</strong></div><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;"><span style="flex:1;min-width:0;color:var(--md-text-muted);font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${window.escHtml(docLabel)}</span><span style="flex-shrink:0;background:${stBg};color:${stColor};padding:2px 9px;border-radius:999px;font-size:10.5px;font-weight:700;line-height:1.35;display:inline-flex;align-items:center;white-space:nowrap;">${stText}</span></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:2px;"><div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0;"><span style="font-size:11.5px;font-weight:600;color:var(--md-text-muted);opacity:0.9;white-space:nowrap;">${esc(fmtDate(d.date))}</span>${warnHtml}</div><div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><div class="tap-target" title="Share on WhatsApp" onpointerdown="event.stopPropagation();" data-sollo-action="share-doc-wa" data-type="${key}" data-id="${window.escAttr(d.id)}" style="width:28px;height:28px;border-radius:8px;background:rgba(22,163,74,0.1);color:#16a34a;display:inline-flex;align-items:center;justify-content:center;padding:0;"><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="currentColor" viewBox="0 0 16 16"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c-.003 1.396.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c.003-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.626-2.957 6.584-6.592 6.584z"/><path d="M11.606 10.605c-.204-.582-1.083-1.235-1.229-1.235-.145 0-.348-.09-.504.145-.157.235-.582.726-.708.871-.126.145-.252.181-.456.091-.204-.09-.769-.283-1.464-.897-.542-.48-1.033-1.15-1.161-1.396-.126-.246.046-.33.155-.429.098-.088.204-.236.31-.354.105-.118.156-.199.251-.336.096-.135.048-.255 0-.344-.047-.09-.456-1.102-.624-1.51-.164-.396-.328-.344-.456-.344-.127 0-.274-.004-.421-.004-.147 0-.387.054-.591.29-.204.236-.779.761-.779 1.854 0 1.094.799 2.15 1.954 3.69 1.405 2.016 3.42 2.825 5.568 3.518.528.17 1.05.295 1.488.375.52.096 1.007.069 1.391-.019.43-.097 1.229-.502 1.401-.987.172-.485.172-.897.121-.987-.05-.09-.176-.145-.38-.235z"/></svg></div><div class="tap-target" title="Generate PDF" onpointerdown="event.stopPropagation();" data-sollo-action="gen-doc-pdf" data-type="${docType}" data-id="${window.escAttr(d.id)}" style="width:28px;height:28px;border-radius:8px;background:rgba(186,26,26,0.09);color:var(--md-error);display:inline-flex;align-items:center;justify-content:center;padding:0;"><span class="material-symbols-outlined" style="font-size:18px;">picture_as_pdf</span></div></div></div></div></div>`;
            };
            const flHtml = `<div id="sheet-chart-full-list" class="bottom-sheet drilldown-sheet hidden" data-no-swipe="true" data-remove-on-close="true"><div style="flex:1 1 auto;overflow-y:auto;background:var(--md-surface);position:relative;padding:0;"><div class="sheet-sticky-glass sheet-sticky-flush"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;"><div style="flex:1;min-width:0;"><strong style="display:block;font-size:17px;font-weight:700;color:var(--md-on-surface);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${flTitle}</strong><small id="chart-fl-sub-count" style="display:block;font-size:11.5px;color:var(--md-text-muted);margin-top:2px;">${listData.length} Record${listData.length === 1 ? '' : 's'} • ${esc(periodLabel)}</small></div><strong id="chart-fl-total" style="font-size:14px;font-weight:800;color:${cfg.color};font-variant-numeric:tabular-nums;white-space:nowrap;flex-shrink:0;"></strong><button type="button" class="tap-target drilldown-close-btn" aria-label="Close" onclick="if(window.UI) window.UI.closeBottomSheet('sheet-chart-full-list')"><span class="material-symbols-outlined" style="font-size:20px;font-weight:700;">close</span></button></div><div class="search-container" style="position:relative;margin-bottom:0;flex-shrink:0;"><span class="material-symbols-outlined" style="position:absolute;left:16px;top:50%;transform:translateY(-50%);color:var(--md-outline);">search</span><input id="chart-fl-search-input" type="text" enterkeyhint="search" placeholder="${flPlaceholder}" autocomplete="off" style="width:100%;border:none;font-size:15.5px;background:transparent;outline:none;padding-right:36px;"><span id="chart-fl-search-clear" class="material-symbols-outlined tap-target" style="position:absolute;right:12px;top:50%;transform:translateY(-50%);font-size:18px;color:var(--md-outline);cursor:pointer;display:none;">close</span></div></div><div id="chart-fl-list" style="padding:12px 16px 28px 16px;"></div></div></div>`;
            document.body.insertAdjacentHTML('beforeend', flHtml);
            const searchEl = document.getElementById('chart-fl-search-input');
            const clearEl = document.getElementById('chart-fl-search-clear');
            const listHost = document.getElementById('chart-fl-list');
            const subEl = document.getElementById('chart-fl-sub-count');
            const totEl = document.getElementById('chart-fl-total');
            const renderFullSheet = (q) => {
                const term = String(q || '').trim().toLowerCase();
                if (clearEl) clearEl.style.display = term ? 'inline-flex' : 'none';
                const filtered = !term ? listData : listData.filter(d => {
                    const itemNames = Array.isArray(d.items) ? d.items.map(it => it.name || '').join(' ') : '';
                    const hay = isExp
                        ? `${d.category || ''} ${d.expenseNo || ''} ${d.notes || ''} ${d.description || ''} ${d.paymentMode || ''} ${fmtDate(d.date)} ${d.amount || ''} ${window.fmtINR ? window.fmtINR(d.amount || 0) : ''}`
                        : `${isSales ? (d.customerName || '') : (d.supplierName || '')} ${d.invoiceNo || ''} ${d.poNo || ''} ${d.orderNo || ''} ${fmtDate(d.date)} ${d.grandTotal || ''} ${window.fmtINR ? window.fmtINR(d.grandTotal || 0) : ''} ${itemNames}`;
                    return window.fuzzyMatch ? window.fuzzyMatch(term, hay) : hay.toLowerCase().includes(term);
                });
                const sumVal = filtered.reduce((acc, d) => acc + (isExp ? Math.abs(parseFloat(d.amount) || 0) : ((d.documentType === 'return' ? -1 : 1) * Math.abs(parseFloat(d.grandTotal) || 0))), 0);
                if (subEl) subEl.textContent = `${filtered.length} Record${filtered.length === 1 ? '' : 's'} • ${periodLabel}`;
                if (totEl) totEl.textContent = fmt(sumVal);
                const emptyHtml = `<div style="padding:36px 16px;text-align:center;font-size:13px;color:var(--md-text-muted);">${cfg.empty}</div>`;
                if (listHost) window.UI.renderVirtualList(listHost, filtered, renderCard, emptyHtml);
            };
            window._refreshChartFullList = () => {
                buildData();
                renderFullSheet(searchEl ? searchEl.value : '');
            };
            if (searchEl) searchEl.oninput = (ev) => renderFullSheet(ev.target.value);
            if (clearEl) clearEl.onclick = () => { if (searchEl) { searchEl.value = ''; searchEl.blur(); } renderFullSheet(''); };
            renderFullSheet('');
            window.UI.openBottomSheet('sheet-chart-full-list');
        };
        const html = `<div id="sheet-chart-drilldown" class="bottom-sheet drilldown-sheet hidden" data-no-swipe="true" data-remove-on-close="true" data-keep-open="true"><div style="flex:1 1 auto;overflow-y:auto;background:var(--md-surface);position:relative;padding:0;"><div class="sheet-sticky-glass sheet-sticky-flush"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;"><div style="flex:1;min-width:0;"><strong style="display:block;font-size:17px;font-weight:700;color:var(--md-on-surface);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${cfg.title}</strong><small id="chart-dd-sub-count" style="display:block;font-size:11.5px;color:var(--md-text-muted);margin-top:2px;">${recs.length} Record${recs.length === 1 ? '' : 's'} • ${esc(periodLabel)}</small></div><button type="button" class="tap-target drilldown-close-btn" aria-label="Close" onclick="if(window.UI) window.UI.closeBottomSheet('sheet-chart-drilldown')"><span class="material-symbols-outlined" style="font-size:20px;font-weight:700;">close</span></button></div><div style="display:flex;flex-direction:column;gap:8px;padding:10px 16px;margin:0 -16px 12px -16px;background:var(--md-surface-variant);border-top:1px solid var(--md-outline-variant);border-bottom:1px solid var(--md-outline-variant);"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;"><strong id="chart-dd-summary-total" style="font-size:16px;font-weight:800;color:${cfg.color};font-variant-numeric:tabular-nums;">${fmt(totalAmt)}</strong><button type="button" class="da-pill-btn" onclick="if(window._openChartFullList) window._openChartFullList()">Full List</button></div><div style="display:flex;flex-wrap:wrap;gap:6px;">${kpiPills}</div></div><div class="search-container" style="position:relative;margin-bottom:0;flex-shrink:0;"><span class="material-symbols-outlined" style="position:absolute;left:16px;top:50%;transform:translateY(-50%);color:var(--md-outline);">search</span><input id="chart-dd-search-input" type="text" enterkeyhint="search" placeholder="Search party, bill, or category..." autocomplete="off" oninput="if(window._filterChartDrilldown) window._filterChartDrilldown(this.value)" style="width:100%;border:none;font-size:15.5px;background:transparent;outline:none;padding-right:36px;"><span id="chart-dd-search-clear" class="material-symbols-outlined tap-target" onclick="const i=document.getElementById('chart-dd-search-input');if(i){i.value='';i.blur();}if(window._filterChartDrilldown) window._filterChartDrilldown('');" style="position:absolute;right:12px;top:50%;transform:translateY(-50%);font-size:18px;color:var(--md-outline);cursor:pointer;display:none;">close</span></div></div>${topHtml}<div id="chart-dd-records-list" style="padding-bottom:24px;">${renderRows(recs)}</div></div></div>`;
        document.body.insertAdjacentHTML('beforeend', html);
        const chartSrc = (UI.state && UI.state.lastTappedTrigger && UI.state.lastTappedTrigger.isConnected) ? UI.state.lastTappedTrigger : (document.getElementById('dashboard-chart')?.closest('.m3-card, .dash-bento-card') || document.getElementById('dashboard-chart'));
        if (window.UI) window.UI.openBottomSheet('sheet-chart-drilldown', chartSrc);
    },
    openDashChartSheet: (key) => {
        const isPurch = key === 'purchases';
        const viewKey = isPurch ? 'purchases' : 'sales';
        const docType = isPurch ? 'purchase' : 'sales';
        const title = isPurch ? 'Purchase Analysis' : 'Sales Analysis';
        const accent = isPurch ? '#f57f17' : '#0061a4';
        const filter = document.getElementById('dashboard-date-filter') ? document.getElementById('dashboard-date-filter').value : 'all';
        const today = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
        let s = today, e = today;
        const y = parseInt(today.split('-')[0], 10);
        const m = parseInt(today.split('-')[1], 10) - 1;
        if (filter === 'month') { s = `${y}-${String(m + 1).padStart(2, '0')}-01`; }
        else if (filter === 'last_month') { let tm = m - 1, ty = y; if (tm < 0) { tm = 11; ty--; } s = `${ty}-${String(tm + 1).padStart(2, '0')}-01`; const endDt = new Date(ty, tm + 1, 0); e = `${endDt.getFullYear()}-${String(endDt.getMonth() + 1).padStart(2, '0')}-${String(endDt.getDate()).padStart(2, '0')}`; }
        else if (filter === 'year') { s = `${m < 3 ? y - 1 : y}-04-01`; }
        else if (filter === 'all') { s = ''; e = ''; }
        else if (filter === 'custom') { const cv = document.getElementById('dashboard-custom-month')?.value; if (cv) { s = `${cv}-01`; const [cy, cm] = cv.split('-'); const endDt = new Date(cy, cm, 0); e = `${endDt.getFullYear()}-${String(endDt.getMonth() + 1).padStart(2, '0')}-${String(endDt.getDate()).padStart(2, '0')}`; } }
        const activeFirm = (window.app && window.app.state) ? window.app.state.firmId : '';
        const list = ((UI.state.rawData && UI.state.rawData[viewKey]) || []).filter(d => {
            if (activeFirm && d.firmId && d.firmId !== activeFirm) return false;
            if (d.status === 'Open' || d.status === 'Cancelled') return false;
            if (s && (!d.date || d.date < s)) return false;
            if (e && (!d.date || d.date > e)) return false;
            return true;
        }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        let totalAmt = 0, gstAmt = 0, nonGstAmt = 0;
        list.forEach(d => {
            const val = (parseFloat(d.grandTotal) || 0) * (d.documentType === 'return' ? -1 : 1);
            totalAmt += val;
            if (d.invoiceType === 'Non-GST') nonGstAmt += val;
            else gstAmt += val;
        });
        const esc = (t) => (window.Utils && window.Utils.sanitizeHTML) ? window.Utils.sanitizeHTML(t) : String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const fmt = (n) => (n < 0 ? '-' : '') + '₹' + Math.abs(parseFloat(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const fmtDate = (d) => (window.Utils && window.Utils.formatDateDisplay && d) ? window.Utils.formatDateDisplay(d) : (d || '-');
        const periodMap = { today: 'Today', month: 'This Month', last_month: 'Last Month', year: 'This Year', all: 'All Time', custom: 'Custom Month' };
        const periodLabel = periodMap[filter] || 'All Time';
        const rowsHtml = list.length === 0
            ? `<div style="padding: 28px 16px; text-align: center; font-size: 13px; color: var(--md-text-muted);">No ${isPurch ? 'purchases' : 'sales'} in ${esc(periodLabel)}.</div>`
            : list.slice(0, 40).map(d => {
                const party = isPurch ? (d.supplierName || 'Supplier') : (d.customerName || 'Customer');
                const docNo = d.invoiceNo || d.poNo || d.orderNo || '';
                const val = (parseFloat(d.grandTotal) || 0) * (d.documentType === 'return' ? -1 : 1);
                const rId = String(d.id || '').replace(/'/g, "\\'");
                return `<div class="tap-target" onclick="if(window.openInvoiceOverview) window.openInvoiceOverview('${docType}', '${rId}')" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); cursor: pointer;"><div style="flex: 1; min-width: 0;"><strong style="display: block; font-size: 14px; font-weight: 600; color: var(--md-on-surface); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esc(party)}</strong><small style="display: block; font-size: 11.5px; color: var(--md-text-muted); margin-top: 2px;">${esc(fmtDate(d.date))}${docNo ? ' • ' + esc(docNo) : ''} • ${d.invoiceType === 'Non-GST' ? 'Non-GST' : 'GST'}</small></div><strong style="flex-shrink: 0; font-size: 14.5px; font-weight: 800; color: ${val < 0 ? 'var(--md-error)' : accent}; font-variant-numeric: tabular-nums;">${fmt(val)}</strong></div>`;
            }).join('');
        const prev = document.getElementById('sheet-dash-chart-drilldown');
        if (prev) prev.remove();
        const html = `<div id="sheet-dash-chart-drilldown" class="bottom-sheet drilldown-sheet hidden" data-no-swipe="true" data-remove-on-close="true" data-keep-open="true"><div style="flex: 1 1 auto; overflow-y: auto; background: var(--md-surface); position: relative; padding: 0;"><div class="sheet-sticky-glass sheet-sticky-flush"><div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px;"><div style="flex: 1; min-width: 0;"><strong style="display: block; font-size: 17px; font-weight: 700; color: var(--md-on-surface);">${title}</strong><small style="display: block; font-size: 11.5px; color: var(--md-text-muted); margin-top: 2px;">${list.length} Record${list.length === 1 ? '' : 's'} • ${esc(periodLabel)}</small></div><button type="button" class="tap-target drilldown-close-btn" aria-label="Close" onclick="if(window.UI) window.UI.closeBottomSheet('sheet-dash-chart-drilldown')"><span class="material-symbols-outlined" style="font-size: 20px; font-weight: 700;">close</span></button></div><div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 16px; margin: 0 -16px 0 -16px; background: var(--md-surface-variant); border-top: 1px solid var(--md-outline-variant); border-bottom: 1px solid var(--md-outline-variant);"><div><strong style="display: block; font-size: 15px; font-weight: 800; color: ${accent}; font-variant-numeric: tabular-nums;">${fmt(totalAmt)}</strong><small style="display: block; font-size: 11px; color: var(--md-text-muted);">GST ${fmt(gstAmt)} • Non-GST ${fmt(nonGstAmt)}</small></div><button type="button" class="da-pill-btn" onclick="if(window.app && window.app.viewFilteredSales) window.app.viewFilteredSales('All', '${viewKey}', { fromSheet: '${key}' })">Full Ledger</button></div></div><div style="padding-bottom: 18px;">${rowsHtml}</div></div></div>`;
        document.body.insertAdjacentHTML('beforeend', html);
        UI.openBottomSheet('sheet-dash-chart-drilldown');
    },
    safeResizeChart: (force = false) => {

        if (document.hidden) return;
        const canvas = document.getElementById('dashboard-chart');
        const container = canvas ? canvas.parentElement : null;
        if (!canvas || !container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w < 100 || h < 100) {
            if (UI._lastChartData) UI._pendingChartData = UI._lastChartData;
            return;
        }
        if (UI._pendingChartData) {
            const [s, p, e] = UI._pendingChartData;
            UI._pendingChartData = null;
            UI.updateChart(s, p, e, true);
            return;
        }
        const rect = canvas.getBoundingClientRect();
        const isDarkNow = document.body.classList.contains('dark-mode');
        const isBlankBitmap = canvas.width === 0 || canvas.height === 0;
        if (UI._lastChartData && (force || isBlankBitmap || !UI.chartInstance || UI._chartDarkMode !== isDarkNow || Math.abs(rect.width - w) > 10 || Math.abs(rect.height - h) > 10)) {
            const [s, p, e] = UI._lastChartData;
            UI.updateChart(s, p, e, true);
        }
    },
    // ==========================================
    // END OF NEW CODE
    // ==========================================

    // ==========================================
    // 6. BOTTOM SHEETS & PRODUCT CRUD
    // ==========================================
    openBottomSheet: (sheetId, morphSource) => {
        if (sheetId === 'sheet-contra-transfer' || sheetId === 'sheet-stock-adjustment' || sheetId === 'sheet-document-formats') window.isFormDirty = false;
        const bttSheet = document.getElementById('sollo-back-to-top');
        if (bttSheet) bttSheet.classList.remove('visible');
        const sheet = document.getElementById(sheetId);
        const overlay = document.getElementById('sheet-overlay');
        if (sheet && !sheet.classList.contains('open') && window.pushSolloHistoryState) window.pushSolloHistoryState();
        if (sheet && sheet.classList.contains('open')) {
            const currentZ = parseInt(window.getComputedStyle(sheet).zIndex, 10) || 0;
            let highestZ = 5100;
            document.querySelectorAll('.bottom-sheet.open, .activity-screen.open, #sheet-party-due-aging').forEach(el => {
                if (el === sheet) return;
                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                if (!isNaN(z) && z > highestZ) highestZ = z;
            });
            sheet.classList.remove('sheet-behind');
            sheet.style.visibility = '';
            sheet.style.pointerEvents = '';
            sheet.style.zIndex = highestZ + 10;
            if (overlay) {
                overlay.style.zIndex = highestZ + 5;
                overlay.classList.remove('hidden');
                overlay.style.display = 'block';
                overlay.classList.add('open');
            }
            if (highestZ >= currentZ) {
                if (window.pushSolloHistoryState) window.pushSolloHistoryState();
                sheet.style.transition = 'none';
                sheet.classList.remove('open');
                void sheet.offsetWidth;
                sheet.style.transition = '';
                requestAnimationFrame(() => {
                    sheet.classList.add('open');
                });
            }
            return;
        }
        const skipMorph = sheetId === 'sheet-install-app';
        const rawSheetTap = (!morphSource && !skipMorph && UI.state.lastTappedTrigger && (Date.now() - (UI.state.lastTappedAt || 0) < 2500)) ? UI.state.lastTappedTrigger : null;
        const autoSrc = (rawSheetTap && !rawSheetTap.closest('.drilldown-close-btn, [onclick*="closeActivity"], [onclick*="closeBottomSheet"]')) ? rawSheetTap : null;
        const activeMorphSource = morphSource || autoSrc;
        UI.state.lastTappedTrigger = null;
        const activeToast = document.getElementById('sollo-premium-toast');
        if (activeToast) activeToast.remove();
        const useZoomMorph = !!(sheet && (sheet.classList.contains('drilldown-sheet') || sheetId === 'sheet-settle-bills' || sheetId === 'sheet-linked-docs' || sheetId === 'sheet-smart-search' || sheetId === 'sheet-document-formats' || sheetId === 'sheet-products' || sheetId === 'sheet-simple-master'));
        const canMorph = !!(sheet && !skipMorph && !useZoomMorph && activeMorphSource && activeMorphSource.isConnected && activeMorphSource.offsetParent !== null && document.startViewTransition);
        if (sheet && useZoomMorph) {
            if (sheet._zoomCloseTimer) { clearTimeout(sheet._zoomCloseTimer); sheet._zoomCloseTimer = null; }
            sheet._zoomClosing = false;
            sheet._morphSource = null;
            sheet._zoomMorphSource = activeMorphSource || null;
            let highestZ = 5100;
            const openSheets = Array.from(document.querySelectorAll('.bottom-sheet.open')).filter(el => el.id !== sheetId);
            document.querySelectorAll('.bottom-sheet.open, .activity-screen.open, #sheet-party-due-aging').forEach(el => {
                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                if (!isNaN(z) && z > highestZ) highestZ = z;
            });
            const isStackedZoom = openSheets.length > 0;
            const animateOverlay = !!(overlay && (!isStackedZoom || !overlay.classList.contains('open')));
            if (isStackedZoom) {
                openSheets.forEach(el => {
                    el.classList.add('sheet-behind');
                    el.style.pointerEvents = 'none';
                });
            }
            sheet.classList.remove('sheet-behind', 'hidden');
            sheet.style.visibility = '';
            sheet.style.pointerEvents = '';
            sheet.style.zIndex = highestZ + 10;
            sheet.style.display = 'flex';
            sheet.style.setProperty('animation', 'none', 'important');
            sheet.style.setProperty('transition', 'none', 'important');
            sheet.classList.add('open');
            const sr = sheet.getBoundingClientRect();
            const r = (activeMorphSource && activeMorphSource.isConnected && activeMorphSource.offsetParent !== null) ? activeMorphSource.getBoundingClientRect() : null;
            const ox = (r && sr.width > 0) ? Math.round((r.left + r.width / 2) - sr.left) : Math.round((sr.width || window.innerWidth) / 2);
            const oy = (r && sr.height > 0) ? Math.round((r.top + r.height / 2) - sr.top) : Math.round((sr.height || window.innerHeight) / 2);
            sheet.style.setProperty('transform-origin', `${ox}px ${oy}px`, 'important');
            sheet.style.setProperty('transform', 'translate3d(0, 0, 0) scale(0.18)', 'important');
            sheet.style.setProperty('opacity', '0', 'important');
            sheet.style.setProperty('backface-visibility', 'hidden', 'important');
            sheet.style.setProperty('will-change', 'transform, opacity', 'important');
            if (animateOverlay) {
                overlay.style.zIndex = highestZ + 5;
                overlay.style.setProperty('transition', 'none', 'important');
                overlay.style.setProperty('opacity', '0', 'important');
                overlay.classList.remove('hidden');
                overlay.style.display = 'block';
                overlay.classList.add('open');
                document.body.style.overflow = 'hidden';
            }
            void sheet.offsetWidth;
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    if (!sheet.isConnected || !sheet.classList.contains('open') || sheet._zoomClosing) return;
                    sheet.style.setProperty('transition', 'transform 0.4s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.24s ease-out', 'important');
                    sheet.style.setProperty('transform', 'translate3d(0, 0, 0) scale(1)', 'important');
                    sheet.style.setProperty('opacity', '1', 'important');
                    if (animateOverlay) {
                        overlay.style.setProperty('transition', 'opacity 0.28s ease-out', 'important');
                        overlay.style.setProperty('opacity', '1', 'important');
                    }
                    sheet.dispatchEvent(new CustomEvent('sollo-sheet-open'));
                    setTimeout(() => {
                        if (!sheet.isConnected || !sheet.classList.contains('open') || sheet._zoomClosing) return;
                        sheet.style.removeProperty('transition');
                        sheet.style.removeProperty('transform');
                        sheet.style.removeProperty('transform-origin');
                        sheet.style.removeProperty('opacity');
                        sheet.style.removeProperty('animation');
                        sheet.style.removeProperty('will-change');
                        sheet.style.removeProperty('backface-visibility');
                        if (animateOverlay) {
                            overlay.style.removeProperty('transition');
                            overlay.style.removeProperty('opacity');
                        }
                    }, 420);
                });
            });
        } else if (canMorph) {
            let highestZ = 5100;
            let lowestSheetZ = Infinity;
            const openSheets = Array.from(document.querySelectorAll('.bottom-sheet.open')).filter(el => el.id !== sheetId);
            document.querySelectorAll('.bottom-sheet.open, .activity-screen.open, #sheet-party-due-aging').forEach(el => {
                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                if (!isNaN(z) && z > highestZ) highestZ = z;
            });
            openSheets.forEach(el => {
                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                if (!isNaN(z) && z < lowestSheetZ) lowestSheetZ = z;
            });
            const isStackedSheet = openSheets.length > 0;
            sheet._morphSource = activeMorphSource;
            sheet.classList.remove('sheet-behind', 'hidden');
            sheet.style.display = 'flex';
            requestAnimationFrame(() => {
                if (!sheet.isConnected || sheet.classList.contains('open') || sheet.classList.contains('hidden')) return;
                const morphSeq = (UI._morphSeq = (UI._morphSeq || 0) + 1);
                document.documentElement.classList.remove('morph-close', 'morph-close-row', 'morph-close-sheet');
                document.documentElement.classList.add('morph-open');
                activeMorphSource.style.viewTransitionName = 'app-morph';
                sheet.style.viewTransitionName = '';
                const vt = document.startViewTransition(() => {
                    activeMorphSource.style.viewTransitionName = '';
                    sheet.style.viewTransitionName = 'app-morph';
                    sheet.style.setProperty('transition', 'none', 'important');
                    sheet.style.setProperty('animation', 'none', 'important');
                    sheet.classList.remove('sheet-behind', 'hidden');
                    sheet.style.zIndex = highestZ + 10;
                    sheet.style.display = 'flex';
                    sheet.classList.add('open');
                    sheet.dispatchEvent(new CustomEvent('sollo-sheet-open'));
                    if (isStackedSheet) {
                        openSheets.forEach(el => {
                            el.classList.add('sheet-behind');
                            el.style.pointerEvents = 'none';
                        });
                    }
                    if (overlay && (!isStackedSheet || sheet.classList.contains('centered-modal') || !overlay.classList.contains('open'))) {
                        overlay.style.zIndex = highestZ + 5;
                    }
                    if (overlay && !overlay.classList.contains('open')) {
                        overlay.style.setProperty('transition', 'none', 'important');
                        overlay.classList.remove('hidden');
                        overlay.style.display = 'block';
                        overlay.classList.add('open');
                        document.body.style.overflow = 'hidden';
                    }
                });
                const clearOpenOverrides = () => {
                    if (UI._morphSeq === morphSeq) document.documentElement.classList.remove('morph-open');
                    sheet.style.viewTransitionName = '';
                    sheet.style.removeProperty('transition');
                    sheet.style.removeProperty('animation');
                    if (overlay) overlay.style.removeProperty('transition');
                };
                vt.finished.then(clearOpenOverrides).catch(() => {
                    activeMorphSource.style.viewTransitionName = '';
                    clearOpenOverrides();
                });
            });
        } else {
            if (sheet) {
                let highestZ = 5100;
                let lowestSheetZ = Infinity;
                const openSheets = Array.from(document.querySelectorAll('.bottom-sheet.open')).filter(el => el.id !== sheetId);
                document.querySelectorAll('.bottom-sheet.open, .activity-screen.open, #sheet-party-due-aging').forEach(el => {
                    const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                    if (!isNaN(z) && z > highestZ) highestZ = z;
                });
                openSheets.forEach(el => {
                    const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                    if (!isNaN(z) && z < lowestSheetZ) lowestSheetZ = z;
                });
                sheet.classList.remove('sheet-behind');
                sheet.style.visibility = '';
                sheet.style.pointerEvents = '';
                sheet.style.zIndex = highestZ + 10;
                const isStackedNonMorph = openSheets.length > 0;
                if (isStackedNonMorph) {
                    openSheets.forEach(el => {
                        el.classList.add('sheet-behind');
                        el.style.pointerEvents = 'none';
                    });
                }
                if (overlay && (!isStackedNonMorph || sheet.classList.contains('centered-modal') || !overlay.classList.contains('open'))) {
                    overlay.style.zIndex = highestZ + 5;
                }
                sheet.classList.remove('hidden');
                sheet.style.display = 'flex';
                void sheet.offsetWidth;
                requestAnimationFrame(() => {
                    sheet.classList.add('open');
                    sheet.dispatchEvent(new CustomEvent('sollo-sheet-open'));
                });
            }
            if (overlay && !overlay.classList.contains('open')) {
                overlay.classList.remove('hidden');
                overlay.style.display = 'block';
                document.body.style.overflow = 'hidden';
                void overlay.offsetWidth;
                requestAnimationFrame(() => overlay.classList.add('open'));
            }
        }
        
        // UPGRADE: Dynamic Status Bar Colors!
        if (sheetId === 'sheet-payment-in') { UI.toggleDeleteButton('receipt-in', false); UI.setStatusBarColor('#146c2e'); }
        if (sheetId === 'sheet-payment-out') { UI.toggleDeleteButton('receipt-out', false); UI.setStatusBarColor('#ba1a1a'); }
        if (sheetId === 'sheet-stock-adjustment') { UI.setStatusBarColor('#f57f17'); }
        if (sheetId === 'sheet-timeline-filter') {
            const taxWrap = document.getElementById('timeline-tax-filter-wrap');
            if (taxWrap) taxWrap.style.display = (UI.state.ledgerViewMode === 'party' || UI.state.ledgerViewMode === 'account') ? 'block' : 'none';
        }


        if (sheetId === 'sheet-products') {
            const searchBox = document.getElementById('search-products');
            if (searchBox) {
                searchBox.value = '';
                if (searchBox.nextElementSibling) searchBox.nextElementSibling.classList.add('hidden');
            }
            
            // 🚨 DYNAMIC FIX: Clear the selection memory HERE when the sheet first opens!
            UI.state.selectedProducts = []; 
            
            UI.renderProductList(UI.state.rawData.items);
        }
        else if (sheetId === 'sheet-stock-adjustment') {
            const dateInput = document.getElementById('adj-date');
            if (dateInput && (!window.app || !window.app.state || !window.app.state.currentAdjustmentId)) {
                const today = typeof Utils !== 'undefined' && Utils.getLocalDate ? Utils.getLocalDate() : new Date().toISOString().split('T')[0];
                dateInput.value = today;
                if (dateInput._flatpickr) dateInput._flatpickr.setDate(today);
            }
        }
        else if (sheetId === 'sheet-payment-in' || sheetId === 'sheet-payment-out') {
            // UPGRADE: Reset the display card when opening a new payment form
            const prefix = sheetId === 'sheet-payment-in' ? 'pay-in' : 'pay-out';
            const display = document.getElementById(`${prefix}-customer-display`) || document.getElementById(`${prefix}-supplier-display`);
            const input = document.getElementById(`${prefix}-customer`) || document.getElementById(`${prefix}-supplier`);
            
            if (display) {
                display.innerText = sheetId === 'sheet-payment-in' ? 'Select Customer' : 'Select Supplier';
                display.style.color = 'var(--md-text-muted)';
            }
            if (input) input.value = '';
        }
    },

    closeBottomSheet: async (sheetId) => {
        const sheet = document.getElementById(sheetId);
        if (!sheet || !sheet.classList.contains('open')) { window.softwareBackLock = false; return; }
        const isFormSheet = sheetId === 'sheet-contra-transfer' || sheetId === 'sheet-stock-adjustment' || sheetId === 'sheet-document-formats';
        if (isFormSheet && window.isFormDirty && window.Utils && typeof window.Utils.confirmModal === 'function') {
            const isConfirmed = await window.Utils.confirmModal("Discard unsaved changes?", "Discard", true);
            if (!isConfirmed) {
                window.history.pushState({ internalRoute: true }, '');
                return;
            }
            window.isFormDirty = false;
        }
        window.softwareBackLock = true;
        
        if (typeof UI !== 'undefined' && UI.closeNumpad) {
            UI.closeNumpad();
        }
        // 🚨 STABILITY FIX: The Orphaned Keyboard & Ghost Calendar Shield!
        if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
            document.activeElement.blur();
        }
        if (typeof flatpickr !== 'undefined') {
            // Safely shut down the JavaScript memory instance, not just the CSS class!
            document.querySelectorAll('.flatpickr-input').forEach(el => {
                if (el._flatpickr && el._flatpickr.isOpen) el._flatpickr.close();
            });
            // Failsafe visual cleanup
            document.querySelectorAll('.flatpickr-calendar.open').forEach(p => p.classList.remove('open'));
        }
        const remainingSheets = Array.from(document.querySelectorAll('.bottom-sheet.open')).filter(s => s.id !== sheetId);
        const overlay = document.getElementById('sheet-overlay');
        const successAnimSheetEl = document.getElementById('success-animation');
        const isSuccessShowingSheet = !!(successAnimSheetEl && !successAnimSheetEl.classList.contains('hidden'));
        if ((sheet.classList.contains('drilldown-sheet') || sheetId === 'sheet-settle-bills' || sheetId === 'sheet-linked-docs' || sheetId === 'sheet-smart-search' || sheetId === 'sheet-document-formats' || sheetId === 'sheet-products' || sheetId === 'sheet-simple-master') && !isSuccessShowingSheet) {
            if (sheet._zoomClosing) { window.softwareBackLock = false; return; }
            sheet._zoomClosing = true;
            if (sheet._zoomCloseTimer) { clearTimeout(sheet._zoomCloseTimer); sheet._zoomCloseTimer = null; }
            const src = sheet._zoomMorphSource;
            sheet._zoomMorphSource = null;
            const sr = sheet.getBoundingClientRect();
            const r = (src && src.isConnected && src.offsetParent !== null) ? src.getBoundingClientRect() : null;
            const ox = (r && sr.width > 0) ? Math.round((r.left + r.width / 2) - sr.left) : Math.round((sr.width || window.innerWidth) / 2);
            const oy = (r && sr.height > 0) ? Math.round((r.top + r.height / 2) - sr.top) : Math.round((sr.height || window.innerHeight) / 2);
            sheet.style.setProperty('animation', 'none', 'important');
            sheet.style.setProperty('transform-origin', `${ox}px ${oy}px`, 'important');
            sheet.style.setProperty('pointer-events', 'none', 'important');
            sheet.style.setProperty('backface-visibility', 'hidden', 'important');
            sheet.style.setProperty('will-change', 'transform, opacity', 'important');
            void sheet.offsetWidth;
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    sheet.style.setProperty('transition', 'transform 0.4s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.26s ease-in 0.14s', 'important');
                    sheet.style.setProperty('transform', 'translate3d(0, 0, 0) scale(0.18)', 'important');
                    sheet.style.setProperty('opacity', '0', 'important');
                    if (remainingSheets.length === 0 && overlay) {
                        overlay.style.setProperty('transition', 'opacity 0.28s ease-out', 'important');
                        overlay.style.setProperty('opacity', '0', 'important');
                        UI.resetStatusBarColor();
                    }
                    sheet._zoomCloseTimer = setTimeout(() => {
                        sheet._zoomCloseTimer = null;
                        sheet._zoomClosing = false;
                        sheet.classList.remove('open');
                        sheet.classList.add('hidden');
                        sheet.style.display = '';
                        sheet.style.zIndex = '';
                        sheet.style.removeProperty('transition');
                        sheet.style.removeProperty('transform');
                        sheet.style.removeProperty('transform-origin');
                        sheet.style.removeProperty('opacity');
                        sheet.style.removeProperty('animation');
                        sheet.style.removeProperty('pointer-events');
                        sheet.style.removeProperty('will-change');
                        sheet.style.removeProperty('backface-visibility');
                        if (remainingSheets.length > 0) {
                            let highestZ = 5100;
                            let lowestZ = Infinity;
                            let topRemaining = null;
                            remainingSheets.forEach(el => {
                                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                                if (!isNaN(z) && z >= highestZ) { highestZ = z; topRemaining = el; }
                                if (!isNaN(z) && z < lowestZ) lowestZ = z;
                            });
                            if (topRemaining) {
                                topRemaining.classList.remove('sheet-behind');
                                topRemaining.style.visibility = '';
                                topRemaining.style.pointerEvents = '';
                            }
                            if (overlay) overlay.style.zIndex = (lowestZ !== Infinity ? lowestZ : highestZ) - 5;
                        } else if (overlay) {
                            overlay.classList.remove('open');
                            overlay.classList.add('hidden');
                            overlay.style.display = '';
                            overlay.style.zIndex = '';
                            overlay.style.removeProperty('transition');
                            overlay.style.removeProperty('opacity');
                            UI._syncBodyOverflow();
                        }
                        if (sheet.dataset && sheet.dataset.removeOnClose === 'true') sheet.remove();
                        window.softwareBackLock = false;
                    }, 420);
                });
            });
            return;
        }
        if (sheet._morphSource && !isSuccessShowingSheet && document.startViewTransition) {
            const src = sheet._morphSource;
            sheet._morphSource = null;
            const morphSeq = (UI._morphSeq = (UI._morphSeq || 0) + 1);
            document.documentElement.classList.remove('morph-open', 'morph-close-row', 'morph-close-sheet');
            document.documentElement.classList.add('morph-close');
            const isRowClose = !!(src.isConnected && src.matches('.item-entry-card, .list-card, .virtual-item, .m3-card:not(.ws-create-card), .report-btn, .setting-btn, .master-action-btn, .premium-row, .cpd-row, .ded-clickable-row, .cpd-click-row, .dash-fulfillment-row, div.tap-target[onclick]:not(.capsule-btn):not(.dash-bento-card), div.tap-target[data-sollo-action], li, tr'));
            if (isRowClose) {
                document.documentElement.classList.add('morph-close-row');
                if (sheet.classList.contains('drilldown-sheet') || (sheet.getAttribute('data-no-swipe') === 'true' && !sheet.classList.contains('centered-modal'))) document.documentElement.classList.add('morph-close-sheet');
                void src.offsetHeight;
            }
            sheet.style.viewTransitionName = 'app-morph';
            if (src.isConnected) src.style.viewTransitionName = '';
            let revealedSheet = null;
            const vt = document.startViewTransition(() => {
                sheet.style.viewTransitionName = '';
                sheet.style.setProperty('transition', 'none', 'important');
                sheet.style.setProperty('animation', 'none', 'important');
                sheet.classList.remove('open');
                sheet.classList.add('hidden');
                sheet.style.display = '';
                sheet.style.zIndex = '';
                if (remainingSheets.length > 0) {
                    let highestZ = 5100;
                    let topRemaining = null;
                    let lowestZ = Infinity;
                    remainingSheets.forEach(el => {
                        const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                        if (!isNaN(z) && z >= highestZ) { highestZ = z; topRemaining = el; }
                        if (!isNaN(z) && z < lowestZ) lowestZ = z;
                    });
                    if (topRemaining) {
                        revealedSheet = topRemaining;
                        topRemaining.style.setProperty('transition', 'none', 'important');
                        topRemaining.classList.remove('sheet-behind');
                        topRemaining.style.visibility = '';
                        topRemaining.style.pointerEvents = '';
                    }
                    if (overlay) overlay.style.zIndex = (lowestZ !== Infinity ? lowestZ : highestZ) - 5;
                } else if (overlay) {
                    overlay.style.setProperty('transition', 'none', 'important');
                    overlay.classList.remove('open');
                    overlay.classList.add('hidden');
                    overlay.style.display = '';
                    overlay.style.zIndex = '';
                    UI._syncBodyOverflow();
                    UI.resetStatusBarColor();
                }
                if (src.isConnected && src.offsetParent !== null) {
                    src.style.viewTransitionName = 'app-morph';
                }
            });
            const clearCloseOverrides = () => {
                if (UI._morphSeq === morphSeq) document.documentElement.classList.remove('morph-close', 'morph-close-row', 'morph-close-sheet');
                if (src.isConnected) src.style.viewTransitionName = '';
                sheet.style.viewTransitionName = '';
                sheet.style.removeProperty('transition');
                sheet.style.removeProperty('animation');
                if (revealedSheet) revealedSheet.style.removeProperty('transition');
                if (overlay) overlay.style.removeProperty('transition');
                if (sheet && sheet.dataset && sheet.dataset.removeOnClose === 'true') sheet.remove();
                window.softwareBackLock = false;
            };
            vt.finished.then(clearCloseOverrides).catch(clearCloseOverrides);
            if ((sheetId === 'sheet-payment-in' || sheetId === 'sheet-payment-out') && typeof app !== 'undefined' && app.state) {
                app.state.currentReceiptId = null;
            }
            if (sheetId === 'sheet-stock-adjustment' && typeof app !== 'undefined' && app.state) {
                app.state.currentAdjustmentId = null;
            }
            if (sheetId === 'sheet-contra-transfer' && typeof app !== 'undefined' && app.state) {
                app.state.currentContraId = null;
            }
            return;
        }
        sheet.classList.remove('open');

        if (remainingSheets.length === 0 && overlay) {
            overlay.classList.remove('open');
            UI.resetStatusBarColor();
            UI.awaitAnim(overlay, 220).then(() => { if (!overlay.classList.contains('open')) overlay.style.zIndex = ''; });
        } else if (remainingSheets.length > 0 && overlay) {
            let highestZ = 5100;
            let topRemaining = null;
            let lowestZ = Infinity;
            remainingSheets.forEach(el => {
                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                if (!isNaN(z) && z >= highestZ) { highestZ = z; topRemaining = el; }
                if (!isNaN(z) && z < lowestZ) lowestZ = z;
            });
            if (topRemaining) {
                topRemaining.classList.remove('sheet-behind');
                topRemaining.style.visibility = '';
                topRemaining.style.pointerEvents = '';
            }
            overlay.style.zIndex = (lowestZ !== Infinity ? lowestZ : highestZ) - 5;
        }

        // Wait for the exact native CSS transition to finish before hiding!
        UI.awaitAnim(sheet, 220).then(() => {
            if (sheet && !sheet.classList.contains('open')) {
                if (sheet.dataset && sheet.dataset.removeOnClose === 'true') {
                    sheet.remove();
                } else {
                    sheet.classList.add('hidden');
                    sheet.style.zIndex = '';
                }
            }
            const currentlyOpen = document.querySelectorAll('.bottom-sheet.open').length;
            if (currentlyOpen === 0 && overlay) {
                overlay.classList.add('hidden');
                overlay.style.display = '';
                UI._syncBodyOverflow();
            }
            window.softwareBackLock = false;
        });

        // ENTERPRISE FIX: Only clear the Receipt ID if we are actually closing the Cashbook form!
        if ((sheetId === 'sheet-payment-in' || sheetId === 'sheet-payment-out') && typeof app !== 'undefined' && app.state) {
            app.state.currentReceiptId = null;
        }
        if (sheetId === 'sheet-stock-adjustment' && typeof app !== 'undefined' && app.state) {
            app.state.currentAdjustmentId = null;
        }
        if (sheetId === 'sheet-contra-transfer' && typeof app !== 'undefined' && app.state) {
            app.state.currentContraId = null;
        }
        
        // ENTERPRISE FIX: Smart Search does not use history states! 
        // Returning here prevents the search menu from stealing the Cashbook's state and closing the entire form!
        if (sheetId === 'sheet-smart-search') return;
        
        // ENTERPRISE FIX: Removed manual history pop! index.html handles this automatically.
    },

    // ==========================================
    // ENTERPRISE UPGRADE: DEDICATED SMART SEARCH
    // ==========================================
    openSmartSearch: (targetType, formPrefix) => {
        UI.state.smartSearchTarget = targetType;
        UI.state.smartSearchPrefix = formPrefix;
        
        const titleEl = document.getElementById('smart-search-title');
        const inputEl = document.getElementById('smart-search-input');
        const tabsEl = document.getElementById('smart-search-tabs');
        
        if (targetType === 'customer') titleEl.innerText = "Select Customer";
        else if (targetType === 'supplier') titleEl.innerText = "Select Supplier";
        else if (targetType === 'item') titleEl.innerText = "Add Product";
        else if (targetType === 'party') titleEl.innerText = "Select Party";
        else if (targetType === 'item_ledger_report') titleEl.innerText = "Select Product";
        else if (targetType === 'bank_ledger_report') titleEl.innerText = "Bank & Cash Ledgers";
        
        if (tabsEl) {
            if (targetType === 'party') {
                tabsEl.style.display = 'flex';
                if (window.selectSmartPartyTab) window.selectSmartPartyTab(UI.state.smartSearchPartyFilter || 'customer', true);
            } else {
                tabsEl.style.display = 'none';
            }
        }
        
        inputEl.value = '';
        if (inputEl.nextElementSibling) inputEl.nextElementSibling.classList.add('hidden');
        UI.executeSmartSearch(); // Load initial list
        UI.openBottomSheet('sheet-smart-search');
        
        // Disabled so the keyboard doesn't violently shift the screen
        // setTimeout(() => inputEl.focus(), 350);
    },

    // NEW: Handles the "+" icon tap inside the search bar header!
    createNewFromSearch: () => {
        // 1. Capture what the user was searching for
        const searchInput = document.getElementById('smart-search-input');
        const typedText = searchInput ? searchInput.value.trim() : '';

        UI.closeBottomSheet('sheet-smart-search');
        
        if (UI.state.smartSearchTarget === 'bank_ledger_report') {
            if (window.app) window.app.openForm('account');
            if (typedText) {
                setTimeout(() => {
                    const nameBox = document.querySelector('#form-account input[name="name"]');
                    if (nameBox) {
                        nameBox.value = typedText;
                        nameBox.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                }, 250);
            }
        } else if (UI.state.smartSearchTarget === 'item' || UI.state.smartSearchTarget === 'item_ledger_report') {
            if(window.app) window.app.openForm('product');
            
            // 2. Auto-fill the Product Name
            if (typedText) {
                setTimeout(() => {
                    const nameBox = document.getElementById('prod-name');
                    if (nameBox) {
                        nameBox.value = typedText;
                        // Tell the app's internal brain that the text changed
                        nameBox.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                }, 250); // Wait 250ms for the form to finish sliding up
            }
            
        } else {
            if(window.app) window.app.openForm('ledger');
            
            // 2. Auto-fill the Party Name and Type
            if (typedText) {
                setTimeout(() => {
                    const nameBox = document.getElementById('ledger-name');
                    if (nameBox) {
                        nameBox.value = typedText;
                        nameBox.dispatchEvent(new Event('input', { bubbles: true }));
                        
                        // 🚀 Bonus: Auto-select Customer or Supplier based on what they were searching!
                        const typeBox = document.querySelector('#form-ledger select[name="type"]');
                        if (typeBox && UI.state.smartSearchTarget) {
                            typeBox.value = UI.state.smartSearchTarget === 'supplier' ? 'Supplier' : 'Customer';
                        }
                    }
                }, 250);
            }
        }
    },

    executeSmartSearch: (_immediate = false) => {
        const inpEl = document.getElementById('smart-search-input');
        const query = (inpEl ? inpEl.value : '').toLowerCase();
        if (!_immediate && query) {
            clearTimeout(UI._smartSearchTimer);
            UI._smartSearchTimer = setTimeout(() => UI.executeSmartSearch(true), 90);
            return;
        }
        clearTimeout(UI._smartSearchTimer);
        const resultsContainer = document.getElementById('smart-search-results');
        const targetType = UI.state.smartSearchTarget;
        const prefix = UI.state.smartSearchPrefix;
        let results = [];
        const rawSalesRef = UI.state.rawData.sales || [];
        const rawPurchRef = UI.state.rawData.purchases || [];
        if (!UI._smartFreqCache || UI._smartFreqCache.salesRef !== rawSalesRef || UI._smartFreqCache.purchRef !== rawPurchRef) {
            const pFreq = {};
            const sItemFreq = {};
            const pItemFreq = {};
            rawSalesRef.forEach(s => {
                if (s.status !== 'Cancelled') {
                    if (s.customerId) pFreq[s.customerId] = (pFreq[s.customerId] || 0) + 1;
                    if (s.status !== 'Open') (s.items || []).forEach(row => { sItemFreq[row.itemId] = (sItemFreq[row.itemId] || 0) + 1; });
                }
            });
            rawPurchRef.forEach(p => {
                if (p.status !== 'Cancelled') {
                    if (p.supplierId) pFreq[p.supplierId] = (pFreq[p.supplierId] || 0) + 1;
                    if (p.status !== 'Open') (p.items || []).forEach(row => { pItemFreq[row.itemId] = (pItemFreq[row.itemId] || 0) + 1; });
                }
            });
            UI._smartFreqCache = { salesRef: rawSalesRef, purchRef: rawPurchRef, partyFreq: pFreq, salesItemFreq: sItemFreq, purchItemFreq: pItemFreq };
        }
        if (targetType === 'customer' || targetType === 'supplier' || targetType === 'party') {
            const activePartyTab = UI.state.smartSearchPartyFilter || 'customer';
            const isCust = targetType === 'customer' || (targetType === 'party' && activePartyTab === 'customer');
            const isSupp = targetType === 'supplier' || (targetType === 'party' && activePartyTab === 'supplier');
            const normSmartPhone = (p) => {
                const d = String(p || '').replace(/\D/g, '').replace(/^0+/, '');
                return (d.length > 10 && d.startsWith('91')) ? d.slice(2) : d;
            };
            const qSmartPhone = normSmartPhone(query);
            results = UI.state.rawData.ledgers.filter(l => {
                const safeType = String(l.type).toLowerCase();
                if (isCust && safeType !== 'customer') return false;
                if (isSupp && safeType !== 'supplier') return false;
                const lPhoneNorm = normSmartPhone(l.phone);
                if (qSmartPhone && lPhoneNorm && lPhoneNorm.includes(qSmartPhone)) return true;
                return window.fuzzyMatch(query, `${l.name || ''} ${l.phone || ''} ${lPhoneNorm} ${l.city || ''} ${l.gst || ''}`);
            });
            const partyFreq = UI._smartFreqCache.partyFreq;
            const pq = query.trim();
            results.sort((a, b) => {
                if (pq) {
                    const na = String(a.name || '').toLowerCase();
                    const nb = String(b.name || '').toLowerCase();
                    const sa = na === pq ? 3 : (na.startsWith(pq) ? 2 : (na.includes(pq) ? 1 : 0));
                    const sb = nb === pq ? 3 : (nb.startsWith(pq) ? 2 : (nb.includes(pq) ? 1 : 0));
                    if (sb !== sa) return sb - sa;
                }
                const fa = partyFreq[a.id] || 0;
                const fb = partyFreq[b.id] || 0;
                if (fb !== fa) return fb - fa;
                return String(a.name || '').localeCompare(String(b.name || ''));
            });
            
            const emptyHTML = `
            <div style="padding: 40px 20px; text-align: center;">
                <div style="color: var(--md-text-muted); margin-bottom: 16px; font-size: 14px;">No matches found.</div>
                <button class="btn-primary tap-target" onclick="UI.createNewFromSearch()" style="height: 44px; min-height: 44px; padding: 0 24px; border-radius: 22px; margin: 0 auto; display: inline-flex; box-shadow: 0 4px 12px rgba(0,97,164,0.2);"><span class="material-symbols-outlined" style="font-size: 18px; margin-right: 6px;">add</span> Create New Party</button>
            </div>`;

            // 🚀 ENTERPRISE UPGRADE: Infinite Scroll Virtual List for Parties!
            UI.renderVirtualList(resultsContainer, results, (l) => {
                const safeName = String(l.name || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
                const rowIcon = String(l.type).toLowerCase() === 'customer' ? 'person' : 'storefront';
                const rowColor = String(l.type).toLowerCase() === 'customer' ? '#0061a4' : '#ba1a1a';
                
                const selectKey = targetType === 'party' ? prefix : `${prefix}-${targetType}`;
                return `
                <div class="m3-card tap-target" onclick="UI.selectSmartParty('${selectKey}', '${l.id}', '${safeName}')" style="padding: 14px 16px; margin-bottom: 8px; border-radius: 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.05); display: flex; justify-content: flex-start; align-items: center; gap: 12px; cursor: pointer;">
                    <div class="icon-circle" style="width: 40px; height: 40px; background: var(--md-surface-variant); color: ${rowColor}; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                        <span class="material-symbols-outlined" style="font-size: 20px;">${rowIcon}</span>
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2;">${UI.highlightText(l.name, query)}</strong>
                        <small style="color: var(--md-text-muted); display: block; margin-top: 4px; line-height: 1.3;">${window.escHtml(l.phone || 'No Phone')}</small>
                    </div>
                </div>`;
            }, emptyHTML);
            
        } 
        // --- 2. ITEM SEARCH (Products & Inventory) ---
        else if (targetType === 'item') {
            const isSales = prefix === 'sales';
            
            const freqMap = isSales ? UI._smartFreqCache.salesItemFreq : UI._smartFreqCache.purchItemFreq;

            const itemSearchFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            results = (UI.state.rawData.items || []).filter(i => (!itemSearchFirmId || !i.firmId || String(i.firmId) === String(itemSearchFirmId)) && window.fuzzyMatch(query, `${i.name || ''} ${i.sku || ''} ${i.hsn || ''} ${i.uom || ''} ${i.category || ''} ${i.barcode || ''} ${i.description || ''}`));
            const iq = query.trim();
            results.sort((a, b) => {
                if (iq) {
                    const na = String(a.name || '').toLowerCase();
                    const nb = String(b.name || '').toLowerCase();
                    const sa = na === iq ? 3 : (na.startsWith(iq) ? 2 : (na.includes(iq) ? 1 : 0));
                    const sb = nb === iq ? 3 : (nb.startsWith(iq) ? 2 : (nb.includes(iq) ? 1 : 0));
                    if (sb !== sa) return sb - sa;
                }
                const freqA = freqMap[a.id] || 0;
                const freqB = freqMap[b.id] || 0;
                if (freqB !== freqA) return freqB - freqA;
                return (a.name || '').localeCompare(b.name || '');
            });
            
            const emptyHTML = `
            <div style="padding: 40px 20px; text-align: center;">
                <div style="color: var(--md-text-muted); margin-bottom: 16px; font-size: 14px;">No products found.</div>
                <button class="btn-primary tap-target" onclick="UI.createNewFromSearch()" style="height: 44px; min-height: 44px; padding: 0 24px; border-radius: 22px; margin: 0 auto; display: inline-flex; box-shadow: 0 4px 12px rgba(0,97,164,0.2);"><span class="material-symbols-outlined" style="font-size: 18px; margin-right: 6px;">add</span> Add New Product</button>
            </div>`;

            // 🚀 ENTERPRISE UPGRADE: Infinite Scroll Virtual List for Products!
            UI.renderVirtualList(resultsContainer, results, (i) => {
                const safeName = String(i.name || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
                const price = isSales ? (parseFloat(i.sellPrice) || 0) : (parseFloat(i.buyPrice) || 0);
                const safeUom = String(i.uom || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
                const safeHsn = String(i.hsn || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
                
                if (prefix === 'adj') {
                    // Stock Adjustment View
                    const rawGst = parseFloat(i.stockGst);
                    const rawNon = parseFloat(i.stockNonGst);
                    const g = isNaN(rawGst) ? (parseFloat(i.stock) || 0) : rawGst;
                    const ng = isNaN(rawNon) ? 0 : rawNon;
                    
                    return `
                    <div class="m3-card tap-target" onclick="const _aid=document.getElementById('adj-product-id'); if(_aid){_aid.value='${i.id}'; _aid.dispatchEvent(new Event('input',{bubbles:true}));} document.getElementById('adj-product-display').innerText='${safeName} (GST: ${g} | Non: ${ng})'; document.getElementById('adj-product-display').style.color='var(--md-on-surface)'; UI.closeBottomSheet('sheet-smart-search');" style="padding: 14px 16px; margin-bottom: 8px; border-radius: 8px; display: flex; align-items: center; gap: 12px; cursor: pointer;">
                        <div class="icon-circle" style="width: 40px; height: 40px; background: var(--md-surface-variant); color: var(--md-primary);"><span class="material-symbols-outlined" style="font-size: 20px;">inventory_2</span></div>
                        <div style="flex: 1; min-width: 0;"><strong style="font-size: 15px; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${UI.highlightText(i.name, query)}</strong><small style="color: var(--md-text-muted);">GST: ${g} | Non-GST: ${ng}</small></div>
                    </div>`;
                } else {
                    // 🚀 ENTERPRISE UPGRADE: 1-Tap POS Style Adding! (Kills the Accordion)
                    const stockVal = parseFloat(i.stock) || 0;
                    const isLowStock = !i.skipStockTracking && parseFloat(i.minStock) > 0 && stockVal <= parseFloat(i.minStock);
                    const stockStr = `<span style="display: inline-block; padding: 4px 8px; margin-top: 2px; margin-bottom: 2px; line-height: 1.2; border-radius: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background: ${stockVal <= 0 ? 'rgba(186, 26, 26, 0.1)' : (isLowStock ? 'rgba(245, 127, 23, 0.1)' : 'rgba(20, 108, 46, 0.1)')}; color: ${stockVal <= 0 ? 'var(--md-error)' : (isLowStock ? '#d84315' : 'var(--md-success)')}; border: 1px solid ${stockVal <= 0 ? 'rgba(186, 26, 26, 0.3)' : (isLowStock ? 'rgba(245, 127, 23, 0.3)' : 'rgba(20, 108, 46, 0.3)')};">${stockVal <= 0 ? 'Out of Stock' : (isLowStock ? 'Low Stock: ' + stockVal : 'In Stock: ' + stockVal)}</span>`;
                    
                    return `
                    <div class="m3-card tap-target" style="padding: 14px 16px; margin-bottom: 8px; border-radius: 8px; display: flex; align-items: center; justify-content: space-between; gap: 12px; cursor: pointer;"
                        onclick="UI.addSmartItemRow('${prefix}', '${i.id}', '${safeName}', ${price}, ${i.gst || 0}, '${safeUom}', '${safeHsn}', ${i.buyPrice || 0}, 1, false); if(window.Utils) window.Utils.showToast('✅ Added ${safeName}'); UI.closeBottomSheet('sheet-smart-search');">
                        
                        <div class="icon-circle" style="width: 40px; height: 40px; min-width: 40px; background: var(--md-surface-variant); color: ${stockVal <= 0 ? 'var(--md-error)' : 'var(--md-primary)'}; border-radius: 50%; display: flex; justify-content: center; align-items: center; flex-shrink: 0;">
                            <span class="material-symbols-outlined" style="font-size: 20px;">inventory_2</span>
                        </div>
                        
                        <div style="flex: 1 1 auto; min-width: 0; text-align: left;">
                            <strong style="font-size: 15px; color: var(--md-on-surface); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; margin-bottom: 4px;">${UI.highlightText(i.name, query)}</strong>
                            ${stockStr}
                        </div>
                        
                        <div style="text-align: right; flex-shrink: 0; display: flex; align-items: center; gap: 12px;">
                            <strong style="color: var(--md-primary); font-size: 16px; line-height: 1.2;">₹${price.toFixed(2)}</strong>
                            <span class="material-symbols-outlined" style="color: var(--md-success); font-size: 24px; background: rgba(20, 108, 46, 0.1); border-radius: 50%; padding: 4px;">add</span>
                        </div>
                    </div>`;
                }
            }, emptyHTML);
        } else if (targetType === 'bank_ledger_report') {
            const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : 'firm1';
            const rawAccounts = (UI.state.rawData.accounts || []).filter(a => !a.firmId || String(a.firmId) === String(activeFirmId));
            const firmCashId = window.getCashAccountId ? window.getCashAccountId(activeFirmId) : 'cash';
            const isCashFn = window.isCashAccountId || ((id) => !id || String(id) === 'cash' || String(id).startsWith('cash_'));
            const displayAccounts = [...rawAccounts];
            if (!displayAccounts.some(a => String(a.id) === firmCashId || isCashFn(a.id))) {
                displayAccounts.unshift({ id: firmCashId, name: 'Cash Drawer', type: 'Cash' });
            }
            const filtered = displayAccounts.filter(a => window.fuzzyMatch(query, a.name || '') || window.fuzzyMatch(query, a.type || 'Bank'));
            let html = '';
            filtered.forEach(a => {
                const isCash = isCashFn(a.id) || String(a.type || '').toLowerCase() === 'cash';
                const icon = isCash ? 'payments' : 'account_balance';
                html += `<div class="tap-target" onclick="UI.closeBottomSheet('sheet-smart-search'); if(window.app) window.app.openAccountLedger('${window.escJsAttr ? window.escJsAttr(a.id) : String(a.id || '')}');" style="padding: 14px 16px; border-bottom: 1px solid var(--md-surface-variant); display: flex; align-items: center; gap: 14px; cursor: pointer;"><div class="icon-circle" style="width: 40px; height: 40px; background: rgba(0, 97, 164, 0.1); color: var(--md-primary); box-shadow: none; flex-shrink: 0;"><span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span></div><div style="flex: 1; min-width: 0;"><strong style="display: block; font-size: 15px; color: var(--md-on-surface); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${UI.highlightText(a.name || 'Account', query)}</strong><small style="color: var(--md-text-muted);">${window.escHtml ? window.escHtml(a.type || 'Bank') : String(a.type || 'Bank')}</small></div><span class="material-symbols-outlined" style="color: var(--md-outline-variant);">chevron_right</span></div>`;
            });
            if (filtered.length === 0) {
                html = `<div style="padding: 32px 16px; text-align: center; color: var(--md-text-muted);">No matching accounts found.</div>`;
            }
            resultsContainer.innerHTML = html;
        }
    },
    


    // ENTERPRISE FIX: Added 'async' lock to prevent UI crashes!
    selectSmartParty: async (typeId, id, name) => {
        const inputId = document.getElementById(`${typeId}-id`);
        const display = document.getElementById(`${typeId}-display`);
        
        if(inputId) {
            inputId.value = id;
            inputId.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if(display) {
            display.innerText = name;
            display.style.color = 'var(--md-on-surface)';
        }
        
        // ENTERPRISE FIX: Correctly parse Cashbook prefixes AND await the database fetch BEFORE closing!
        const prefix = typeId.replace('-customer', '').replace('-supplier', ''); 
        
        // 🚀 PROGRESSIVE DISCLOSURE TRIGGER
        if (prefix === 'sales' || prefix === 'purchase') {
            const step2 = document.getElementById(`${prefix}-step-2`);
            const footer = document.getElementById(`${prefix}-sticky-footer`);
            if (step2 && step2.classList.contains('hidden')) {
                step2.classList.remove('hidden');
                step2.classList.add('animate-step');
                if (footer) footer.classList.remove('hidden');
            }
        }

        if (typeof app !== 'undefined') {
            if ((prefix === 'sales' || prefix === 'purchase') && typeof app.loadOriginalDocuments === 'function') {
                if (app.state && app.state.currentDocType === 'return') {
                    const tbody = document.getElementById(`${prefix}-items-body`);
                    if (tbody) tbody.innerHTML = '';
                    window[`${prefix}ObservableItems`] = null;
                }
                app.loadOriginalDocuments(id, prefix);
                if (typeof app.updateInlineInsights === 'function') app.updateInlineInsights(id, prefix);
            } else if (prefix === 'pay-in' && typeof app.loadPendingInvoices === 'function') {
                const disp = document.getElementById('pay-in-bills-display');
                if (disp) { disp.innerText = 'Advance / On Account'; disp.style.color = 'var(--md-text-muted)'; }
                const filt = document.getElementById('pay-in-bill-filter');
                if (filt) filt.value = 'All';
                const refEl = document.getElementById('pay-in-invoice-ref');
                if (refEl) { refEl.innerHTML = '<option value="">On Account / Advance</option>'; refEl.selectedIndex = -1; }
                const amtEl = document.getElementById('pay-in-amount');
                if (amtEl && (!window.app || !window.app.state.currentReceiptId)) amtEl.value = '';
                await app.loadPendingInvoices(id, 'in');
            } else if (prefix === 'pay-out' && typeof app.loadPendingInvoices === 'function') {
                const disp = document.getElementById('pay-out-bills-display');
                if (disp) { disp.innerText = 'Advance / On Account'; disp.style.color = 'var(--md-text-muted)'; }
                const filt = document.getElementById('pay-out-bill-filter');
                if (filt) filt.value = 'All';
                const refEl = document.getElementById('pay-out-invoice-ref');
                if (refEl) { refEl.innerHTML = '<option value="">On Account / Advance</option>'; refEl.selectedIndex = -1; }
                const amtEl = document.getElementById('pay-out-amount');
                if (amtEl && (!window.app || !window.app.state.currentReceiptId)) amtEl.value = '';
                await app.loadPendingInvoices(id, 'out');
            } else if (typeId === 'tax-report' && typeof app.generatePartyTaxReport === 'function') {
                app.generatePartyTaxReport(); // 🚨 NEW: Trigger Tax Report Math
            } else if (typeId === 'item-ledger-party' && typeof window.triggerItemLedgerFromForm === 'function') {
                window.triggerItemLedgerFromForm(); // 🚨 NEW: Trigger Item Ledger Filter
            }
        }
        
        if (prefix === 'sales' || prefix === 'purchase') {
            document.querySelectorAll(`#${prefix}-items-body .item-entry-card`).forEach(card => {
                const idEl = card.querySelector('.row-item-id');
                const rateEl = card.querySelector('.row-rate');
                if (!idEl || !rateEl) return;
                card.querySelector('.smart-rate-hint')?.remove();
                const smart = UI.getSmartRate(prefix, idEl.value, parseFloat(rateEl.value) || 0);
                if (smart && smart.msg) {
                    const strip = card.querySelector('.item-extra-strip') || card.querySelector('div > div:first-child');
                    if (strip) strip.insertAdjacentHTML('beforeend', smart.msg);
                }
            });
        }
        if (prefix === 'sales') UI.calcSalesTotals();
        if (prefix === 'purchase') UI.calcPurchaseTotals();
        
        // MOVED: Safely close the sheet only AFTER the database has finished loading!
        UI.closeBottomSheet('sheet-smart-search');
    },

    // ENTERPRISE UPGRADE: SMART PRICING MEMORY ENGINE (WITH CLICKABLE LEDGER)
    getSmartRate: (prefix, itemId, defaultPrice) => {
        const isSales = prefix === 'sales';
        const partyInput = document.getElementById(isSales ? 'sales-customer-id' : 'purchase-supplier-id');
        const partyId = partyInput ? partyInput.value : null;

        if (!partyId) return { price: defaultPrice, msg: '' };

        const historyData = isSales ? UI.state.rawData.sales : UI.state.rawData.purchases;
        const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
        const currentEditId = (window.app && window.app.state) ? window.app.state.currentEditId : null;
        const itemObj = (UI.state.rawData.items || []).find(i => String(i.id) === String(itemId));
        const targetName = itemObj ? String(itemObj.name || '').trim().toLowerCase() : '';
        let lastRate = null;
        let lastDate = 0;
        (historyData || []).forEach(doc => {
            if (currentEditId && String(doc.id) === String(currentEditId)) return;
            if (activeFirmId && doc.firmId && String(doc.firmId) !== String(activeFirmId)) return;
            const docParty = isSales ? doc.customerId : doc.supplierId;
            if (doc.status !== 'Open' && doc.status !== 'Cancelled' && doc.documentType !== 'return' && String(docParty) === String(partyId)) {
                const docTime = new Date(doc.date || 0).getTime();
                (doc.items || []).forEach(row => {
                    const rId = row.itemId || row.id;
                    const rName = String(row.name || '').trim().toLowerCase();
                    const isMatch = String(rId) === String(itemId) || (targetName && rName === targetName);
                    if (isMatch && docTime >= lastDate && !isNaN(parseFloat(row.rate))) {
                        lastRate = parseFloat(row.rate);
                        lastDate = docTime;
                    }
                });
            }
        });
        if (lastRate !== null) {
            const itemName = itemObj ? String(itemObj.name || 'Item History') : 'Item History';
            const dateObj = new Date(lastDate);
            const dateStr = dateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
            const rateLabel = isSales ? 'Last sold' : 'Last bought';
            return {
                price: lastRate,
                msg: `<div class="smart-rate-hint" style="margin-top: 6px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;"><span class="tap-target" onpointerdown="event.stopPropagation();" onclick="event.stopPropagation(); const card=this.closest('.item-entry-card'); const rEl=card&&card.querySelector('.row-rate'); if(rEl){rEl.value='${window.escJsAttr ? window.escJsAttr(lastRate) : lastRate}'; rEl.dispatchEvent(new Event('input',{bubbles:true}));}" style="color: var(--md-primary); font-weight: 700; font-size: 11px; background: rgba(0,97,164,0.1); padding: 3px 8px; border-radius: 999px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-outlined" style="font-size: 13px;">history</span> ${rateLabel}: ₹${lastRate} (${dateStr})</span><span class="tap-target" onpointerdown="event.stopPropagation();" onclick="event.stopPropagation(); if(window.triggerItemLedgerFromForm) window.triggerItemLedgerFromForm('${window.escJsAttr ? window.escJsAttr(itemId) : String(itemId || '')}', '${window.escJsAttr ? window.escJsAttr(itemName) : String(itemName || '')}');" style="color: var(--md-text-muted); font-size: 11px; font-weight: 600; cursor: pointer;">History</span></div>`
            };
        }
        return { price: defaultPrice, msg: '' };
    },

    // 🚨 ENTERPRISE UPGRADE: Inline Qty & Rate Support (Observable Array Engine)
    addSmartItemRow: (prefix, id, name, price, gst, uom, hsn, buyPrice, customQty = 1, forceRate = false) => {
        const containerId = `${prefix}-items-body`;
        const container = document.getElementById(containerId);
        
        // 🚨 POINT OF SALE UPGRADE: Auto-Merge Duplicate Items!
        if (container) {
            const existingRows = Array.from(container.querySelectorAll('.item-entry-card:not([data-removing="1"])'));
            const duplicateRow = existingRows.find(row => {
                const rowIdInput = row.querySelector('.row-item-id');
                return rowIdInput && String(rowIdInput.value) === String(id);
            });

            if (duplicateRow) {
                const qtyInput = duplicateRow.querySelector('.row-qty');
                if (qtyInput) {
                    qtyInput.value = (parseFloat(qtyInput.value) || 0) + customQty;
                    qtyInput.dispatchEvent(new Event('input', { bubbles: true })); // Triggers math recalculation
                    
                    const openSheet = document.querySelector('#sheet-smart-search.open, #sheet-products.open');
                    const rect = duplicateRow.getBoundingClientRect();
                    if (rect.top < 80 || rect.bottom > window.innerHeight - 90) {
                        duplicateRow.scrollIntoView({ behavior: openSheet ? 'instant' : 'smooth', block: 'nearest' });
                    }
                    if (openSheet) openSheet._morphSource = duplicateRow;
                    const bumpDelay = openSheet ? 220 : 0;
                    duplicateRow.classList.remove('item-row-bumped');
                    setTimeout(() => {
                        void duplicateRow.offsetWidth;
                        duplicateRow.classList.add('item-row-bumped');
                        setTimeout(() => {
                            duplicateRow.classList.remove('item-row-bumped');
                        }, 650);
                    }, bumpDelay);
                    return; // Stop here, do not create a duplicate row!
                }
            }
        }

        const emptyState = document.getElementById(`${prefix}-empty-items`);
        if (emptyState) emptyState.style.display = 'none';

        // 1. If the observable array doesn't exist for this form yet, create it!
        if (!window[`${prefix}ObservableItems`]) {
            window[`${prefix}ObservableItems`] = window.createObservableArray([], containerId, (item) => {
                
                // This is the template the array will use every time you push an item!
                return `
                <div class="item-entry-card" style="padding: 14px; margin-bottom: 12px; border-radius: 12px; border: 1px solid var(--md-outline-variant); background: var(--md-surface); box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                    <input type="hidden" class="row-item-id" value="${item.id}">
                    <input type="hidden" class="row-item-name" value="${String(item.name || '').replace(/"/g, '&quot;')}">
                    <input type="hidden" class="row-uom" value="${window.escAttr ? window.escAttr(item.uom || '') : (item.uom || '')}">
                    
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                        <div style="flex: 1; padding-right: 8px; min-width: 0;">
                            <strong style="font-size: 14px; color: var(--md-on-surface); display: block; margin-bottom: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${window.escHtml(item.name)}</strong>
                            <div style="display: flex; gap: 4px; align-items: center; flex-wrap: wrap;">
                                <input type="text" inputmode="decimal" class="row-qty" value="${item.customQty}" oninput="UI.calc${prefix.charAt(0).toUpperCase() + prefix.slice(1)}Totals();" style="width: 65px; padding: 6px 4px; text-align: center; font-weight: bold; border: 1px solid var(--md-primary); border-radius: 4px; color: var(--md-primary); font-size: 16px; background: var(--md-surface); outline: none;">
                                <span style="font-size: 11px; color: var(--md-text-muted); font-weight: 700;">${window.escHtml ? window.escHtml(item.uom || 'Unit') : (item.uom || 'Unit')}</span>
                                <span style="font-size: 12px; color: var(--md-text-muted); font-weight: bold; margin: 0 2px;">×</span>
                                <input type="text" inputmode="decimal" class="row-rate" value="${item.finalRate}" oninput="UI.calc${prefix.charAt(0).toUpperCase() + prefix.slice(1)}Totals();" style="width: 85px; padding: 6px 4px; border: 1px solid var(--md-outline-variant); border-radius: 4px; font-size: 16px; background: var(--md-surface); outline: none;">
                                <span class="row-gst-badge" style="display: inline-block; font-size: 10px; color: var(--md-text-muted); background: transparent; padding: 2px 4px; border-radius: 0; font-weight: 800; white-space: nowrap; line-height: 1.2; margin-top: 2px;">${item.gst || 0}% GST</span>
                                <input type="hidden" class="row-gst" value="${item.gst || 0}">
                                <input type="hidden" class="row-hsn" value="${window.escHtml ? window.escHtml(item.hsn || '') : (item.hsn || '')}">
                            </div>
                        </div>
                        <div style="display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between; align-self: stretch; flex-shrink: 0;">
                            <div class="tap-target" onclick="window.removeInvoiceItemCard(this, '${prefix}')" style="color: var(--md-error); background: transparent; padding: 4px; border-radius: 6px; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center;">
                                <span class="material-symbols-outlined" style="font-size: 18px;">delete</span>
                            </div>
                            <strong class="row-total" style="font-size: 16px; color: var(--md-on-surface); margin-top: auto; padding-top: 6px; font-variant-numeric: tabular-nums;">0.00</strong>
                        </div>
                    </div>
                    <div class="item-extra-strip" style="margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--md-outline-variant); display: flex; flex-direction: column; gap: 4px;">
                        ${prefix === 'sales' ? `
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                            <div style="display:flex; align-items:center; gap:4px;">
                                <span style="font-size:11px; color:var(--md-text-muted); font-weight:600;">Buy: ₹</span>
                                <input type="text" inputmode="decimal" class="row-item-buyprice" value="${item.buyPrice || 0}" step="any" oninput="UI.calcSalesTotals();" style="width:72px; padding:2px 4px; font-size:12px; font-weight:700; border:none; border-bottom:1px solid var(--md-outline-variant); background:transparent; border-radius:0; color:var(--md-on-surface);">
                            </div>
                            <span class="live-margin" style="font-size:11px; font-weight:700; text-align:right;"></span>
                        </div>
                        <span class="live-stock-pill" style="display:block; font-size:11px; font-weight:700; margin-top:2px;"></span>
                        ` : `<input type="hidden" class="row-item-buyprice" value="${item.buyPrice || 0}">`}
                        ${item.msgHtml}
                        ${item.conversionHtml}
                    </div>
                </div>`;
            });
        }
        const smart = UI.getSmartRate(prefix, id, price);
        const finalRate = forceRate ? price : smart.price;
        const msgHtml = smart.msg || '';
        const dbItem = (window.UI.state.rawData.items || []).find(i => i.id === id);
        const altUom = dbItem && dbItem.altUom ? dbItem.altUom : '';
        const conv = dbItem && dbItem.conversionFactor ? parseFloat(dbItem.conversionFactor) || 1 : 1;
        let conversionHtml = '';
        if (altUom && conv > 1) {
            const safeAltUom = String(altUom || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const safeBaseUom = String(uom || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
            conversionHtml = `
            <div style="display:flex; align-items:center; gap:6px; margin-top:10px; background:transparent; padding:4px 0; border:none; width:max-content;">
                <span style="font-size:11px; color:var(--md-primary); font-weight:800;">Quick Convert:</span>
                <input type="text" inputmode="decimal" class="row-qty row-alt-qty" placeholder="0" style="width:50px !important; min-height:28px !important; height:28px !important; padding:2px 4px !important; font-size:14px !important; border:none !important; border-bottom:1px solid var(--md-outline-variant) !important; background:transparent !important; border-radius:0 !important; text-align:center !important; font-weight:bold; color:var(--md-on-surface); outline:none;">
                <span style="font-size:11px; color:var(--md-text-muted); font-weight:800;">${window.Utils && window.Utils.sanitizeHTML ? window.Utils.sanitizeHTML(altUom) : altUom}s</span>
                <span class="material-symbols-outlined tap-target" style="font-size:16px; color:var(--md-primary); cursor:pointer; background:transparent; padding:4px;" title="Convert to Base Units" onclick="const p=this.parentElement; const altQty=parseFloat(p.querySelector('.row-alt-qty').value)||0; const baseQtyEl=this.closest('.item-entry-card').querySelector('.row-qty:not(.row-alt-qty)'); baseQtyEl.value=(altQty * ${conv}); baseQtyEl.dispatchEvent(new Event('input', {bubbles:true})); p.querySelector('.row-alt-qty').value=''; window.Utils.showToast('Converted ${safeAltUom} to ${safeBaseUom}!');">arrow_forward</span>
            </div>
            `;
        }

        // 3. The Core Action: Just push the object to the Array Proxy! 
        // The state.js engine intercepts this and renders the HTML above automatically.
        window[`${prefix}ObservableItems`].push({
            id, name, price, gst, uom, hsn, buyPrice, customQty, finalRate, msgHtml, conversionHtml
        });
        
        if (!window._solloBatchAddingItems) {
            prefix === 'sales' ? UI.calcSalesTotals() : UI.calcPurchaseTotals();
        }
        
        const addedRow = container ? container.lastElementChild : null;
        if (addedRow && !forceRate) {
            const openSheet = document.querySelector('#sheet-smart-search.open, #sheet-products.open');
            const rect = addedRow.getBoundingClientRect();
            if (rect.bottom > window.innerHeight - 90) {
                addedRow.scrollIntoView({ behavior: openSheet ? 'instant' : 'smooth', block: 'nearest' });
            }
            if (openSheet) {
                openSheet._morphSource = addedRow;
            } else {
                addedRow.classList.add('item-row-entering');
                setTimeout(() => {
                    addedRow.classList.remove('item-row-entering');
                }, 500);
            }
        }
    },

    closeAllBottomSheets: () => {
        if (typeof UI !== 'undefined' && UI.closeNumpad) UI.closeNumpad();
        let closedSomething = false;
        document.querySelectorAll('.bottom-sheet.open:not(#sheet-aging-bucket):not(#sheet-fulfillment-bucket):not(#sheet-overdue-bucket):not(#sheet-awaiting-delivery):not(#sheet-bs-breakdown):not(#sheet-pnl-subdetail):not([data-keep-open="true"])').forEach(sheet => {
            sheet.classList.remove('open', 'sheet-behind');
            sheet.style.visibility = '';
            sheet.style.pointerEvents = '';
            setTimeout(() => {
                if (!sheet.classList.contains('open')) {
                    if (sheet.dataset && sheet.dataset.removeOnClose === 'true') {
                        sheet.remove();
                    } else {
                        sheet.classList.add('hidden');
                        sheet.style.display = '';
                        sheet.style.zIndex = '';
                    }
                }
            }, 100);
            closedSomething = true;
        });
        const overlay = document.getElementById('sheet-overlay');
        const keptSheets = Array.from(document.querySelectorAll('#sheet-aging-bucket.open, #sheet-fulfillment-bucket.open, #sheet-overdue-bucket.open, #sheet-awaiting-delivery.open, #sheet-bs-breakdown.open, #sheet-pnl-subdetail.open, .bottom-sheet.open[data-keep-open="true"]'));
        if (overlay && overlay.classList.contains('open') && keptSheets.length === 0) {
            overlay.classList.remove('open');
            setTimeout(() => {
                const currentlyOpen = document.querySelectorAll('.bottom-sheet.open').length;
                if (currentlyOpen === 0) {
                    overlay.classList.add('hidden');
                    overlay.style.display = '';
                    overlay.style.zIndex = '';
                    UI._syncBodyOverflow();
                }
            }, 100);
            closedSomething = true;
        }
        else if (overlay && keptSheets.length > 0) {
            let maxKeptZ = 5110;
            let minKeptZ = Infinity;
            let topKept = null;
            keptSheets.forEach(el => {
                const z = parseInt(window.getComputedStyle(el).zIndex, 10);
                if (!isNaN(z) && z >= maxKeptZ) { maxKeptZ = z; topKept = el; }
                if (!isNaN(z) && z < minKeptZ) minKeptZ = z;
            });
            if (topKept) {
                topKept.classList.remove('sheet-behind');
                topKept.style.visibility = '';
                topKept.style.pointerEvents = '';
            }
            overlay.style.zIndex = (minKeptZ !== Infinity ? minKeptZ : maxKeptZ) - 5;
        }
        
        // ENTERPRISE FIX: Removed manual history pop! index.html handles this automatically.
    },
        

    selectLedger: async (id, name, prefix) => {
        const inputId = document.getElementById(`${prefix}-customer-id`) || document.getElementById(`${prefix}-supplier-id`) || document.getElementById(`${prefix}-customer`) || document.getElementById(`${prefix}-supplier`);
        if (inputId) inputId.value = id;
        if ((prefix === 'sales' || prefix === 'purchase') && id && window.UI && window.UI.state && window.UI.state.rawData) {
            const isCust = prefix === 'sales';
            const docs = (isCust ? window.UI.state.rawData.sales : window.UI.state.rawData.purchases) || [];
            const cbs = window.UI.state.rawData.cashbook || [];
            let unallocAdv = 0;
            cbs.forEach(c => {
                if (c.ledgerId === id && !c.isAutoGenerated) {
                    const amt = parseFloat(c.amount) || 0;
                    const imp = isCust ? (c.type === 'in' ? amt : -amt) : (c.type === 'out' ? amt : -amt);
                    if (imp > 0.01) {
                        const lRef = c.invoiceRef || c.linkedInvoice;
                        if (!lRef) { unallocAdv += imp; }
                        else {
                            const refs = String(lRef).split(',').map(x => x.trim()).filter(Boolean);
                            let rem = imp;
                            refs.forEach(ref => {
                                const lDoc = docs.find(d => d.id === ref || d.invoiceNo === ref || d.poNo === ref || d.orderNo === ref || String(d.id).endsWith(ref));
                                const appA = (c.allocationMap && c.allocationMap[ref] !== undefined) ? (parseFloat(c.allocationMap[ref]) || 0) : ((lDoc && c.allocationMap && c.allocationMap[lDoc.id] !== undefined) ? (parseFloat(c.allocationMap[lDoc.id]) || 0) : Math.min(lDoc ? (parseFloat(lDoc.grandTotal) || 0) : (imp / refs.length), rem));
                                if (appA > 0) rem -= appA;
                            });
                            if (rem > 0.01) unallocAdv += rem;
                        }
                    }
                }
            });
            if (unallocAdv > 0.01 && window.Utils) {
                setTimeout(() => window.Utils.showToast(`Advance Pool available for ${name}: ₹${unallocAdv.toFixed(2)}`), 350);
            }
        }
        
        const display = document.getElementById(`${prefix}-customer-display`) || document.getElementById(`${prefix}-supplier-display`);
        if(display) {
            display.innerText = name; 
            display.style.color = 'var(--md-on-surface)';
        }
        
        // 🚀 PROGRESSIVE DISCLOSURE TRIGGER
        if (prefix === 'sales' || prefix === 'purchase') {
            const step2 = document.getElementById(`${prefix}-step-2`);
            const footer = document.getElementById(`${prefix}-sticky-footer`);
            if (step2 && step2.classList.contains('hidden')) {
                step2.classList.remove('hidden');
                step2.classList.add('animate-step');
                if (footer) footer.classList.remove('hidden');
            }
        }

        if (typeof app !== 'undefined') {
            if ((prefix === 'sales' || prefix === 'purchase') && typeof app.loadOriginalDocuments === 'function') {
                if (app.state && app.state.currentDocType === 'return') {
                    const tbody = document.getElementById(`${prefix}-items-body`);
                    if (tbody) tbody.innerHTML = '';
                    window[`${prefix}ObservableItems`] = null;
                }
                app.loadOriginalDocuments(id, prefix);
                if (typeof app.updateInlineInsights === 'function') app.updateInlineInsights(id, prefix);
            } else if (prefix === 'pay-in' && typeof app.loadPendingInvoices === 'function') {
                const disp = document.getElementById('pay-in-bills-display');
                if (disp) { disp.innerText = 'Advance / On Account'; disp.style.color = 'var(--md-text-muted)'; }
                const filt = document.getElementById('pay-in-bill-filter');
                if (filt) filt.value = 'All';
                const refEl = document.getElementById('pay-in-invoice-ref');
                if (refEl) { refEl.innerHTML = '<option value="">On Account / Advance</option>'; refEl.selectedIndex = -1; }
                const amtEl = document.getElementById('pay-in-amount');
                if (amtEl && (!window.app || !window.app.state.currentReceiptId)) amtEl.value = '';
                await app.loadPendingInvoices(id, 'in');
            } else if (prefix === 'pay-out' && typeof app.loadPendingInvoices === 'function') {
                const disp = document.getElementById('pay-out-bills-display');
                if (disp) { disp.innerText = 'Advance / On Account'; disp.style.color = 'var(--md-text-muted)'; }
                const filt = document.getElementById('pay-out-bill-filter');
                if (filt) filt.value = 'All';
                const refEl = document.getElementById('pay-out-invoice-ref');
                if (refEl) { refEl.innerHTML = '<option value="">On Account / Advance</option>'; refEl.selectedIndex = -1; }
                const amtEl = document.getElementById('pay-out-amount');
                if (amtEl && (!window.app || !window.app.state.currentReceiptId)) amtEl.value = '';
                await app.loadPendingInvoices(id, 'out');
            }
        }

        // 🚨 CRITICAL FIX: Instantly recalculate taxes in case the new party triggers IGST!
        if (prefix === 'sales') UI.calcSalesTotals();
        if (prefix === 'purchase') UI.calcPurchaseTotals();

        UI.closeBottomSheet('sheet-smart-search');
    },

    renderProductList: (items, searchTerm = '') => {
        // 🚨 STATIC FIX: We no longer clear the selection array here so it survives during searching!
        const isPurchase = UI.state.activeActivity === 'purchase';
        const container = document.getElementById('list-products');
        if(!container) return;
        
        const emptyHTML = `<div style="padding: 24px; text-align: center; color: var(--md-text-muted);">No products found.</div>`;

        // Filter items dynamically if a search term is passed
        let displayItems = items;
        if (searchTerm) {
            const prodTxt = (i) => `${i.name || ''} ${i.sku || ''} ${i.hsn || ''} ${i.uom || ''} ${i.category || ''} ${i.barcode || ''}`;
            displayItems = items.filter(i => window.fuzzyMatch(searchTerm, prodTxt(i)));
            if (typeof window.fuzzyScore === 'function') {
                displayItems.sort((a, b) => {
                    const sb = window.fuzzyScore(searchTerm, prodTxt(b));
                    const sa = window.fuzzyScore(searchTerm, prodTxt(a));
                    if (sb !== sa) return sb - sa;
                    return (a.name || '').localeCompare(b.name || '');
                });
            }
        }

        UI.renderVirtualList(container, displayItems, (item) => {
            const price = parseFloat(isPurchase ? (item.buyPrice || 0) : (item.sellPrice || 0)) || 0;
            const currentStock = parseFloat(item.stock) || 0;
            const minStock = parseFloat(item.minStock) || 0;
            // Sync visual badge with Inventory & Reorder Report math (<= minStock)
            const isLowStock = !item.skipStockTracking && minStock > 0 && currentStock <= minStock;
            
            const rawGst = parseFloat(item.stockGst);
            const rawNon = parseFloat(item.stockNonGst);
            const gstStock = isNaN(rawGst) ? currentStock : rawGst;
            const nonGstStock = isNaN(rawNon) ? 0 : rawNon;

            // 🚨 DYNAMIC STATE FETCH: Check if this item is currently in the active selection memory!
            const isSelected = UI.state.selectedProducts.some(p => p.id === item.id);
            const bg = isSelected ? 'var(--md-surface-variant)' : 'transparent';
            const checked = isSelected ? 'checked' : '';
            
            return `
            <div class="m3-card tap-target" style="background: ${bg}; padding: 12px 16px; margin-bottom: 8px; border-radius: 12px; border: 1px solid ${isSelected ? 'var(--md-primary)' : 'var(--md-outline-variant)'}; display: flex; align-items: center; justify-content: space-between; gap: 12px; transition: all 0.2s;" data-sollo-action="toggle-product-select" data-id="${window.escAttr ? window.escAttr(item.id) : ''}" data-name="${window.escAttr ? window.escAttr(item.name || '') : ''}" data-price="${price}" data-gst="${item.gst || 0}" data-uom="${window.escAttr ? window.escAttr(item.uom || '') : ''}" data-hsn="${window.escAttr ? window.escAttr(item.hsn || '') : ''}" data-buyprice="${item.buyPrice || 0}">
                <div style="flex: 1; min-width: 0;">
                    <strong style="font-size: 15px; color: ${isSelected ? 'var(--md-primary)' : 'var(--md-on-surface)'}; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 4px;">${window.UI.highlightText(item.name || 'Unnamed Product', searchTerm)}</strong>
                    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <span style="font-size: 11px; font-weight: 800; color: ${isLowStock ? 'var(--md-error)' : 'var(--md-text-muted)'}; background: ${isLowStock ? 'rgba(186, 26, 26, 0.08)' : 'var(--md-surface-variant)'}; padding: 2px 6px; border-radius: 4px;">Tot: ${currentStock} ${window.escHtml ? window.escHtml(item.uom || '') : (item.uom || '')}</span>
                        <strong style="font-size: 13px; color: var(--md-on-surface);">₹${price.toFixed(2)}</strong>
                    </div>
                </div>
                <div style="width: 24px; height: 24px; border-radius: 50%; border: 2px solid ${isSelected ? 'var(--md-primary)' : 'var(--md-outline-variant)'}; background: ${isSelected ? 'var(--md-primary)' : 'transparent'}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                    <span class="material-symbols-outlined" style="font-size: 16px; color: #fff; opacity: ${isSelected ? '1' : '0'};">check</span>
                    <input type="checkbox" ${checked} style="display: none;">
                </div>
            </div>`;
        }, emptyHTML);
    },

    toggleProductSelection: (li, id, name, price, gst, uom, hsn, buyPrice) => {
        const cb = li.querySelector('input'); cb.checked = !cb.checked;
        const circle = li.querySelector('div:last-child');
        const checkIcon = circle ? circle.querySelector('.material-symbols-outlined') : null;
        const titleEl = li.querySelector('strong');
        if (circle) {
            circle.style.borderColor = cb.checked ? 'var(--md-primary)' : 'var(--md-outline-variant)';
            circle.style.background = cb.checked ? 'var(--md-primary)' : 'transparent';
        }
        if (checkIcon) checkIcon.style.opacity = cb.checked ? '1' : '0';
        if (titleEl) titleEl.style.color = cb.checked ? 'var(--md-primary)' : 'var(--md-on-surface)';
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
        if (!prefix) return;
        UI.state.selectedProducts.forEach(p => {
            UI.addSmartItemRow(prefix, p.id, p.name, p.price, p.gst, p.uom, p.hsn, p.buyPrice, 1, false);
        });
        UI.closeBottomSheet('sheet-products');
        UI.state.selectedProducts = [];
    },

    // ==========================================
    // 7. RECEIVABLES REPORT ENGINE
    // ==========================================

    // ==========================================
    // ADVANCED REPORTING SUITE
    // ==========================================
    switchReportTab: (tab) => {
        window.currentAdvReportTab = tab;
        document.getElementById('view-daybook').classList.add('hidden');
        document.getElementById('view-pnl').classList.add('hidden');
        document.getElementById('view-bs').classList.add('hidden');
        
        const advTabs = ['daybook', 'pnl', 'bs'];
        const advPill = document.getElementById('adv-report-pill');
        if (advPill) {
            const idx = Math.max(0, advTabs.indexOf(tab));
            advPill.style.transform = `translateX(${idx * 100}%)`;
        }
        advTabs.forEach(t => {
            const btn = document.getElementById(`btn-tab-${t}`);
            if (btn) {
                btn.style.background = 'transparent';
                btn.style.boxShadow = 'none';
                btn.style.color = (t === tab) ? 'var(--md-primary)' : 'var(--md-text-muted)';
            }
        });

        document.getElementById(`view-${tab}`).classList.remove('hidden');
        const advSearch = document.getElementById('adv-report-search');
        if (advSearch) {
            advSearch.value = '';
            advSearch.placeholder = tab === 'daybook' ? 'Search Day Book...' : (tab === 'pnl' ? 'Search Profit & Loss...' : 'Search Balance Sheet...');
        }
        if (tab === 'daybook') UI.renderDayBook();
        else if (tab === 'pnl') UI.renderPnL();
        else if (tab === 'bs') UI.renderBalanceSheet();
        if (window.updateAdvPeriodBadge) window.updateAdvPeriodBadge();
    },

    exportActiveAdvReport: () => {
        const tab = window.currentAdvReportTab || 'daybook';
        if (tab === 'daybook' && window.UI.exportDaybookPDF) window.UI.exportDaybookPDF();
        else if (tab === 'pnl' && window.UI.exportPnLPDF) window.UI.exportPnLPDF();
        else if (tab === 'bs' && window.openBalanceSheetPreview) window.openBalanceSheetPreview();
    },

    renderDayBook: () => {
        const dateInput = document.getElementById('report-daybook-date');
        if (!dateInput.value) {
            dateInput.value = typeof Utils !== 'undefined' ? Utils.getLocalDate() : new Date().toISOString().split('T')[0];
        }
        const targetDate = dateInput.value;
        const container = document.getElementById('daybook-container');
        let html = '';

        const dailyActivity = [];
        const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
        
        UI.state.rawData.sales.filter(s => (!activeFirmId || s.firmId === activeFirmId) && s.date === targetDate && s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'quotation' && s.documentType !== 'estimate').forEach(s => {
            const isRet = s.documentType === 'return';
            const isNonGST = s.invoiceType === 'Non-GST';
            const docLabel = isRet ? 'Credit Note' : (isNonGST ? 'Bill of Supply' : 'Sales Invoice');
            dailyActivity.push({ time: s.id, type: docLabel, desc: s.customerName, amount: s.grandTotal, icon: isRet ? 'assignment_return' : 'receipt_long', color: isRet ? 'var(--md-error)' : 'var(--md-success)', sign: isRet ? '-' : '+' });
        });
        
        UI.state.rawData.purchases.filter(p => (!activeFirmId || p.firmId === activeFirmId) && p.date === targetDate && p.status !== 'Open' && p.status !== 'Cancelled').forEach(p => {
            const isRet = p.documentType === 'return';
            const isNonGST = p.invoiceType === 'Non-GST';
            const docLabel = isRet ? 'Debit Note' : (isNonGST ? 'Purchase Bill (Non-GST)' : 'Purchase Bill');
            dailyActivity.push({ time: p.id, type: docLabel, desc: p.supplierName, amount: p.grandTotal, icon: isRet ? 'assignment_returned' : 'local_shipping', color: isRet ? 'var(--md-success)' : 'var(--md-error)', sign: isRet ? '+' : '-' });
        });
        
        UI.state.rawData.cashbook.filter(c => (!activeFirmId || c.firmId === activeFirmId) && c.date === targetDate && (!c.isAutoGenerated || String(c.id).startsWith('split-'))).forEach(c => {
            const isIn = c.type === 'in';
            dailyActivity.push({ time: c.id, type: isIn ? 'Money In' : 'Money Out', desc: c.ledgerName, amount: Math.abs(parseFloat(c.amount) || 0), icon: isIn ? 'arrow_downward' : 'arrow_upward', color: isIn ? 'var(--md-success)' : 'var(--md-error)', sign: isIn ? '+' : '-' });
        });
        
        UI.state.rawData.expenses.filter(e => (!activeFirmId || e.firmId === activeFirmId) && e.date === targetDate).forEach(e => {
            dailyActivity.push({ time: e.id, type: 'Expense', desc: e.category, amount: parseFloat(e.amount), icon: 'account_balance_wallet', color: 'var(--md-error)', sign: '-' });
        });

        if (dailyActivity.length === 0) {
            container.innerHTML = '<p class="empty-state">No financial activity recorded on this date.</p>';
            return;
        }

        dailyActivity.sort((a, b) => {
            const timeA = parseInt(String(a.time || '').split('-').pop(), 10) || 0;
            const timeB = parseInt(String(b.time || '').split('-').pop(), 10) || 0;
            return timeB - timeA;
        });

        html += ``;

        html += dailyActivity.map(t => {
            let dayClick = '';
            if (t.type === 'Sales Invoice' || t.type === 'Credit Note' || (t.type === 'Bill of Supply' && t.sign === '+')) dayClick = `window.openInvoiceOverview('sales', '${t.time}')`;
            else if (t.type === 'Purchase Bill' || t.type === 'Purchase Bill (Non-GST)' || t.type === 'Debit Note' || (t.type === 'Bill of Supply' && t.sign === '-')) dayClick = `window.openInvoiceOverview('purchase', '${t.time}')`;
            else if (t.type === 'Expense') dayClick = `app.openForm('expense', '${t.time}')`;
            else if (t.type === 'Money In' || t.type === 'Money Out') dayClick = `app.openReceipt('${t.time}', '${t.type === 'Money In' ? 'in' : 'out'}')`;
            return `
            <div class="m3-card tap-target" onclick="${dayClick}" style="display:flex; align-items:center; gap: 12px; padding: 12px; margin-bottom: 8px; cursor: pointer;">
                <div class="icon-circle" style="background: var(--md-surface-variant); color: ${t.color}; width: 40px; height: 40px; flex-shrink: 0;"><span class="material-symbols-outlined" style="font-size:20px;">${t.icon}</span></div>
                <div style="flex: 1;"><strong class="large-text">${window.escHtml(t.type)}</strong><br><small style="color: var(--md-text-muted);">${window.escHtml(t.desc)} | ${window.Utils.formatDateDisplay(targetDate)}</small></div>
                <strong style="font-size: 16px; color: ${t.color};">${t.sign}&#8377;${Math.abs(parseFloat(t.amount) || 0).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</strong>
            </div>
        `; }).join('');

        container.innerHTML = html;
    },

    renderPnL: () => {
        const startEl = document.getElementById('report-pnl-start');
        const endEl = document.getElementById('report-pnl-end');

        if (!startEl.value || !endEl.value) {
            const todayLocal = (typeof Utils !== 'undefined' && Utils.getLocalDate) ? Utils.getLocalDate() : new Date().toISOString().split('T')[0];
            const firstOfMonth = todayLocal.slice(0, 8) + '01';
            endEl.value = todayLocal;
            startEl.value = firstOfMonth;
            if (endEl._flatpickr) endEl._flatpickr.setDate(todayLocal, false);
            if (startEl._flatpickr) startEl._flatpickr.setDate(firstOfMonth, false);
        }

        const startDate = startEl.value;
        const endDate = endEl.value;
        const container = document.getElementById('pnl-container');

        if (!window.UI.state.rawData) return;

        const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;

        let gstSales = 0, nonGstSales = 0;
        let gstPurchases = 0, nonGstPurchases = 0;
        let totalExpenses = 0;
        let indirectIncome = 0;
        let stockLoss = 0;

        (window.UI.state.rawData.sales || []).forEach(s => {
            const pDate = window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date;
            if ((!activeFirmId || s.firmId === activeFirmId) && pDate >= startDate && pDate <= endDate && s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'quotation' && s.documentType !== 'estimate') {
                const modifier = s.documentType === 'return' ? -1 : 1;
                const netSales = Math.abs(parseFloat(s.grandTotal) || 0) - Math.abs(parseFloat(s.totalGst) || 0);
                const isGST = s.invoiceType !== 'Non-GST';

                if (isGST) gstSales += netSales * modifier;
                else nonGstSales += netSales * modifier;

                (s.items || []).forEach(item => {
                    const cost = Math.abs(parseFloat(item.buyPrice) || 0);
                    const lineCOGS = (Math.abs(parseFloat(item.qty) || 0) * cost) * modifier;
                    if (isGST) gstPurchases += lineCOGS;
                    else nonGstPurchases += lineCOGS;
                });
            }
        });

        (window.UI.state.rawData.expenses || []).forEach(e => {
            if ((!activeFirmId || e.firmId === activeFirmId) && e.date >= startDate && e.date <= endDate) {
                totalExpenses += parseFloat(e.amount) || 0;
            }
        });

        let indirectExpense = 0;
        const partyIdSet = new Set();
        (UI.state.rawData.ledgers || []).forEach(l => { if (l.id !== undefined && l.id !== null) partyIdSet.add(String(l.id)); });
        (UI.state.rawData.sales || []).forEach(s => { if (s.customerId !== undefined && s.customerId !== null) partyIdSet.add(String(s.customerId)); });
        (UI.state.rawData.purchases || []).forEach(p => { if (p.supplierId !== undefined && p.supplierId !== null) partyIdSet.add(String(p.supplierId)); });
        (window.UI.state.rawData.cashbook || []).forEach(c => {
            if ((!activeFirmId || c.firmId === activeFirmId) && c.date >= startDate && c.date <= endDate && !c.invoiceRef && !c.linkedInvoice) {
                const isCustomerOrSupplier = c.ledgerId !== undefined && c.ledgerId !== null && partyIdSet.has(String(c.ledgerId));
                const ledgerName = (c.ledgerName || '').toLowerCase();
                const isInternalOrContra = c.ledgerId === 'contra-transfer' || c.ledgerId === 'internal-expense' || c.mode === 'Contra' || c.mode === 'Expense' || String(c.id || '').startsWith('contra-') || String(c.id || '').startsWith('exp-rec-');
                if (!isCustomerOrSupplier && !isInternalOrContra && !ledgerName.includes('cash drawer') && !ledgerName.includes('advance')) {
                    if (c.type === 'in') indirectIncome += parseFloat(c.amount) || 0;
                    else if (c.type === 'out') indirectExpense += parseFloat(c.amount) || 0;
                }
            }
        });

        let stockGain = 0;
        if (UI.state.rawData.adjustments) {
            UI.state.rawData.adjustments.forEach(adj => {
                if ((!activeFirmId || adj.firmId === activeFirmId) && adj.date >= startDate && adj.date <= endDate) {
                    const product = (UI.state.rawData.items || []).find(i => String(i.id) === String(adj.itemId));
                    if (product && product.skipStockTracking) return;
                    const historicalCost = parseFloat(adj.buyPrice) || (product ? parseFloat(product.buyPrice) || 0 : 0);
                    const value = Math.abs(parseFloat(adj.qty) || 0) * Math.abs(historicalCost);
                    if (adj.type === 'reduce') stockLoss += value;
                    else if (adj.type === 'add') stockGain += value;
                }
            });
        }

        const gstGrossProfit = gstSales - gstPurchases;
        const nonGstGrossProfit = nonGstSales - nonGstPurchases;
        const totalGrossProfit = gstGrossProfit + nonGstGrossProfit + indirectIncome + stockGain;
        const trueNetProfit = totalGrossProfit - (totalExpenses + indirectExpense + stockLoss);

        const fmtPnl = (n) => (parseFloat(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        container.innerHTML = `
            <div class="m3-card" style="margin-bottom: 0; background: var(--md-surface); padding: 16px; border-bottom: 1px solid var(--md-outline-variant);">
                <h4 style="margin: 0 0 12px 0; color: var(--md-primary); font-size: 13px; text-transform: uppercase; letter-spacing: 0.4px;">GST Operations (B2B/B2C)</h4>
                <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>GST Net Sales:</span> <strong>₹${fmtPnl(gstSales)}</strong></div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px; color: var(--md-error);"><span>GST COGS:</span> <strong>- ₹${fmtPnl(gstPurchases)}</strong></div>
                <div style="display: flex; justify-content: space-between; padding-top: 8px; border-top: 1px solid var(--md-outline-variant); font-size: 15px; color: var(--md-primary);"><strong>GST Gross Profit:</strong> <strong>₹${fmtPnl(gstGrossProfit)}</strong></div>
            </div>
            <div class="m3-card" style="margin-bottom: 0; background: var(--md-surface); padding: 16px; border-bottom: 1px solid var(--md-outline-variant);">
                <h4 style="margin: 0 0 12px 0; color: var(--md-text-muted); font-size: 13px; text-transform: uppercase; letter-spacing: 0.4px;">Non-GST Operations</h4>
                <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>Non-GST Net Sales:</span> <strong>₹${fmtPnl(nonGstSales)}</strong></div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px; color: var(--md-error);"><span>Non-GST COGS:</span> <strong>- ₹${fmtPnl(nonGstPurchases)}</strong></div>
                <div style="display: flex; justify-content: space-between; padding-top: 8px; border-top: 1px solid var(--md-outline-variant); font-size: 15px; color: var(--md-on-surface);"><strong>Non-GST Gross Profit:</strong> <strong>₹${fmtPnl(nonGstGrossProfit)}</strong></div>
            </div>
            <div class="m3-card" style="margin-bottom: 0; background: var(--md-surface); padding: 16px; border-bottom: 1px solid var(--md-outline-variant);">
                <div style="display: flex; justify-content: space-between; color: var(--md-error); margin-bottom: 6px;">
                    <strong>Operating Expenses:</strong>
                    <strong>- ₹${fmtPnl(totalExpenses)}</strong>
                </div>
                ${indirectExpense > 0 ? `<div style="display: flex; justify-content: space-between; color: var(--md-error); margin-bottom: 6px;">
                    <strong>Indirect Expenses:</strong>
                    <strong>- ₹${fmtPnl(indirectExpense)}</strong>
                </div>` : ''}
                ${stockLoss > 0 ? `<div style="display: flex; justify-content: space-between; color: var(--md-error); margin-bottom: 6px;">
                    <strong>Stock Loss:</strong>
                    <strong>- ₹${fmtPnl(stockLoss)}</strong>
                </div>` : ''}
                ${indirectIncome > 0 ? `<div style="display: flex; justify-content: space-between; color: var(--md-success); margin-top: 6px;">
                    <strong>Indirect Income:</strong>
                    <strong>+ ₹${fmtPnl(indirectIncome)}</strong>
                </div>` : ''}
                ${stockGain > 0 ? `<div style="display: flex; justify-content: space-between; color: var(--md-success); margin-top: 6px;">
                    <strong>Stock Gain:</strong>
                    <strong>+ ₹${fmtPnl(stockGain)}</strong>
                </div>` : ''}
            </div>
            <div class="m3-card" style="padding: 16px; background: var(--md-surface); border-bottom: 1px solid var(--md-outline-variant);">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong style="font-size: 14px; color: ${trueNetProfit >= 0 ? 'var(--md-success)' : 'var(--md-error)'}; display: block;">TRUE NET PROFIT</strong>
                        <small style="color: var(--md-text-muted);">After all costs and expenses</small>
                    </div>
                    <strong style="font-size: 20px; color: ${trueNetProfit >= 0 ? 'var(--md-success)' : 'var(--md-error)'};">₹${fmtPnl(trueNetProfit)}</strong>
                </div>
            </div>
        `;
    },
    
    renderBalanceSheet: () => {
        const startEl = document.getElementById('report-bs-start');
        const endEl = document.getElementById('report-bs-end');
        
        const today = typeof Utils !== 'undefined' ? Utils.getLocalDate() : new Date().toISOString().split('T')[0];
        if (!endEl.value) {
            endEl.value = today;
            if (endEl._flatpickr) endEl._flatpickr.setDate(today, false);
        }
        if (!startEl.value) {
            const firstOfMonth = (endEl.value || today).slice(0, 8) + '01';
            startEl.value = firstOfMonth;
            if (startEl._flatpickr) startEl._flatpickr.setDate(firstOfMonth, false);
        }
        
        const asOfDate = endEl.value;
        const container = document.getElementById('bs-container');

        if (!window.UI.state.rawData) return;
        const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;

        if (startEl && !startEl.dataset.bsInit) {
            startEl.dataset.bsInit = '1';
            if (!startEl.value) startEl.value = (asOfDate || today).slice(0, 8) + '01';
        }
        const inRange = (dStr) => Boolean(dStr && dStr <= asOfDate);
        window.UI.state.bsBreakdown = { stock: [], debtors: [], creditors: [], custAdv: [], suppAdv: [], bank: [], cash: [] };
        let closingStockValue = 0;
        const deltaById = new Map();
        const deltaByName = new Map();
        const addDelta = (idKey, nameKey, delta) => {
            if (idKey !== undefined && idKey !== null && idKey !== '') deltaById.set(String(idKey), (deltaById.get(String(idKey)) || 0) + delta);
            else if (nameKey) deltaByName.set(nameKey, (deltaByName.get(nameKey) || 0) + delta);
        };
        (UI.state.rawData.sales || []).forEach(s => {
            if (s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'quotation' && s.documentType !== 'estimate' && s.date > asOfDate && (!activeFirmId || s.firmId === activeFirmId)) {
                (s.items || []).forEach(it => {
                    const q = Math.abs(parseFloat(it.qty) || 0);
                    addDelta(it.id || it.itemId, it.name, s.documentType === 'return' ? -q : q);
                });
            }
        });
        (UI.state.rawData.purchases || []).forEach(p => {
            const pStockActive = p.status !== 'Open' && p.status !== 'Cancelled';
            if (pStockActive && p.date > asOfDate && (!activeFirmId || p.firmId === activeFirmId)) {
                (p.items || []).forEach(it => {
                    const q = Math.abs(parseFloat(it.qty) || 0);
                    addDelta(it.id || it.itemId, it.name, p.documentType === 'return' ? q : -q);
                });
            }
        });
        (UI.state.rawData.adjustments || []).forEach(adj => {
            if (adj.itemId && adj.date > asOfDate && (!activeFirmId || adj.firmId === activeFirmId)) {
                const q = Math.abs(parseFloat(adj.qty) || 0);
                addDelta(adj.itemId, null, adj.type === 'reduce' ? q : -q);
            }
        });
        (UI.state.rawData.expenses || []).forEach(e => {
            if (e.date > asOfDate && (!activeFirmId || e.firmId === activeFirmId)) {
                (e.items || []).forEach(it => {
                    const q = Math.abs(parseFloat(it.qty) || 0);
                    addDelta(it.itemId || it.id, it.name, q);
                });
            }
        });
        const bsAvgCost = new Map();
        (UI.state.rawData.purchases || []).forEach(p => {
            if (p.status === 'Open' || p.status === 'Cancelled' || p.documentType === 'quotation' || p.documentType === 'estimate' || !inRange(p.date) || (activeFirmId && p.firmId !== activeFirmId)) return;
            const pSub = (p.items || []).reduce((s, it) => s + (Math.abs(parseFloat(it.qty) || 0) * Math.abs(parseFloat(it.rate) || 0)), 0);
            const discRaw = Math.abs(parseFloat(p.discount) || 0);
            const discRatio = pSub > 0 ? Math.min(1, p.discountType === '%' ? (discRaw / 100) : (discRaw / pSub)) : 0;
            (p.items || []).forEach(row => {
                const k = String(row.itemId || row.id || '');
                if (!k) return;
                const entry = bsAvgCost.get(k) || { qty: 0, val: 0 };
                const q = Math.abs(parseFloat(row.qty) || 0);
                const r = Math.max(0, (parseFloat(row.rate) || 0) * (1 - discRatio));
                if (p.documentType === 'return') { entry.qty -= q; entry.val -= (q * r); }
                else { entry.qty += q; entry.val += (q * r); }
                bsAvgCost.set(k, entry);
            });
        });
        (UI.state.rawData.items || []).forEach(i => {
            if (i.skipStockTracking) return;
            if (!activeFirmId || i.firmId === activeFirmId) {
                const stock = (parseFloat(i.stock) || 0) + (deltaById.get(String(i.id)) || 0) + (i.name ? (deltaByName.get(i.name) || 0) : 0);
                const rawBuy = parseFloat(i.buyPrice) || 0;
                const pCost = bsAvgCost.get(String(i.id));
                const buy = rawBuy > 0 ? rawBuy : (pCost && pCost.qty > 0 && pCost.val > 0 ? (pCost.val / pCost.qty) : 0);
                if (stock > 0) {
                    const val = stock * buy;
                    closingStockValue += val;
                    window.UI.state.bsBreakdown.stock.push({ id: i.id, rawName: i.name, name: i.name, desc: `${stock} ${i.uom || 'units'} @ ₹${Math.round(buy * 100) / 100}`, amount: val });
                }
            }
        });
        let outputTax = 0; let inputTax = 0;
        (UI.state.rawData.sales || []).forEach(s => {
            if (s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'quotation' && s.documentType !== 'estimate' && s.invoiceType !== 'Non-GST' && inRange(s.date) && (!activeFirmId || s.firmId === activeFirmId)) {
                const mult = s.documentType === 'return' ? -1 : 1;
                const gst = parseFloat(s.totalGst) || ((parseFloat(s.cgstTotal) || 0) + (parseFloat(s.sgstTotal) || 0) + (parseFloat(s.igstTotal) || 0));
                outputTax += Math.abs(gst) * mult;
            }
        });
        const bsGstinRe = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
        const bsLedgers = UI.state.rawData.ledgers || [];
        const bsLedgerById = new Map();
        bsLedgers.forEach(l => { if (l && l.id !== undefined && l.id !== null) bsLedgerById.set(String(l.id), l); });
        (UI.state.rawData.purchases || []).forEach(p => {
            if (p.status !== 'Open' && p.status !== 'Cancelled' && p.documentType !== 'quotation' && p.documentType !== 'estimate' && p.invoiceType !== 'Non-GST' && inRange(p.date) && (!activeFirmId || p.firmId === activeFirmId)) {
                const supObj = bsLedgerById.get(String(p.supplierId));
                const supGst = String(p.supplierGst || p.gstin || (supObj && supObj.gst) || '').trim().toUpperCase();
                if (!bsGstinRe.test(supGst)) return;
                const mult = p.documentType === 'return' ? -1 : 1;
                const gst = parseFloat(p.totalGst) || ((parseFloat(p.cgstTotal) || 0) + (parseFloat(p.sgstTotal) || 0) + (parseFloat(p.igstTotal) || 0));
                inputTax += Math.abs(gst) * mult;
            }
        });
        let netTaxLiability = 0; let netTaxReceivable = 0;
        if (outputTax > inputTax) netTaxLiability = outputTax - inputTax;
        else netTaxReceivable = inputTax - outputTax;
        let cashInHand = 0, bankAccounts = 0;
        const bsCashId = window.getCashAccountId ? window.getCashAccountId(activeFirmId) : 'cash';
        const isCashId5 = window.isCashAccountId || ((id) => !id || String(id) === 'cash' || String(id).startsWith('cash_'));
        const allFirmAccs = (UI.state.rawData.accounts || []).filter(a => !activeFirmId || a.firmId === activeFirmId);
        if (!allFirmAccs.some(a => String(a.id) === bsCashId || isCashId5(a.id))) allFirmAccs.unshift({ id: bsCashId, name: 'Default Cash Drawer', type: 'Cash', openingBalance: 0 });
        allFirmAccs.forEach(a => {
            let bal = parseFloat(a.openingBalance) || 0;
            (UI.state.rawData.cashbook || []).forEach(c => {
                const matchAcc = isCashId5(a.id) ? isCashId5(c.accountId) : String(c.accountId) === String(a.id);
                if (matchAcc && inRange(c.date) && (!activeFirmId || c.firmId === activeFirmId)) {
                    bal += c.type === 'in' ? (parseFloat(c.amount) || 0) : -(parseFloat(c.amount) || 0);
                }
            });
            if (Math.abs(bal) > 0.001) {
                if (isCashId5(a.id) || String(a.type).toLowerCase() === 'cash') { cashInHand += bal; window.UI.state.bsBreakdown.cash.push({ id: a.id, name: a.name || 'Cash Drawer', desc: 'Cash Drawer', amount: bal }); }
                else { bankAccounts += bal; window.UI.state.bsBreakdown.bank.push({ id: a.id, name: a.name, desc: a.accountNumber || 'Bank/Wallet', amount: bal }); }
            }
        });
        let sundryDebtors = 0, sundryCreditors = 0, customerAdvances = 0, supplierAdvances = 0;
        const salesByCust = new Map();
        (UI.state.rawData.sales || []).forEach(d => {
            if (d.status !== 'Open' && d.status !== 'Cancelled' && d.documentType !== 'quotation' && d.documentType !== 'estimate' && inRange(d.date) && (!activeFirmId || d.firmId === activeFirmId) && d.customerId !== undefined && d.customerId !== null) {
                const k = String(d.customerId);
                if (!salesByCust.has(k)) salesByCust.set(k, []);
                salesByCust.get(k).push(d);
            }
        });
        const purchasesBySupp = new Map();
        (UI.state.rawData.purchases || []).forEach(d => {
            if (d.status !== 'Open' && d.status !== 'Cancelled' && d.documentType !== 'quotation' && d.documentType !== 'estimate' && inRange(d.date) && (!activeFirmId || d.firmId === activeFirmId) && d.supplierId !== undefined && d.supplierId !== null) {
                const k = String(d.supplierId);
                if (!purchasesBySupp.has(k)) purchasesBySupp.set(k, []);
                purchasesBySupp.get(k).push(d);
            }
        });
        const cashByLedger = new Map();
        (UI.state.rawData.cashbook || []).forEach(r => {
            if (r.ledgerId !== undefined && r.ledgerId !== null && inRange(r.date) && (!activeFirmId || r.firmId === activeFirmId)) {
                const k = String(r.ledgerId);
                if (!cashByLedger.has(k)) cashByLedger.set(k, []);
                cashByLedger.get(k).push(r);
            }
        });
        const ledgers = UI.state.rawData.ledgers.filter(l => (!activeFirmId || l.firmId === activeFirmId));
        ledgers.forEach(l => {
            const isCust = String(l.type).toLowerCase() === 'customer';
            const isSupp = String(l.type).toLowerCase() === 'supplier';
            if (!isCust && !isSupp) return;
            const ob = Math.abs(parseFloat(l.openingBalance) || 0);
            const bType = String(l.balanceType || '').toLowerCase();
            const isAdv = isCust ? (bType.includes('pay') || bType.includes('credit')) : (bType.includes('receive') || bType.includes('debit'));
            let balGST = 0;
            let balNon = !isAdv ? ob : -ob;
            const lKey = String(l.id);
            const pDocs = isCust ? (salesByCust.get(lKey) || []) : (purchasesBySupp.get(lKey) || []);
            pDocs.forEach(d => {
                const amt = Math.abs(parseFloat(d.grandTotal) || 0);
                const imp = d.documentType === 'return' ? -amt : amt;
                if (d.invoiceType === 'Non-GST') balNon += imp; else balGST += imp;
            });
            (cashByLedger.get(lKey) || []).forEach(r => {
                let isNon = r.taxPool === 'Non-GST';
                const legacyRef = r.invoiceRef || r.linkedInvoice;
                if (!r.taxPool || r.taxPool === 'All') {
                    isNon = true;
                    if (legacyRef) {
                        const firstRef = String(legacyRef).split(',')[0].trim();
                        const linkedDoc = pDocs.find(d => d.id === firstRef || d.invoiceNo === firstRef || d.poNo === firstRef || d.orderNo === firstRef || String(d.id).endsWith(firstRef));
                        if (linkedDoc && linkedDoc.invoiceType !== 'Non-GST') isNon = false;
                    }
                }
                const amt = Math.abs(parseFloat(r.amount) || 0);
                const imp = isCust ? (r.type === 'in' ? -amt : amt) : (r.type === 'in' ? amt : -amt);
                if (isNon) balNon += imp; else balGST += imp;
            });
            [[balGST, 'GST'], [balNon, 'Non-GST']].forEach(([val, pool]) => {
                if (val > 0.01) {
                    if (isCust) { sundryDebtors += val; window.UI.state.bsBreakdown.debtors.push({ id: l.id, partyType: l.type || 'Customer', pool: pool, rawName: l.name, name: `${l.name} (${pool})`, desc: l.phone || 'Customer', amount: val }); }
                    else { sundryCreditors += val; window.UI.state.bsBreakdown.creditors.push({ id: l.id, partyType: l.type || 'Supplier', pool: pool, rawName: l.name, name: `${l.name} (${pool})`, desc: l.phone || 'Supplier', amount: val }); }
                } else if (val < -0.01) {
                    if (isCust) { customerAdvances += Math.abs(val); window.UI.state.bsBreakdown.custAdv.push({ id: l.id, partyType: l.type || 'Customer', pool: pool, rawName: l.name, name: `${l.name} (${pool} Adv)`, desc: l.phone || 'Customer', amount: Math.abs(val) }); }
                    else { supplierAdvances += Math.abs(val); window.UI.state.bsBreakdown.suppAdv.push({ id: l.id, partyType: l.type || 'Supplier', pool: pool, rawName: l.name, name: `${l.name} (${pool} Adv)`, desc: l.phone || 'Supplier', amount: Math.abs(val) }); }
                }
            });
        });
        const currentAssets = closingStockValue + sundryDebtors + cashInHand + bankAccounts + supplierAdvances + netTaxReceivable;
        const currentLiabilities = sundryCreditors + customerAdvances + netTaxLiability;
        const retainedEarnings = currentAssets - currentLiabilities;

        const fmt = (num) => '₹' + (num || 0).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});

        const thStyle = `padding: 10px 12px; background: var(--md-primary); font-size: 11px; font-weight: 800; color: #ffffff; text-transform: uppercase; letter-spacing: 0.5px;`;
        const groupStyle = `padding: 10px 12px; font-size: 13px; font-weight: 800; color: var(--md-on-surface); border-bottom: 1px solid var(--md-outline-variant); background: var(--md-surface-variant);`;
        
        const getRow = (label, amt, type, color) => `
            <div class="tap-target" onclick="if(window.app) window.app.showBSBreakdown('${type}', '${label}', '${color}')" style="padding: 10px 12px 10px 16px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: 600; color: var(--md-text-muted); border-bottom: 1px solid var(--md-outline-variant); cursor: pointer;">
                <span>${label}</span>
                <div style="display: flex; align-items: center; gap: 4px;">
                    <strong style="color:var(--md-on-surface); font-size: 13px;">${fmt(amt)}</strong>
                    <span class="material-symbols-outlined" style="font-size: 16px; color: var(--md-primary);">chevron_right</span>
                </div>
            </div>
        `;
        const getStaticRow = (label, amt) => `
            <div style="padding: 10px 12px 10px 16px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: 600; color: var(--md-text-muted); border-bottom: 1px solid var(--md-outline-variant);">
                <span>${label}</span><strong style="color:var(--md-on-surface); font-size: 13px;">${fmt(amt)}</strong>
            </div>
        `;

        container.innerHTML = `
            <div class="m3-card" style="padding: 0; background: var(--md-surface); border: 1px solid var(--md-outline-variant); overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); margin-bottom: 30px;">
                <div style="display: flex; width: 100%;">
                    <!-- LIABILITIES -->
                    <div style="flex: 1; border-right: 1px solid var(--md-outline-variant); display: flex; flex-direction: column;">
                        <div style="${thStyle}">Liabilities</div>
                        <div style="${groupStyle}">Capital A/c</div>
                        ${getStaticRow('Retained Earnings', retainedEarnings)}
                        
                        <div style="${groupStyle}">Current Liab.</div>
                        ${getRow('Sundry Creditors', sundryCreditors, 'creditors', '#ba1a1a')}
                        ${getRow('Customer Adv', customerAdvances, 'custAdv', '#ba1a1a')}
                        ${getStaticRow('Duties & Taxes', netTaxLiability)}
                        
                        <div style="margin-top: auto; padding: 12px; background: rgba(0, 97, 164, 0.05); display: flex; flex-direction: column; gap: 4px; border-top: 2px solid var(--md-primary);">
                            <strong style="color: var(--md-primary); font-size: 10px; text-transform: uppercase;">Total</strong>
                            <strong style="color: var(--md-primary); font-size: 14px;">${fmt(currentLiabilities + retainedEarnings)}</strong>
                        </div>
                    </div>
                    <!-- ASSETS -->
                    <div style="flex: 1; display: flex; flex-direction: column;">
                        <div style="${thStyle}">Assets</div>
                        <div style="${groupStyle}">Current Assets</div>
                        ${getRow('Closing Stock', closingStockValue, 'stock', '#146c2e')}
                        ${getRow('Sundry Debtors', sundryDebtors, 'debtors', '#146c2e')}
                        ${getRow('Supplier Adv', supplierAdvances, 'suppAdv', '#146c2e')}
                        ${getStaticRow('Tax Receivable', netTaxReceivable)}
                        
                        <div style="${groupStyle}">Bank & Cash</div>
                        ${getRow('Bank Accounts', bankAccounts, 'bank', '#0061a4')}
                        ${getRow('Cash-in-Hand', cashInHand, 'cash', '#0061a4')}

                        <div style="margin-top: auto; padding: 12px; background: rgba(0, 97, 164, 0.05); display: flex; flex-direction: column; gap: 4px; border-top: 2px solid var(--md-primary);">
                            <strong style="color: var(--md-primary); font-size: 10px; text-transform: uppercase;">Total</strong>
                            <strong style="color: var(--md-primary); font-size: 14px;">${fmt(currentAssets)}</strong>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    // ==========================================
    // EXPORT ENGINES (PDF & CSV)
    // ==========================================

    exportDaybookPDF: async () => {
        try {
            if (window.Utils) window.Utils.showToast("Generating Document Preview... ⏳");
            
            const dateInput = document.getElementById('report-daybook-date').value;
            const dailyActivity = [];
            const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            const biz = await window.getRecordById('businessProfile', activeFirmId) || {};
            
            UI.state.rawData.sales.filter(s => (!activeFirmId || s.firmId === activeFirmId) && s.date === dateInput && s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'quotation' && s.documentType !== 'estimate').forEach(s => {
                const isRet = s.documentType === 'return';
                const docLabel = isRet ? 'Credit Note' : (s.invoiceType === 'Non-GST' ? 'Bill of Supply' : 'Sales Invoice');
                dailyActivity.push({ type: docLabel, desc: s.customerName, amount: s.grandTotal, sign: isRet ? '-' : '+' });
            });
            
            UI.state.rawData.purchases.filter(p => (!activeFirmId || p.firmId === activeFirmId) && p.date === dateInput && p.status !== 'Open' && p.status !== 'Cancelled').forEach(p => {
                const isRet = p.documentType === 'return';
                const docLabel = isRet ? 'Debit Note' : (p.invoiceType === 'Non-GST' ? 'Purchase Bill (Non-GST)' : 'Purchase Bill');
                dailyActivity.push({ type: docLabel, desc: p.supplierName, amount: p.grandTotal, sign: isRet ? '+' : '-' });
            });
            
            UI.state.rawData.cashbook.filter(c => (!activeFirmId || c.firmId === activeFirmId) && c.date === dateInput && (!c.isAutoGenerated || String(c.id).startsWith('split-'))).forEach(c => {
                const isIn = c.type === 'in';
                dailyActivity.push({ type: isIn ? 'Money In' : 'Money Out', desc: c.ledgerName, amount: Math.abs(parseFloat(c.amount) || 0), sign: isIn ? '+' : '-' });
            });
            
            UI.state.rawData.expenses.filter(e => (!activeFirmId || e.firmId === activeFirmId) && e.date === dateInput).forEach(e => {
                dailyActivity.push({ type: 'Expense', desc: e.category, amount: parseFloat(e.amount), sign: '-' });
            });

            if (dailyActivity.length === 0) {
                return window.Utils.showToast("No data to export for this date.");
            }

            const brandColor = localStorage.getItem('sollo_brand_color') && localStorage.getItem('sollo_brand_color') !== '#000000' 
                ? localStorage.getItem('sollo_brand_color') : '#0061a4';

            const tableBody = [
                [{text: 'TYPE', style: 'th'}, {text: 'DESCRIPTION', style: 'th'}, {text: 'AMOUNT (Rs.)', style: 'th', alignment: 'right'}]
            ];

            let totalIn = 0, totalOut = 0;

            dailyActivity.forEach((t, index) => {
                const amt = Math.abs(parseFloat(t.amount) || 0);
                if (t.sign === '+') totalIn += amt; else totalOut += amt;
                const rowBg = index % 2 === 0 ? '#ffffff' : '#f8fafc';
                const color = t.sign === '+' ? '#16a34a' : '#dc2626';

                tableBody.push([
                    {text: t.type, margin: [0, 6, 0, 6], fillColor: rowBg},
                    {text: t.desc || '', margin: [0, 6, 0, 6], fillColor: rowBg, bold: true},
                    {text: `${t.sign} ${amt.toFixed(2)}`, alignment: 'right', color: color, bold: true, margin: [0, 6, 0, 6], fillColor: rowBg}
                ]);
            });

            tableBody.push([
                {text: 'TOTAL MONEY IN', colSpan: 2, alignment: 'right', style: 'th', color: '#ffffff', fillColor: '#16a34a'},
                {}, {text: '+' + totalIn.toFixed(2), alignment: 'right', style: 'th', color: '#ffffff', fillColor: '#16a34a'}
            ]);
            tableBody.push([
                {text: 'TOTAL MONEY OUT', colSpan: 2, alignment: 'right', style: 'th', color: '#ffffff', fillColor: '#dc2626'},
                {}, {text: '-' + totalOut.toFixed(2), alignment: 'right', style: 'th', color: '#ffffff', fillColor: '#dc2626'}
            ]);

            const docDefinition = {
                pageSize: 'A4',
                pageMargins: [40, 50, 40, 40],
                defaultStyle: { font: 'Roboto', fontSize: 10, color: '#1e293b' },
                styles: {
                    header: { fontSize: 24, bold: true, color: '#0f172a', letterSpacing: 1 },
                    subHeader: { fontSize: 20, bold: true, color: brandColor, alignment: 'right', letterSpacing: 1, textTransform: 'uppercase' },
                    th: { bold: true, fillColor: brandColor, color: '#ffffff', margin: [0, 6, 0, 6] }
                },
                background: function () { return { canvas: [ { type: 'rect', x: 0, y: 0, w: 595.28, h: 8, color: brandColor } ] }; },
                content: [
                    {
                        columns: [
                            { width: '*', stack: [ (biz.logo && biz.logo.startsWith('data:image')) ? { image: biz.logo, fit: [140, 60], margin: [0, 0, 0, 12] } : null, { text: biz.name || 'Company Name', style: 'header' } ].filter(Boolean) },
                            { width: 220, stack: [ { text: 'DAYBOOK REGISTER', style: 'subHeader' }, { text: 'Date: ' + window.Utils.formatDateDisplay(dateInput), alignment: 'right', fontSize: 10, bold: true, color: '#64748b', margin: [0, 2, 0, 16] } ] }
                        ], margin: [0, 0, 0, 32]
                    },
                    {
                        table: { headerRows: 1, widths: ['auto', '*', 'auto'], body: tableBody },
                        layout: {
                            hLineWidth: function (i, node) { return (i === 0 || i === 1 || i === node.table.body.length - 2 || i === node.table.body.length - 1 || i === node.table.body.length) ? 1.5 : 0.5; },
                            vLineWidth: function () { return 0; },
                            hLineColor: function (i, node) { return (i === 0 || i === 1 || i === node.table.body.length - 2 || i === node.table.body.length - 1 || i === node.table.body.length) ? brandColor : '#cbd5e1'; },
                            paddingLeft: function() { return 8; }, paddingRight: function() { return 8; }
                        }
                    }
                ]
            };

            window.Utils.processVectorPDF(docDefinition, `Daybook_${dateInput}.pdf`, `Here is the Daybook statement for ${window.Utils.formatDateDisplay(dateInput)}.`);
        } catch (error) {
            console.error("Daybook PDF Error:", error);
            if (window.Utils) window.Utils.alertModal(error.message, "Engine Failed");
        }
    },

    exportPnLPDF: async () => {
        try {
            if (window.Utils) window.Utils.showToast("Generating Document Preview... ⏳");
            
            const start = document.getElementById('report-pnl-start').value;
            const end = document.getElementById('report-pnl-end').value;
            
            const activeFirmId = (window.app && window.app.state) ? window.app.state.firmId : null;
            const biz = await window.getRecordById('businessProfile', activeFirmId) || {};
            
            let totalRevenue = 0, totalCOGS = 0, totalExpenses = 0;
            let indirectIncome = 0, indirectExpense = 0, stockLoss = 0, stockGain = 0;

            UI.state.rawData.sales.forEach(s => {
                const pDate = window.getSaleProfitDate ? window.getSaleProfitDate(s) : s.date;
                if ((!activeFirmId || s.firmId === activeFirmId) && pDate >= start && pDate <= end && s.status !== 'Open' && s.status !== 'Cancelled' && s.documentType !== 'quotation' && s.documentType !== 'estimate') {
                    const modifier = s.documentType === 'return' ? -1 : 1;
                    totalRevenue += (Math.abs(parseFloat(s.grandTotal) || 0) - Math.abs(parseFloat(s.totalGst) || 0)) * modifier;
                    (s.items || []).forEach(item => totalCOGS += (Math.abs(parseFloat(item.qty) || 0) * Math.abs(parseFloat(item.buyPrice) || 0)) * modifier);
                }
            });
            
            UI.state.rawData.expenses.forEach(e => {
                if ((!activeFirmId || e.firmId === activeFirmId) && e.date >= start && e.date <= end) totalExpenses += parseFloat(e.amount) || 0;
            });
            
            const pdfPartyIds = new Set();
            (UI.state.rawData.ledgers || []).forEach(l => { if (l.id !== undefined && l.id !== null) pdfPartyIds.add(String(l.id)); });
            (UI.state.rawData.sales || []).forEach(s => { if (s.customerId !== undefined && s.customerId !== null) pdfPartyIds.add(String(s.customerId)); });
            (UI.state.rawData.purchases || []).forEach(p => { if (p.supplierId !== undefined && p.supplierId !== null) pdfPartyIds.add(String(p.supplierId)); });
            (UI.state.rawData.cashbook || []).forEach(c => {
                if ((!activeFirmId || c.firmId === activeFirmId) && c.date >= start && c.date <= end && !c.invoiceRef && !c.linkedInvoice) {
                    const isCustomerOrSupplier = c.ledgerId !== undefined && c.ledgerId !== null && pdfPartyIds.has(String(c.ledgerId));
                    const ledgerName = (c.ledgerName || '').toLowerCase();
                    const isInternalOrContra = c.ledgerId === 'contra-transfer' || c.ledgerId === 'internal-expense' || c.mode === 'Contra' || c.mode === 'Expense' || String(c.id || '').startsWith('contra-') || String(c.id || '').startsWith('exp-rec-');
                    if (!isCustomerOrSupplier && !isInternalOrContra && !ledgerName.includes('cash drawer') && !ledgerName.includes('advance')) {
                        if (c.type === 'in') indirectIncome += parseFloat(c.amount) || 0;
                        else if (c.type === 'out') indirectExpense += parseFloat(c.amount) || 0;
                    }
                }
            });
            if (UI.state.rawData.adjustments) {
                UI.state.rawData.adjustments.forEach(adj => {
                    if ((!activeFirmId || adj.firmId === activeFirmId) && adj.date >= start && adj.date <= end) {
                        const product = (UI.state.rawData.items || []).find(i => String(i.id) === String(adj.itemId));
                        if (product && product.skipStockTracking) return;
                        const historicalCost = parseFloat(adj.buyPrice) || (product ? parseFloat(product.buyPrice) || 0 : 0);
                        const value = Math.abs(parseFloat(adj.qty) || 0) * Math.abs(historicalCost);
                        if (adj.type === 'reduce') stockLoss += value;
                        else if (adj.type === 'add') stockGain += value;
                    }
                });
            }

            const grossProfit = (totalRevenue + indirectIncome + stockGain) - totalCOGS;
            const totalOperatingCosts = totalExpenses + indirectExpense + stockLoss;
            const netProfit = grossProfit - totalOperatingCosts;

            const brandColor = localStorage.getItem('sollo_brand_color') && localStorage.getItem('sollo_brand_color') !== '#000000' 
                ? localStorage.getItem('sollo_brand_color') : '#0061a4';

            const tableBody = [
                [{text: 'PARTICULARS', style: 'th'}, {text: 'AMOUNT (Rs.)', style: 'th', alignment: 'right'}],
                [{text: 'Total Net Revenue', margin: [0, 4, 0, 4]}, {text: totalRevenue.toFixed(2), alignment: 'right', margin: [0, 4, 0, 4]}]
            ];
            
            if (indirectIncome > 0) tableBody.push([{text: 'Indirect Income', margin: [0, 4, 0, 4]}, {text: indirectIncome.toFixed(2), alignment: 'right', margin: [0, 4, 0, 4]}]);
            if (stockGain > 0) tableBody.push([{text: 'Stock Gain (Found/Added)', margin: [0, 4, 0, 4]}, {text: stockGain.toFixed(2), alignment: 'right', margin: [0, 4, 0, 4]}]);
            tableBody.push([{text: 'Cost of Goods Sold (COGS)', color: '#dc2626', margin: [0, 4, 0, 4]}, {text: '-' + totalCOGS.toFixed(2), alignment: 'right', color: '#dc2626', margin: [0, 4, 0, 4]}]);
            
            tableBody.push([{text: 'GROSS PROFIT', bold: true, fillColor: '#f1f5f9', margin: [0, 6, 0, 6]}, {text: grossProfit.toFixed(2), bold: true, alignment: 'right', fillColor: '#f1f5f9', margin: [0, 6, 0, 6]}]);
            
            tableBody.push([{text: 'Operating Expenses', color: '#dc2626', margin: [0, 4, 0, 4]}, {text: '-' + totalExpenses.toFixed(2), alignment: 'right', color: '#dc2626', margin: [0, 4, 0, 4]}]);
            if (indirectExpense > 0) tableBody.push([{text: 'Indirect Expenses', color: '#dc2626', margin: [0, 4, 0, 4]}, {text: '-' + indirectExpense.toFixed(2), alignment: 'right', color: '#dc2626', margin: [0, 4, 0, 4]}]);
            if (stockLoss > 0) tableBody.push([{text: 'Stock Loss (Damaged/Removed)', color: '#dc2626', margin: [0, 4, 0, 4]}, {text: '-' + stockLoss.toFixed(2), alignment: 'right', color: '#dc2626', margin: [0, 4, 0, 4]}]);
            
            tableBody.push([{text: 'TRUE NET PROFIT', bold: true, fontSize: 14, color: netProfit >= 0 ? '#16a34a' : '#dc2626', margin: [0, 8, 0, 8]}, {text: 'Rs. ' + netProfit.toFixed(2), bold: true, fontSize: 14, alignment: 'right', color: netProfit >= 0 ? '#16a34a' : '#dc2626', margin: [0, 8, 0, 8]}]);

            const docDefinition = {
                pageSize: 'A4',
                pageMargins: [40, 50, 40, 40],
                defaultStyle: { font: 'Roboto', fontSize: 10, color: '#1e293b' },
                styles: {
                    header: { fontSize: 24, bold: true, color: '#0f172a', letterSpacing: 1 },
                    subHeader: { fontSize: 20, bold: true, color: brandColor, alignment: 'right', letterSpacing: 1, textTransform: 'uppercase' },
                    th: { bold: true, fillColor: brandColor, color: '#ffffff', margin: [0, 6, 0, 6] }
                },
                background: function () { return { canvas: [ { type: 'rect', x: 0, y: 0, w: 595.28, h: 8, color: brandColor } ] }; },
                content: [
                    {
                        columns: [
                            {
                                width: '*',
                                stack: [
                                    (biz.logo && biz.logo.startsWith('data:image')) ? { image: biz.logo, fit: [140, 60], margin: [0, 0, 0, 12] } : null,
                                    { text: biz.name || 'Company Name', style: 'header' },
                                    { text: 'Financial Period: ' + window.Utils.formatDateDisplay(start) + ' to ' + window.Utils.formatDateDisplay(end), margin: [0, 4, 0, 0], color: '#475569', fontSize: 10 }
                                ].filter(Boolean)
                            },
                            {
                                width: 220,
                                stack: [
                                    { text: 'PROFIT & LOSS A/C', style: 'subHeader' },
                                    { text: 'STATEMENT', alignment: 'right', fontSize: 10, bold: true, color: '#64748b', margin: [0, 2, 0, 16] }
                                ]
                            }
                        ], margin: [0, 0, 0, 32]
                    },
                    {
                        table: { headerRows: 1, widths: ['*', 'auto'], body: tableBody },
                        layout: {
                            hLineWidth: function (i, node) { return (i === 0 || i === 1 || i === node.table.body.length - 1 || i === node.table.body.length) ? 1.5 : 0.5; },
                            vLineWidth: function () { return 0; },
                            hLineColor: function (i, node) { return (i === 0 || i === 1 || i === node.table.body.length - 1 || i === node.table.body.length) ? brandColor : '#cbd5e1'; },
                            paddingLeft: function() { return 8; }, paddingRight: function() { return 8; }
                        }, margin: [0, 0, 0, 32]
                    }
                ]
            };

            window.Utils.processVectorPDF(docDefinition, `PnL_Statement_${start}_to_${end}.pdf`, `Here is the Profit & Loss Statement for ${window.Utils.formatDateDisplay(start)} to ${window.Utils.formatDateDisplay(end)}`);
        } catch (error) {
            console.error("PnL PDF Error:", error);
            if (window.Utils) window.Utils.alertModal(error.message, "Engine Failed");
        }
    },




    // ==========================================
    // ENTERPRISE UPGRADE: SKELETONS & DENSITY
    // ==========================================
    
    // The Skeleton Injector: Call this before fetching data from the database!


}; // <--- MAKE SURE YOU HAVE THIS CLOSING BRACKET AND SEMICOLON!

// Bind Listeners for Live Search Filtering
document.addEventListener('DOMContentLoaded', () => {
    
    // 🟢 ENTERPRISE FIX: Failsafe Search Timer Injector
    // Instantly patches the missing search timer so the Inventory Master search bar NEVER crashes!
    if (!window.Utils) window.Utils = {};
    window.Utils.debounce = window.Utils.debounce || function(func, delay) {
            let timeout;
            return function(...args) {
                clearTimeout(timeout);
                timeout = setTimeout(() => func.apply(this, args), delay);
            };
        };

        // 🚀 ENTERPRISE UPGRADE: Delegated Bottom Navigation
        const mainBottomNav = document.getElementById('main-bottom-nav');
        if (mainBottomNav) {
            mainBottomNav.addEventListener('click', (e) => {
                // Find the closest nav-item that was tapped
                const navItem = e.target.closest('.nav-item');
                if (!navItem) return;

                if (navItem.classList.contains('active')) {
                    const mainContainer = document.querySelector('.main-content');
                    if (mainContainer && mainContainer.scrollTop > 10) {
                        mainContainer.scrollTo({ top: 0, behavior: 'smooth' });
                        window._savedDashScroll = null;
                        const btt = document.getElementById('sollo-back-to-top');
                        if (btt) btt.classList.remove('visible');
                        if (window.UI && typeof window.UI.triggerHaptic === 'function') window.UI.triggerHaptic('light');
                    }
                    return;
                }

                // Extract our clean data attributes
                const tabId = navItem.getAttribute('data-tab');
                const title = navItem.getAttribute('data-title');
                
                // Execute the original routing logic
                if (window.UI) window.UI.switchTab(tabId, title, navItem);
                
                // Special hook for the Workspace tab
                if (tabId === 'tab-workspace' && window.UI) {
                    window.UI.renderBankBalances();
                }
            });
        }

        // 🚀 ENTERPRISE UPGRADE: Delegated Workspace "Create" Grid
        const createGrid = document.getElementById('workspace-create-grid');
        if (createGrid) {
            createGrid.addEventListener('click', (e) => {
                // Find which specific square they tapped
                const btn = e.target.closest('.create-action-btn');
                if (!btn) return;
                
                // Read what this button is supposed to do from the HTML
                const action = btn.getAttribute('data-action');
                const formType = btn.getAttribute('data-formtype');
                const docType = btn.getAttribute('data-doctype') || 'invoice';

                if (window.UI && window.UI.state) {
                    const iconEl = btn.querySelector('.ws-create-icon') || btn;
                    window.UI.state.lastClickedCard = iconEl;
                    window.UI.state.lastTappedTrigger = iconEl;
                    window.UI.state.lastTappedAt = Date.now();
                }
                if (action === 'form') {
                    if (window.app) window.app.openForm(formType, null, docType);
                } else if (action === 'payment') {
                    if (window.app) window.app.openNewPayment(formType);
                }
            });
        }

        // 🚀 ENTERPRISE UPGRADE: Delegated Workspace "Masters" Grid
        const masterGrid = document.getElementById('workspace-master-grid');
        if (masterGrid) {
            masterGrid.addEventListener('click', (e) => {
                const btn = e.target.closest('.master-action-btn');
                if (!btn) return;
                
                const action = btn.getAttribute('data-action');
                if (action === 'master' && window.UI) {
                    const type = btn.getAttribute('data-type');
                    const title = btn.getAttribute('data-title');
                    window.UI.openMasterView(type, title);
                } else if (action === 'activity' && window.UI) {
                    const target = btn.getAttribute('data-target');
                    if (target === 'activity-expense-ledger') {
                        const expB = document.getElementById('return-to-dash-expense-banner');
                        if (expB) expB.style.display = 'none';
                        const qEl = document.getElementById('search-expenses');
                        if (qEl) qEl.value = '';
                        if (window.resetExpensesFilters) window.resetExpensesFilters();
                        window.UI.applyFilters('expenses');
                    }
                    window.UI.openActivity(target);
                }
            });
        }

        // 🚀 ENTERPRISE UPGRADE: Delegated Reports Command Center
        const reportsContainer = document.getElementById('reports-action-container');
        if (reportsContainer) {
            reportsContainer.addEventListener('click', (e) => {
                const btn = e.target.closest('.report-btn');
                if (!btn) return;

                const action = btn.getAttribute('data-action');
                if (!action) return;

                switch (action) {
                    case 'master':
                        if (window.UI) window.UI.openMasterView(btn.getAttribute('data-type'), btn.getAttribute('data-title'));
                        break;
                    case 'smartsearch':
                        if (window.UI) window.UI.openSmartSearch(btn.getAttribute('data-type'), btn.getAttribute('data-target'));
                        break;
                    case 'reorder':
                        if (window.app) window.app.openReorderReport();
                        break;
                    case 'deadstock':
                        if (window.app) window.app.openDeadStockReport();
                        break;
                    case 'advreport':
                        if (window.UI) {
                            window.UI.openActivity('activity-advanced-reports');
                            window.UI.switchReportTab(btn.getAttribute('data-tab'));
                        }
                        break;
                    case 'universal':
                        if (window.app) window.app.openUniversalReport(btn.getAttribute('data-type'));
                        break;
                    case 'bankledger':
                        if (window.app) window.app.openBankLedgerMenu();
                        break;
                    case 'itemprofit':
                        if (window.app) window.app.openItemProfitReport();
                        break;
                    case 'profitleakage':
                        if (window.app) window.app.openProfitLeakageReport();
                        break;
                    case 'ratecard':
                        if (window.app) window.app.openRateCardReport();
                        break;
                    case 'silentcustomers':
                        if (window.app) window.app.openSilentCustomersReport();
                        break;
                    case 'workingcapital':
                        if (window.app) window.app.openWorkingCapitalReport();
                        break;
                    case 'activity':
                        if (window.UI) {
                            const target = btn.getAttribute('data-target');
                            if (target === 'activity-expense-ledger') {
                                const expB = document.getElementById('return-to-dash-expense-banner');
                                if (expB) expB.style.display = 'none';
                                const qEl = document.getElementById('search-expenses');
                                if (qEl) qEl.value = '';
                                if (window.resetExpensesFilters) window.resetExpensesFilters();
                                window.UI.applyFilters('expenses');
                            }
                            window.UI.openActivity(target);
                        }
                        break;
                    case 'expensereport':
                        if (window.app) window.app.openExpenseReport();
                        break;
                    case 'receivables':
                        if (window.app && window.app.openPartyDueAgingModal) window.app.openPartyDueAgingModal('receivables');
                        break;
                    case 'payables':
                        if (window.app && window.app.openPartyDueAgingModal) window.app.openPartyDueAgingModal('payables');
                        break;
                    case 'fyclose':
                        if (window.app) window.app.closeFinancialYear();
                        break;
                    case 'timemachine':
                        if (window.app && window.app.generateTimeMachineSnapshot) window.app.generateTimeMachineSnapshot();
                        break;
                    case 'gstr1':
                        if (window.app) window.app.openGSTReport('gstr1');
                        break;
                    case 'gstr3b':
                    case 'gstreport':
                        if (window.app) window.app.openGSTReport('gstr3b');
                        break;
                    case 'gstr2b':
                        if (window.app) window.app.openGSTReport('gstr2b');
                        break;
                    case 'partytax':
                        if (window.app) window.app.openPartyTaxReport();
                        break;
                }
            });
        }
        
        // 🚀 ENTERPRISE UPGRADE: Global Auto-Closer (No inline JS needed!)
        document.addEventListener('click', (e) => {
            const tapTarget = e.target.closest('.tap-target');
            if (!tapTarget) return;

            // 1. Auto-Close Activity Screens (Looks for back arrows or close icons in headers)
            if (tapTarget.closest('.activity-header') && (tapTarget.innerText.includes('arrow_back') || tapTarget.innerText.includes('close'))) {
                const activity = tapTarget.closest('.activity-screen');
                if (activity && window.UI) {
                    e.stopPropagation();
                    if ((activity.id === 'activity-sales-form' || activity.id === 'activity-purchase-form') && window.Utils && typeof window.Utils.confirmModal === 'function') {
                        const prefix = activity.id === 'activity-sales-form' ? 'sales' : 'purchase';
                        const partyKey = prefix === 'sales' ? 'customer' : 'supplier';
                        const hasItems = document.querySelectorAll(`#${prefix}-items-body .item-entry-card`).length > 0;
                        const hasParty = Boolean((document.getElementById(`${prefix}-${partyKey}-id`) || {}).value);
                        if (hasItems || hasParty) {
                            window.Utils.confirmModal('You have unsaved work in this invoice. Discard and close?', 'Discard', true).then(ok => {
                                if (ok) {
                                    window.isFormDirty = false;
                                    window.UI.closeActivity(activity.id);
                                }
                            });
                            return;
                        }
                    }
                    window.UI.closeActivity(activity.id);
                }
                return;
            }

            // 2. Auto-Close Bottom Sheets
            if (tapTarget.closest('.sheet-header') && tapTarget.innerText.includes('close')) {
                const sheet = tapTarget.closest('.bottom-sheet');
                if (sheet && window.UI) {
                    window.UI.closeBottomSheet(sheet.id);
                    e.stopPropagation(); // 🛡️ Kills any leftover inline onclicks instantly!
                }
                return;
            }

            // 3. 🚀 ENTERPRISE UPGRADE: Global Delete Engine
            // Automatically extracts the record type directly from the Button's ID!
            if (tapTarget.id && tapTarget.id.startsWith('btn-delete-')) {
                const recordType = tapTarget.id.replace('btn-delete-', '');
                if (window.app && window.app.deleteRecord) {
                    window.app.deleteRecord(recordType);
                    e.stopPropagation();
                }
                return;
            }

            // 4. 🚀 ENTERPRISE UPGRADE: Global Share Engine
            if (tapTarget.id && tapTarget.id.startsWith('btn-share-')) {
                const recordType = tapTarget.id.replace('btn-share-', '');
                const targetId = ['product', 'ledger', 'expense', 'account'].includes(recordType) ? window.app.state.currentMasterId : window.app.state.currentEditId;
                
                if (window.app && window.app.state && targetId) {
                    window.app.openSmartShare(recordType, targetId);
                } else {
                    if (window.Utils) window.Utils.showToast('Please save the document first!');
                }
                e.stopPropagation();
                return;
            }

            // 5. 🚀 ENTERPRISE UPGRADE: Global Print/PDF Engine
            if (tapTarget.id && (tapTarget.id.startsWith('btn-pdf-') || tapTarget.id.startsWith('btn-print-'))) {
                const idStr = tapTarget.id;
                if (idStr === 'btn-pdf-sales') {
                    if (window.app) window.app.generatePDF('sales');
                } else if (idStr === 'btn-pdf-purchase') {
                    if (window.app) window.app.generatePDF('purchase');
                } else if (idStr === 'btn-print-expense') {
                    const expId = window.app.state.currentMasterId || window.app.state.currentEditId;
                    if (window.app && expId && window.Utils) {
                        window.Utils.generateExpenseVoucherPDF(expId);
                    } else {
                        if (window.Utils) window.Utils.showToast('Please save the expense first!');
                    }
                } else if (idStr === 'btn-print-receipt-in' || idStr === 'btn-print-receipt-out') {
                    if (window.app) {
                        const recId = window.app.state.currentReceiptId;
                        if (recId) {
                            window.app.generateReceiptPDF(recId);
                        } else {
                            if (window.Utils) window.Utils.showToast('Please save the payment first!');
                        }
                    }
                }
                e.stopPropagation();
                return;
            }

            // 6. 🚀 ENTERPRISE UPGRADE: Global Settings Engine
            const settingBtn = tapTarget.closest('.setting-btn');
            if (settingBtn) {
                const action = settingBtn.getAttribute('data-action');
                if (!action) return;

                switch (action) {
                    case 'profile':
                        if (window.app && window.app.loadFirms) window.app.loadFirms();
                        if (window.UI) window.UI.openActivity('activity-business-profile');
                        break;
                    case 'defaulters':
                        if (window.app && typeof window.app.openAgingBucketModal === 'function') {
                            window.app.openAgingBucketModal('all', 'All Defaulters');
                        }
                        break;
                    case 'docformats':
                        if (window.app && window.app.loadDocumentSettings) window.app.loadDocumentSettings();
                        if (window.UI) window.UI.openBottomSheet('sheet-document-formats');
                        break;
                    case 'backup':
                        if (window.Cloud) window.Cloud.backup();
                        break;
                    case 'restore':
                        if (window.Cloud) window.Cloud.restore();
                        break;
                    case 'cloud-disconnect':
                        if (window.Cloud && typeof window.Cloud.disconnect === 'function') window.Cloud.disconnect();
                        break;
                    case 'export':
                        (async () => {
                            if (window.Utils && typeof window.Utils.confirmModal === 'function') {
                                const allowExport = await window.Utils.confirmModal('Create and save a manual backup file of all your business data on this device?', 'Save Backup', false);
                                if (!allowExport) return;
                            }
                            if (window.Utils && typeof window.Utils.exportData === 'function') {
                                await window.Utils.exportData();
                                if (typeof window.Utils.alertModal === 'function') {
                                    await window.Utils.alertModal('Your manual backup file has been saved successfully to your device.', '✅ Backup Complete');
                                }
                            }
                        })();
                        break;
                    case 'import':
                        (async () => {
                            if (window.Utils && typeof window.Utils.confirmModal === 'function') {
                                const allowImport = await window.Utils.confirmModal('Select a SOLLO JSON backup file from your device to restore your data?', 'Choose File', false);
                                if (!allowImport) return;
                            }
                            const importInput = document.getElementById('import-file-tab');
                            if (importInput) importInput.click();
                        })();
                        break;
                    case 'trash':
                        if (window.UI) window.UI.openMasterView('trash', 'Recycle Bin');
                        break;
                    case 'autofix':
                        if (window.app && window.app.recalculateAllStock) window.app.recalculateAllStock();
                        break;
                    case 'update':
                        if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
                            if (window.Utils) window.Utils.showToast('Installed as Android APK. Install the latest APK build to update.');
                            break;
                        }
                        if (window.Utils) window.Utils.showToast('Checking for updates... 🔄');
                        localStorage.removeItem('sollo_last_tab');
                        if ('serviceWorker' in navigator) {
                            let reloading = false;
                            const doSafeReload = () => {
                                if (reloading) return;
                                reloading = true;
                                localStorage.setItem('sollo_just_updated', '1');
                                window.location.reload();
                            };
                            navigator.serviceWorker.addEventListener('controllerchange', doSafeReload, { once: true });
                            navigator.serviceWorker.getRegistrations().then(async regs => {
                                let foundUpdate = false;
                                for (const r of regs) {
                                    if (r.waiting) { foundUpdate = true; r.waiting.postMessage({ type: 'SKIP_WAITING' }); continue; }
                                    try { await r.update(); } catch (err) { console.warn('SW update error:', err); }
                                    if (r.waiting) { foundUpdate = true; r.waiting.postMessage({ type: 'SKIP_WAITING' }); }
                                    else if (r.installing) {
                                        foundUpdate = true;
                                        const sw = r.installing;
                                        sw.addEventListener('statechange', () => {
                                            if (sw.state === 'installed' && navigator.serviceWorker.controller) sw.postMessage({ type: 'SKIP_WAITING' });
                                        });
                                    }
                                }
                                if (foundUpdate) {
                                    if (window.Utils) window.Utils.showToast('Installing latest version... ⏳');
                                    setTimeout(doSafeReload, 6000);
                                } else {
                                    navigator.serviceWorker.removeEventListener('controllerchange', doSafeReload);
                                    if (window.Utils) window.Utils.showToast('App is already up to date! ✅');
                                }
                            });
                        } else {
                            localStorage.setItem('sollo_just_updated', '1');
                            window.location.reload();
                        }
                        break;
                }
                e.stopPropagation();
                return;
            }

        }, { capture: true }); // capture: true ensures this runs BEFORE any inline HTML scripts!

        // 🚀 ENTERPRISE UPGRADE: Dashboard Card Action Delegator
        // Centralized date math for clicking Dashboard metric cards
        const getDashboardDateRange = () => {
            const filter = document.getElementById('dashboard-date-filter').value;
            const today = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
            let s = today, e = today;
            const y = parseInt(today.split('-')[0]);
            const m = parseInt(today.split('-')[1]) - 1;
            
            if(filter === 'month') { s = `${y}-${String(m+1).padStart(2,'0')}-01`; }
            else if(filter === 'last_month') { let tm = m-1, ty = y; if(tm<0){tm=11; ty--;} s = `${ty}-${String(tm+1).padStart(2,'0')}-01`; e = `${ty}-${String(tm+1).padStart(2,'0')}-${String(new Date(ty, tm+1, 0).getDate()).padStart(2,'0')}`; }
            else if(filter === 'year') { s = `${m<3 ? y-1 : y}-04-01`; }
            else if(filter === 'all') { s = ''; e = ''; }
            else if(filter === 'custom') { const cv = document.getElementById('dashboard-custom-month').value; if(cv) { s = `${cv}-01`; const [cy, cm] = cv.split('-'); e = `${cy}-${String(cm).padStart(2,'0')}-${String(new Date(cy, cm, 0).getDate()).padStart(2,'0')}`; } }
            
            return { s, e, filter };
        };

        const dashSalesCard = document.getElementById('dash-action-sales');
        if (dashSalesCard) {
            dashSalesCard.addEventListener('click', () => {
                if (window.app && typeof window.app.openFulfillmentBucketModal === 'function') {
                    window.app.openFulfillmentBucketModal('Revenue', 'Total Revenue');
                } else if (window.app && typeof window.app.viewFilteredSales === 'function') {
                    window.app.viewFilteredSales('All');
                }
            });
        }

        window._openFullPnLFromModal = () => {
            if (window.UI && window.UI.state) {
                window.UI.state.lastClickedCard = null;
                window.UI.state.lastOpenedCard = null;
            }
            UI.openActivity('activity-advanced-reports');
            setTimeout(() => {
                const range = getDashboardDateRange();
                document.getElementById('report-pnl-start').value = range.s || '2000-01-01';
                document.getElementById('report-pnl-end').value = range.e || (window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0]);
                UI.switchReportTab('pnl');
            }, 100);
        };
        const dashProfitCard = document.getElementById('dash-action-profit');
        if (dashProfitCard) {
            dashProfitCard.addEventListener('click', () => {
                if (window.app && typeof window.app.openNetProfitModal === 'function') {
                    window.app.openNetProfitModal('True Net Profit');
                } else {
                    window._openFullPnLFromModal();
                }
            });
        }

        // 🚀 ENTERPRISE UPGRADE: Remaining Dashboard Quick Links
        const dashWarehouseCard = document.getElementById('dash-action-warehouse');
        if (dashWarehouseCard) {
            dashWarehouseCard.addEventListener('click', () => {
                if (window.app && typeof window.app.openWarehouseCapitalModal === 'function') {
                    window.app.openWarehouseCapitalModal('Warehouse Capital');
                } else if (window.UI) {
                    UI.openMasterView('products', 'Inventory Master');
                }
            });
        }

        const dashAnalyticsCard = document.getElementById('dash-action-analytics');
        if (dashAnalyticsCard) {
            dashAnalyticsCard.addEventListener('click', () => {
                if (window.app) window.app.openDeepAnalytics();
            });
        }

        const dashOverdueBtn = document.getElementById('dash-action-overdue');
        if (dashOverdueBtn) {
            dashOverdueBtn.addEventListener('click', () => {
                if (window.app && typeof window.app.openOverdueBucketModal === 'function') {
                    window.app.openOverdueBucketModal('Overdue Collections');
                } else if (window.app) {
                    window.app.viewFilteredSales('Overdue');
                }
            });
        }

        document.querySelectorAll('.dash-action-fulfillment').forEach(btn => {
            btn.addEventListener('click', () => {
                const st = btn.getAttribute('data-status') || 'All';
                const labelMap = { Open: 'Open Orders', Shipped: 'Shipped / In Transit', Completed: 'Completed Orders', All: 'All Orders' };
                if (window.app && typeof window.app.openFulfillmentBucketModal === 'function') {
                    window.app.openFulfillmentBucketModal(st, labelMap[st] || st);
                } else if (window.app) {
                    window.app.viewFilteredSales(st);
                }
            });
        });

        // ==========================================
        // FINAL POLISH: MATERIAL RIPPLES & HAPTICS
        // ==========================================
    document.addEventListener('pointerdown', (e) => {
        const target = e.target.closest('.tap-target, .btn-primary, .btn-primary-small, .nav-item, .list-view li, .chip');
        if (target) {
            // 🚀 ENTERPRISE UPGRADE: Consolidated Single-Fire Haptic Motor!
            if (typeof window.UI !== 'undefined' && typeof window.UI.triggerHaptic === 'function') {
                if (target.classList.contains('btn-primary')) {
                    window.UI.triggerHaptic('medium'); 
                } else {
                    window.UI.triggerHaptic('light'); 
                }
            }

        }
    });

    // UPGRADE 3: Smart Visual Viewport Keyboard Engine (Holy Grail Fix)
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => {
            const appShell = document.getElementById('app-shell');
            if (!appShell) return;

            // Force the entire app container to exactly match the visible screen space.
            // This prevents iOS Safari from pushing the header off the top of the screen!
            appShell.style.height = `${window.visualViewport.height}px`;

            // Gently ensure the active text box stays on screen without violent jerking
            if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && document.activeElement.id !== 'search-reports-input' && !document.activeElement.closest('.sticky-glass-top, .ws-trans-search-bar, .ded-edge-searchbar, .uni-edge-searchbar, .cpd-toolbar')) {
                setTimeout(() => {
                    document.activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }, 50);
            }
            
            // Reset bottom paddings just in case the old CSS logic is still attached
            const activeSheet = document.querySelector('.bottom-sheet.open');
            const activeScreen = document.querySelector('.activity-screen.open .activity-content');
            if (activeSheet) activeSheet.style.paddingBottom = 'env(safe-area-inset-bottom, 0px)';
            if (activeScreen) activeScreen.style.paddingBottom = 'calc(40px + env(safe-area-inset-bottom, 0px))';
        });

        // Ensure the screen stays locked to the top so the app header doesn't get scrolled away
        window.visualViewport.addEventListener('scroll', () => {
            if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
                window.scrollTo(0, 0);
            }
        }, { passive: true });
    }

    // UPGRADE 4: Enter-to-Next Data Entry Engine
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'submit') {
            // 🚨 ENTERPRISE FIX: Exclude Search Bars! If a user hits Enter while searching, drop the keyboard so they can see the results!
            if (e.target.id.includes('search') || e.target.closest('.search-bar')) {
                e.target.blur(); 
                return;
            }

            // Find all focusable inputs inside the current active screen/modal
            const activeContainer = e.target.closest('.activity-screen.open') || e.target.closest('.bottom-sheet.open') || document;
            // 🚨 BUG FIX: Added :not([readonly]) so the keyboard doesn't get trapped in locked fields!
            const focusable = Array.from(activeContainer.querySelectorAll('input:not([type="hidden"]):not([disabled]):not([readonly]), select:not([disabled])'));
            
            const index = focusable.indexOf(e.target);
            if (index > -1 && index + 1 < focusable.length) {
                // ENTERPRISE FIX: Only block the native 'Enter' key if there is actually a next input to jump to!
                e.preventDefault(); 
                focusable[index + 1].focus(); // Jump to next input
                // Auto-highlight removed for a cleaner native experience
            } else {
                if (e.target.closest('#form-payment-in, #form-payment-out, #form-expense, #form-product, #form-ledger')) {
                    e.preventDefault();
                }
                e.target.blur();
            }
        }
    });

    ['sales', 'purchases', 'expenses', 'cashbook', 'timeline'].forEach(tab => {
        const searchInput = document.getElementById(`search-${tab}`);
        // UPGRADE: 120ms Debounce keeps search crisp and responsive while typing
        if(searchInput) searchInput.addEventListener('input', window.Utils.debounce(() => UI.applyFilters(tab), 120));
        
        // FIX: Bind the Sort dropdowns so they actually update the lists!
        const sortSelect = document.getElementById(`sort-${tab}`);
        if(sortSelect) sortSelect.addEventListener('change', () => UI.applyFilters(tab));
    });
    
    // Master View Hook
    const searchMasterView = document.getElementById('search-master-view');
    // UPGRADE: 120ms Debounce for crisp Master List search
    if(searchMasterView) searchMasterView.addEventListener('input', window.Utils.debounce(() => UI.applyFilters('masters'), 120));

    // FIX: Bind the Filter and Sort dropdowns for the Master Views!
    const filterMasterView = document.getElementById('filter-master-view');
    if (filterMasterView) filterMasterView.addEventListener('change', () => UI.applyFilters('masters'));

    const sortMasterView = document.getElementById('sort-master-view');
    if (sortMasterView) sortMasterView.addEventListener('change', () => UI.applyFilters('masters'));


    // UPGRADE 6: Swipe-to-Switch Main Tabs (Gesture Navigation)
    let touchStartX = 0;
    let touchStartY = 0;
    const mainAppShell = document.getElementById('app-shell');

    if (mainAppShell) {
        mainAppShell.addEventListener('touchstart', e => {
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
        }, { passive: true });

        mainAppShell.addEventListener('touchend', e => {
            const touchEndX = e.changedTouches[0].screenX;
            const touchEndY = e.changedTouches[0].screenY;
            
            // Block 1: Don't swipe if a menu or modal is open
            if (document.querySelector('.bottom-sheet.open') || document.querySelector('.activity-screen.open')) return;

            // Block 2: Don't swipe if the user is scrolling horizontally on a table
            if (e.target.closest('table') || e.target.closest('.filter-chips')) return;

            const diffX = touchEndX - touchStartX;
            const diffY = touchEndY - touchStartY;
            
            // Block 3: If they are scrolling vertically (up/down), ignore the swipe
            if (Math.abs(diffY) > Math.abs(diffX)) return;

            const swipeThreshold = 80; // Minimum pixel drag to trigger a screen change
            if (Math.abs(diffX) < swipeThreshold) return;

            const tabs = [
                { id: 'tab-dashboard', title: 'Home', navId: 'nav-dash' },
                { id: 'tab-reports', title: 'Reports', navId: 'nav-reports' },
                { id: 'tab-workspace', title: 'Workspace', navId: 'nav-workspace' },
                { id: 'tab-menu', title: 'Settings', navId: 'nav-menu' }
            ];

            const currentIndex = tabs.findIndex(t => document.getElementById(t.id) && document.getElementById(t.id).classList.contains('active-screen'));
            if (currentIndex === -1) return;

            if (diffX < 0 && currentIndex < tabs.length - 1) {
                // Swipe Left -> Go to Next Tab
                const nextTab = tabs[currentIndex + 1];
                UI.switchTab(nextTab.id, nextTab.title, document.getElementById(nextTab.navId), 'left');
                if (nextTab.id === 'tab-workspace') UI.renderBankBalances();
            } else if (diffX > 0 && currentIndex > 0) {
                // Swipe Right -> Go to Previous Tab
                const prevTab = tabs[currentIndex - 1];
                UI.switchTab(prevTab.id, prevTab.title, document.getElementById(prevTab.navId), 'right');
                if (prevTab.id === 'tab-workspace') UI.renderBankBalances();
            }
        }, { passive: true });
    }

    
    // Bottom Sheet Searches
    ['customers', 'suppliers', 'products'].forEach(type => {
        const input = document.getElementById(`search-${type}`);
        if(input) input.addEventListener('input', window.Utils.debounce((e) => {
            const term = (e.target.value || '').toLowerCase();
            
            // 🚨 ENTERPRISE FIX: Route Products through the Virtualizer so it doesn't crash!
            if (type === 'products') {
                if (window.UI && window.UI.state && window.UI.state.rawData.items) {
                    window.UI.renderProductList(window.UI.state.rawData.items, term);
                }
            } else {
                document.querySelectorAll(`#list-${type} li`).forEach(li => {
                    li.style.display = window.fuzzyMatch(term, li.innerText) ? '' : 'none';
                });
            }
        }, 120));
    });

    // (Swipe Gesture Engine Removed to prevent accidental deletions)
}); // <--- CRITICAL FIX: This closes the massive event listener!

// ==========================================
// 🚀 MASTER TOUCH DELEGATOR
// Consolidates 3 event listeners into 1 for maximum battery life!
// ==========================================
document.addEventListener('click', (e) => {
    const target = e.target;
    
    // 1. Hide dropdowns when clicking outside
    if (!target.closest('.smart-dropdown') && !target.closest('input[id$="-search"]')) {
        document.querySelectorAll('.smart-dropdown').forEach(d => d.classList.add('hidden'));
    }

    // 2. Wipe search boxes clean when opening bottom sheets
    const sheetTrigger = target.closest('[onclick*="openBottomSheet"]');
    if (sheetTrigger) {
        const clickLogic = sheetTrigger.getAttribute('onclick') || '';
        const sheetIdMatch = clickLogic.match(/openBottomSheet\(['"]([^'"]+)['"]/);
        if (sheetIdMatch && sheetIdMatch[1]) {
            const sheet = document.getElementById(sheetIdMatch[1]);
            if (sheet) {
                const searchBox = sheet.querySelector('input[id*="search"]');
                if (searchBox && searchBox.value) {
                    searchBox.value = '';
                    searchBox.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
        }
    }

});

// 3. Smart Keyboard & Custom Numpad Auto-Dismiss (Runs before click so new field opens cleanly)
document.addEventListener('pointerdown', (e) => {
    const target = e.target;
    if (!target || target.closest('#custom-numpad')) return;
    if (target.closest('[onclick*="openNumpad"]')) return;

    const nonKeyboardTypes = ['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'date', 'range', 'color'];
    const needsNativeKeyboard = (el) => {
        if (!el) return false;
        if (el.tagName === 'TEXTAREA') return !el.hasAttribute('readonly') && !el.disabled;
        if (el.tagName === 'INPUT') {
            return !el.hasAttribute('readonly') && !el.disabled && !nonKeyboardTypes.includes((el.type || 'text').toLowerCase());
        }
        return false;
    };

    const labelEl = target.closest('label');
    const labelTarget = labelEl ? (labelEl.htmlFor ? document.getElementById(labelEl.htmlFor) : labelEl.querySelector('input, textarea')) : null;
    const isTypingField = needsNativeKeyboard(target) || needsNativeKeyboard(labelTarget);

    if (isTypingField) {
        if (window.UI && window.UI.closeNumpad) window.UI.closeNumpad();
        return;
    }

    // Tapped a field/control that does NOT need keyboard or numpad (date, dropdown, selector, button, blank space)
    if (window.UI && window.UI.closeNumpad) window.UI.closeNumpad();
    const active = document.activeElement;
    if (active && active !== target && ['INPUT', 'TEXTAREA'].includes(active.tagName)) {
        const isActionTap = !!(target.closest && target.closest('button, a, .tap-target, .drilldown-close-btn, [onclick], #btn-close-pdf-loaded, #btn-close-pdf-loading, #excel-action-close'));
        if (isActionTap) {
            setTimeout(() => { if (document.activeElement === active) active.blur(); }, 120);
        } else {
            active.blur();
        }
    }
}, { capture: true, passive: true });

// 2. Attach to window so index.html inline scripts don't break

// ==========================================
// ENTERPRISE UX: REPORT FILTER BUTTON HIGHLIGHTER
// ==========================================

// ==========================================
// ENTERPRISE UX: LIVE CURRENCY ROLLING ENGINE
// ==========================================
window.animateCurrency = function(elementId, start, end, duration, showPlus) {
    const obj = document.getElementById(elementId);
    if (!obj) return;
    if (obj._animFrame) {
        window.cancelAnimationFrame(obj._animFrame);
        obj._animFrame = null;
    }
    const fromVal = (obj.dataset && obj.dataset.animVal !== undefined && !isNaN(parseFloat(obj.dataset.animVal))) ? parseFloat(obj.dataset.animVal) : (parseFloat(start) || 0);
    const toVal = parseFloat(end) || 0;
    const fmtVal = (v) => {
        const clean = Math.abs(v) < 0.005 ? 0 : v;
        const sign = clean < 0 ? '-' : (showPlus && clean > 0 ? '+' : '');
        return sign + '₹' + Math.abs(clean).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    if (document.hidden || Math.abs(fromVal - toVal) < 0.01) {
        obj.dataset.animVal = String(toVal);
        obj.innerText = fmtVal(toVal);
        return;
    }
    const dur = Math.max(180, duration || 340);
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / dur, 1);
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const currentVal = fromVal + (toVal - fromVal) * easeOutQuart;
        obj.dataset.animVal = String(currentVal);
        obj.innerText = fmtVal(currentVal);
        if (progress < 1) {
            obj._animFrame = window.requestAnimationFrame(step);
        } else {
            obj._animFrame = null;
            obj.dataset.animVal = String(toVal);
            obj.innerText = fmtVal(toVal);
        }
    };
    obj._animFrame = window.requestAnimationFrame(step);
};


window.UI = UI;

// 3. Boot up the Premium UX Engine automatically
document.addEventListener('DOMContentLoaded', UI.initPremiumUX);

// ==========================================
// 🚀 ENTERPRISE UPGRADE: SYSTEM-LEVEL ROUTING (NAVIGATION API)
// ==========================================
// Hooks into the hardware edge-swipe and back buttons natively, paving the way 
// for Android 14+ Predictive Back Gestures.

window._getTopZ = () => {
    let highestZ = 5100;
    document.querySelectorAll('.activity-screen.open, .activity-screen.active, .bottom-sheet.open, .bottom-sheet.active, #sheet-party-due-aging').forEach(el => {
        const z = parseInt(window.getComputedStyle(el).zIndex, 10);
        if (!isNaN(z) && z > highestZ) highestZ = z;
    });
    return highestZ + 10;
};
const closeTopmostView = () => {
    if (window.softwareBackLock) return false;

    const getTopElement = (elements) => {
        return elements.reduce((top, el) => {
            const z = parseInt(window.getComputedStyle(el).zIndex, 10) || 0;
            const topZ = parseInt(window.getComputedStyle(top).zIndex, 10) || 0;
            return z > topZ ? el : top;
        });
    };
    
    if (window.isHardwareSwiping) return false;
    window.isHardwareSwiping = true;
    setTimeout(() => { window.isHardwareSwiping = false; }, 160);

    // 0. Catch Custom Select / AI Analytics / Month Picker Modals first so they never orphan over PDF or Split Payment
    const monthPickerModal = document.getElementById('sollo-month-picker-overlay');
    if (monthPickerModal) {
        const cancelBtn = document.getElementById('sollo-mp-cancel');
        if (cancelBtn) cancelBtn.click();
        else monthPickerModal.remove();
        return true;
    }
    const visibleModalsTop = Array.from(document.querySelectorAll('#enterprise-dialog:not(.hidden), #enterprise-confirm:not(.hidden), #enterprise-swipe:not(.hidden)'));
    if (visibleModalsTop.length > 0) {
        const topModal = visibleModalsTop[visibleModalsTop.length - 1];
        const cancelBtn = topModal.querySelector('button');
        if (cancelBtn) cancelBtn.click();
        return true;
    }
    const topSelectOrAiModal = document.querySelector('[id^="ai-analytics-modal-"]');
    if (topSelectOrAiModal) {
        if (window.closeSolloModalWithMorph) window.closeSolloModalWithMorph(topSelectOrAiModal);
        else topSelectOrAiModal.remove();
        if (window.UI && window.UI._syncBodyOverflow) window.UI._syncBodyOverflow();
        return true;
    }
    const excelViewer = document.getElementById('in-app-excel-viewer');
    if (excelViewer) {
        const closeExcelBtn = document.getElementById('excel-action-close');
        if (closeExcelBtn) closeExcelBtn.click();
        else excelViewer.remove();
        if (window.UI && window.UI._syncBodyOverflow) window.UI._syncBodyOverflow();
        return true;
    }
    const pdfViewer = document.getElementById('in-app-pdf-viewer');
    if (pdfViewer) {
        const closeBtn = document.getElementById('btn-close-pdf-loaded') || document.getElementById('btn-close-pdf-loading');
        if (closeBtn) closeBtn.click();
        else {
            if (window.currentActivePDF) { window.currentActivePDF.destroy(); window.currentActivePDF = null; }
            pdfViewer.remove();
            if (window.UI && window.UI._syncBodyOverflow) window.UI._syncBodyOverflow();
            const printArea = document.getElementById('print-area');
            if (printArea) printArea.innerHTML = '';
        }
        return true;
    }
    const pinModal = document.querySelector('#sheet-pin-setup.pin-modal-open');
    if (pinModal && window.closePinSetupModal) {
        window.closePinSetupModal();
        return true;
    }
    const splitCancel = document.getElementById('split-cancel-btn');
    if (splitCancel) {
        splitCancel.click();
        return true;
    }
    const openSubPopup = Array.from(document.querySelectorAll('.sub-modal-overlay[id^="popup-"]')).find(el => el.style.display === 'flex');
    if (openSubPopup) {
        if (window.closeSubPopupWithMorph) window.closeSubPopupWithMorph(openSubPopup);
        else openSubPopup.style.display = 'none';
        return true;
    }
    const openFp = document.querySelector('.flatpickr-calendar.open');
    if (openFp) {
        const cancelBtn = openFp.querySelector('.sollo-fp-cancel');
        if (cancelBtn) cancelBtn.click();
        else openFp.classList.remove('open');
        return true;
    }
    const itemDateModal = document.getElementById('sollo-item-date-modal');
    if (itemDateModal) {
        const closeBtn = itemDateModal.querySelector('#item-dr-cancel, #item-dr-close');
        if (closeBtn) closeBtn.click();
        else itemDateModal.remove();
        return true;
    }
    const pdfDateModal = document.getElementById('sollo-pdf-date-modal');
    if (pdfDateModal) {
        const closeBtn = pdfDateModal.querySelector('#pdf-dr-cancel, #pdf-dr-close');
        if (closeBtn) closeBtn.click();
        else pdfDateModal.remove();
        return true;
    }
    // 1. Catch the custom Numpad
    const activeNumpad = document.getElementById('custom-numpad');
    if (activeNumpad && (activeNumpad.classList.contains('active') || activeNumpad.classList.contains('open'))) {
        if (window.UI) window.UI.closeNumpad();
        return true;
    }
    // 2. Catch Custom Alert/Confirm Modals
    const visibleModals = Array.from(document.querySelectorAll('#enterprise-dialog:not(.hidden), #enterprise-confirm:not(.hidden), #enterprise-swipe:not(.hidden)'));
    if (visibleModals.length > 0) {
        const topModal = visibleModals[0];
        const cancelBtn = topModal.querySelector('button');
        if (cancelBtn) cancelBtn.click();
        return true;
    }
    // 3. Unified Z-Index Drill-Down Stack (Unlimited Depth)
    const allLayers = Array.from(document.querySelectorAll('.activity-screen.open, .activity-screen.active, .bottom-sheet.open, .bottom-sheet.active, #sheet-party-due-aging')).filter(el => el.id && el.id !== 'activity-dashboard' && el.id !== 'dashboard');
    if (allLayers.length > 0) {
        const topLayer = getTopElement(allLayers);
        if (topLayer.id === 'sheet-party-due-aging') {
            if (window._closePartyDueAging) window._closePartyDueAging();
            else {
                topLayer.remove();
                const ov = document.getElementById('party-due-aging-overlay');
                if (ov) ov.remove();
            }
            return true;
        }
        if (topLayer.id === 'activity-account-viewer') {
            if (window.closeSolloViewerWithMorph) window.closeSolloViewerWithMorph(topLayer);
            else {
                topLayer.classList.remove('open');
                setTimeout(() => {
                    topLayer.remove();
                    if (!document.querySelector('.bottom-sheet.open, .activity-screen.open, #sheet-party-due-aging')) document.body.style.overflow = '';
                }, 350);
            }
            return true;
        }
        if (topLayer.classList.contains('bottom-sheet')) {
            if (window.UI) {
                window.UI.closeBottomSheet(topLayer.id);
            }
            return true;
        }
        if ((topLayer.id === 'activity-sales-form' || topLayer.id === 'activity-purchase-form') && window.Utils && typeof window.Utils.confirmModal === 'function') {
            const prefix = topLayer.id === 'activity-sales-form' ? 'sales' : 'purchase';
            const partyKey = prefix === 'sales' ? 'customer' : 'supplier';
            const hasItems = document.querySelectorAll(`#${prefix}-items-body .item-entry-card`).length > 0;
            const hasParty = Boolean((document.getElementById(`${prefix}-${partyKey}-id`) || {}).value);
            if (hasItems || hasParty) {
                window.Utils.confirmModal('You have unsaved work in this invoice. Discard and close?', 'Discard', true).then(ok => {
                    if (ok) {
                        window.isFormDirty = false;
                        window.UI.closeActivity(topLayer.id);
                    }
                });
                return true;
            }
        }
        if (window.UI) window.UI.closeActivity(topLayer.id);
        return true;
    }
    const dashBanner = document.getElementById('return-to-dash-banner');
    if (dashBanner && dashBanner.style.display !== 'none' && document.getElementById('tab-workspace') && !document.getElementById('tab-workspace').classList.contains('hidden')) {
        dashBanner.click();
        return true;
    }
    return false;
};
// 1. PUSH NATIVE STATE ON CLICK
window.pushSolloHistoryState = () => {
    if (window.isRoutingLocked) return;
    window.isRoutingLocked = true;
    setTimeout(() => { window.isRoutingLocked = false; }, 150);
    try {
        if (window.history && window.history.pushState) {
            window.history.pushState({ internalRoute: true, t: Date.now() }, '');
        }
    } catch (e) {}
};
document.addEventListener('click', (e) => {
    const delegated = e.target.closest('.nav-item:not(#nav-dash), .create-action-btn, .master-action-btn, .report-btn, .dropdown-btn, .setting-btn[data-action="profile"], .setting-btn[data-action="defaulters"], .setting-btn[data-action="docformats"], .setting-btn[data-action="trash"], [id^="dash-action-"], #btn-edit-ledger, #btn-export-adv-report');
    const target = e.target.closest('[onclick*="open"], [onclick*="trigger"], [onclick*="execute"], [onclick*="manage"], [onclick*="generate"], [onclick*="show"], [onclick*="download"], [onclick*="export"], [onclick*="processPDF"]');
    let shouldPush = Boolean(delegated);
    if (!shouldPush && target) {
        const action = target.getAttribute('onclick') || '';
        if (action.includes('openBottomSheet') || action.includes('openActivity') || action.includes('openForm') ||
            action.includes('openNewPayment') || action.includes('openReceipt') || action.includes('openPartyLedger') ||
            action.includes('openAccountLedger') || action.includes('openSmartSearch') ||
            action.includes('executeKhataReport') || action.includes('executeAccountReport') || action.includes('openMasterView') ||
            action.includes('openExpenseReport') || action.includes('openReorderReport') || action.includes('openItemProfitReport') ||
            action.includes('openPartyTaxReport') || action.includes('openGSTReport') || action.includes('manageSimpleMaster') ||
            action.includes('openAdjustmentSheet') || action.includes('triggerItemLedgerFromForm') || action.includes('openInvoiceOverview') ||
            action.includes('openItemMovementRecord') || action.includes('openUniversalReport') || action.includes('openDeadStockReport') ||
            action.includes('openProfitLeakageReport') || action.includes('openSettleSheet') || action.includes('openContraTransfer') ||
            action.includes('openMasterSort') || action.includes('openPinSetupModal') || action.includes('openBankLedgerMenu') ||
            action.includes('generateTimeMachineSnapshot') || action.includes('triggerLedgerQuick') ||
            action.includes('openAgingBucketModal') || action.includes('openOverdueBucketModal') || action.includes('showBSBreakdown') || action.includes('openBSDetailSheet') ||
            action.includes('_openFullPnLFromModal') || action.includes('openFulfillmentBucketModal') || action.includes('openWarehouseCapitalModal') ||
            action.includes('openNetProfitModal') || action.includes('openPartyDueAgingModal') || action.includes('downloadStatementPDF') ||
            action.includes('generatePDF') || action.includes('generateReceiptPDF') || action.includes('generateExpenseVoucherPDF') ||
            action.includes('executeExpenseLedgerPDF') || action.includes('executeItemLedgerReport') || action.includes('exportUniversalReportPDF') ||
            action.includes('openCustomerProfitDetail') || action.includes('openSupplierPayableDetail') || action.includes('openCollectionDetail') ||
            action.includes('openMonthlyPnlDetail') || action.includes('openMonthlyPnlSubDetail') || action.includes('exportCpdDetailPDF') ||
            action.includes('exportPnlSubDetailPDF') || action.includes('openBalanceSheetPreview') || action.includes('openAdvReportFilter') || action.includes('openUniversalFilterSheet') || action.includes('openDedReportFilter') ||
            action.includes('processPDFExport')) {
            shouldPush = true;
        }
    }
    if (shouldPush && window.pushSolloHistoryState) {
        window.pushSolloHistoryState();
    }
});
(function initBackToTop() {
    let activeScroller = null;
    let hideTimer = null;
    const getBtn = () => {
        let b = document.getElementById('sollo-back-to-top');
        if (!b) {
            b = document.createElement('button');
            b.id = 'sollo-back-to-top';
            b.type = 'button';
            b.className = 'tap-target';
            b.setAttribute('aria-label', 'Back to top');
            b.innerHTML = '<span class="material-symbols-outlined" style="font-size:22px;font-weight:700;">arrow_upward</span>';
            b.onclick = (ev) => {
                ev.stopPropagation();
                if (activeScroller) activeScroller.scrollTo({ top: 0, behavior: 'smooth' });
                b.classList.remove('visible');
            };
            document.body.appendChild(b);
        }
        return b;
    };
    let bttTicking = false;
    let bttLastTarget = null;
    document.addEventListener('scroll', (e) => {
        const el = e.target;
        if (!el || el === document || el === window) return;
        bttLastTarget = el;
        if (bttTicking) return;
        bttTicking = true;
        requestAnimationFrame(() => {
            bttTicking = false;
            const target = bttLastTarget;
            if (!target || !target.isConnected) return;
            if (target.closest && (target.closest('#in-app-pdf-viewer') || target.closest('#in-app-excel-viewer') || target.closest('#activity-gst-report') || target.closest('#custom-numpad') || target.closest('#app-lock-screen'))) return;
            const btn = getBtn();
            const isLongList = target.scrollHeight > Math.max(target.clientHeight * 2.8, 1600);
            if (isLongList && target.scrollTop > 650) {
                const changedHost = activeScroller !== target || !btn.classList.contains('visible');
                activeScroller = target;
                if (changedHost) {
                    const hostLayer = target.closest('.activity-screen, .bottom-sheet, #sheet-party-due-aging');
                    const hostZ = hostLayer ? (parseInt(window.getComputedStyle(hostLayer).zIndex, 10) || 4500) : 4500;
                    btn.style.zIndex = hostZ + 2;
                    btn.classList.add('visible');
                }
                clearTimeout(hideTimer);
                hideTimer = setTimeout(() => {
                    if (!activeScroller || !activeScroller.isConnected || activeScroller.scrollTop <= 650) {
                        btn.classList.remove('visible');
                    }
                }, 3500);
            } else if (target === activeScroller) {
                btn.classList.remove('visible');
            }
        });
    }, { capture: true, passive: true });
    document.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('#sollo-back-to-top')) return;
        const btn = document.getElementById('sollo-back-to-top');
        if (btn && btn.classList.contains('visible')) {
            setTimeout(() => {
                const topOverlayOpen = document.querySelector('.activity-screen.open, .bottom-sheet.open, #sheet-party-due-aging, #in-app-pdf-viewer, #in-app-excel-viewer');
                const buriedMain = topOverlayOpen && activeScroller && !topOverlayOpen.contains(activeScroller);
                if (!activeScroller || !activeScroller.isConnected || activeScroller.offsetParent === null || activeScroller.scrollTop <= 650 || buriedMain) {
                    btn.classList.remove('visible');
                }
            }, 150);
        }
    }, true);
})();

window.updateAdvPeriodBadge = () => {
    const badge = document.getElementById('adv-report-period-badge');
    if (!badge) return;
    const tab = window.currentAdvReportTab || 'daybook';
    const fmtD = (d) => (window.Utils && window.Utils.formatDateDisplay && d) ? window.Utils.formatDateDisplay(d) : (d || '');
    const today = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
    if (tab === 'daybook') {
        const d = document.getElementById('report-daybook-date')?.value || today;
        badge.textContent = d === today ? 'Today' : fmtD(d);
    } else if (tab === 'bs') {
        const e = document.getElementById('report-bs-end')?.value || today;
        badge.textContent = e === today ? 'As of Today' : `As of ${fmtD(e)}`;
    } else {
        const s = document.getElementById('report-pnl-start')?.value || '';
        const e = document.getElementById('report-pnl-end')?.value || '';
        badge.textContent = (s === '2000-01-01') ? 'All Time' : (s && e ? `${fmtD(s)} – ${fmtD(e)}` : 'Select Period');
    }
};
window.openAdvReportFilter = () => {
    const tab = window.currentAdvReportTab || 'daybook';
    const dbWrap = document.getElementById('adv-filter-daybook-wrap');
    const rgWrap = document.getElementById('adv-filter-range-wrap');
    const pnlDates = document.getElementById('adv-filter-pnl-dates');
    const bsDates = document.getElementById('adv-filter-bs-dates');
    const titleEl = document.getElementById('adv-filter-title');
    if (titleEl) titleEl.textContent = tab === 'daybook' ? 'Filter Day Book' : (tab === 'pnl' ? 'Filter Profit & Loss' : 'Filter Balance Sheet');
    if (dbWrap) dbWrap.classList.toggle('hidden', tab !== 'daybook');
    if (rgWrap) rgWrap.classList.toggle('hidden', tab === 'daybook');
    if (pnlDates) pnlDates.style.display = tab === 'pnl' ? 'flex' : 'none';
    if (bsDates) {
        bsDates.classList.toggle('hidden', tab !== 'bs');
        bsDates.style.display = tab === 'bs' ? 'flex' : 'none';
    }
    if (window.UI) window.UI.openBottomSheet('sheet-adv-report-filter');
};
window.setAdvQuickDate = (preset) => {
    const tab = window.currentAdvReportTab || 'daybook';
    const d = new Date();
    const y = d.getFullYear(), m = d.getMonth();
    const iso = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const today = (window.Utils && window.Utils.getLocalDate) ? window.Utils.getLocalDate() : iso(d);
    if (tab === 'daybook') {
        const el = document.getElementById('report-daybook-date');
        if (el) el.value = preset === 'yesterday' ? iso(new Date(y, m, d.getDate() - 1)) : today;
    } else {
        let from = today, to = today;
        if (preset === 'month') from = `${y}-${String(m + 1).padStart(2, '0')}-01`;
        else if (preset === 'last_month') {
            const lm = new Date(y, m - 1, 1);
            const le = new Date(y, m, 0);
            from = iso(lm); to = iso(le);
        } else if (preset === 'fy') {
            const fyY = m < 3 ? y - 1 : y;
            from = `${fyY}-04-01`; to = today;
        } else if (preset === 'all') {
            from = '2000-01-01'; to = today;
        }
        const sEl = document.getElementById(tab === 'pnl' ? 'report-pnl-start' : 'report-bs-start');
        const eEl = document.getElementById(tab === 'pnl' ? 'report-pnl-end' : 'report-bs-end');
        if (sEl) sEl.value = from;
        if (eEl) eEl.value = to;
    }
    window.applyAdvReportFilter(true);
};
window.applyAdvReportFilter = (closeSheet = true) => {
    const tab = window.currentAdvReportTab || 'daybook';
    if (tab === 'daybook' && window.UI && window.UI.renderDayBook) window.UI.renderDayBook();
    else if (tab === 'pnl' && window.UI && window.UI.renderPnL) window.UI.renderPnL();
    else if (tab === 'bs' && window.UI && window.UI.renderBalanceSheet) window.UI.renderBalanceSheet();
    window.updateAdvPeriodBadge();
    const q = document.getElementById('adv-report-search')?.value || '';
    if (q) window.filterAdvReportView(q);
    if (closeSheet && window.UI) window.UI.closeBottomSheet('sheet-adv-report-filter');
};
window.filterAdvReportView = (q) => {
    const t = String(q || '').trim().toLowerCase();
    const tab = window.currentAdvReportTab || 'daybook';
    const hostId = tab === 'daybook' ? 'daybook-container' : (tab === 'pnl' ? 'pnl-container' : 'bs-container');
    const host = document.getElementById(hostId);
    if (!host) return;
    const rows = host.querySelectorAll('.m3-card, tr, [onclick*="showBSBreakdown"]');
    rows.forEach(el => {
        if (el.querySelector && el.querySelector('.m3-card, [onclick*="showBSBreakdown"]')) return;
        const txt = (el.textContent || '').toLowerCase();
        const hit = !t || (window.fuzzyMatch ? window.fuzzyMatch(t, txt) : txt.includes(t));
        el.style.display = hit ? '' : 'none';
    });
};
// 2. INTERCEPT HARDWARE BACK BUTTON
const rearmBackGuard = () => {
    setTimeout(() => {
        try {
            if (window.history && window.history.pushState && (!window.history.state || !window.history.state.internalRoute)) {
                window.history.pushState({ internalRoute: true }, '');
            }
        } catch (e) {}
    }, 50);
};
document.addEventListener('pointerdown', () => {
    try { if (!window.history.state || !window.history.state.internalRoute) window.history.pushState({ internalRoute: true }, ''); } catch (e) {}
}, { once: true, passive: true });
if (window.navigation) {
    window.navigation.addEventListener('navigate', (event) => {
        if (event.navigationType === 'traverse') {
            if (!event.canIntercept) return;
            const curIdx = window.navigation.currentEntry ? window.navigation.currentEntry.index : 0;
            const destIdx = event.destination ? event.destination.index : -1;
            if (destIdx >= curIdx) return;
            const lockEl = document.getElementById('app-lock-screen');
            if (lockEl && window.getComputedStyle(lockEl).display !== 'none') {
                event.intercept({ handler() { if (destIdx === 0) rearmBackGuard(); } });
                return;
            }
            if (window.softwareBackLock || window.isHardwareSwiping) {
                event.intercept({ handler() { if (destIdx === 0) rearmBackGuard(); } });
                return;
            }
            const dashBanner = document.getElementById('return-to-dash-banner');
            const isDashBannerActive = dashBanner && dashBanner.style.display !== 'none' && document.getElementById('tab-workspace') && !document.getElementById('tab-workspace').classList.contains('hidden');
            const isAnythingOpen = isDashBannerActive || Array.from(document.querySelectorAll('.sub-modal-overlay[id^="popup-"]')).some(el => el.style.display === 'flex') || document.querySelectorAll('.bottom-sheet.open, .bottom-sheet.active, .activity-screen.open, .activity-screen.active, #activity-account-viewer.open, #custom-numpad.active, #custom-numpad.open, #in-app-pdf-viewer, #in-app-excel-viewer, [id^="ai-analytics-modal-"], #sollo-month-picker-overlay, #sollo-item-date-modal, #sollo-pdf-date-modal, #sheet-party-due-aging, #sheet-pin-setup.pin-modal-open, #split-tender-modal.open, .flatpickr-calendar.open, #enterprise-dialog:not(.hidden), #enterprise-confirm:not(.hidden), #enterprise-swipe:not(.hidden)').length > 0;
            const dashTab = document.getElementById('tab-dashboard');
            const isOnNonHomeTab = dashTab && !dashTab.classList.contains('active-screen');
            if (isAnythingOpen) {
                window.exitAppPrompted = false;
                event.intercept({
                    async handler() {
                        closeTopmostView();
                        if (destIdx === 0) rearmBackGuard();
                    }
                });
            } else if (isOnNonHomeTab) {
                window.exitAppPrompted = false;
                event.intercept({
                    handler() {
                        if (window.UI) window.UI.switchTab('tab-dashboard', 'Home', document.getElementById('nav-dash'));
                        if (destIdx === 0) rearmBackGuard();
                    }
                });
            } else {
                if (!window.exitAppPrompted) {
                    window.exitAppPrompted = true;
                    if (window.Utils) window.Utils.showToast("Press back again to exit");
                    event.intercept({
                        handler() {
                            clearTimeout(window._exitPromptTimer);
                            window._exitPromptTimer = setTimeout(() => {
                                window.exitAppPrompted = false;
                                if (destIdx === 0) rearmBackGuard();
                            }, 2000);
                        }
                    });
                } else if (destIdx > 0) {
                    event.intercept({
                        handler() {
                            window.history.go(-(curIdx + 1));
                        }
                    });
                }
            }
        }
    });
} else {
    // 3. FALLBACK FOR IOS SAFARI (LEGACY POPSTATE)
    window.addEventListener('popstate', (e) => {
        const trapped = closeTopmostView();
        
        if (trapped) {
            window.exitAppPrompted = false;
            window.history.pushState({ internalRoute: true }, '');
        } else {
            const dashTab = document.getElementById('tab-dashboard');
            const isOnNonHomeTab = dashTab && !dashTab.classList.contains('active-screen');
            if (isOnNonHomeTab) {
                window.exitAppPrompted = false;
                if (window.UI) window.UI.switchTab('tab-dashboard', 'Home', document.getElementById('nav-dash'));
                window.history.pushState({ internalRoute: true }, '');
            } else if (!window.exitAppPrompted) {
                window.exitAppPrompted = true;
                if (window.Utils) window.Utils.showToast("Press back again to exit");
                window.history.pushState({ internalRoute: true }, '');
                setTimeout(() => { window.exitAppPrompted = false; }, 2000);
            }
        }
    });
}
if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    window.Capacitor.Plugins.App.addListener('backButton', () => {
        const lockEl = document.getElementById('app-lock-screen');
        if (lockEl && window.getComputedStyle(lockEl).display !== 'none') return;
        if (window.softwareBackLock || window.isHardwareSwiping) return;
        if (closeTopmostView()) {
            window.exitAppPrompted = false;
            return;
        }
        const dashTab = document.getElementById('tab-dashboard');
        const isOnNonHomeTab = dashTab && !dashTab.classList.contains('active-screen');
        if (isOnNonHomeTab) {
            window.exitAppPrompted = false;
            if (window.UI) window.UI.switchTab('tab-dashboard', 'Home', document.getElementById('nav-dash'));
            return;
        }
        if (!window.exitAppPrompted) {
            window.exitAppPrompted = true;
            if (window.Utils) window.Utils.showToast("Press back again to exit");
            clearTimeout(window._exitPromptTimer);
            window._exitPromptTimer = setTimeout(() => { window.exitAppPrompted = false; }, 2000);
        } else {
            window.Capacitor.Plugins.App.exitApp();
        }
    });
}
// ==========================================
// 🚨 ENTERPRISE UX: SMART CURRENCY FORMATTER
// ==========================================
document.addEventListener('focusout', (e) => {
    if (!e.target || e.target.tagName !== 'INPUT') return;
    const id = (e.target.id || '').toLowerCase();
    if (id.includes('pincode') || id.includes('phone') || id.includes('mobile') || id.includes('pin') || id.includes('qty') || id.includes('gst') || id.includes('stock') || e.target.classList.contains('row-qty') || e.target.classList.contains('row-gst')) return;
    const isMoneyField = e.target.classList.contains('currency-input') || e.target.classList.contains('row-rate') || e.target.classList.contains('row-item-buyprice') || id.includes('amount') || id.includes('rate') || id.includes('price') || id.includes('freight');
    if (isMoneyField) {
        const rawValue = String(e.target.value || '').replace(/,/g, '').trim();
        if (!rawValue || isNaN(rawValue)) return;
        const floatValue = parseFloat(rawValue);
        if (e.target.classList.contains('allow-commas')) {
            e.target.type = 'text';
            e.target.value = new Intl.NumberFormat('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(floatValue);
        } else {
            e.target.value = floatValue.toFixed(2);
        }
    }
});
// 🚨 ENTERPRISE UX: NATIVE CURSOR ENGINE
const isNumericField = (el) => {
    if (!el || el.tagName !== 'INPUT') return false;
    const id = String(el.id || '').toLowerCase();
    return el.classList.contains('currency-input') ||
           el.classList.contains('row-qty') ||
           el.classList.contains('row-rate') ||
           el.classList.contains('row-item-buyprice') ||
           el.classList.contains('row-gst') ||
           id.includes('amount') ||
           id.includes('rate') ||
           id.includes('price') ||
           id.includes('discount') ||
           id.includes('freight');
};
document.addEventListener('focusin', (e) => {
    if (isNumericField(e.target)) {
        if (e.target.getAttribute('inputmode') !== 'decimal') {
            e.target.setAttribute('inputmode', 'decimal');
        }
        setTimeout(() => {
            try {
                if (e.target.selectionStart === 0 && e.target.selectionEnd === e.target.value.length) {
                    const dropCursor = e.target.selectionEnd;
                    e.target.setSelectionRange(dropCursor, dropCursor);
                }
            } catch(err) {}
        }, 10);
    }
});

        // ==========================================
        // 🚀 ENTERPRISE UX: PHYSICS-BASED DRAG-TO-DISMISS
        // ==========================================
        let dragStartY = 0;
        let dragCurrentY = 0;
        let dragStartTime = 0;
        let isDraggingSheet = false;
        let activeDragSheet = null;

        let didDragMove = false;
        document.addEventListener('touchstart', (e) => {
            const sheet = e.target.closest('.bottom-sheet.open');
            if (!sheet) return;
            if (sheet.getAttribute('data-no-swipe') === 'true' || sheet.classList.contains('centered-modal')) return;
            if (e.target.closest('button, a, input, select, textarea, .tap-target, .drilldown-close-btn')) return;
            const scrollTarget = e.target.closest('[style*="overflow-y: auto"], [style*="overflow-y:auto"], [style*="overflow: auto"], [style*="overflow:auto"], .activity-content, .list-view, .sheet-content, #list-overdue, ul');
            if (scrollTarget && scrollTarget.scrollTop > 0) return;
            dragStartY = e.touches[0].clientY;
            dragCurrentY = dragStartY;
            dragStartTime = Date.now();
            activeDragSheet = sheet;
            isDraggingSheet = true;
            didDragMove = false;
        }, { passive: true });
        document.addEventListener('touchmove', (e) => {
            if (!isDraggingSheet || !activeDragSheet) return;
            dragCurrentY = e.touches[0].clientY;
            let diffY = dragCurrentY - dragStartY;
            if (!didDragMove) {
                if (Math.abs(diffY) < 8) return;
                didDragMove = true;
                activeDragSheet.style.setProperty('transition', 'none', 'important');
            }
            if (diffY < 0) {
                diffY = diffY * 0.15;
            }
            activeDragSheet.style.setProperty('transform', `translate3d(0, ${diffY}px, 0)`, 'important');
        }, { passive: true });
        document.addEventListener('touchend', (e) => {
            if (!isDraggingSheet || !activeDragSheet) return;
            const draggedSheet = activeDragSheet;
            const diffY = dragCurrentY - dragStartY;
            const timeElapsed = Math.max(1, Date.now() - dragStartTime);
            const sheetId = draggedSheet.id;
            const velocity = diffY / timeElapsed;
            if (didDragMove) {
                if (diffY > 120 || (velocity > 0.6 && diffY > 20)) {
                    draggedSheet.style.removeProperty('transition');
                    draggedSheet.style.removeProperty('transform');
                    if (window.UI && window.UI.closeBottomSheet) {
                        window.UI.closeBottomSheet(sheetId);
                    }
                } else {
                    draggedSheet.style.setProperty('transition', 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)', 'important');
                    draggedSheet.style.setProperty('transform', 'translate3d(0, 0, 0)', 'important');
                    setTimeout(() => {
                        if (draggedSheet && draggedSheet.classList.contains('open')) {
                            draggedSheet.style.removeProperty('transition');
                            draggedSheet.style.removeProperty('transform');
                        }
                    }, 310);
                }
            }
            isDraggingSheet = false;
            didDragMove = false;
            activeDragSheet = null;
            dragStartY = 0;
            dragCurrentY = 0;
            dragStartTime = 0;
        });

// ==========================================
// 🚨 ENTERPRISE UX: NATIVE APP BEHAVIORS
// ==========================================
// 1. SMART KEYBOARD DISMISSAL ON SCROLL
const scrollContainers = document.querySelectorAll('.activity-content, .view');

scrollContainers.forEach(container => {
    let kbTouchY = 0;
    container.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches[0]) kbTouchY = e.touches[0].clientY;
        if (e.target.closest('button, a, label, .tap-target, .form-sticky-footer, input, textarea, select')) {
            return;
        }
        if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
            document.activeElement.blur();
        }
    }, { passive: true });
    container.addEventListener('touchmove', (e) => {
        if (!e.touches || !e.touches[0]) return;
        if (Math.abs(e.touches[0].clientY - kbTouchY) > 12) {
            if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
                document.activeElement.blur();
            }
        }
    }, { passive: true });
});

// ==========================================
// 🚨 ENTERPRISE FIX: BACKGROUND RESUME & INSTANT APP LOCK
// ==========================================
document.addEventListener('visibilitychange', () => {
    const lockScreen = document.getElementById('app-lock-screen');
    const appShell = document.getElementById('app-shell');
    const hasPin = Boolean(localStorage.getItem('sollo_app_pin'));
    if (document.visibilityState === 'hidden') {
        if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
            document.activeElement.blur();
        }
        if (window.UI && window.UI.closeNumpad) window.UI.closeNumpad();
        window.solloAppHiddenTime = Date.now();
        window.solloWasLockedBeforeHide = Boolean(hasPin && lockScreen && window.getComputedStyle(lockScreen).display !== 'none');
    } else if (document.visibilityState === 'visible') {
        if (appShell && appShell.style.visibility === 'hidden') appShell.style.visibility = 'visible';
        const bgLockLimit = 30 * 1000;
        const idleLockLimit = 5 * 60 * 1000;
        const hiddenAt = window.solloAppHiddenTime || Date.now();
        const timeAway = Date.now() - hiddenAt;
        const totalIdle = Date.now() - (window.solloLastActivityAt || hiddenAt);
        const shouldLock = Boolean(hasPin && (window.solloWasLockedBeforeHide || timeAway >= bgLockLimit || totalIdle >= idleLockLimit));
        if (shouldLock && lockScreen) {
            if (window.resetLockPinPad) window.resetLockPinPad();
            lockScreen.style.transition = 'none';
            lockScreen.style.opacity = '1';
            lockScreen.style.display = 'flex';
            void lockScreen.offsetWidth;
            return;
        }
        if (lockScreen && window.getComputedStyle(lockScreen).display !== 'none') {
            lockScreen.style.transition = 'none';
            lockScreen.style.opacity = '0';
            lockScreen.style.display = 'none';
        }
        if (window.resetSolloInactivityTimer) window.resetSolloInactivityTimer();
        if (window.UI) {
            const hasOverlayOpen = document.querySelector('.activity-screen.open, .bottom-sheet.open, #sheet-party-due-aging');
            if (!hasOverlayOpen) {
                window.UI.resetStatusBarColor();
                const isDashboardActive = document.getElementById('tab-dashboard')?.classList.contains('active-screen');
                if (isDashboardActive && window.UI.safeResizeChart) {
                    requestAnimationFrame(() => window.UI.safeResizeChart(false));
                }
            }
        }
    }
});
if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    window.Capacitor.Plugins.App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
            window.solloAppHiddenTime = Date.now();
        }
    });
}

// ==========================================
// 🚀 ENTERPRISE SAAS: ZERO-LAG AUDIO & SENSORY ENGINE
// ==========================================
window._getSolloAudioCtx = () => {
    if (localStorage.getItem('sollo_sounds') === 'false') return null;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!window._solloAudioCtx || window._solloAudioCtx.state === 'closed') {
            window._solloAudioCtx = new AudioCtx();
        }
        if (window._solloAudioCtx.state === 'suspended') {
            window._solloAudioCtx.resume().catch(() => {});
        }
        return window._solloAudioCtx;
    } catch (e) {
        return null;
    }
};
if (!window._solloAudioUnlockBound) {
    window._solloAudioUnlockBound = true;
    document.addEventListener('pointerdown', () => {
        if (localStorage.getItem('sollo_sounds') !== 'false' && window._solloAudioCtx && window._solloAudioCtx.state === 'suspended') {
            window._solloAudioCtx.resume().catch(() => {});
        }
    }, { passive: true });
}
window.playSuccessSound = () => {
    const ctx = window._getSolloAudioCtx();
    if (!ctx) return;
    try {
        const t = ctx.currentTime;
        const notes = [
            { f: 1046.5, start: 0, dur: 0.14, peak: 0.075 },
            { f: 1318.5, start: 0.065, dur: 0.22, peak: 0.085 },
            { f: 1568.0, start: 0.125, dur: 0.26, peak: 0.055 }
        ];
        notes.forEach(n => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(n.f, t + n.start);
            g.gain.setValueAtTime(0.0001, t + n.start);
            g.gain.linearRampToValueAtTime(n.peak, t + n.start + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t + n.start + n.dur);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t + n.start);
            osc.stop(t + n.start + n.dur + 0.01);
        });
    } catch (e) {}
};
window.playTickSound = () => {
    const ctx = window._getSolloAudioCtx();
    if (!ctx) return;
    try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1100, t);
        osc.frequency.exponentialRampToValueAtTime(580, t + 0.018);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.045, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.022);
    } catch (e) {}
};
window.playPopSound = () => {
    const ctx = window._getSolloAudioCtx();
    if (!ctx) return;
    try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480, t);
        osc.frequency.exponentialRampToValueAtTime(760, t + 0.03);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.04, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.035);
    } catch (e) {}
};
window.playDeleteSound = () => {
    const ctx = window._getSolloAudioCtx();
    if (!ctx) return;
    try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(150, t + 0.11);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.065, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.125);
    } catch (e) {}
};
window.playErrorSound = () => {
    const ctx = window._getSolloAudioCtx();
    if (!ctx) return;
    try {
        const t = ctx.currentTime;
        [0, 0.075].forEach((offset, idx) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(idx === 0 ? 220 : 175, t + offset);
            g.gain.setValueAtTime(0.0001, t + offset);
            g.gain.linearRampToValueAtTime(0.06, t + offset + 0.006);
            g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.06);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t + offset);
            osc.stop(t + offset + 0.065);
        });
    } catch (e) {}
};
if (window.UI && typeof window.UI.showSuccess === 'function') {
    const originalShowSuccess = window.UI.showSuccess;
    window.UI.showSuccess = function() {
        window.playSuccessSound();
        if (window.UI.triggerHaptic) window.UI.triggerHaptic('success');
        originalShowSuccess.apply(this, arguments);
    };
}
if (window.UI && typeof window.UI.addSmartItemRow === 'function') {
    const originalAddItem = window.UI.addSmartItemRow;
    window.UI.addSmartItemRow = function() {
        if (!window._solloBatchAddingItems) {
            window.playTickSound();
            if (window.UI.triggerHaptic) window.UI.triggerHaptic('light');
        }
        originalAddItem.apply(this, arguments);
    };
}
if (!window._solloToggleSensoryBound) {
    window._solloToggleSensoryBound = true;
    document.addEventListener('change', (e) => {
        if (e.target && e.target.type === 'checkbox' && e.target.closest('.ios-toggle-wrapper')) {
            if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('medium');
            if (typeof window.playPopSound === 'function') window.playPopSound();
        }
    });
}

// ==========================================
// INVOICE OVERVIEW ENGINE (READ-ONLY) - PREMIUM UX
// ==========================================

// 🚀 1-CLICK WORKFLOW PROGRESSION ENGINE
window.quickUpdateStatus = async function(storeName, docId, newStatus) {
    if (!window.getRecordById || !window.saveRecord || window._quickStatusBusy) return;
    window._quickStatusBusy = true;
    const _qsSafety = setTimeout(() => { window._quickStatusBusy = false; }, 6000);
    try {
    if (window.UI) window.UI.triggerHaptic('medium');
    const doc = await window.getRecordById(storeName, docId);
    if (!doc) return;

    const todayStr = window.Utils && window.Utils.getLocalDate ? window.Utils.getLocalDate() : new Date().toISOString().split('T')[0];
    
    doc.status = newStatus;
    if (newStatus === 'Shipped') {
        doc.shippedDate = todayStr;
    } else if (newStatus === 'Completed') {
        doc.completedDate = todayStr;
        if (!doc.shippedDate) doc.shippedDate = todayStr;
    }

    // Save using the secure transaction engine so stock updates safely!
    if (typeof window.saveInvoiceTransaction === 'function') {
        await window.saveInvoiceTransaction(storeName, doc);
    } else {
        await window.saveRecord(storeName, doc);
    }
    if ((storeName === 'sales' || storeName === 'purchases') && window.app && typeof window.app.recalculateAllStock === 'function') {
        await window.app.recalculateAllStock(true);
    }

    if (newStatus === 'Shipped' && window.app && typeof window.app.autoCompleteInvoices === 'function') {
        const pId = storeName === 'sales' ? doc.customerId : doc.supplierId;
        if (pId) await window.app.autoCompleteInvoices(pId, storeName, todayStr);
    }
    // Wipe cache and trigger background refresh
    if (window.AppCache) window.AppCache[storeName] = null;
    
    // 🚨 CRITICAL FIX: Use 'await' to guarantee the math finishes instead of guessing with a timer!
    if (window.app && typeof window.app.refreshAll === 'function') await window.app.refreshAll(true); 
    
    const updatedDoc = await window.getRecordById(storeName, docId); const finalSt = (updatedDoc && updatedDoc.status) ? updatedDoc.status : newStatus; const toastLabel = (finalSt === 'Shipped' && storeName === 'purchases') ? 'Received' : (finalSt === 'Shipped' ? 'Dispatched' : finalSt); if (window.UI && typeof window.UI.showSuccess === 'function') window.UI.showSuccess(); if (window.Utils) window.Utils.showToast(`✅ Marked as ${toastLabel}`);
    
    if (window.openInvoiceOverview) window.openInvoiceOverview(storeName === 'sales' ? 'sales' : 'purchase', docId);
    } finally {
        clearTimeout(_qsSafety);
        window._quickStatusBusy = false;
    }
};

window.openInvoiceOverview = function(type, id) {
    window.currentOverviewType = type;
    window.currentOverviewId = id;
    try {
        // Map 'purchase' to 'purchases' so the memory engine finds the data
        const storeKey = type === 'purchase' ? 'purchases' : type;
        const dataList = window.UI?.state?.rawData[storeKey];
        if(!dataList) return window.Utils.showToast("Data not found");
        const doc = dataList.find(d => String(d.id) === String(id));
        if(!doc) return window.Utils.showToast("Document not found");

        const isSales = type === 'sales';
        const isNonGST = doc.invoiceType === 'Non-GST';
        const partyId = isSales ? doc.customerId : doc.supplierId;
        const partyName = doc.customerName || doc.supplierName || 'Walk-in Customer';

        // 1. SMART HEADER (Invoice No & Order No)
        let docNumberStr = '';
        const invNo = doc.invoiceNo || '';
        const ordPoNo = doc.orderNo || doc.poNo || '';

        const escH = (v) => String(v || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        if (isNonGST || !invNo) {
            docNumberStr = escH(ordPoNo || ('DOC-' + String(doc.id).slice(-4).toUpperCase()));
        } else if (ordPoNo && invNo !== ordPoNo) {
            docNumberStr = `<div style="display: flex; flex-direction: column; justify-content: center; min-width: 0; line-height: 1.2;"><span style="font-size: 16.5px; font-weight: 700; color: var(--md-on-surface); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escH(invNo)}</span><span style="font-size: 11.5px; font-weight: 600; color: var(--md-text-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Order: ${escH(ordPoNo)}</span></div>`;
        } else {
            docNumberStr = escH(invNo);
        }
        const headerTitleEl = document.getElementById('overview-invoice-no');
        headerTitleEl.innerHTML = docNumberStr;
        headerTitleEl.style.fontSize = '17.5px';

        // 2. STATUS & BALANCES
        let totalPaid = 0;
        let lastPaymentDate = null;
        const uniqueRefs = [...new Set([doc.orderNo, doc.invoiceNo, doc.poNo, doc.id].filter(Boolean).map(String))];
        (window.UI?.state?.rawData?.cashbook || []).forEach(c => {
            if (partyId && c.ledgerId && String(c.ledgerId) !== String(partyId)) return;
            const legacyRef = c.invoiceRef || c.linkedInvoice;
            if (legacyRef) {
                const refs = String(legacyRef).split(',').map(r => r.trim()).filter(Boolean);
                if (refs.some(r => uniqueRefs.includes(r))) {
                    let allocAmt = 0;
                    if (c.allocationMap) {
                        uniqueRefs.forEach(uRef => { if (c.allocationMap[uRef] !== undefined) allocAmt += Math.abs(parseFloat(c.allocationMap[uRef]) || 0); });
                    }
                    if (allocAmt === 0) allocAmt = Math.abs(parseFloat(c.amount) || 0) / (refs.length || 1);
                    const sign = isSales ? (c.type === 'in' ? 1 : -1) : (c.type === 'out' ? 1 : -1);
                    totalPaid += (allocAmt * sign);
                    if (c.date) {
                        if (!lastPaymentDate || new Date(c.date) > new Date(lastPaymentDate)) {
                            lastPaymentDate = c.date;
                        }
                    }
                }
            }
        });
        let returnTotal = 0;
        (dataList || []).forEach(d => {
            const retPartyId = isSales ? d.customerId : d.supplierId;
            if (d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && (!partyId || String(retPartyId) === String(partyId)) && d.orderNo && uniqueRefs.includes(String(d.orderNo))) {
                returnTotal += Math.abs(parseFloat(d.grandTotal) || 0);
            }
        });
        const grandTotal = Math.abs(parseFloat(doc.grandTotal || doc.amount || 0));
        totalPaid += returnTotal;
        const advanceAppliedToThisInvoice = 0;
        const balance = doc.documentType === 'return' ? 0 : Math.max(0, grandTotal - totalPaid);

        let statusText = doc.status || 'Saved';
        let sColor = '#0061a4', sBg = 'rgba(0, 97, 164, 0.1)';
        
        if(statusText === 'Overdue' || statusText === 'Cancelled') { sColor = '#ba1a1a'; sBg = 'rgba(186, 26, 26, 0.1)'; }
        else if(statusText === 'Open') { sColor = '#73777f'; sBg = 'rgba(115, 119, 127, 0.1)'; statusText = isSales ? 'Draft Estimate' : 'Draft PO'; }
        else if(doc.documentType === 'return') { sColor = '#7c3aed'; sBg = 'rgba(124, 58, 237, 0.1)'; statusText = isSales ? 'Credit Note' : 'Debit Note'; }
        else if((grandTotal - totalPaid) < -0.01) { sColor = '#0284c7'; sBg = 'rgba(2, 132, 199, 0.1)'; statusText = 'Advance Paid'; }
        else if(balance > 0.01 && totalPaid > 0.01) { sColor = '#ea580c'; sBg = 'rgba(234, 88, 12, 0.1)'; statusText = 'Partially Paid'; }
        else if(balance > 0.01) { sColor = '#ba1a1a'; sBg = 'rgba(186, 26, 26, 0.1)'; if (statusText === 'Completed' || statusText === 'Paid') statusText = 'Unpaid'; }
        else if(balance <= 0.01) { sColor = '#146c2e'; sBg = 'rgba(20, 108, 46, 0.1)'; statusText = 'Paid'; }

        // 3. LIFECYCLE DATES & SMART BANNER
        const fDate = (d) => d ? window.Utils.formatDateDisplay(d) : '';
        const safeInvDate = fDate(doc.date);
        const safeOrdDate = fDate(doc.orderDate);
        const safeShipDate = fDate(doc.shippedDate);
        const safeCompDate = fDate(doc.completedDate);
        const safePaidDate = fDate(lastPaymentDate); // Format the true payment date
        
        // Exact Banner Logic
        let bannerStatusText = statusText;
        if (statusText === 'Paid' && doc.status === 'Unpaid') {
            bannerStatusText = `PAID • ${isSales ? 'NOT DISPATCHED' : 'NOT RECEIVED'}`;
        } else if (statusText === 'Paid' && safePaidDate) {
            bannerStatusText = `PAID • ${safePaidDate}`;
        } else if (safeCompDate && doc.status === 'Completed' && balance <= 0.01) {
            bannerStatusText = `COMPLETED • ${safeCompDate}`;
        } else if (statusText === 'Partially Paid' && doc.status === 'Unpaid') {
            bannerStatusText = `PARTIALLY PAID • ${isSales ? 'NOT DISPATCHED' : 'NOT RECEIVED'}`;
        } else if ((statusText === 'Shipped' || statusText === 'Unpaid') && safeShipDate) {
            const shipLabel = (!isSales && statusText === 'Shipped') ? 'RECEIVED' : statusText.toUpperCase();
            bannerStatusText = `${shipLabel} • ${safeShipDate}`;
        }

        // Exact Date Grid Logic (Smart De-duplication)
        const dateItems = [];
        
        // 1. Always show Invoice Date
        dateItems.push({ label: isSales ? (isNonGST ? 'Date' : 'Inv Date') : 'Bill Date', val: safeInvDate || '-' });
        
        // 2. Always show Order / PO Date
        dateItems.push({ label: isSales ? 'Ord Date' : 'PO Date', val: safeOrdDate || '-' });
        
        // 3. Show Shipped Date ONLY if the invoice is Completed or Paid. 
        // (If it is only 'Shipped', the dispatch date is already in the main banner!)
        if (safeShipDate && (statusText === 'Paid' || doc.status === 'Completed')) {
            dateItems.push({ label: isSales ? 'Dispatched' : 'Received', val: safeShipDate });
        }
        
        // 4. NEVER show Completed or Paid Date in this grid, because they are always displayed in the top Banner!
        
        let dateGridHTML = '';
        if (dateItems.length > 0) {
            // 🚨 FIX: Added flex-wrap and row-gap so 4 items don't squish on small phones!
            dateGridHTML = `<div style="display: flex; flex-wrap: wrap; width: 100%; justify-content: flex-start; gap: 16px; row-gap: 12px; align-items: center; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--md-outline-variant);">`;
            dateItems.forEach((di, idx) => {
                // Remove the left border if it wraps to a new line (idx > 2 is a safe bet for mobile)
                const borderLeft = (idx > 0 && idx !== 3) ? `border-left: 1px solid var(--md-outline-variant); padding-left: 16px;` : '';
                dateGridHTML += `
                <div style="${borderLeft} min-width: 0;">
                    <small style="color:var(--md-text-muted); font-size:9.5px; text-transform:uppercase; display:block; margin-bottom:2px; font-weight:800; letter-spacing:0.5px;">${di.label}</small>
                    <strong style="font-size:13px; color:var(--md-on-surface); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:block;">${di.val}</strong>
                </div>`;
            });
            dateGridHTML += `</div>`;
        }

        // 4. ITEMS LIST
        let itemsHTML = '';
        if(doc.items && doc.items.length > 0) {
            doc.items.forEach(item => {
                const parsedQty = parseFloat(item.qty);
                const qty = isNaN(parsedQty) ? 0 : Math.abs(parsedQty);
                let rate = Math.abs(parseFloat(item.rate) || parseFloat(item.price) || parseFloat(item.sellPrice) || parseFloat(item.buyPrice) || 0);
                let lineTotal = Math.abs(parseFloat(item.total) || (qty * rate));
                itemsHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--md-surface-variant); padding: 12px 16px;">
                    <div style="flex: 1; padding-right: 12px;">
                        <strong style="display: block; font-size: 14px; color: var(--md-on-surface);">${window.escHtml(item.name || 'Item')}</strong>
                        <small style="color: var(--md-text-muted);">${qty} ${item.uom || 'pcs'} × ₹${window.fmtINR(rate)}</small>
                    </div>
                    <strong style="font-size: 15px; color: var(--md-on-surface); font-variant-numeric: tabular-nums;">₹${window.fmtINR(lineTotal)}</strong>
                </div>`;
            });
        } else {
            itemsHTML = `<div style="padding: 16px; color: var(--md-text-muted);">No items recorded.</div>`;
        }

        // 5. MATH & EXACT BREAKDOWN (Freight, %, GST/IGST)
        let rawSubtotal = Math.abs(parseFloat(doc.subtotal || doc.amount || 0));
        let discountVal = Math.abs(parseFloat(doc.discountAmt || doc.discount || 0));
        if (doc.discountType === '%' && !doc.discountAmt) {
            discountVal = rawSubtotal * (Math.abs(parseFloat(doc.discount) || 0) / 100);
        }
        let freightVal = Math.abs(parseFloat(doc.freightAmount || doc.freight || 0));
        

        const totalGstAmt = Math.abs(parseFloat(doc.gstTotal || doc.totalGst || 0));
        const halfGst = window.fmtINR(totalGstAmt / 2);
        let gstBreakdownHTML = '';

        // 🚨 PULL THE IGST FLAG FROM THE SAVED INVOICE DATA (WITH GSTIN / STATE FALLBACK)
        const ovParty = (window.UI && window.UI.state && window.UI.state.rawData && window.UI.state.rawData.ledgers || []).find(l => String(l.id) === String(partyId)) || {};
        const ovBizGst = String((window.AppState && window.AppState.profileGst) || '').trim().slice(0, 2);
        const ovBizState = String((window.AppState && window.AppState.profileState) || '').trim().toLowerCase();
        const ovPartyGst = String(doc.customerGst || doc.supplierGst || doc.gstin || ovParty.gst || '').trim().toUpperCase().slice(0, 2);
        const ovPartyState = String(doc.placeOfSupply || doc.customerState || doc.supplierState || ovParty.state || '').trim().toLowerCase();
        const ovInterState = (ovBizGst && ovPartyGst && /^\d{2}$/.test(ovBizGst) && /^\d{2}$/.test(ovPartyGst))
            ? (ovBizGst !== ovPartyGst)
            : (ovBizState && ovPartyState ? ovBizState !== ovPartyState : false);
        const isIGST = !!(doc.isIGST || doc.gstType === 'IGST' || Math.abs(parseFloat(doc.igstTotal) || 0) > 0.009 || (ovInterState && totalGstAmt > 0.009));

        if (isNonGST) {
            gstBreakdownHTML = `<div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; color: var(--md-text-muted);"><span>Taxes</span><span style="color: var(--md-on-surface); font-weight: bold;">Non-GST / Exempt</span></div>`;
        } else {
            let taxSplitHTML = isIGST 
                ? `<span>IGST: <strong style="color: var(--md-on-surface);">₹${window.fmtINR(totalGstAmt)}</strong></span>` 
                : `<span>CGST: <strong style="color: var(--md-on-surface);">₹${halfGst}</strong></span><span>SGST: <strong style="color: var(--md-on-surface);">₹${halfGst}</strong></span>`;
            gstBreakdownHTML = `
                <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px; color: var(--md-text-muted);"><span>Total GST</span><span style="color: var(--md-on-surface); font-variant-numeric: tabular-nums;">+ ₹${window.fmtINR(totalGstAmt)}</span></div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 11px; color: var(--md-text-muted); padding: 2px 0;">${taxSplitHTML}</div>`;
        }
        let linksHTML = '';
        const linkedReceipts = (window.UI?.state?.rawData?.cashbook || []).filter(c => {
            if (partyId && c.ledgerId && String(c.ledgerId) !== String(partyId)) return false;
            const refs = String(c.invoiceRef || c.linkedInvoice || '').split(',').map(r => r.trim());
            return refs.some(r => uniqueRefs.includes(r));
        });
        const linkedReturns = doc.documentType === 'return' ? [] : (dataList || []).filter(d => d.documentType === 'return' && d.status !== 'Open' && d.status !== 'Cancelled' && d.orderNo && uniqueRefs.includes(d.orderNo) && (!partyId || String(isSales ? d.customerId : d.supplierId) === String(partyId)));
        if (linkedReceipts.length > 0 || linkedReturns.length > 0 || advanceAppliedToThisInvoice > 0.01) {
            linksHTML += `<div style="padding: 0; margin-bottom: 12px;">
                <div style="font-size: 11px; font-weight: 800; color: var(--md-text-muted); text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px 8px 16px; border-bottom: 1px solid var(--md-outline-variant);">Linked Payments & Returns</div>`;
            if (advanceAppliedToThisInvoice > 0.01) {
                linksHTML += `
                <div style="display:flex; justify-content:space-between; align-items:center; padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); background: transparent;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div class="icon-circle" style="width: 36px; height: 36px; background: rgba(2, 132, 199, 0.1); color: #0284c7; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                            <span class="material-symbols-outlined" style="font-size: 18px;">account_balance_wallet</span>
                        </div>
                        <div>
                            <strong style="font-size: 14px; color: var(--md-on-surface); display: block;">ADV-POOL</strong>
                            <small style="color:var(--md-text-muted);">Auto-Adjusted from Advance Pool</small>
                        </div>
                    </div>
                    <strong style="font-size: 15px; color: #0284c7; font-variant-numeric: tabular-nums;">+₹${window.fmtINR(advanceAppliedToThisInvoice)}</strong>
                </div>`;
            }
            linkedReceipts.forEach(r => {
                const isMoneyIn = r.type === 'in';
                const iconBg = isMoneyIn ? 'rgba(20, 108, 46, 0.08)' : 'rgba(186, 26, 26, 0.08)';
                const iconColor = isMoneyIn ? '#16a34a' : '#ba1a1a';
                const refs = String(r.invoiceRef || r.linkedInvoice || '').split(',').map(x => x.trim()).filter(Boolean);
                let displayAmt = 0;
                if (r.allocationMap) {
                    uniqueRefs.forEach(uRef => {
                        if (r.allocationMap[uRef] !== undefined) displayAmt += parseFloat(r.allocationMap[uRef]);
                    });
                }
                if (displayAmt === 0) {
                    displayAmt = (parseFloat(r.amount) || 0) / (refs.length || 1);
                }
                linksHTML += `
                <div class="tap-target" onclick="app.openReceipt('${r.id}', '${r.type}')" style="display:flex; justify-content:space-between; align-items:center; padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); background: transparent; cursor: pointer;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div class="icon-circle" style="width: 36px; height: 36px; background: ${iconBg}; color: ${iconColor}; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                            <span class="material-symbols-outlined" style="font-size: 18px;">${isMoneyIn ? 'arrow_downward' : 'arrow_upward'}</span>
                        </div>
                        <div>
                            <strong style="font-size: 14px; color: var(--md-on-surface); display: block;">${window.escHtml(r.receiptNo || 'Receipt')}</strong>
                            <small style="color:var(--md-text-muted);">${r.date ? window.Utils.formatDateDisplay(r.date) : ''} • ${window.escHtml(r.mode || '')}</small>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                        <strong style="font-size: 15px; color: ${isMoneyIn ? 'var(--md-success)' : 'var(--md-error)'}; font-variant-numeric: tabular-nums;">${isMoneyIn ? '+' : '-'}₹${window.fmtINR(displayAmt)}</strong>
                        ${!r.isAutoGenerated ? `<span class="material-symbols-outlined tap-target" title="Unlink from this bill" onclick="event.stopPropagation(); window.unlinkReceiptFromDoc('${window.escJsAttr ? window.escJsAttr(r.id) : String(r.id || '')}', '${window.escJsAttr ? window.escJsAttr(doc.id) : String(doc.id || '')}', '${window.escJsAttr ? window.escJsAttr(type) : String(type || '')}');" style="font-size: 18px; color: var(--md-text-muted); padding: 4px; border-radius: 50%; background: var(--md-surface-variant);">link_off</span>` : ''}
                    </div>
                </div>`;
            });
            linkedReturns.forEach(ret => {
                const retAmt = Math.abs(parseFloat(ret.grandTotal) || 0);
                const retLabel = isSales ? 'Credit Note' : 'Debit Note';
                const retNo = ret.invoiceNo || (ret.orderNo ? 'CN-' + ret.orderNo : retLabel);
                linksHTML += `
                <div class="tap-target" onclick="window.openInvoiceOverview('${type}', '${ret.id}')" style="display:flex; justify-content:space-between; align-items:center; padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); background: transparent; cursor: pointer;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div class="icon-circle" style="width: 36px; height: 36px; background: rgba(124, 58, 237, 0.1); color: #7c3aed; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                            <span class="material-symbols-outlined" style="font-size: 18px;">assignment_return</span>
                        </div>
                        <div>
                            <strong style="font-size: 14px; color: var(--md-on-surface); display: block;">${window.Utils && window.Utils.sanitizeHTML ? window.Utils.sanitizeHTML(retNo) : retNo}</strong>
                            <small style="color:var(--md-text-muted);">${ret.date ? window.Utils.formatDateDisplay(ret.date) : ''} • ${retLabel}</small>
                        </div>
                    </div>
                    <strong style="font-size: 15px; color: #7c3aed; font-variant-numeric: tabular-nums;">-₹${window.fmtINR(retAmt)}</strong>
                </div>`;
            });
            linksHTML += `</div>`;
        }
        const linkedExpenses = (window.UI?.state?.rawData?.expenses || []).filter(e => {
            const refs = String(e.linkedInvoice || '').split(',').map(x => x.trim());
            return refs.some(r => uniqueRefs.includes(r));
        });
        if (linkedExpenses.length > 0) {
            linksHTML += `<div style="padding: 0; margin-bottom: 12px;">
                <div style="font-size: 11px; font-weight: 800; color: var(--md-text-muted); text-transform: uppercase; letter-spacing: 0.5px; padding: 12px 16px 8px 16px; border-bottom: 1px solid var(--md-outline-variant);">Linked Expenses</div>`;
            linkedExpenses.forEach(e => {
                linksHTML += `
                <div class="tap-target" onclick="app.openForm('expense', '${e.id}')" style="display:flex; justify-content:space-between; align-items:center; padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); background: transparent; cursor: pointer;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div class="icon-circle" style="width: 36px; height: 36px; background: rgba(186, 26, 26, 0.08); color: var(--md-error); border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                            <span class="material-symbols-outlined" style="font-size: 18px;">account_balance_wallet</span>
                        </div>
                        <div>
                            <strong style="font-size: 14px; color: var(--md-on-surface); display: block;">${window.escHtml(e.expenseNo || 'EXP')} - ${window.escHtml(e.category)}</strong>
                            <small style="color:var(--md-text-muted);">${e.date ? window.Utils.formatDateDisplay(e.date) : ''}</small>
                        </div>
                    </div>
                    <strong style="font-size: 15px; color: var(--md-error); font-variant-numeric: tabular-nums;">-₹${window.fmtINR(e.amount)}</strong>
                </div>`;
            });
            linksHTML += `</div>`;
        }
        let notesHTML = '';
        const safeNotes = doc.internalNotes ? String(doc.internalNotes).replace(/</g, "&lt;").replace(/>/g, "&gt;") : '';
        const safeTerms = doc.terms ? String(doc.terms).replace(/</g, "&lt;").replace(/>/g, "&gt;") : '';
        if (safeNotes || safeTerms) {
            notesHTML = `<div style="background: var(--md-surface); border-bottom: 1px solid var(--md-outline-variant); border-top: 1px solid var(--md-outline-variant); margin-bottom: 12px; padding: 16px;">`;
            if (safeNotes) {
                notesHTML += `
                <div style="margin-bottom: ${safeTerms ? '16px' : '0'};">
                    <span style="font-size: 11px; font-weight: 800; color: var(--md-primary); text-transform: uppercase; letter-spacing: 0.5px; display: flex; align-items: center; gap: 4px;"><span class="material-symbols-outlined" style="font-size: 14px;">notes</span> Remarks & Notes</span>
                    <p style="margin: 6px 0 0 0; font-size: 13px; color: var(--md-on-surface); line-height: 1.4; white-space: pre-wrap;">${safeNotes}</p>
                </div>`;
            }
            if (safeTerms) {
                notesHTML += `
                <div>
                    <span style="font-size: 11px; font-weight: 800; color: var(--md-primary); text-transform: uppercase; letter-spacing: 0.5px; display: flex; align-items: center; gap: 4px;"><span class="material-symbols-outlined" style="font-size: 14px;">gavel</span> Terms & Conditions</span>
                    <p style="margin: 6px 0 0 0; font-size: 12px; color: var(--md-text-muted); line-height: 1.4; white-space: pre-wrap;">${safeTerms}</p>
                </div>`;
            }
            notesHTML += `</div>`;
        }
        const percentPaid = grandTotal > 0 ? Math.min(100, (totalPaid / grandTotal) * 100) : (balance <= 0.01 && statusText === 'Paid' ? 100 : 0);
        let stampText = 'UNPAID';
        let stampColor = '#0061a4';
        if (doc.status === 'Cancelled') { stampText = 'CANCELLED'; stampColor = '#dc2626'; }
        else if (doc.documentType === 'return') { stampText = isSales ? 'CREDIT NOTE' : 'DEBIT NOTE'; stampColor = '#7c3aed'; }
        else if (statusText === 'Paid') { stampText = 'PAID'; stampColor = '#16a34a'; }
        else if (statusText === 'Partially Paid') { stampText = 'PARTIAL'; stampColor = '#ea580c'; }
        else if (statusText === 'Overdue') { stampText = 'OVERDUE'; stampColor = '#dc2626'; }
        else if (doc.status === 'Open') { stampText = 'DRAFT'; stampColor = '#64748b'; }
        const docTypeBadge = doc.documentType === 'return'
            ? (isSales ? 'Credit Note' : 'Debit Note')
            : (doc.status === 'Open' ? (isSales ? 'Draft Estimate' : 'Draft PO') : (isSales ? (isNonGST ? 'Bill of Supply' : 'Tax Invoice') : (isNonGST ? 'Purchase Bill (Non-GST)' : 'Purchase Bill')));
        const step1Done = true;
        const step2Done = Boolean(safeShipDate || doc.status === 'Shipped' || doc.status === 'Completed');
        const step3Done = Boolean(statusText === 'Paid' || statusText === 'Advance Paid');
        const step1Sub = safeOrdDate || safeInvDate || 'Saved';
        const step2Sub = safeShipDate || (step2Done ? (isSales ? 'Dispatched' : 'Received') : 'Pending');
        const step3Sub = safePaidDate || safeCompDate || (step3Done ? 'Settled' : (balance > 0.01 ? 'Due' : 'Pending'));
        let quickActionHTML = '';
        if (doc.status === 'Open') {
            quickActionHTML = `
            <div style="padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); background: transparent; display: flex; gap: 8px;">
                <button class="btn-primary tap-target" style="flex: 1; padding: 11px 14px; border-radius: 10px; font-weight: 800; font-size: 13px; background: var(--md-primary); color: #fff; border: none; display: flex; align-items: center; justify-content: center; gap: 8px;" onclick="if(window.quickUpdateStatus) window.quickUpdateStatus('${storeKey}', '${doc.id}', 'Unpaid')">
                    <span class="material-symbols-outlined" style="font-size: 19px;">task_alt</span> Finalize Document
                </button>
            </div>`;
        } else if (doc.documentType !== 'return' && doc.status === 'Unpaid' && !safeShipDate && doc.status !== 'Completed' && doc.status !== 'Cancelled') {
            quickActionHTML = `
            <div style="padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); background: transparent; display: flex; gap: 8px;">
                <button class="btn-primary tap-target" style="flex: 1; padding: 11px 14px; border-radius: 10px; font-weight: 800; font-size: 13px; background: #f57f17; color: #fff; border: none; display: flex; align-items: center; justify-content: center; gap: 8px;" onclick="if(window.quickUpdateStatus) window.quickUpdateStatus('${storeKey}', '${doc.id}', 'Shipped')">
                    <span class="material-symbols-outlined" style="font-size: 19px;">local_shipping</span> ${isSales ? 'Mark as Dispatched' : 'Mark as Received'}
                </button>
            </div>`;
        } else if (doc.documentType !== 'return' && balance <= 0.01 && ((doc.status === 'Unpaid' && safeShipDate) || doc.status === 'Shipped') && !safeCompDate && doc.status !== 'Completed' && doc.status !== 'Cancelled') {
            quickActionHTML = `
            <div style="padding: 12px 16px; border-bottom: 1px solid var(--md-outline-variant); background: transparent; display: flex; gap: 8px;">
                <button class="btn-primary tap-target" style="flex: 1; padding: 11px 14px; border-radius: 10px; font-weight: 800; font-size: 13px; background: #16a34a; color: #fff; border: none; display: flex; align-items: center; justify-content: center; gap: 8px;" onclick="if(window.quickUpdateStatus) window.quickUpdateStatus('${storeKey}', '${doc.id}', 'Completed')">
                    <span class="material-symbols-outlined" style="font-size: 19px;">done_all</span> Mark as Completed
                </button>
            </div>`;
        }
        const contentEl = document.getElementById('overview-main-content');
        contentEl.style.background = 'var(--md-background)';
        contentEl.innerHTML = `
            <style>
                #overview-main-content .receipt-aux-wrap > div {
                    border-radius: 0 !important;
                    border: none !important;
                    border-top: 1px solid var(--md-outline-variant) !important;
                    border-bottom: 1px solid var(--md-outline-variant) !important;
                    background: var(--md-surface) !important;
                    overflow: hidden !important;
                    margin-bottom: 12px !important;
                    box-shadow: none !important;
                }
                body.dark-mode #overview-main-content .receipt-aux-wrap > div,
                body.dark-mode #overview-main-content > .overview-edge-sheet {
                    background: #121212 !important;
                    border-color: rgba(255, 255, 255, 0.08) !important;
                }
                #overview-main-content .receipt-aux-wrap .tap-target:last-child {
                    border-bottom: none !important;
                }
            </style>
            <div class="overview-edge-sheet" style="margin: 0 0 12px 0; background: var(--md-surface); border-radius: 0; border-top: none; border-left: none; border-right: none; border-bottom: 1px solid var(--md-outline-variant); box-shadow: none; overflow: hidden; position: relative;">
                <div style="background: transparent; color: ${sColor}; padding: 10px 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--md-outline-variant);">
                    <div style="display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px;">
                        <span style="width: 7px; height: 7px; border-radius: 50%; background: ${sColor}; display: inline-block;"></span>
                        ${bannerStatusText}
                    </div>
                    <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; color: ${sColor};">${docTypeBadge}</span>
                </div>
                <div style="padding: 18px 16px 16px 16px; position: relative; overflow: hidden; border-bottom: 1px solid var(--md-outline-variant);">
                    <div style="position: absolute; top: 16px; right: 14px; transform: rotate(-12deg); border: 2px solid ${stampColor}; color: ${stampColor}; padding: 3px 10px; border-radius: 4px; font-size: 12px; font-weight: 900; letter-spacing: 1.5px; text-transform: uppercase; opacity: 0.16; pointer-events: none; user-select: none;">
                        ${stampText}
                    </div>
                    <div style="text-align: left;">
                        <small style="color: var(--md-text-muted); font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; display: block; margin-bottom: 2px;">Total Invoice Value</small>
                        <h2 style="font-size: 30px; font-weight: 900; margin: 0 0 6px 0; color: var(--md-primary); letter-spacing: -0.6px; font-variant-numeric: tabular-nums;">₹${grandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</h2>
                        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                            <span style="font-size: 12px; color: var(--md-text-muted);">Balance Due: <strong style="color: ${balance > 0.01 ? 'var(--md-error)' : 'var(--md-success)'}; font-variant-numeric: tabular-nums;">₹${balance.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</strong></span>
                            ${grandTotal > 0 ? `<span style="font-size: 10px; font-weight: 800; color: var(--md-success);">${percentPaid.toFixed(0)}% PAID</span>` : ''}
                        </div>
                        ${grandTotal > 0 ? `
                        <div style="width: 100%; margin: 10px 0 0 0; background: var(--md-outline-variant); border-radius: 999px; height: 5px; overflow: hidden;">
                            <div style="width: ${percentPaid}%; height: 100%; background: var(--md-success); border-radius: 999px; transition: width 0.5s ease;"></div>
                        </div>
                        ` : ''}
                    </div>
                    <div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--md-outline-variant); text-align: left;">
                        <small style="color: var(--md-text-muted); font-size: 10px; text-transform: uppercase; display: block; margin-bottom: 4px; font-weight: 800; letter-spacing: 0.6px;">${isSales ? 'Billed To Party' : 'Supplier Party'}</small>
                        <div class="tap-target" style="display: inline-flex; align-items: center; gap: 6px; padding: 2px 0; background: transparent; cursor: pointer; border: none; max-width: 100%;" data-sollo-action="open-party-ledger" data-id="${window.escAttr ? window.escAttr(partyId) : partyId}" data-type="${isSales ? 'Customer' : 'Supplier'}" data-name="${window.escAttr ? window.escAttr(partyName) : ''}">
                            <strong style="color: var(--md-primary); font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${window.escHtml(partyName)}</strong>
                            <span class="material-symbols-outlined" style="font-size: 16px; color: var(--md-primary);">open_in_new</span>
                        </div>
                        ${dateGridHTML}
                    </div>
                </div>
                <div style="padding: 12px 16px; background: transparent; border-bottom: 1px solid var(--md-outline-variant);">
                    <div style="display: flex; align-items: center; justify-content: space-between; position: relative;">
                        <div style="display: flex; flex-direction: column; align-items: flex-start; z-index: 2; flex: 1;">
                            <div style="display: flex; align-items: center; gap: 5px;">
                                <span class="material-symbols-outlined" style="font-size: 16px; color: #16a34a; font-variation-settings: 'FILL' 1;">check_circle</span>
                                <span style="font-size: 11px; font-weight: 800; color: var(--md-on-surface);">Created</span>
                            </div>
                            <small style="font-size: 10px; color: var(--md-text-muted); margin-top: 2px;">${step1Sub}</small>
                        </div>
                        <div style="flex: 0.6; height: 2px; background: ${step2Done ? '#16a34a' : 'var(--md-outline-variant)'}; margin: -12px 4px 0 4px; border-radius: 2px;"></div>
                        <div style="display: flex; flex-direction: column; align-items: center; z-index: 2; flex: 1;">
                            <div style="display: flex; align-items: center; gap: 5px;">
                                <span class="material-symbols-outlined" style="font-size: 16px; color: ${step2Done ? '#16a34a' : 'var(--md-text-muted)'}; font-variation-settings: 'FILL' ${step2Done ? 1 : 0};">${step2Done ? 'local_shipping' : 'schedule'}</span>
                                <span style="font-size: 11px; font-weight: 800; color: ${step2Done ? 'var(--md-on-surface)' : 'var(--md-text-muted)'};">${isSales ? 'Dispatched' : 'Received'}</span>
                            </div>
                            <small style="font-size: 10px; color: var(--md-text-muted); margin-top: 2px;">${step2Sub}</small>
                        </div>
                        <div style="flex: 0.6; height: 2px; background: ${step3Done ? '#16a34a' : 'var(--md-outline-variant)'}; margin: -12px 4px 0 4px; border-radius: 2px;"></div>
                        <div style="display: flex; flex-direction: column; align-items: flex-end; z-index: 2; flex: 1;">
                            <div style="display: flex; align-items: center; gap: 5px;">
                                <span class="material-symbols-outlined" style="font-size: 16px; color: ${step3Done ? '#16a34a' : 'var(--md-text-muted)'}; font-variation-settings: 'FILL' ${step3Done ? 1 : 0};">${step3Done ? 'verified' : 'pending'}</span>
                                <span style="font-size: 11px; font-weight: 800; color: ${step3Done ? 'var(--md-on-surface)' : 'var(--md-text-muted)'};">Settled</span>
                            </div>
                            <small style="font-size: 10px; color: var(--md-text-muted); margin-top: 2px;">${step3Sub}</small>
                        </div>
                    </div>
                </div>
                ${quickActionHTML}
                <div>
                    <div style="padding: 10px 16px; border-bottom: 1px solid var(--md-outline-variant); display: flex; justify-content: space-between; align-items: center; background: transparent;">
                        <span style="font-size: 11px; font-weight: 800; color: var(--md-primary); text-transform: uppercase; letter-spacing: 0.6px;">Items (${doc.items ? doc.items.length : 0})</span>
                        <span style="font-size: 10px; font-weight: 700; color: var(--md-text-muted); text-transform: uppercase; letter-spacing: 0.5px;">Line Total</span>
                    </div>
                    ${itemsHTML}
                </div>
                <div style="padding: 14px 16px 18px 16px; background: transparent;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span style="font-size: 13px; color: var(--md-text-muted);">Subtotal</span>
                        <strong style="font-size: 14px; color: var(--md-on-surface); font-variant-numeric: tabular-nums;">₹${window.fmtINR(rawSubtotal)}</strong>
                    </div>
                    ${discountVal > 0 ? `
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span style="font-size: 13px; color: var(--md-text-muted);">Discount</span>
                        <strong style="font-size: 14px; color: var(--md-success); font-variant-numeric: tabular-nums;">- ₹${window.fmtINR(discountVal)}</strong>
                    </div>` : ''}
                    ${freightVal > 0 ? `
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span style="font-size: 13px; color: var(--md-text-muted);">Freight</span>
                        <strong style="font-size: 14px; color: var(--md-on-surface); font-variant-numeric: tabular-nums;">+ ₹${window.fmtINR(freightVal)}</strong>
                    </div>` : ''}
                    ${gstBreakdownHTML}
                    ${Math.abs(parseFloat(doc.roundOff) || 0) >= 0.01 ? `
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span style="font-size: 13px; color: var(--md-text-muted);">Round Off</span>
                        <strong style="font-size: 14px; color: var(--md-on-surface); font-variant-numeric: tabular-nums;">${(parseFloat(doc.roundOff) || 0) > 0 ? '+' : '-'} ₹${window.fmtINR(Math.abs(parseFloat(doc.roundOff) || 0))}</strong>
                    </div>` : ''}
                    <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--md-outline-variant);">
                        <div>
                            <span style="font-size: 13px; font-weight: 800; color: var(--md-primary); text-transform: uppercase; letter-spacing: 0.6px; display: block;">Grand Total</span>
                            <small style="font-size: 10px; color: var(--md-text-muted);">${isNonGST ? 'Exempt / Non-GST' : 'Inclusive of Taxes'}</small>
                        </div>
                        <span style="font-size: 23px; font-weight: 900; color: var(--md-primary); line-height: 1; font-variant-numeric: tabular-nums;">₹${grandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                    </div>
                </div>
            </div>
            <div class="receipt-aux-wrap" style="margin: 0 0 16px 0;">
                ${notesHTML}
                ${linksHTML}
            </div>
        `;

        // Memory lock set EARLY to guarantee PDF viewer works immediately
        if (window.app && window.app.state) {
            window.app.state.currentEditId = doc.id;
            window.app.state.currentDocType = doc.documentType || 'invoice';
        }

        // 8. Top Actions (Removed UI.closeActivity so tapping "Close" in the edit form returns you here!)
        document.getElementById('overview-top-actions').innerHTML = `
            <span class="material-symbols-outlined tap-target" style="color: var(--md-on-surface);" onclick="if(window.app) { window.app.state.currentEditId = '${doc.id}'; window.app.generatePDF('${type}'); }">visibility</span>
            <span class="material-symbols-outlined tap-target" style="color: var(--md-on-surface);" onclick="if(window.UI){window.UI.state.lastClickedCard=this;} if(window.app) window.app.openForm('${type}', '${doc.id}', '${doc.documentType || ''}')">edit</span>
        `;

        // 9. Bottom Actions (Streamlined: WhatsApp, Record Payment, More Options)
        let payType = isSales ? 'in' : 'out';
        let payText = isSales ? 'Record Payment In' : 'Record Payment Out';
        
        // 🚨 CRITICAL FIX: If it is a Return (Credit/Debit Note), the payment direction is REVERSED!
        if (doc.documentType === 'return') {
            payType = isSales ? 'out' : 'in';
            payText = isSales ? 'Issue Refund (Out)' : 'Receive Refund (In)';
        }
        
        const escJs = (v) => window.escJsAttr ? window.escJsAttr(v) : String(v || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        const safePartyName = escJs(partyName);
        const safePartyId = escJs(partyId);
        const safeDocId = escJs(doc.id);
        const safeDocType = escJs(type);
        
        // 🚨 BUG FIX: Removed 'UI.closeActivity' from the payAction! 
        // Now the Payment form opens ON TOP of the preview. When you close the payment form, the preview is still there!
        const payAction = `(async () => { if(!window.app) return; await window.app.openNewPayment('${payType}'); if(window.UI) await UI.selectLedger('${safePartyId}', '${safePartyName}', 'pay-${payType}'); const sel = document.getElementById('pay-${payType}-invoice-ref'); if(sel) { const opt = Array.from(sel.options).find(o => o.value === '${safeDocId}'); if(opt) { opt.selected = true; opt.setAttribute('selected', 'selected'); const b = parseFloat(opt.getAttribute('data-bal')) || ${balance.toFixed(2)}; opt.setAttribute('data-allocated', b.toFixed(2)); const amt = document.getElementById('pay-${payType}-amount'); if(amt) amt.value = b.toFixed(2); if(window.updateSettleTotalUI) window.updateSettleTotalUI('${payType}'); } } })();`;

        // 🚨 UX UPGRADE: Professional Dock Styling (Even heights, rounded edges, removed ugly borders!)
        document.getElementById('overview-bottom-bar').innerHTML = `
            <!-- 1. WhatsApp (Quick Send) -->
            <div class="tap-target" style="width: 52px; height: 52px; border-radius: 14px; background: rgba(37, 211, 102, 0.12); color: #25D366; display: flex; justify-content: center; align-items: center; cursor: pointer; flex-shrink: 0;" onclick="if(window.Utils) window.Utils.shareDocumentWhatsApp('${safeDocType}', '${safeDocId}');">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16"><path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c-.003 1.396.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c.003-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.626-2.957 6.584-6.592 6.584z"/><path d="M11.606 10.605c-.204-.582-1.083-1.235-1.229-1.235-.145 0-.348-.09-.504.145-.157.235-.582.726-.708.871-.126.145-.252.181-.456.091-.204-.09-.769-.283-1.464-.897-.542-.48-1.033-1.15-1.161-1.396-.126-.246.046-.33.155-.429.098-.088.204-.236.31-.354.105-.118.156-.199.251-.336.096-.135.048-.255 0-.344-.047-.09-.456-1.102-.624-1.51-.164-.396-.328-.344-.456-.344-.127 0-.274-.004-.421-.004-.147 0-.387.054-.591.29-.204.236-.779.761-.779 1.854 0 1.094.799 2.15 1.954 3.69 1.405 2.016 3.42 2.825 5.568 3.518.528.17 1.05.295 1.488.375.52.096 1.007.069 1.391-.019.43-.097 1.229-.502 1.401-.987.172-.485.172-.897.121-.987-.05-.09-.176-.145-.38-.235z"/></svg>
            </div>
            
            <!-- 2. Record Payment (Primary Action — hidden when Paid, Draft, Return, or Cancelled) -->
            ${(balance > 0.01 && doc.status !== 'Open' && doc.status !== 'Cancelled' && doc.documentType !== 'return') ? `
            <div class="tap-target" style="flex: 1; height: 52px; border-radius: 14px; background: ${payType === 'in' ? 'var(--md-primary)' : 'var(--md-error)'}; color: #ffffff; display: flex; justify-content: center; align-items: center; gap: 8px; font-weight: 800; font-size: 15px; cursor: pointer; box-shadow: 0 4px 14px ${payType === 'in' ? 'rgba(0,97,164,0.3)' : 'rgba(186,26,26,0.3)'};" onclick="${payAction}">
                <span class="material-symbols-outlined" style="font-size: 22px;">${payType === 'in' ? 'payments' : 'outbox'}</span>
                ${payText}
            </div>` : `
            <div style="flex: 1; height: 52px; border-radius: 14px; background: ${sBg}; color: ${sColor}; display: flex; justify-content: center; align-items: center; gap: 8px; font-weight: 800; font-size: 14px;">
                <span class="material-symbols-outlined" style="font-size: 20px;">${doc.status === 'Cancelled' ? 'cancel' : (doc.status === 'Open' ? 'draft' : 'check_circle')}</span>
                ${statusText}
            </div>`}

            <!-- 3. More Actions -->
            <div class="tap-target" style="width: 52px; height: 52px; border-radius: 14px; background: var(--md-surface-variant); color: var(--md-on-surface); display: flex; justify-content: center; align-items: center; cursor: pointer; flex-shrink: 0;" onclick="if(window.UI) window.UI.openBottomSheet('sheet-invoice-more-options')">
                <span class="material-symbols-outlined" style="font-size: 24px;">more_vert</span>
            </div>
        `;
        const optOverdueRow = document.getElementById('doc-opt-overdue-dismiss');
        if (optOverdueRow) {
            const canToggleOverdue = type === 'sales' && doc.status !== 'Cancelled' && doc.status !== 'Completed' && doc.documentType !== 'return';
            optOverdueRow.style.display = canToggleOverdue ? 'flex' : 'none';
            if (canToggleOverdue) {
                const isDismissed = doc.overdueDismissed === true;
                const iconEl = optOverdueRow.querySelector('.material-symbols-outlined');
                const titleEl = optOverdueRow.querySelector('.sub-radio-text');
                const subEl = optOverdueRow.querySelector('.doc-opt-overdue-sub');
                if (iconEl) iconEl.textContent = isDismissed ? 'notifications_active' : 'notifications_off';
                if (titleEl) titleEl.textContent = isDismissed ? 'Restore Overdue Alert' : 'Dismiss Overdue Alert';
                if (subEl) subEl.textContent = isDismissed ? 'Show this bill in overdue alerts again' : 'Hide this bill from overdue alerts';
            }
        }
        UI.openActivity('activity-invoice-overview');
        
    } catch (error) {
        console.error("Overview Screen Error:", error);
        if(window.app) window.app.openForm(type, id);
    }
};
window.unlinkReceiptFromDoc = async (receiptId, docId, type) => {
    try {
        const ok = window.Utils && window.Utils.confirmModal ? await window.Utils.confirmModal("Unlink this payment from this bill? The Cashbook receipt will stay saved in the party's Advance Pool.", "Unlink Payment", true) : confirm("Unlink this payment from this bill?");
        if (!ok) return;
        const rec = await window.getRecordById('receipts', receiptId);
        const storeName = type === 'sales' ? 'sales' : 'purchases';
        const doc = await window.getRecordById(storeName, docId);
        if (!rec || !doc) return;
        const docRefs = [...new Set([doc.id, doc.invoiceNo, doc.poNo, doc.orderNo].filter(Boolean).map(String))];
        const oldRefs = String(rec.invoiceRef || rec.linkedInvoice || '').split(',').map(x => x.trim()).filter(Boolean);
        const newRefs = oldRefs.filter(r => !docRefs.includes(String(r)));
        rec.invoiceRef = newRefs.join(', ');
        if (rec.linkedInvoice) rec.linkedInvoice = rec.invoiceRef;
        if (rec.allocationMap) {
            docRefs.forEach(dr => { delete rec.allocationMap[dr]; });
            if (newRefs.length === 0) rec.allocationMap = null;
        }
        await window.saveRecord('receipts', rec);
        const partyId = type === 'sales' ? doc.customerId : doc.supplierId;
        if (window.app && window.app.autoCompleteInvoices && partyId) {
            await window.app.autoCompleteInvoices(partyId, storeName);
        }
        if (window.app && typeof window.app.refreshAll === 'function') await window.app.refreshAll(true);
        if (window.Utils) window.Utils.showToast('Payment unlinked and moved back to Advance Pool.');
        window.openInvoiceOverview(type, docId);
    } catch (err) {
        console.error(err);
    }
};

// ==========================================
// 🚀 ENTERPRISE UX: TACTILE DRAG & DROP ENGINE
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    let draggedEl = null;
    let placeholder = null;
    let startY = 0;
    let initialY = 0;
    let container = null;
    let isDragging = false;
    let scrollTimer = null;
    let dragStartIndex = -1;

    const onDragStart = (e) => {
        // Find if the user touched an invoice item
        const target = e.target.closest('.item-entry-card');
        if (!target) return;

        // 🚨 PRECISION SHIELD: Only trigger drag if they touch the left edge (the drag handle)!
        // This ensures they can still tap inputs and buttons normally on the right side.
        if (e.target.closest('input, select, textarea, button, .tap-target')) return;
        const handleStyle = window.getComputedStyle(target, '::before');
        if (!handleStyle || handleStyle.display === 'none' || handleStyle.content === 'none') return;
        const rect = target.getBoundingClientRect();
        const clientX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
        if (clientX - rect.left > 40) return;

        e.preventDefault(); // Stop normal background scrolling
        isDragging = true;
        draggedEl = target;
        container = draggedEl.parentElement;
        dragStartIndex = container ? Array.from(container.children).indexOf(draggedEl) : -1;

        startY = e.type.includes('mouse') ? e.clientY : e.touches[0].clientY;
        initialY = rect.top;

        // Create a ghost placeholder to keep the form's height stable
        placeholder = document.createElement('div');
        placeholder.className = 'item-entry-card drag-placeholder';
        placeholder.style.height = `${rect.height}px`;
        placeholder.style.marginBottom = window.getComputedStyle(draggedEl).marginBottom;
        container.insertBefore(placeholder, draggedEl);

        // Make the dragged element levitate
        draggedEl.style.position = 'fixed';
        draggedEl.style.width = `${rect.width}px`;
        draggedEl.style.top = `${rect.top}px`;
        draggedEl.style.left = `${rect.left}px`;
        draggedEl.classList.add('is-dragging');

        // Heavy thud when picking up the card
        if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('heavy');
    };

    const onDragMove = (e) => {
        if (!isDragging || !draggedEl) return;
        e.preventDefault();

        const currentY = e.type.includes('mouse') ? e.clientY : e.touches[0].clientY;
        const deltaY = currentY - startY;
        draggedEl.style.top = `${initialY + deltaY}px`;

        // Detect which card we are hovering over
        const cards = [...container.querySelectorAll('.item-entry-card:not(.is-dragging):not(.drag-placeholder)')];
        const hoveringCard = cards.find(card => {
            const cardRect = card.getBoundingClientRect();
            return currentY > cardRect.top && currentY < cardRect.bottom;
        });

        if (hoveringCard) {
            const box = hoveringCard.getBoundingClientRect();
            const midPoint = box.top + box.height / 2;
            
            // Animate the other items sliding out of the way
            if (currentY < midPoint) {
                container.insertBefore(placeholder, hoveringCard);
            } else {
                container.insertBefore(placeholder, hoveringCard.nextSibling);
            }
            // Light click as items shuffle around
            if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('light');
        }

        // Auto-scroll the page if dragging near the top/bottom edges
        const scrollContainer = container.closest('.activity-content');
        if (scrollContainer) {
            const scrollRect = scrollContainer.getBoundingClientRect();
            clearInterval(scrollTimer);
            if (currentY < scrollRect.top + 60) {
                scrollTimer = setInterval(() => scrollContainer.scrollTop -= 15, 20);
            } else if (currentY > scrollRect.bottom - 60) {
                scrollTimer = setInterval(() => scrollContainer.scrollTop += 15, 20);
            }
        }
    };

    const onDragEnd = (e) => {
        if (!isDragging || !draggedEl) return;
        clearInterval(scrollTimer);
        isDragging = false;

        // Snap the card into its new position
        container.insertBefore(draggedEl, placeholder);
        
        // Clean up physics variables
        placeholder.remove();
        const newIndex = container ? Array.from(container.children).indexOf(draggedEl) : -1;
        if (container && dragStartIndex > -1 && newIndex > -1 && dragStartIndex !== newIndex) {
            const obsKey = container.id === 'sales-items-body' ? 'salesObservableItems' : (container.id === 'purchase-items-body' ? 'purchaseObservableItems' : null);
            const obsArr = obsKey ? window[obsKey] : null;
            if (obsArr && typeof obsArr.moveSilent === 'function') {
                obsArr.moveSilent(dragStartIndex, newIndex);
            }
        }
        draggedEl.style.position = '';
        draggedEl.style.width = '';
        draggedEl.style.top = '';
        draggedEl.style.left = '';
        draggedEl.classList.remove('is-dragging');
        
        draggedEl = null;
        placeholder = null;
        dragStartIndex = -1;

        // Satisfying snap when releasing the card
        if (window.UI && window.UI.triggerHaptic) window.UI.triggerHaptic('medium');
    };

    // Bind all events securely to the document
    document.addEventListener('mousedown', onDragStart, { passive: false });
    document.addEventListener('touchstart', onDragStart, { passive: false });
    
    document.addEventListener('mousemove', onDragMove, { passive: false });
    document.addEventListener('touchmove', onDragMove, { passive: false });
    
    document.addEventListener('mouseup', onDragEnd);
    document.addEventListener('touchend', onDragEnd);
    document.addEventListener('touchcancel', onDragEnd);
});
// ==========================================
// 🌟 PREMIUM UX: DYNAMIC GLASSMORPHISM HEADERS
// ==========================================
let _hdrScrollTick = false;
let _hdrScrollEl = null;
document.addEventListener('scroll', (e) => {
    const target = e.target;
    if (!target || !target.classList) return;
    if (!target.classList.contains('main-content') && !target.classList.contains('activity-content') && !target.classList.contains('sheet-content')) return;
    _hdrScrollEl = target;
    if (_hdrScrollTick) return;
    _hdrScrollTick = true;
    requestAnimationFrame(() => {
        _hdrScrollTick = false;
        const el = _hdrScrollEl;
        if (!el || !el.parentElement) return;
        const header = el.parentElement.querySelector('.activity-header, .main-header, .sheet-header, header');
        if (header) header.classList.toggle('header-scrolled', el.scrollTop > 10);
    });
}, { capture: true, passive: true });

// ==========================================
// 🚀 FINTECH UX: SMART KEYBOARD ENGINE (O(1) DELEGATED)
// ==========================================
document.addEventListener('focusin', (e) => {
    const input = e.target;
    if (!input || input.tagName !== 'INPUT' || input.dataset.smartKeyboard === 'true') return;
    const id = (input.id || '').toLowerCase();
    const placeholder = (input.placeholder || '').toLowerCase();
    if ((id.includes('gst') || placeholder.includes('gstin')) && !input.classList.contains('row-gst') && input.type !== 'month') {
        input.setAttribute('autocapitalize', 'characters');
    } else if ((id.includes('phone') || id.includes('mobile') || id.includes('pin') || placeholder.includes('phone')) && input.type !== 'password') {
        input.setAttribute('type', 'tel');
    } else if (!id.includes('search') && (id.includes('name') || placeholder.includes('name') || id.includes('customer') || id.includes('supplier') || id.includes('city'))) {
        input.setAttribute('autocapitalize', 'words');
    }
    input.dataset.smartKeyboard = 'true';
}, true);
// ==========================================
// 🚀 SENSORY UX: VISUAL RIPPLE ENGINE
// ==========================================
document.addEventListener('click', (e) => {
    const rippleTarget = e.target.closest('.btn-primary, .nav-item, .sub-radio-row, .dialog-text-btn, .dropdown-btn');
    if (rippleTarget) {
        const rect = rippleTarget.getBoundingClientRect();
        const ripple = document.createElement('div');
        const diameter = Math.max(rect.width, rect.height);
        const radius = diameter / 2;
        ripple.style.width = ripple.style.height = `${diameter}px`;
        ripple.style.left = `${e.clientX - rect.left - radius}px`;
        ripple.style.top = `${e.clientY - rect.top - radius}px`;
        ripple.classList.add('premium-ripple');
        rippleTarget.appendChild(ripple);
        setTimeout(() => ripple.remove(), 500);
    }
});
// ==========================================
// ==========================================
// 🚀 NATIVE UX: OS SHARE MENU (WHATSAPP/EMAIL)
// ==========================================
// Bridges the ERP to the phone's native sharing hardware
if (!window.UI) window.UI = {};


window.solloHaptic = function(ms) {
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 8); } catch (e) {}
};
if (!window._solloHapticBound) {
    window._solloHapticBound = true;
    document.addEventListener('click', function(e) {
        if (!e.target || !e.target.closest) return;
        if (e.target.closest('button[type="submit"], #sollo-mp-ok, .flatpickr-day:not(.flatpickr-disabled)')) {
            window.solloHaptic(8);
        }
    }, true);
}
window.removeInvoiceItemCard = function(btn, prefix) {
    const card = btn && btn.closest ? btn.closest('.item-entry-card') : null;
    if (!card || card.dataset.removing === '1') return;
    card.dataset.removing = '1';
    const instantFn = 'calc' + prefix.charAt(0).toUpperCase() + prefix.slice(1) + 'Totals';
    if (window.UI && typeof UI[instantFn] === 'function') UI[instantFn]();
    if (window.solloHaptic) window.solloHaptic(10);
    card.style.setProperty('animation', 'none', 'important');
    card.style.setProperty('transition', 'none', 'important');
    card.style.setProperty('box-sizing', 'border-box', 'important');
    card.style.setProperty('height', card.offsetHeight + 'px', 'important');
    card.style.setProperty('overflow', 'hidden', 'important');
    card.style.setProperty('pointer-events', 'none', 'important');
    card.style.setProperty('transform-origin', 'center center', 'important');
    card.style.setProperty('will-change', 'transform, opacity, height', 'important');
    void card.offsetHeight;
    requestAnimationFrame(() => {
        card.style.setProperty('transition', 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease-out, height 0.24s cubic-bezier(0.22, 1, 0.36, 1), margin-bottom 0.24s cubic-bezier(0.22, 1, 0.36, 1), padding-top 0.24s cubic-bezier(0.22, 1, 0.36, 1), padding-bottom 0.24s cubic-bezier(0.22, 1, 0.36, 1), border-bottom-width 0.24s ease', 'important');
        card.style.setProperty('transform', 'translate3d(24px, 0, 0) scale(0.95)', 'important');
        card.style.setProperty('opacity', '0', 'important');
        card.style.setProperty('height', '0px', 'important');
        card.style.setProperty('margin-bottom', '0px', 'important');
        card.style.setProperty('padding-top', '0px', 'important');
        card.style.setProperty('padding-bottom', '0px', 'important');
        card.style.setProperty('border-bottom-width', '0px', 'important');
    });
    setTimeout(() => {
        const parent = card.parentNode;
        if (parent) {
            const obs = window[prefix + 'ObservableItems'];
            const idx = Array.from(parent.children).indexOf(card);
            if (obs && idx > -1) obs.splice(idx, 1);
            else card.remove();
            if (parent.children.length === 0) {
                const emp = document.getElementById(prefix + '-empty-items');
                if (emp) emp.style.display = 'block';
            }
        }
        const fn = 'calc' + prefix.charAt(0).toUpperCase() + prefix.slice(1) + 'Totals';
        if (window.UI && typeof UI[fn] === 'function') UI[fn]();
    }, 260);
};
window._solloFlipOpen = function(overlay, card, fromEl, swapFromOverlay) {
    const isSwap = !!(swapFromOverlay && swapFromOverlay.isConnected);
    const inFloating = !!(fromEl && fromEl.closest && fromEl.closest('.centered-modal, .bottom-sheet.open, .flatpickr-calendar, #sales-order-status, #sales-invoice-type, #purchase-order-status, #purchase-invoice-type'));
    const canVt = false;
    if (canVt) {
        try {
            document.querySelectorAll('[style*="view-transition-name"]').forEach(el => {
                if (el.style.viewTransitionName === 'app-morph') el.style.viewTransitionName = '';
            });
            const morphSeq = (window.UI ? (UI._morphSeq = (UI._morphSeq || 0) + 1) : 1);
            document.documentElement.classList.remove('morph-close', 'morph-close-row', 'morph-close-sheet');
            document.documentElement.classList.add('morph-open');
            fromEl.style.viewTransitionName = 'app-morph';
            card.style.viewTransitionName = '';
            const vt = document.startViewTransition(() => {
                fromEl.style.viewTransitionName = '';
                if (isSwap && swapFromOverlay.isConnected) swapFromOverlay.remove();
                if (!overlay.isConnected) document.body.appendChild(overlay);
                card.style.viewTransitionName = 'app-morph';
                card.style.setProperty('transition', 'none', 'important');
                card.style.setProperty('animation', 'none', 'important');
            });
            const cleanupOpen = () => {
                if (!window.UI || UI._morphSeq === morphSeq) document.documentElement.classList.remove('morph-open');
                fromEl.style.viewTransitionName = '';
                card.style.viewTransitionName = '';
                card.style.removeProperty('transition');
                card.style.removeProperty('animation');
            };
            vt.finished.then(cleanupOpen).catch(cleanupOpen);
            return;
        } catch (e) {
            fromEl.style.viewTransitionName = '';
            card.style.viewTransitionName = '';
            document.documentElement.classList.remove('morph-open');
        }
    }
    const sr = (fromEl && fromEl.isConnected && fromEl.offsetParent !== null) ? fromEl.getBoundingClientRect() : null;
    if (isSwap) swapFromOverlay.remove();
    if (card) {
        card.style.setProperty('transition', 'none', 'important');
        card.style.setProperty('opacity', '0', 'important');
        card.style.setProperty('backface-visibility', 'hidden', 'important');
        card.style.setProperty('-webkit-backface-visibility', 'hidden', 'important');
    }
    if (!isSwap) {
        overlay.style.setProperty('transition', 'none', 'important');
        overlay.style.setProperty('opacity', '0', 'important');
    }
    if (!overlay.isConnected) document.body.appendChild(overlay);
    if (!card) return;
    const cr = card.getBoundingClientRect();
    let originVal = 'center center';
    let startTf = 'translate3d(0, 0, 0) scale(0.86, 0.86)';
    if (sr && sr.width > 0 && sr.height > 0 && cr.width > 0 && cr.height > 0) {
        const ox = Math.round(Math.max(-80, Math.min(cr.width + 80, (sr.left + sr.width / 2) - cr.left)));
        const oy = Math.round(Math.max(-180, Math.min(cr.height + 180, (sr.top + sr.height / 2) - cr.top)));
        originVal = ox + 'px ' + oy + 'px';
        startTf = 'translate3d(0, 0, 0) scale(0.52, 0.52)';
    }
    card.style.setProperty('transform-origin', originVal, 'important');
    card.style.setProperty('transform', startTf, 'important');
    card.style.setProperty('will-change', 'transform, opacity', 'important');
    void card.offsetWidth;
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            if (overlay._flipClosing) return;
            card.style.setProperty('transition', 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s cubic-bezier(0.2, 0, 0, 1)', 'important');
            card.style.setProperty('transform', 'translate3d(0, 0, 0) scale(1, 1)', 'important');
            card.style.setProperty('opacity', '1', 'important');
            if (!isSwap) {
                overlay.style.setProperty('transition', 'opacity 0.26s ease-out', 'important');
                overlay.style.setProperty('opacity', '1', 'important');
            }
            setTimeout(() => {
                if (!overlay._flipClosing) {
                    card.style.removeProperty('transition');
                    card.style.removeProperty('transform');
                    card.style.removeProperty('transform-origin');
                    card.style.removeProperty('opacity');
                    card.style.removeProperty('will-change');
                    overlay.style.removeProperty('transition');
                    overlay.style.removeProperty('opacity');
                }
            }, 360);
        });
    });
};
window.closeSolloModalWithMorph = function(overlay, onAfterClose) {
    if (!overlay || !overlay.isConnected) {
        if (onAfterClose) onAfterClose();
        return;
    }
    if (overlay._flipClosing) return;
    overlay._flipClosing = true;
    const src = overlay._morphSource;
    const card = overlay.querySelector('.sub-modal-card, .sollo-mp-card') || overlay.firstElementChild;
    overlay._morphSource = null;
    overlay.style.pointerEvents = 'none';
    if (!card) {
        overlay.remove();
        if (onAfterClose) onAfterClose();
        return;
    }
    const inFloating = !!(src && src.closest && src.closest('.centered-modal, .bottom-sheet.open, .flatpickr-calendar, #sales-order-status, #sales-invoice-type, #purchase-order-status, #purchase-invoice-type'));
    const canVt = false;
    if (canVt) {
        try {
            document.querySelectorAll('[style*="view-transition-name"]').forEach(el => {
                if (el.style.viewTransitionName === 'app-morph') el.style.viewTransitionName = '';
            });
            const morphSeq = (window.UI ? (UI._morphSeq = (UI._morphSeq || 0) + 1) : 1);
            document.documentElement.classList.remove('morph-open', 'morph-close-row', 'morph-close-sheet');
            document.documentElement.classList.add('morph-close');
            card.style.viewTransitionName = 'app-morph';
            src.style.viewTransitionName = '';
            const vt = document.startViewTransition(() => {
                card.style.viewTransitionName = '';
                if (overlay.isConnected) overlay.remove();
                if (src.isConnected) src.style.viewTransitionName = 'app-morph';
            });
            const cleanupClose = () => {
                if (!window.UI || UI._morphSeq === morphSeq) document.documentElement.classList.remove('morph-close');
                if (src && src.isConnected) src.style.viewTransitionName = '';
                if (onAfterClose) onAfterClose();
            };
            vt.finished.then(cleanupClose).catch(cleanupClose);
            return;
        } catch (e) {
            card.style.viewTransitionName = '';
            if (src && src.isConnected) src.style.viewTransitionName = '';
            document.documentElement.classList.remove('morph-close');
        }
    }
    const cr = card.getBoundingClientRect();
    const sr = (src && src.isConnected && src.offsetParent !== null) ? src.getBoundingClientRect() : null;
    let originVal = 'center center';
    let endTf = 'translate3d(0, 0, 0) scale(0.86, 0.86)';
    if (sr && sr.width > 0 && sr.height > 0 && cr.width > 0 && cr.height > 0) {
        const ox = Math.round(Math.max(-80, Math.min(cr.width + 80, (sr.left + sr.width / 2) - cr.left)));
        const oy = Math.round(Math.max(-180, Math.min(cr.height + 180, (sr.top + sr.height / 2) - cr.top)));
        originVal = ox + 'px ' + oy + 'px';
        endTf = 'translate3d(0, 0, 0) scale(0.52, 0.52)';
    }
    card.style.setProperty('transform-origin', originVal, 'important');
    card.style.setProperty('backface-visibility', 'hidden', 'important');
    card.style.setProperty('-webkit-backface-visibility', 'hidden', 'important');
    card.style.setProperty('will-change', 'transform, opacity', 'important');
    card.style.setProperty('transition', 'none', 'important');
    card.style.setProperty('transform', 'translate3d(0, 0, 0) scale(1, 1)', 'important');
    card.style.setProperty('opacity', '1', 'important');
    void card.offsetWidth;
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            card.style.setProperty('transition', 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease-out 0.04s', 'important');
            card.style.setProperty('transform', endTf, 'important');
            card.style.setProperty('opacity', '0', 'important');
            overlay.style.setProperty('transition', 'opacity 0.24s ease-out', 'important');
            overlay.style.setProperty('opacity', '0', 'important');
            setTimeout(() => {
                overlay.style.setProperty('visibility', 'hidden', 'important');
                if (overlay.isConnected) overlay.remove();
                if (onAfterClose) onAfterClose();
            }, 300);
        });
    });
};
window.closeSolloViewerWithMorph = function(viewer, doClose) {
    if (!viewer || !viewer.isConnected || viewer._morphClosing) return;
    viewer._morphClosing = true;
    const src = viewer._morphSource;
    viewer._morphSource = null;
    const restoreOverflow = () => {
        if (window.UI && window.UI._syncBodyOverflow) window.UI._syncBodyOverflow();
    };
    const hasSrc = src && src.isConnected && src.offsetParent !== null;
    const r = hasSrc ? src.getBoundingClientRect() : null;
    const ox = r ? Math.round(r.left + r.width / 2) : Math.round(window.innerWidth / 2);
    const oy = r ? Math.round(r.top + r.height / 2) : Math.round(window.innerHeight / 2);
    viewer.style.setProperty('animation', 'none', 'important');
    viewer.style.setProperty('transform-origin', `${ox}px ${oy}px`, 'important');
    viewer.style.setProperty('overflow', 'hidden', 'important');
    viewer.style.setProperty('pointer-events', 'none', 'important');
    viewer.style.setProperty('will-change', 'transform, opacity, border-radius', 'important');
    void viewer.offsetWidth;
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            if (!viewer.isConnected) { restoreOverflow(); return; }
            viewer.style.setProperty('transition', 'transform 0.4s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.26s ease-in 0.14s, border-radius 0.4s cubic-bezier(0.32, 0.72, 0, 1)', 'important');
            viewer.style.setProperty('transform', 'translate3d(0, 0, 0) scale(0.18)', 'important');
            viewer.style.setProperty('border-radius', '20px', 'important');
            viewer.style.setProperty('opacity', '0', 'important');
            setTimeout(() => {
                viewer.style.setProperty('visibility', 'hidden', 'important');
                if (typeof doClose === 'function') doClose();
                if (viewer.isConnected) viewer.remove();
                restoreOverflow();
            }, 420);
        });
    });
};
(function() {
    if (document.body && !document.body._solloViewerMorphPatched) {
        document.body._solloViewerMorphPatched = true;
        const origAppend = document.body.appendChild;
        document.body.appendChild = function(node) {
            const res = origAppend.call(this, node);
            if (node && node.nodeType === 1) {
                const isViewer = node.id === 'in-app-pdf-viewer' || node.id === 'in-app-excel-viewer';
                const isDateModal = node.id === 'sollo-pdf-date-modal';
                if (isViewer || isDateModal) {
                    const activeToast = document.getElementById('sollo-premium-toast');
                    if (activeToast) activeToast.remove();
                    if (isDateModal && window.pushSolloHistoryState) window.pushSolloHistoryState();
                    const morphEl = isDateModal ? node.firstElementChild : node;
                    const rawSrc = (window.UI && UI.state && UI.state.lastTappedTrigger && (Date.now() - (UI.state.lastTappedAt || 0) < 2500)) ? UI.state.lastTappedTrigger : null;
                    const src = (rawSrc && rawSrc.isConnected && rawSrc.offsetParent !== null) ? rawSrc : null;
                    if (isDateModal && morphEl) {
                        node._morphSource = src;
                        window._solloLastDateModalTrigger = src || null;
                        if (window.UI && UI.state) UI.state.lastTappedTrigger = null;
                        const sr = src ? src.getBoundingClientRect() : null;
                        node.style.setProperty('transition', 'none', 'important');
                        node.style.setProperty('opacity', '0', 'important');
                        morphEl.style.setProperty('animation', 'none', 'important');
                        morphEl.style.setProperty('transition', 'none', 'important');
                        morphEl.style.setProperty('opacity', '0', 'important');
                        morphEl.style.setProperty('backface-visibility', 'hidden', 'important');
                        morphEl.style.setProperty('-webkit-backface-visibility', 'hidden', 'important');
                        morphEl.style.setProperty('will-change', 'transform, opacity', 'important');
                        const cr = morphEl.getBoundingClientRect();
                        let originVal = 'center center';
                        let startTf = 'translate3d(0, 0, 0) scale(0.86, 0.86)';
                        if (sr && sr.width > 0 && sr.height > 0 && cr.width > 0 && cr.height > 0) {
                            const ox = Math.round(Math.max(-80, Math.min(cr.width + 80, (sr.left + sr.width / 2) - cr.left)));
                            const oy = Math.round(Math.max(-180, Math.min(cr.height + 180, (sr.top + sr.height / 2) - cr.top)));
                            originVal = ox + 'px ' + oy + 'px';
                            startTf = 'translate3d(0, 0, 0) scale(0.42, 0.42)';
                        }
                        morphEl.style.setProperty('transform-origin', originVal, 'important');
                        morphEl.style.setProperty('transform', startTf, 'important');
                        void morphEl.offsetWidth;
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                if (!node.isConnected || node._morphClosing) return;
                                node.style.setProperty('transition', 'opacity 0.24s ease-out', 'important');
                                node.style.setProperty('opacity', '1', 'important');
                                morphEl.style.setProperty('transition', 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease-out', 'important');
                                morphEl.style.setProperty('transform', 'translate3d(0, 0, 0) scale(1, 1)', 'important');
                                morphEl.style.setProperty('opacity', '1', 'important');
                                setTimeout(() => {
                                    if (!node._morphClosing && morphEl.isConnected) {
                                        morphEl.style.removeProperty('transition');
                                        morphEl.style.removeProperty('transform');
                                        morphEl.style.removeProperty('transform-origin');
                                        morphEl.style.removeProperty('opacity');
                                        morphEl.style.removeProperty('will-change');
                                        node.style.removeProperty('transition');
                                        node.style.removeProperty('opacity');
                                    }
                                }, 340);
                            });
                        });
                    } else if (isViewer) {
                        window._solloViewerOpeningUntil = Date.now() + 360;
                        if (typeof window.html2canvas === 'function' && !window.html2canvas._solloMorphPatched) {
                            const origH2C = window.html2canvas;
                            window.html2canvas = function(...args) {
                                const wait = (window._solloViewerOpeningUntil || 0) - Date.now();
                                if (wait > 0) {
                                    return new Promise((resolve, reject) => {
                                        setTimeout(() => Promise.resolve(origH2C.apply(this, args)).then(resolve, reject), wait);
                                    });
                                }
                                return origH2C.apply(this, args);
                            };
                            window.html2canvas._solloMorphPatched = true;
                        }
                        const fromDateModal = !!(rawSrc && rawSrc.closest && rawSrc.closest('#sollo-pdf-date-modal, #sollo-item-date-modal'));
                        const savedIcon = (window._solloLastDateModalTrigger && window._solloLastDateModalTrigger.isConnected && window._solloLastDateModalTrigger.offsetParent !== null) ? window._solloLastDateModalTrigger : null;
                        const viewerSrc = (src && !fromDateModal) ? src : (savedIcon || src);
                        window._solloLastDateModalTrigger = null;
                        if (viewerSrc) {
                            node._morphSource = viewerSrc;
                            if (window.UI && UI.state) UI.state.lastTappedTrigger = null;
                        }
                        const r = viewerSrc ? viewerSrc.getBoundingClientRect() : null;
                        const ox = r ? Math.round(r.left + r.width / 2) : Math.round(window.innerWidth / 2);
                        const oy = r ? Math.round(r.top + r.height / 2) : Math.round(window.innerHeight / 2);
                        node.style.setProperty('animation', 'none', 'important');
                        node.style.setProperty('transition', 'none', 'important');
                        node.style.setProperty('transform-origin', `${ox}px ${oy}px`, 'important');
                        node.style.setProperty('transform', 'translate3d(0, 0, 0) scale(0.18)', 'important');
                        node.style.setProperty('border-radius', '20px', 'important');
                        node.style.setProperty('overflow', 'hidden', 'important');
                        node.style.setProperty('opacity', '0', 'important');
                        node.style.setProperty('will-change', 'transform, opacity, border-radius', 'important');
                        void node.offsetWidth;
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                if (!node.isConnected || node._morphClosing) return;
                                node.style.setProperty('transition', 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease-out, border-radius 0.34s cubic-bezier(0.22, 1, 0.36, 1)', 'important');
                                node.style.setProperty('transform', 'translate3d(0, 0, 0) scale(1)', 'important');
                                node.style.setProperty('border-radius', '0px', 'important');
                                node.style.setProperty('opacity', '1', 'important');
                                setTimeout(() => {
                                    if (!node.isConnected || node._morphClosing) return;
                                    node.style.removeProperty('transition');
                                    node.style.removeProperty('transform');
                                    node.style.removeProperty('transform-origin');
                                    node.style.removeProperty('border-radius');
                                    node.style.removeProperty('overflow');
                                    node.style.removeProperty('will-change');
                                }, 360);
                            });
                        });
                    }
                }
            }
            return res;
        };
        document.addEventListener('click', (e) => {
            const closeBtn = e.target && e.target.closest ? e.target.closest('#btn-close-pdf-loaded, #btn-close-pdf-loading, #excel-action-close') : null;
            if (!closeBtn) return;
            const viewer = closeBtn.closest('#in-app-pdf-viewer, #in-app-excel-viewer');
            if (!viewer || viewer._morphClosing) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            window.closeSolloViewerWithMorph(viewer, () => {
                if (typeof closeBtn.onclick === 'function') closeBtn.onclick();
            });
        }, true);
    }
})();
window.openSolloSelectModal = function(sel, swapFromOverlay) {
    if (!sel || !sel.options || sel.options.length === 0) return;
    if (window.pushSolloHistoryState) window.pushSolloHistoryState();
    const oldEl = document.getElementById('ai-analytics-modal-select');
    if (oldEl) oldEl.remove();
    const overlay = document.createElement('div');
    overlay.id = 'ai-analytics-modal-select';
    overlay.className = 'sub-modal-overlay';
    overlay.style.cssText = 'display: flex; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.55); z-index: 999999; align-items: center; justify-content: center;';
    overlay.onclick = function() { window.closeSolloModalWithMorph(overlay); };
    let title = 'Select Option';
    const row = sel.closest('.premium-row');
    if (row) {
        const lbl = row.querySelector('.premium-label');
        if (lbl) title = (lbl.innerText || '').replace(/\*/g, '').replace(/:$/, '').trim();
    } else if (sel.id === 'setting-discount-logic') {
        title = 'Discount Application Logic';
    } else if (sel.id === 'setting-overdue-days') {
        title = 'Overdue Credit Days';
    } else if (sel.id === 'split-bank-account') {
        title = 'Select Bank Account';
    } else if (sel.id === 'pdf-copy-selector') {
        title = 'Invoice Copy Type';
    } else if (sel.id === 'dashboard-date-filter') {
        title = 'Dashboard Period';
    } else if (sel.id === 'adv-item-type') {
        title = 'Filter Movement Type';
    } else if (sel.id && sel.id.includes('discount-type')) {
        title = 'Discount Type';
    } else {
        const parentLbl = (sel.closest('div') ? sel.closest('div').querySelector('label, .erp-section-label') : null) || sel.previousElementSibling;
        if (parentLbl) title = (parentLbl.innerText || '').replace(/\*/g, '').replace(/:$/, '').trim();
    }
    const optsHtml = Array.from(sel.options).map((opt, idx) => {
        const isSel = sel.selectedIndex === idx || sel.value === opt.value;
        const safeText = (opt.text || opt.value || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<div class="sub-radio-row ${isSel ? 'selected' : ''}" data-idx="${idx}" style="padding: 14px 20px;"><span class="sub-radio-text" style="font-size: 15px; font-weight: ${isSel ? '700' : '500'};">${safeText}</span><div class="sub-radio-circle"></div></div>`;
    }).join('');
    overlay.innerHTML = `<div class="sub-modal-card" onclick="event.stopPropagation()" style="width: 86%; max-width: 340px; max-height: 75vh; border-radius: 16px; display: flex; flex-direction: column; overflow: hidden;"><div style="padding: 18px 20px; font-size: 17px; font-weight: 800; color: var(--md-on-surface); border-bottom: 1px solid var(--md-outline-variant); display: flex; justify-content: space-between; align-items: center;"><span>${title || 'Select Option'}</span><button type="button" class="tap-target drilldown-close-btn" aria-label="Close" onclick="const el=document.getElementById('ai-analytics-modal-select'); if(el && window.closeSolloModalWithMorph) window.closeSolloModalWithMorph(el); else if(el) el.remove();"><span class="material-symbols-outlined" style="font-size: 20px; font-weight: 700;">close</span></button></div><div style="flex: 1; overflow-y: auto; padding: 4px 0;">${optsHtml}</div></div>`;
    overlay.querySelectorAll('.sub-radio-row').forEach(r => {
        r.onclick = function() {
            const idx = parseInt(this.getAttribute('data-idx'), 10);
            const isCustomDash = sel.id === 'dashboard-date-filter' && sel.options[idx] && sel.options[idx].value === 'custom';
            const applySelection = () => {
                if (!isNaN(idx) && sel.options[idx]) {
                    sel.selectedIndex = idx;
                    sel.value = sel.options[idx].value;
                    sel.dispatchEvent(new Event('change', { bubbles: true }));
                    sel.dispatchEvent(new Event('input', { bubbles: true }));
                }
            };
            if (isCustomDash) {
                window._solloPendingSwapOverlay = overlay;
                applySelection();
                if (window._solloPendingSwapOverlay === overlay) {
                    window._solloPendingSwapOverlay = null;
                    if (overlay.isConnected) overlay.remove();
                }
            } else {
                window.closeSolloModalWithMorph(overlay, applySelection);
            }
        };
    });
    const isFpSelect = (sel.classList && sel.classList.contains('flatpickr-monthDropdown-months')) || sel.id === 'sollo-fp-year-select';
    const fpTrigger = sel.id === 'sollo-fp-year-select' ? document.querySelector('.flatpickr-calendar.open input.cur-year') : sel;
    const morphSrc = isFpSelect ? fpTrigger : (sel.closest('.premium-select-wrapper') || sel);
    const swapCard = (swapFromOverlay && swapFromOverlay.isConnected) ? (swapFromOverlay.querySelector('.sollo-mp-card, .sub-modal-card') || swapFromOverlay.firstElementChild) : null;
    const fromEl = swapCard || morphSrc;
    const card = overlay.querySelector('.sub-modal-card, .sollo-mp-card') || overlay.firstElementChild;
    if (morphSrc && morphSrc.isConnected) overlay._morphSource = morphSrc;
    if (window._solloFlipOpen) {
        window._solloFlipOpen(overlay, card, fromEl, swapFromOverlay);
    } else {
        if (swapFromOverlay && swapFromOverlay.isConnected) swapFromOverlay.remove();
        document.body.appendChild(overlay);
    }
};
window.tagSolloCustomSelects = function(root = document) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('select').forEach(sel => {
        if (sel.disabled || sel.multiple || sel.closest('#sheet-bank-ledger, #sheet-smart-search') || sel.dataset.nativeSelect === '1') {
            sel.removeAttribute('data-sollo-select');
        } else {
            sel.setAttribute('data-sollo-select', '1');
        }
    });
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => window.tagSolloCustomSelects());
else window.tagSolloCustomSelects();
if (typeof MutationObserver !== 'undefined') {
    let _selObsTimer = null;
    const _selObs = new MutationObserver((mutations) => {
        const hasSelect = mutations.some(m => Array.from(m.addedNodes).some(n => n.nodeType === 1 && (n.tagName === 'SELECT' || (n.querySelector && n.querySelector('select')))));
        if (!hasSelect) return;
        if (_selObsTimer) clearTimeout(_selObsTimer);
        _selObsTimer = setTimeout(() => { _selObsTimer = null; window.tagSolloCustomSelects(); }, 50);
    });
    if (document.body) _selObs.observe(document.body, { childList: true, subtree: true });
    else document.addEventListener('DOMContentLoaded', () => { if (document.body) _selObs.observe(document.body, { childList: true, subtree: true }); });
}
document.addEventListener('keydown', function(e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.tagName === 'SELECT' && e.target.getAttribute('data-sollo-select') === '1') {
        e.preventDefault();
        window.openSolloSelectModal(e.target);
    }
});
document.addEventListener('click', function(e) {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('#sheet-bank-ledger, #sheet-smart-search')) return;
    const x = e.clientX;
    const y = e.clientY;
    if (!x && !y) return;
    window.tagSolloCustomSelects();
    const selects = document.querySelectorAll('select[data-sollo-select="1"]');
    for (let i = 0; i < selects.length; i++) {
        const sel = selects[i];
        if (sel.disabled || sel.multiple) continue;
        const scope = sel.closest('.premium-row, .premium-select-wrapper') || sel.parentElement;
        if (!scope || !scope.contains(e.target)) continue;
        if (sel.closest('.hidden, .bottom-sheet:not(.open), .activity-screen:not(.open), .tab-content:not(.active)')) continue;
        if (window.getComputedStyle(sel).display === 'none' || window.getComputedStyle(sel).visibility === 'hidden' || !sel.options || sel.options.length === 0) continue;
        const wrap = sel.closest('.premium-select-wrapper') || sel;
        const rect = wrap.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            e.preventDefault();
            e.stopPropagation();
            window.openSolloSelectModal(sel);
            return;
        }
    }
}, true);

// (Legacy duplicate PIN vault removed — handled natively by #sheet-pin-setup and #app-lock-screen in index.html)
(function() {
    let syncers = [];
    const selector = 'input[type="search"], input[type="text"][placeholder^="Search" i], input[type="text"][placeholder^="Filter" i]';
    function attachClearBtn(inp) {
        if (!inp || inp.dataset.hasClearBtn === '1') return;
        const next = inp.nextElementSibling;
        if (next && next.textContent && next.textContent.trim() === 'close') {
            inp.dataset.hasClearBtn = '1';
            return;
        }
        inp.dataset.hasClearBtn = '1';
        const btn = document.createElement('span');
        btn.className = 'material-symbols-outlined tap-target hidden';
        btn.textContent = 'close';
        btn.style.cssText = 'color: var(--md-outline); font-size: 18px; padding: 4px; cursor: pointer; flex-shrink: 0;';
        const parent = inp.parentElement;
        if (inp.closest('.search-bar, #rc-product-search-wrap, .cpd-search-wrap')) {
            inp.insertAdjacentElement('afterend', btn);
        } else if (parent && parent.classList && parent.classList.contains('search-container')) {
            inp.style.paddingRight = '38px';
            btn.style.position = 'absolute';
            btn.style.right = '8px';
            btn.style.top = '50%';
            btn.style.transform = 'translateY(-50%)';
            parent.appendChild(btn);
        } else if (parent && inp.id !== 'adv-item-search' && window.getComputedStyle(parent).display === 'flex') {
            inp.insertAdjacentElement('afterend', btn);
        } else if (parent) {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'position: relative; display: flex; align-items: center;';
            if (inp.id === 'adv-item-search') {
                wrap.style.flex = '1';
                wrap.style.minWidth = '0';
                inp.style.width = '100%';
            } else {
                wrap.style.width = '100%';
                wrap.style.marginBottom = inp.style.marginBottom || '0';
                inp.style.marginBottom = '0';
            }
            inp.style.paddingRight = '34px';
            btn.style.position = 'absolute';
            btn.style.right = '6px';
            btn.style.top = '50%';
            btn.style.transform = 'translateY(-50%)';
            parent.insertBefore(wrap, inp);
            wrap.appendChild(inp);
            wrap.appendChild(btn);
        }
        const sync = function() { btn.classList.toggle('hidden', !inp.value); };
        syncers.push({ inp: inp, sync: sync });
        inp.addEventListener('input', sync);
        inp.addEventListener('change', sync);
        const preventBlur = function(e) {
            e.preventDefault();
            e.stopPropagation();
        };
        btn.addEventListener('pointerdown', preventBlur);
        btn.addEventListener('mousedown', preventBlur);
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            inp.value = '';
            sync();
            inp.dispatchEvent(new Event('input', { bubbles: true }));
        });
        sync();
    }
    function scanAll(root) {
        (root || document).querySelectorAll(selector).forEach(attachClearBtn);
    }
    function start() {
        scanAll(document);
        if (window.MutationObserver && document.body) {
            const mo = new MutationObserver(function(muts) {
                for (let i = 0; i < muts.length; i++) {
                    const added = muts[i].addedNodes;
                    for (let j = 0; j < added.length; j++) {
                        const n = added[j];
                        if (n.nodeType !== 1) continue;
                        if (n.tagName === 'INPUT' && n.matches && n.matches(selector)) attachClearBtn(n);
                        else if (n.querySelectorAll) n.querySelectorAll(selector).forEach(attachClearBtn);
                    }
                }
            });
            mo.observe(document.body, { childList: true, subtree: true });
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
    document.addEventListener('pointerdown', function(e) {
        if (e.target && e.target.closest && e.target.closest('[id^="clear-search-"], #clear-reports-search')) {
            e.preventDefault();
        }
    });
    document.addEventListener('click', function() {
        setTimeout(function() {
            syncers = syncers.filter(function(item) {
                if (!item.inp.isConnected) return false;
                item.sync();
                return true;
            });
        }, 80);
    });
})();
(function() {
    document.addEventListener('click', function(e) {
        const nav = e.target && e.target.closest && e.target.closest('#main-bottom-nav .nav-item.active');
        if (!nav) return;
        const mc = document.querySelector('.main-content');
        if (mc && mc.scrollTop > 10) mc.scrollTo({ top: 0, behavior: 'smooth' });
    }, true);
    function updateCountPill(inp) {
        if (!inp) return;
        const bar = inp.closest('.search-bar') || inp.parentElement;
        if (!bar) return;
        const pill = bar.querySelector('.sollo-search-count-pill');
        if (pill) pill.remove();
    }
    const listMap = {
        'sales-history-container': 'search-sales',
        'purchase-history-container': 'search-purchases',
        'cashbook-container': 'search-cashbook',
        'master-list-container': 'search-master-view',
        'expense-history-container': 'search-expenses',
        'timeline-list': 'search-timeline',
        'item-ledger-list': 'adv-item-search'
    };
    window.addEventListener('load', function() {
        if (window.UI && typeof window.UI.renderVirtualList === 'function' && !window.UI.renderVirtualList._solloCountWrapped) {
            const origRender = window.UI.renderVirtualList;
            window.UI.renderVirtualList = function(container, data) {
                const res = origRender.apply(this, arguments);
                if (container && container.id && listMap[container.id]) {
                    const inp = document.getElementById(listMap[container.id]);
                    updateCountPill(inp, Array.isArray(data) ? data.length : 0);
                }
                return res;
            };
            window.UI.renderVirtualList._solloCountWrapped = true;
        }
        const repInp = document.getElementById('search-reports-input');
        if (repInp) {
            repInp.addEventListener('input', function() {
                setTimeout(function() {
                    const c = document.getElementById('reports-action-container');
                    const vis = c ? Array.from(c.querySelectorAll('.report-btn')).filter(function(el) { return el.style.display !== 'none'; }).length : 0;
                    updateCountPill(repInp, vis);
                }, 0);
            });
        }
    });
})();
(function initSmartSearchKeyboardDismiss() {
    const isSearchInput = (el) => Boolean(
        el && el.tagName === 'INPUT' && (
            el.type === 'search' ||
            (el.closest && el.closest('.search-bar, .search-container, .cpd-search-wrap')) ||
            /search/i.test(el.id || '')
        )
    );
    const isZeroClearable = (el) => Boolean(
        el && el.tagName === 'INPUT' && !el.readOnly && !el.disabled && (
            el.getAttribute('inputmode') === 'decimal' ||
            el.type === 'number' ||
            el.classList.contains('row-qty') ||
            el.classList.contains('row-rate') ||
            el.classList.contains('row-gst') ||
            el.classList.contains('row-item-buyprice')
        )
    );
    let touchY = 0;
    document.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches[0]) touchY = e.touches[0].clientY;
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
        const active = document.activeElement;
        if (!isSearchInput(active) || !e.touches || !e.touches[0]) return;
        if (Math.abs(e.touches[0].clientY - touchY) > 12) active.blur();
    }, { passive: true });
    document.addEventListener('pointerdown', (e) => {
        const active = document.activeElement;
        if (!isSearchInput(active)) return;
        const bar = active.closest('.search-bar, .search-container, .cpd-search-wrap');
        if (e.target === active || (bar && bar.contains(e.target))) return;
        const isActionTap = !!(e.target && e.target.closest && e.target.closest('button, a, .tap-target, .drilldown-close-btn, [onclick], #btn-close-pdf-loaded, #btn-close-pdf-loading, #excel-action-close'));
        if (isActionTap) {
            setTimeout(() => { if (document.activeElement === active) active.blur(); }, 120);
        } else {
            active.blur();
        }
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && isSearchInput(e.target)) {
            e.preventDefault();
            e.target.blur();
        }
    });
    document.addEventListener('focusin', (e) => {
        const el = e.target;
        if (!isZeroClearable(el)) return;
        const v = String(el.value || '').trim();
        if (v === '0' || v === '0.0' || v === '0.00') {
            el.dataset.zeroRestore = v;
            el.value = '';
        }
    });
    document.addEventListener('focusout', (e) => {
        const el = e.target;
        if (!el || !el.dataset || !el.dataset.zeroRestore) return;
        if (String(el.value || '').trim() === '') {
            el.value = el.dataset.zeroRestore;
        }
        delete el.dataset.zeroRestore;
    });
    if (!document.getElementById('sollo-edge-save-bar')) {
        const st = document.createElement('style');
        st.id = 'sollo-edge-save-bar';
        st.textContent = '#activity-payment-in-form.open .activity-content,#activity-payment-out-form.open .activity-content,#activity-expense-form.open .activity-content,#activity-product-form.open .activity-content,#activity-ledger-form.open .activity-content,#activity-business-profile.open .activity-content{padding-bottom:calc(96px + env(safe-area-inset-bottom,0px)) !important;}body.sollo-keypad-open #activity-payment-in-form.open button[type="submit"],body.sollo-keypad-open #activity-payment-out-form.open button[type="submit"],body.sollo-keypad-open #activity-expense-form.open button[type="submit"],body.sollo-keypad-open #activity-product-form.open button[type="submit"],body.sollo-keypad-open #activity-ledger-form.open button[type="submit"],body.sollo-keypad-open #activity-account-form.open button[type="submit"],body.sollo-keypad-open #activity-business-profile.open button[type="submit"],body.sollo-keypad-open #sheet-contra-transfer.open #btn-save-contra,body.sollo-keypad-open #sheet-stock-adjustment.open button[type="submit"]{display:none !important;}';
        document.head.appendChild(st);
    }
    const nonKbTypes = ['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'date', 'range', 'color'];
    const isKbField = (el) => {
        if (!el || el.disabled || el.hasAttribute('readonly')) return false;
        if (el.tagName === 'TEXTAREA') return true;
        return el.tagName === 'INPUT' && !nonKbTypes.includes((el.type || 'text').toLowerCase());
    };
    document.addEventListener('focusin', (e) => {
        if (isKbField(e.target)) document.body.classList.add('sollo-keypad-open');
    });
    document.addEventListener('focusout', () => {
        setTimeout(() => {
            const np = document.getElementById('custom-numpad');
            const npOpen = np && np.classList.contains('active');
            if (!npOpen && !isKbField(document.activeElement)) {
                document.body.classList.remove('sollo-keypad-open');
            }
        }, 60);
    });
    if (window.visualViewport) {
        let prevH = window.visualViewport.height;
        window.visualViewport.addEventListener('resize', () => {
            const curH = window.visualViewport.height;
            const active = document.activeElement;
            if (curH - prevH > 120 && active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
                active.blur();
                document.body.classList.remove('sollo-keypad-open');
            }
            prevH = curH;
        });
    }
})();
(function() {
    const map = [
        ['search-sales', 'Search Sales'],
        ['search-purchases', 'Search Purchases'],
        ['search-cashbook', 'Search Cashbook']
    ];
    function syncTransSearchPlaceholders() {
        const main = document.querySelector('.main-content');
        const wsTrans = document.getElementById('ws-view-trans');
        if (!main || !wsTrans || wsTrans.classList.contains('hidden')) return;
        const pills = wsTrans.querySelector('.ws-trans-tabs-container');
        if (!pills) return;
        const isPinned = pills.getBoundingClientRect().bottom <= main.getBoundingClientRect().top + 4;
        map.forEach(([id, label]) => {
            const inp = document.getElementById(id);
            if (!inp) return;
            const next = isPinned ? label : 'Search';
            if (inp.placeholder !== next) inp.placeholder = next;
        });
    }
    const attach = () => {
        const main = document.querySelector('.main-content');
        if (main) main.addEventListener('scroll', syncTransSearchPlaceholders, { passive: true });
        map.forEach(([id]) => {
            const inp = document.getElementById(id);
            if (inp) inp.addEventListener('focus', syncTransSearchPlaceholders, { passive: true });
        });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach);
    else attach();
})();
(function() {
    if (window._solloDelegatedClicksBound) return;
    window._solloDelegatedClicksBound = true;
    window.escAttr = function(v) {
        return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    };
    document.addEventListener('click', function(e) {
        const el = e.target && e.target.closest ? e.target.closest('[data-sollo-action]') : null;
        if (!el) return;
        const action = el.dataset.solloAction;
        if (action === 'khata-pdf') {
            e.stopPropagation();
            if (window.executeKhataReport) window.executeKhataReport(el.dataset.id || '', el.dataset.name || '', el.dataset.type || '');
            return;
        }
        if (action === 'open-party-ledger') {
            if (window.app && window.app.openPartyLedger) window.app.openPartyLedger(el.dataset.id || '', el.dataset.type || '', el.dataset.name || '');
            return;
        }
        if (action === 'item-ledger') {
            if (window.triggerItemLedgerFromForm) window.triggerItemLedgerFromForm(el.dataset.id || '', el.dataset.name || '');
            return;
        }
        if (action === 'invoice-overview') {
            if (window.openInvoiceOverview) window.openInvoiceOverview(el.dataset.type || 'sales', el.dataset.id || '', el.dataset.doctype || 'invoice');
            return;
        }
        if (action === 'toggle-product-select') {
            if (window.UI && window.UI.toggleProductSelection) {
                window.UI.toggleProductSelection(
                    el,
                    el.dataset.id || '',
                    el.dataset.name || '',
                    parseFloat(el.dataset.price) || 0,
                    parseFloat(el.dataset.gst) || 0,
                    el.dataset.uom || '',
                    el.dataset.hsn || '',
                    parseFloat(el.dataset.buyprice) || 0
                );
            }
            return;
        }
        if (action === 'share-doc-wa') {
            e.stopPropagation();
            if (window.Utils && window.Utils.shareDocumentWhatsApp) window.Utils.shareDocumentWhatsApp(el.dataset.type || 'sales', el.dataset.id || '');
            return;
        }
        if (action === 'gen-doc-pdf') {
            e.stopPropagation();
            if (window.app) {
                window.app.state.currentEditId = el.dataset.id || '';
                window.app.generatePDF(el.dataset.type || 'sales');
            }
            return;
        }
        if (action === 'open-expense') {
            if (window.app && window.app.openForm) window.app.openForm('expense', el.dataset.id || '');
            return;
        }
        if (action === 'gen-expense-pdf') {
            e.stopPropagation();
            if (window.Utils && window.Utils.generateExpenseVoucherPDF) window.Utils.generateExpenseVoucherPDF(el.dataset.id || '');
            return;
        }
        if (action === 'open-receipt') {
            if (window.app && window.app.openReceipt) window.app.openReceipt(el.dataset.id || '', el.dataset.type || '');
            return;
        }
        if (action === 'gen-receipt-pdf') {
            e.stopPropagation();
            if (window.app && window.app.generateReceiptPDF) window.app.generateReceiptPDF(el.dataset.id || '');
            return;
        }
        if (action === 'open-rate-history') {
            if (window.app && window.app.openRateCardHistory) window.app.openRateCardHistory(el.dataset.key || '');
            return;
        }
    });
})();
(function() {
    window.openSubPopupWithMorph = function(popup, src) {
        if (!popup) return;
        if (popup._morphTimer) { clearTimeout(popup._morphTimer); popup._morphTimer = null; }
        if (window.pushSolloHistoryState) window.pushSolloHistoryState();
        popup._flipClosing = false;
        popup.style.pointerEvents = '';
        const card = popup.querySelector('.sub-modal-card');
        const validSrc = (src && src.isConnected && src.offsetParent !== null) ? src : null;
        popup._morphSource = validSrc;
        const sr = validSrc ? validSrc.getBoundingClientRect() : null;
        popup.style.removeProperty('visibility');
        popup.style.setProperty('transition', 'none', 'important');
        popup.style.setProperty('opacity', '0', 'important');
        if (card) {
            card.style.setProperty('transition', 'none', 'important');
            card.style.setProperty('opacity', '0', 'important');
            card.style.setProperty('backface-visibility', 'hidden', 'important');
            card.style.setProperty('-webkit-backface-visibility', 'hidden', 'important');
            card.style.removeProperty('transform');
            card.style.removeProperty('transform-origin');
        }
        popup.style.display = 'flex';
        if (card) {
            const cr = card.getBoundingClientRect();
            let originVal = 'center center';
            let startTf = 'translate3d(0, 0, 0) scale(0.86, 0.86)';
            if (sr && sr.width > 0 && sr.height > 0 && cr.width > 0 && cr.height > 0) {
                const ox = Math.round(Math.max(-80, Math.min(cr.width + 80, (sr.left + sr.width / 2) - cr.left)));
                const oy = Math.round(Math.max(-180, Math.min(cr.height + 180, (sr.top + sr.height / 2) - cr.top)));
                originVal = ox + 'px ' + oy + 'px';
                startTf = 'translate3d(0, 0, 0) scale(0.46, 0.46)';
            }
            card.style.setProperty('transform-origin', originVal, 'important');
            card.style.setProperty('transform', startTf, 'important');
            card.style.setProperty('will-change', 'transform, opacity', 'important');
            void card.offsetWidth;
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    if (popup._flipClosing) return;
                    card.style.setProperty('transition', 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease-out', 'important');
                    card.style.setProperty('transform', 'translate3d(0, 0, 0) scale(1, 1)', 'important');
                    card.style.setProperty('opacity', '1', 'important');
                    popup.style.setProperty('transition', 'opacity 0.24s ease-out', 'important');
                    popup.style.setProperty('opacity', '1', 'important');
                    popup._morphTimer = setTimeout(() => {
                        popup._morphTimer = null;
                        if (!popup._flipClosing) {
                            card.style.removeProperty('transition');
                            card.style.removeProperty('transform');
                            card.style.removeProperty('transform-origin');
                            card.style.removeProperty('opacity');
                            card.style.removeProperty('will-change');
                            popup.style.removeProperty('transition');
                            popup.style.removeProperty('opacity');
                        }
                    }, 340);
                });
            });
        } else {
            popup.style.removeProperty('transition');
            popup.style.removeProperty('opacity');
        }
    };
    window.closeSubPopupWithMorph = function(popup, onInsideTransition) {
        if (!popup || popup.style.display !== 'flex') {
            if (typeof onInsideTransition === 'function') onInsideTransition();
            if (popup) popup.style.display = 'none';
            return;
        }
        if (popup._flipClosing) return;
        if (popup._morphTimer) { clearTimeout(popup._morphTimer); popup._morphTimer = null; }
        popup._flipClosing = true;
        const src = popup._morphSource;
        const card = popup.querySelector('.sub-modal-card');
        popup._morphSource = null;
        popup.style.pointerEvents = 'none';
        if (card) {
            const cr = card.getBoundingClientRect();
            const sr = (src && src.isConnected && src.offsetParent !== null) ? src.getBoundingClientRect() : null;
            let originVal = 'center center';
            let endTf = 'translate3d(0, 0, 0) scale(0.86, 0.86)';
            if (sr && sr.width > 0 && sr.height > 0 && cr.width > 0 && cr.height > 0) {
                const ox = Math.round(Math.max(-80, Math.min(cr.width + 80, (sr.left + sr.width / 2) - cr.left)));
                const oy = Math.round(Math.max(-180, Math.min(cr.height + 180, (sr.top + sr.height / 2) - cr.top)));
                originVal = ox + 'px ' + oy + 'px';
                endTf = 'translate3d(0, 0, 0) scale(0.46, 0.46)';
            }
            card.style.setProperty('transform-origin', originVal, 'important');
            card.style.setProperty('backface-visibility', 'hidden', 'important');
            card.style.setProperty('-webkit-backface-visibility', 'hidden', 'important');
            card.style.setProperty('will-change', 'transform, opacity', 'important');
            card.style.setProperty('transition', 'none', 'important');
            card.style.setProperty('transform', 'translate3d(0, 0, 0) scale(1, 1)', 'important');
            card.style.setProperty('opacity', '1', 'important');
            void card.offsetWidth;
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    card.style.setProperty('transition', 'transform 0.26s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.18s ease-in 0.04s', 'important');
                    card.style.setProperty('transform', endTf, 'important');
                    card.style.setProperty('opacity', '0', 'important');
                    popup.style.setProperty('transition', 'opacity 0.22s ease-out', 'important');
                    popup.style.setProperty('opacity', '0', 'important');
                    popup._morphTimer = setTimeout(() => {
                        popup._morphTimer = null;
                        popup.style.setProperty('visibility', 'hidden', 'important');
                        card.style.setProperty('transition', 'none', 'important');
                        popup.style.display = 'none';
                        if (typeof onInsideTransition === 'function') onInsideTransition();
                        popup.style.pointerEvents = '';
                        card.style.removeProperty('transition');
                        card.style.removeProperty('transform');
                        card.style.removeProperty('transform-origin');
                        card.style.removeProperty('opacity');
                        card.style.removeProperty('will-change');
                        popup.style.removeProperty('transition');
                        popup.style.removeProperty('opacity');
                        popup.style.removeProperty('visibility');
                        popup._flipClosing = false;
                    }, 280);
                });
            });
            return;
        }
        if (typeof onInsideTransition === 'function') onInsideTransition();
        popup.style.display = 'none';
        popup.style.pointerEvents = '';
        popup._flipClosing = false;
    };
    document.addEventListener('click', (e) => {
        const openBtn = e.target && e.target.closest ? e.target.closest('button.dropdown-btn[onclick*="popup-"]') : null;
        if (openBtn) {
            const match = (openBtn.getAttribute('onclick') || '').match(/getElementById\(['"](popup-[^'"]+)['"]\)/);
            const popup = match ? document.getElementById(match[1]) : null;
            if (popup) {
                e.preventDefault();
                e.stopImmediatePropagation();
                window.openSubPopupWithMorph(popup, openBtn);
                return;
            }
        }
        if (e.target && e.target.matches && e.target.matches('.sub-modal-overlay[id^="popup-"]') && e.target.style.display === 'flex') {
            e.preventDefault();
            e.stopImmediatePropagation();
            window.closeSubPopupWithMorph(e.target);
            return;
        }
        const cancelBtn = e.target && e.target.closest ? e.target.closest('.sub-modal-overlay[id^="popup-"] button.dialog-text-btn[onclick*="none"]') : null;
        if (cancelBtn) {
            const popup = cancelBtn.closest('.sub-modal-overlay[id^="popup-"]');
            if (popup && popup.style.display === 'flex') {
                e.preventDefault();
                e.stopImmediatePropagation();
                window.closeSubPopupWithMorph(popup);
            }
        }
    }, true);
    const wrapPickSubOption = () => {
        if (typeof window.pickSubOption === 'function' && !window.pickSubOption._morphWrapped) {
            const origPick = window.pickSubOption;
            window.pickSubOption = function(inputId, value, text, modalId, element) {
                const popup = document.getElementById(modalId);
                if (!popup || popup.style.display !== 'flex') {
                    return origPick(inputId, value, text, modalId, element);
                }
                if (element && element.parentNode) {
                    Array.from(element.parentNode.children).forEach(el => el.classList.remove('selected'));
                    element.classList.add('selected');
                }
                window.closeSubPopupWithMorph(popup, () => {
                    origPick(inputId, value, text, modalId, element);
                });
            };
            window.pickSubOption._morphWrapped = true;
        }
    };
    wrapPickSubOption();
    document.addEventListener('DOMContentLoaded', wrapPickSubOption);
    if (document.body && !document.body._solloDateModalMorphPatched) {
        document.body._solloDateModalMorphPatched = true;
        // Date-modal morphing is handled by the unified appendChild patch above
        document.addEventListener('click', (e) => {
            const modal = e.target && e.target.closest ? e.target.closest('#sollo-pdf-date-modal') : null;
            if (!modal || modal._morphClosing) return;
            const isBackdrop = (e.target === modal);
            const closeBtn = e.target.closest ? e.target.closest('#pdf-dr-cancel, #pdf-dr-close, #item-dr-cancel, #item-dr-close, #item-dr-apply, #item-dr-reset') : null;
            if (!isBackdrop && !closeBtn) return;
            const src = modal._morphSource;
            const card = modal.firstElementChild;
            if (!card) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            modal._morphClosing = true;
            modal._morphSource = null;
            modal.style.pointerEvents = 'none';
            const trigger = closeBtn || modal.querySelector('#pdf-dr-cancel, #pdf-dr-close, #item-dr-cancel, #item-dr-close');
            const cr = card.getBoundingClientRect();
            const sr = (src && src.isConnected && src.offsetParent !== null) ? src.getBoundingClientRect() : null;
            let originVal = 'center center';
            let endTf = 'translate3d(0, 0, 0) scale(0.86, 0.86)';
            if (sr && sr.width > 0 && sr.height > 0 && cr.width > 0 && cr.height > 0) {
                const ox = Math.round(Math.max(-80, Math.min(cr.width + 80, (sr.left + sr.width / 2) - cr.left)));
                const oy = Math.round(Math.max(-180, Math.min(cr.height + 180, (sr.top + sr.height / 2) - cr.top)));
                originVal = ox + 'px ' + oy + 'px';
                endTf = 'translate3d(0, 0, 0) scale(0.42, 0.42)';
            }
            card.style.setProperty('animation', 'none', 'important');
            card.style.setProperty('transform-origin', originVal, 'important');
            card.style.setProperty('backface-visibility', 'hidden', 'important');
            card.style.setProperty('-webkit-backface-visibility', 'hidden', 'important');
            card.style.setProperty('will-change', 'transform, opacity', 'important');
            card.style.setProperty('transition', 'none', 'important');
            card.style.setProperty('transform', 'translate3d(0, 0, 0) scale(1, 1)', 'important');
            card.style.setProperty('opacity', '1', 'important');
            void card.offsetWidth;
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    card.style.setProperty('transition', 'transform 0.26s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.18s ease-in 0.04s', 'important');
                    card.style.setProperty('transform', endTf, 'important');
                    card.style.setProperty('opacity', '0', 'important');
                    modal.style.setProperty('transition', 'opacity 0.22s ease-out', 'important');
                    modal.style.setProperty('opacity', '0', 'important');
                    setTimeout(() => {
                        modal.style.setProperty('visibility', 'hidden', 'important');
                        if (trigger && typeof trigger.onclick === 'function') trigger.onclick();
                        if (modal.isConnected) modal.remove();
                    }, 280);
                });
            });
        }, true);
    }
})();
(function initSolloFlagshipEffects() {
    if (window._solloFlagshipFxInit) return;
    window._solloFlagshipFxInit = true;
    document.addEventListener('pointerdown', (e) => {
        window._solloLastTapXY = { x: Math.round(e.clientX), y: Math.round(e.clientY) };
    }, { passive: true, capture: true });
    const style = document.createElement('style');
    style.id = 'sollo-flagship-fx-style';
    style.textContent = 'html.sollo-theme-ripple::view-transition-old(root),html.sollo-theme-ripple::view-transition-new(root){animation:none !important;mix-blend-mode:normal !important;}html.sollo-theme-ripple::view-transition-new(root){z-index:9999;}#main-bottom-nav.sollo-pill-ready{position:relative;}html body #main-bottom-nav.sollo-pill-ready .nav-item.active > .material-symbols-outlined:not(#_):not(#__):not(#___),html body.dark-mode #main-bottom-nav.sollo-pill-ready .nav-item.active > .material-symbols-outlined:not(#_):not(#__):not(#___){background:transparent !important;}#sollo-nav-pill{position:absolute;top:0;left:0;border-radius:999px;background:rgba(0,97,164,0.13);pointer-events:none;z-index:0;opacity:0;transition:transform 0.36s cubic-bezier(0.34,1.35,0.64,1),width 0.28s ease,height 0.28s ease,opacity 0.2s ease;}body.dark-mode #sollo-nav-pill{background:rgba(96,165,250,0.2);}#main-bottom-nav.sollo-pill-ready .nav-item{position:relative;z-index:1;}';
    document.head.appendChild(style);
    const nav = document.getElementById('main-bottom-nav');
    if (nav) {
        const pill = document.createElement('div');
        pill.id = 'sollo-nav-pill';
        nav.prepend(pill);
        nav.classList.add('sollo-pill-ready');
        const movePill = (instant) => {
            const activeIcon = nav.querySelector('.nav-item.active > .material-symbols-outlined');
            if (!activeIcon) return;
            const navRect = nav.getBoundingClientRect();
            const iconRect = activeIcon.getBoundingClientRect();
            if (!navRect.width || !iconRect.width) return;
            const x = iconRect.left - navRect.left;
            const y = iconRect.top - navRect.top;
            if (instant) pill.style.transition = 'none';
            pill.style.width = iconRect.width + 'px';
            pill.style.height = iconRect.height + 'px';
            pill.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
            pill.style.opacity = '1';
            if (instant) {
                void pill.offsetWidth;
                pill.style.transition = '';
            }
        };
        requestAnimationFrame(() => movePill(true));
        window.addEventListener('resize', () => movePill(true), { passive: true });
        const navObs = new MutationObserver(() => requestAnimationFrame(() => movePill(false)));
        navObs.observe(nav, { attributes: true, attributeFilter: ['class'], subtree: true });
    }
})();
(function() {
    if (window._solloPdfPinchZoomBound) return;
    window._solloPdfPinchZoomBound = true;
    const getBox = (t) => (t && t.closest) ? t.closest('#pdf-preview-content') : null;
    const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const ensureStage = (box) => {
        const canvases = Array.from(box.querySelectorAll('canvas'));
        if (!canvases.length) return null;
        let stage = box.querySelector(':scope > .sollo-pdf-stage');
        if (!stage) {
            stage = document.createElement('div');
            stage.className = 'sollo-pdf-stage';
            stage.style.cssText = 'display:flex; flex-direction:column; align-items:center; transform-origin:0 0; will-change:transform; flex-shrink:0;';
            box.insertBefore(stage, canvases[0]);
        }
        canvases.forEach((c) => {
            if (c.parentNode !== stage) stage.appendChild(c);
        });
        return stage;
    };
    const updatePillLabel = (box) => {
        const viewer = box ? box.closest('#in-app-pdf-viewer') : null;
        const lbl = viewer ? viewer.querySelector('#sollo-pdf-zoom-pct') : null;
        const sc = (box && box._pdfZoom && box._pdfZoom.scale) ? box._pdfZoom.scale : 1;
        if (lbl) lbl.textContent = Math.round(sc * 100) + '%';
    };
    const commitZoom = (box, nextScale, focalX, focalY) => {
        const stage = ensureStage(box);
        if (!stage) return;
        const canvases = stage.querySelectorAll('canvas');
        if (!canvases.length) return;
        const st = box._pdfZoom || (box._pdfZoom = { scale: 1, baseW: 0 });
        if (!st.baseW) {
            const w = canvases[0].getBoundingClientRect().width;
            st.baseW = w > 50 ? w : Math.max(260, box.clientWidth - 32);
        }
        const oldScale = st.scale || 1;
        const clamped = Math.max(1, Math.min(3.5, nextScale));
        const rect = box.getBoundingClientRect();
        const fx = typeof focalX === 'number' ? focalX : (rect.left + rect.width / 2);
        const fy = typeof focalY === 'number' ? focalY : (rect.top + rect.height / 2);
        const relX = (fx - rect.left) + box.scrollLeft;
        const relY = (fy - rect.top) + box.scrollTop;
        const ratio = clamped / oldScale;
        st.scale = clamped;
        stage.style.transition = 'none';
        stage.style.transform = '';
        const isCol = window.getComputedStyle(box).flexDirection === 'column';
        if (clamped > 1.02) {
            box.style.alignItems = 'flex-start';
            box.style.justifyContent = 'flex-start';
            stage.style.alignItems = 'flex-start';
        } else {
            box.style.alignItems = isCol ? 'center' : 'flex-start';
            box.style.justifyContent = isCol ? 'flex-start' : 'center';
            stage.style.alignItems = 'center';
        }
        canvases.forEach((c) => {
            if (clamped <= 1.01) {
                c.style.maxWidth = '100%';
                c.style.width = '';
                c.style.flexShrink = '';
            } else {
                c.style.maxWidth = 'none';
                c.style.width = Math.round(st.baseW * clamped) + 'px';
                c.style.flexShrink = '0';
            }
        });
        if (clamped <= 1.01) {
            box.scrollLeft = 0;
        } else {
            box.scrollLeft = Math.max(0, relX * ratio - (fx - rect.left));
            box.scrollTop = Math.max(0, relY * ratio - (fy - rect.top));
        }
        updatePillLabel(box);
    };
    const animateZoomTo = (box, targetScale, focalX, focalY) => {
        const stage = ensureStage(box);
        if (!stage) return;
        const st = box._pdfZoom || (box._pdfZoom = { scale: 1, baseW: 0 });
        if (!st.baseW) {
            const c0 = stage.querySelector('canvas');
            const w = c0 ? c0.getBoundingClientRect().width : 0;
            st.baseW = w > 50 ? w : Math.max(260, box.clientWidth - 32);
        }
        const cur = st.scale || 1;
        const clamped = Math.max(1, Math.min(3.5, targetScale));
        if (Math.abs(clamped - cur) < 0.01) return;
        if (box._zoomAnimTimer) { clearTimeout(box._zoomAnimTimer); box._zoomAnimTimer = null; }
        const rect = box.getBoundingClientRect();
        const fx = typeof focalX === 'number' ? focalX : (rect.left + rect.width / 2);
        const fy = typeof focalY === 'number' ? focalY : (rect.top + rect.height / 2);
        const sRect = stage.getBoundingClientRect();
        const ox = fx - sRect.left;
        const oy = fy - sRect.top;
        const ratio = clamped / cur;
        const tx = ox * (1 - ratio);
        const ty = oy * (1 - ratio);
        stage.style.transition = 'none';
        stage.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
        void stage.offsetWidth;
        stage.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
        stage.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, 0) scale(' + ratio.toFixed(4) + ')';
        box._zoomAnimTimer = setTimeout(() => {
            box._zoomAnimTimer = null;
            commitZoom(box, clamped, fx, fy);
        }, 245);
    };
    const ensureZoomPill = (viewer) => {
        if (!viewer || viewer.querySelector('#sollo-pdf-zoom-pill')) return;
        const pill = document.createElement('div');
        pill.id = 'sollo-pdf-zoom-pill';
        pill.style.cssText = 'position:fixed; right:16px; bottom:calc(20px + env(safe-area-inset-bottom, 0px)); z-index:999999; display:flex; align-items:center; gap:2px; padding:4px 6px; border-radius:999px; background:rgba(15, 23, 42, 0.84); color:#ffffff; box-shadow:0 8px 24px rgba(0, 0, 0, 0.32); font-family:var(--app-font, sans-serif); user-select:none;';
        pill.innerHTML = '<button type="button" id="sollo-pdf-zoom-out" style="width:32px; height:32px; border:none; border-radius:50%; background:transparent; color:#ffffff; font-size:18px; font-weight:700; display:flex; align-items:center; justify-content:center; cursor:pointer;">&#8722;</button><button type="button" id="sollo-pdf-zoom-pct" style="min-width:48px; height:30px; border:none; border-radius:999px; background:rgba(255,255,255,0.12); color:#ffffff; font-size:12px; font-weight:700; padding:0 8px; cursor:pointer;">100%</button><button type="button" id="sollo-pdf-zoom-in" style="width:32px; height:32px; border:none; border-radius:50%; background:transparent; color:#ffffff; font-size:18px; font-weight:700; display:flex; align-items:center; justify-content:center; cursor:pointer;">+</button>';
        pill.onclick = (e) => e.stopPropagation();
        const stepZoom = (delta) => {
            const box = viewer.querySelector('#pdf-preview-content');
            if (!box) return;
            const cur = (box._pdfZoom && box._pdfZoom.scale) ? box._pdfZoom.scale : 1;
            animateZoomTo(box, delta === 0 ? 1 : (cur + delta));
        };
        pill.querySelector('#sollo-pdf-zoom-out').onclick = (e) => { e.stopPropagation(); stepZoom(-0.5); };
        pill.querySelector('#sollo-pdf-zoom-in').onclick = (e) => { e.stopPropagation(); stepZoom(0.5); };
        pill.querySelector('#sollo-pdf-zoom-pct').onclick = (e) => { e.stopPropagation(); stepZoom(0); };
        viewer.appendChild(pill);
    };
    if (typeof MutationObserver !== 'undefined') {
        const watchPdfViewer = (v) => {
            if (!v || v._solloPdfWatched) return;
            v._solloPdfWatched = true;
            if (v.querySelector('#pdf-preview-content canvas')) { ensureZoomPill(v); return; }
            const innerObs = new MutationObserver(() => {
                if (v.querySelector('#pdf-preview-content canvas')) {
                    ensureZoomPill(v);
                    innerObs.disconnect();
                }
            });
            innerObs.observe(v, { childList: true, subtree: true });
        };
        const pdfObs = new MutationObserver((mutations) => {
            for (let i = 0; i < mutations.length; i++) {
                const added = mutations[i].addedNodes;
                for (let j = 0; j < added.length; j++) {
                    if (added[j] && added[j].id === 'in-app-pdf-viewer') watchPdfViewer(added[j]);
                }
            }
        });
        const startPdfObs = () => {
            if (!document.body) return;
            pdfObs.observe(document.body, { childList: true });
            const existing = document.getElementById('in-app-pdf-viewer');
            if (existing) watchPdfViewer(existing);
        };
        if (document.body) startPdfObs();
        else document.addEventListener('DOMContentLoaded', startPdfObs);
    }
    let activeBox = null;
    let activeStage = null;
    let startDist = 0;
    let startScale = 1;
    let liveScale = 1;
    let startMidX = 0;
    let startMidY = 0;
    let startOx = 0;
    let startOy = 0;
    let lastMidX = 0;
    let lastMidY = 0;
    let tapStartX = 0;
    let tapStartY = 0;
    let tapMoved = false;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    document.addEventListener('touchstart', (e) => {
        if (e.target && e.target.closest && e.target.closest('#sollo-pdf-zoom-pill')) return;
        const box = getBox(e.target);
        if (!box) return;
        const viewer = box.closest('#in-app-pdf-viewer');
        if (viewer) ensureZoomPill(viewer);
        if (e.touches.length === 2) {
            const stage = ensureStage(box);
            if (!stage) return;
            if (box._zoomAnimTimer) { clearTimeout(box._zoomAnimTimer); box._zoomAnimTimer = null; }
            activeBox = box;
            activeStage = stage;
            startDist = getDist(e.touches) || 1;
            const st = box._pdfZoom || (box._pdfZoom = { scale: 1, baseW: 0 });
            if (!st.baseW) {
                const c0 = stage.querySelector('canvas');
                const w = c0 ? c0.getBoundingClientRect().width : 0;
                st.baseW = w > 50 ? w : Math.max(260, box.clientWidth - 32);
            }
            startScale = st.scale || 1;
            liveScale = startScale;
            startMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            startMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            lastMidX = startMidX;
            lastMidY = startMidY;
            const sRect = stage.getBoundingClientRect();
            startOx = startMidX - sRect.left;
            startOy = startMidY - sRect.top;
            stage.style.transition = 'none';
            lastTapTime = 0;
        } else if (e.touches.length === 1) {
            tapStartX = e.touches[0].clientX;
            tapStartY = e.touches[0].clientY;
            tapMoved = false;
        }
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
        if (activeBox && activeStage && e.touches.length === 2) {
            e.preventDefault();
            const dist = getDist(e.touches);
            lastMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            lastMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            liveScale = Math.max(1, Math.min(3.5, startScale * (dist / startDist)));
            const ratio = liveScale / startScale;
            const tx = (lastMidX - startMidX) + startOx * (1 - ratio);
            const ty = (lastMidY - startMidY) + startOy * (1 - ratio);
            activeStage.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, 0) scale(' + ratio.toFixed(4) + ')';
            const viewer = activeBox.closest('#in-app-pdf-viewer');
            const lbl = viewer ? viewer.querySelector('#sollo-pdf-zoom-pct') : null;
            if (lbl) lbl.textContent = Math.round(liveScale * 100) + '%';
        } else if (e.touches.length === 1 && !tapMoved) {
            if (Math.hypot(e.touches[0].clientX - tapStartX, e.touches[0].clientY - tapStartY) > 12) tapMoved = true;
        }
    }, { passive: false });
    document.addEventListener('touchend', (e) => {
        if (activeBox && e.touches.length < 2) {
            const b = activeBox;
            const target = liveScale;
            const mx = lastMidX;
            const my = lastMidY;
            activeBox = null;
            activeStage = null;
            commitZoom(b, target, mx, my);
            return;
        }
        if (e.touches.length === 0 && !tapMoved && e.changedTouches && e.changedTouches.length === 1) {
            if (e.target && e.target.closest && e.target.closest('#sollo-pdf-zoom-pill')) return;
            const box = getBox(e.target);
            if (!box) return;
            const now = Date.now();
            const tx = e.changedTouches[0].clientX;
            const ty = e.changedTouches[0].clientY;
            if (now - lastTapTime < 280 && Math.hypot(tx - lastTapX, ty - lastTapY) < 28) {
                lastTapTime = 0;
                const cur = (box._pdfZoom && box._pdfZoom.scale) ? box._pdfZoom.scale : 1;
                animateZoomTo(box, cur > 1.15 ? 1 : 2.2, tx, ty);
            } else {
                lastTapTime = now;
                lastTapX = tx;
                lastTapY = ty;
            }
        }
    }, { passive: true });
})();
(function() {
    if (window._solloExcelPinchZoomBound) return;
    window._solloExcelPinchZoomBound = true;
    const getBox = (t) => (t && t.closest) ? t.closest('#excel-preview-content') : null;
    const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const updateExcelPill = (box) => {
        const viewer = box ? box.closest('#in-app-excel-viewer') : null;
        const lbl = viewer ? viewer.querySelector('#sollo-excel-zoom-pct') : null;
        const sc = (box && box._excelZoomScale) ? box._excelZoomScale : 1;
        if (lbl) lbl.textContent = Math.round(sc * 100) + '%';
    };
    const commitExcelZoom = (box, nextScale, focalX, focalY) => {
        const target = box ? box.firstElementChild : null;
        if (!target) return;
        const oldScale = box._excelZoomScale || 1;
        const clamped = Math.max(0.7, Math.min(2.8, nextScale));
        const rect = box.getBoundingClientRect();
        const fx = typeof focalX === 'number' ? focalX : (rect.left + rect.width / 2);
        const fy = typeof focalY === 'number' ? focalY : (rect.top + rect.height / 2);
        const relX = (fx - rect.left) + box.scrollLeft;
        const relY = (fy - rect.top) + box.scrollTop;
        const ratio = clamped / oldScale;
        box._excelZoomScale = clamped;
        target.style.transition = 'none';
        target.style.transform = '';
        target.style.zoom = String(clamped);
        box.scrollLeft = Math.max(0, relX * ratio - (fx - rect.left));
        box.scrollTop = Math.max(0, relY * ratio - (fy - rect.top));
        updateExcelPill(box);
    };
    const animateExcelZoomTo = (box, targetScale, focalX, focalY) => {
        const target = box ? box.firstElementChild : null;
        if (!target) return;
        const cur = box._excelZoomScale || 1;
        const clamped = Math.max(0.7, Math.min(2.8, targetScale));
        if (Math.abs(clamped - cur) < 0.01) return;
        if (box._excelZoomTimer) { clearTimeout(box._excelZoomTimer); box._excelZoomTimer = null; }
        const rect = box.getBoundingClientRect();
        const fx = typeof focalX === 'number' ? focalX : (rect.left + rect.width / 2);
        const fy = typeof focalY === 'number' ? focalY : (rect.top + rect.height / 2);
        const tRect = target.getBoundingClientRect();
        const ox = fx - tRect.left;
        const oy = fy - tRect.top;
        const ratio = clamped / cur;
        const tx = ox * (1 - ratio);
        const ty = oy * (1 - ratio);
        target.style.transformOrigin = '0 0';
        target.style.transition = 'none';
        target.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
        void target.offsetWidth;
        target.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
        target.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, 0) scale(' + ratio.toFixed(4) + ')';
        box._excelZoomTimer = setTimeout(() => {
            box._excelZoomTimer = null;
            commitExcelZoom(box, clamped, fx, fy);
        }, 225);
    };
    const ensureExcelPill = (viewer) => {
        if (!viewer || viewer.querySelector('#sollo-excel-zoom-pill')) return;
        const pill = document.createElement('div');
        pill.id = 'sollo-excel-zoom-pill';
        pill.style.cssText = 'position:fixed; right:16px; bottom:calc(20px + env(safe-area-inset-bottom, 0px)); z-index:999999; display:flex; align-items:center; gap:2px; padding:4px 6px; border-radius:999px; background:rgba(15, 23, 42, 0.84); color:#ffffff; box-shadow:0 8px 24px rgba(0, 0, 0, 0.32); font-family:var(--app-font, sans-serif); user-select:none;';
        pill.innerHTML = '<button type="button" id="sollo-excel-zoom-out" style="width:32px; height:32px; border:none; border-radius:50%; background:transparent; color:#ffffff; font-size:18px; font-weight:700; display:flex; align-items:center; justify-content:center; cursor:pointer;">&#8722;</button><button type="button" id="sollo-excel-zoom-pct" style="min-width:48px; height:30px; border:none; border-radius:999px; background:rgba(255,255,255,0.12); color:#ffffff; font-size:12px; font-weight:700; padding:0 8px; cursor:pointer;">100%</button><button type="button" id="sollo-excel-zoom-in" style="width:32px; height:32px; border:none; border-radius:50%; background:transparent; color:#ffffff; font-size:18px; font-weight:700; display:flex; align-items:center; justify-content:center; cursor:pointer;">+</button>';
        pill.onclick = (e) => e.stopPropagation();
        const stepZoom = (delta) => {
            const box = viewer.querySelector('#excel-preview-content');
            if (!box) return;
            const cur = box._excelZoomScale || 1;
            animateExcelZoomTo(box, delta === 0 ? 1 : (cur + delta));
        };
        pill.querySelector('#sollo-excel-zoom-out').onclick = (e) => { e.stopPropagation(); stepZoom(-0.35); };
        pill.querySelector('#sollo-excel-zoom-in').onclick = (e) => { e.stopPropagation(); stepZoom(0.35); };
        pill.querySelector('#sollo-excel-zoom-pct').onclick = (e) => { e.stopPropagation(); stepZoom(0); };
        viewer.appendChild(pill);
    };
    if (typeof MutationObserver !== 'undefined') {
        const watchXlViewer = (v) => {
            if (!v || v._solloXlWatched) return;
            v._solloXlWatched = true;
            if (v.querySelector('#excel-preview-content > *')) { ensureExcelPill(v); return; }
            const innerObs = new MutationObserver(() => {
                if (v.querySelector('#excel-preview-content > *')) {
                    ensureExcelPill(v);
                    innerObs.disconnect();
                }
            });
            innerObs.observe(v, { childList: true, subtree: true });
        };
        const xlObs = new MutationObserver((mutations) => {
            for (let i = 0; i < mutations.length; i++) {
                const added = mutations[i].addedNodes;
                for (let j = 0; j < added.length; j++) {
                    if (added[j] && added[j].id === 'in-app-excel-viewer') watchXlViewer(added[j]);
                }
            }
        });
        const startXlObs = () => {
            if (!document.body) return;
            xlObs.observe(document.body, { childList: true });
            const existing = document.getElementById('in-app-excel-viewer');
            if (existing) watchXlViewer(existing);
        };
        if (document.body) startXlObs();
        else document.addEventListener('DOMContentLoaded', startXlObs);
    }
    let activeBox = null;
    let activeTarget = null;
    let startDist = 0;
    let startScale = 1;
    let liveScale = 1;
    let startMidX = 0;
    let startMidY = 0;
    let startOx = 0;
    let startOy = 0;
    let lastMidX = 0;
    let lastMidY = 0;
    let tapStartX = 0;
    let tapStartY = 0;
    let tapMoved = false;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    document.addEventListener('touchstart', (e) => {
        if (e.target && e.target.closest && e.target.closest('#sollo-excel-zoom-pill')) return;
        const box = getBox(e.target);
        if (!box) return;
        const viewer = box.closest('#in-app-excel-viewer');
        if (viewer) ensureExcelPill(viewer);
        if (e.touches.length === 2) {
            const target = box.firstElementChild;
            if (!target) return;
            if (box._excelZoomTimer) { clearTimeout(box._excelZoomTimer); box._excelZoomTimer = null; }
            activeBox = box;
            activeTarget = target;
            startDist = getDist(e.touches) || 1;
            startScale = box._excelZoomScale || 1;
            liveScale = startScale;
            startMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            startMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            lastMidX = startMidX;
            lastMidY = startMidY;
            const tRect = target.getBoundingClientRect();
            startOx = startMidX - tRect.left;
            startOy = startMidY - tRect.top;
            target.style.transformOrigin = '0 0';
            target.style.transition = 'none';
            lastTapTime = 0;
        } else if (e.touches.length === 1) {
            tapStartX = e.touches[0].clientX;
            tapStartY = e.touches[0].clientY;
            tapMoved = false;
        }
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
        if (activeBox && activeTarget && e.touches.length === 2) {
            e.preventDefault();
            lastMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            lastMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            liveScale = Math.max(0.7, Math.min(2.8, startScale * (getDist(e.touches) / startDist)));
            const ratio = liveScale / startScale;
            const tx = (lastMidX - startMidX) + startOx * (1 - ratio);
            const ty = (lastMidY - startMidY) + startOy * (1 - ratio);
            activeTarget.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, 0) scale(' + ratio.toFixed(4) + ')';
            const viewer = activeBox.closest('#in-app-excel-viewer');
            const lbl = viewer ? viewer.querySelector('#sollo-excel-zoom-pct') : null;
            if (lbl) lbl.textContent = Math.round(liveScale * 100) + '%';
        } else if (e.touches.length === 1 && !tapMoved) {
            if (Math.hypot(e.touches[0].clientX - tapStartX, e.touches[0].clientY - tapStartY) > 12) tapMoved = true;
        }
    }, { passive: false });
    document.addEventListener('touchend', (e) => {
        if (activeBox && e.touches.length < 2) {
            const b = activeBox;
            const target = liveScale;
            const mx = lastMidX;
            const my = lastMidY;
            activeBox = null;
            activeTarget = null;
            commitExcelZoom(b, target, mx, my);
            return;
        }
        if (e.touches.length === 0 && !tapMoved && e.changedTouches && e.changedTouches.length === 1) {
            if (e.target && e.target.closest && e.target.closest('#sollo-excel-zoom-pill')) return;
            const box = getBox(e.target);
            if (!box) return;
            const now = Date.now();
            const tx = e.changedTouches[0].clientX;
            const ty = e.changedTouches[0].clientY;
            if (now - lastTapTime < 280 && Math.hypot(tx - lastTapX, ty - lastTapY) < 28) {
                lastTapTime = 0;
                const cur = box._excelZoomScale || 1;
                animateExcelZoomTo(box, cur > 1.15 ? 1 : 1.75, tx, ty);
            } else {
                lastTapTime = now;
                lastTapX = tx;
                lastTapY = ty;
            }
        }
    }, { passive: true });
})();
(function() {
    if (window._solloNativeDownloadPatched) return;
    window._solloNativeDownloadPatched = true;
    const patchDownload = () => {
        if (!window.Utils || typeof window.Utils.downloadFile !== 'function' || window.Utils.downloadFile._solloNativeWrapped) return;
        const origDownload = window.Utils.downloadFile.bind(window.Utils);
        const wrapped = (content, filename, contentType) => {
            if (window.SolloPdfActions && typeof window.SolloPdfActions.isNativeCap === 'function' && window.SolloPdfActions.isNativeCap()) {
                const blob = (content instanceof Blob) ? content : new Blob([content], { type: contentType || 'application/octet-stream' });
                return window.SolloPdfActions.download(blob, filename || 'sollo-export.txt');
            }
            return origDownload(content, filename, contentType);
        };
        wrapped._solloNativeWrapped = true;
        window.Utils.downloadFile = wrapped;
    };
    patchDownload();
    window.addEventListener('DOMContentLoaded', patchDownload);
    setTimeout(patchDownload, 500);
})();
