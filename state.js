// state.js
    
// 1. We create the "Brain" (The Proxy State Manager)
window.AppState = new Proxy({
    // These are our starting values
    totalSalesDisplay: '₹0.00',
    businessName: 'SOLLO ENTERPRISES',
    profileName: '',
    profilePhone: '',
    profileEmail: '',
    profileGst: '',
    profileAddress: '',
    profileState: ''
}, {
    // 2. This runs automatically ANY time a value is changed!
    set(target, property, value) {
        // Update the actual data memory
        target[property] = value;
        
        // Go find EVERY HTML element on the screen that has a matching data-bind tag
        const safeProp = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') ? CSS.escape(String(property)) : String(property).replace(/["\\]/g, '\\$&');
        const elements = document.querySelectorAll(`[data-bind="${safeProp}"]`);
        
        // Loop through them and inject the new value automatically
        elements.forEach(el => {
            // 🚨 BUG FIX: Checkboxes use .checked, not .value!
            if (el.type === 'checkbox') {
                if (el.checked !== !!value) el.checked = !!value;
            }
            // If it's a typing box, update the .value
            else if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
                const safeVal = value ?? '';
                if (el.value !== String(safeVal)) el.value = safeVal;
            }
            // If it's just normal text on the screen, update the .innerText
            else {
                const safeVal = value ?? '';
                if (el.innerText !== String(safeVal)) el.innerText = safeVal;
            }
        });
        
        return true; // Tell the browser it was successful
    }
});

// Add this to the very bottom of state.js

// 3. The Global Event Listener (Two-Way Binding)
// This listens to EVERY typing box on the screen automatically
const syncDataBindTarget = (e) => {
    if (!e.target || typeof e.target.getAttribute !== 'function') return;
    const bindProp = e.target.getAttribute('data-bind');
    if (bindProp) {
        const newValue = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        window.AppState[bindProp] = newValue;
    }
};
document.addEventListener('input', syncDataBindTarget);
document.addEventListener('change', syncDataBindTarget);

// ==========================================
// 4. THE ARRAY PROXY ENGINE (Virtual List Binding)
// ==========================================
// This watches a JavaScript array. When you push() or splice() an item, 
// it surgically injects or removes the HTML without wiping the whole list!

window.createObservableArray = function(initialArray, containerId, renderCallback) {
    const container = document.getElementById(containerId);
    
    // Wipe the container clean on initialization
    if (container) container.innerHTML = '';

    return new Proxy(initialArray, {
        get(target, property) {
            const origMethod = target[property];
            
            // Intercept the array.push() method
            if (property === 'push') {
                return function(...args) {
                    const result = origMethod.apply(target, args); // Do the actual array math
                    
                    // Surgically inject all pushed HTML items at the bottom of the list
                    const actualContainer = document.getElementById(containerId);
                    if (actualContainer) {
                        args.forEach(newItem => {
                            const htmlString = renderCallback(newItem);
                            actualContainer.insertAdjacentHTML('beforeend', htmlString);
                        });
                    }
                    return result;
                };
            }
            
            // 🚀 ENTERPRISE UPGRADE: High-Speed Batch Renderer
            // Injects hundreds of items in a single synchronous DocumentFragment so splice() never desyncs!
            if (property === 'pushBatch') {
                return function(itemsArray) {
                    const actualContainer = document.getElementById(containerId);
                    if (actualContainer && Array.isArray(itemsArray)) {
                        const fragment = document.createDocumentFragment();
                        const tempDiv = document.createElement('div');
                        
                        itemsArray.forEach(item => {
                            target.push(item); // Add to the underlying data array quietly
                            tempDiv.innerHTML = renderCallback(item);
                            while (tempDiv.firstChild) {
                                fragment.appendChild(tempDiv.firstChild);
                            }
                        });
                        
                        actualContainer.appendChild(fragment);
                    }
                    return target.length;
                };
            }

            // Intercept the array.splice() method (for deletions)
            if (property === 'splice') {
                return function(...args) {
                    const startIndex = args[0] < 0 ? Math.max(0, target.length + args[0]) : Math.min(args[0], target.length);
                    const deleteCount = args.length < 2 ? (target.length - startIndex) : Math.max(0, Math.min(args[1], target.length - startIndex));
                    const removedItems = origMethod.apply(target, args); // Do the actual array math
                    
                    // Surgically remove JUST the deleted HTML nodes
                    const actualContainer = document.getElementById(containerId);
                    if (actualContainer) {
                        for (let i = 0; i < deleteCount; i++) {
                            // Always remove at startIndex because the DOM shifts up as items are removed
                            if (actualContainer.children[startIndex]) {
                                actualContainer.children[startIndex].remove();
                            }
                        }
                        const itemsToInsert = args.slice(2);
                        if (itemsToInsert.length > 0) {
                            const fragment = document.createDocumentFragment();
                            const tempDiv = document.createElement('div');
                            itemsToInsert.forEach(newItem => {
                                tempDiv.innerHTML = renderCallback(newItem);
                                while (tempDiv.firstChild) {
                                    fragment.appendChild(tempDiv.firstChild);
                                }
                            });
                            const refNode = actualContainer.children[startIndex] || null;
                            actualContainer.insertBefore(fragment, refNode);
                        }
                    }
                    return removedItems;
                };
            }
            
            // Reorder the underlying backing array without re-rendering DOM (used after drag-and-drop)
            if (property === 'moveSilent') {
                return function(fromIndex, toIndex) {
                    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= target.length || toIndex >= target.length) return false;
                    const [moved] = target.splice(fromIndex, 1);
                    target.splice(toIndex, 0, moved);
                    return true;
                };
            }

            // Return standard array properties (like .length or .map) normally
            return origMethod;
        }
    });
};
