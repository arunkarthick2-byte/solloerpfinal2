// A reusable component for your Menu and Report cards
class SolloNavCard extends HTMLElement {
    // This runs the moment the tag appears on screen
    connectedCallback() {
        // We read the custom attributes you type into the HTML tag
        const esc = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        const title = esc(this.getAttribute('title') || 'Menu Item');
        const subtitle = esc(this.getAttribute('subtitle') || 'Tap to view');
        const icon = esc(this.getAttribute('icon') || 'chevron_right');
        const safeCssColor = (val, fallback) => /^[#a-zA-Z0-9(),.\s%-]+$/.test(String(val || '').trim()) ? esc(String(val).trim()) : fallback;
        const iconColor = safeCssColor(this.getAttribute('icon-color'), 'var(--md-primary)');
        const iconBg = safeCssColor(this.getAttribute('icon-bg'), 'rgba(0, 97, 164, 0.1)');
        const action = esc(this.getAttribute('onclick-action') || '');
        const onclickAttr = action ? ` onclick="${action}"` : '';
        // We inject your exact existing HTML structure, dynamically inserting the variables!
        this.innerHTML = `
            <div class="m3-card tap-target" style="display: flex; align-items: center; gap: 16px; padding: 16px; margin: 0; border-bottom: 1px solid var(--md-outline-variant);"${onclickAttr}>
                <div class="icon-circle" style="background: ${iconBg}; color: ${iconColor}; width: 40px; height: 40px;">
                    <span class="material-symbols-outlined" style="font-size: 20px;">${icon}</span>
                </div>
                <div style="flex: 1;">
                    <strong style="font-size:15px; color: var(--md-on-surface);">${title}</strong>
                    <small style="display:block; color: var(--md-text-muted); margin-top: 2px;">${subtitle}</small>
                </div>
                <span class="material-symbols-outlined" style="color: var(--md-text-muted);">chevron_right</span>
            </div>
        `;
    }
}
// Tell the browser this new tag exists!
if (!customElements.get('sollo-nav-card')) {
    customElements.define('sollo-nav-card', SolloNavCard);
}
