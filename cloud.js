// ==========================================
// SOLLO ERP - GOOGLE DRIVE CLOUD SYNC
// ==========================================

const CLIENT_ID = '965559909950-a9g92ipjvdof9s38r4g4c9avkj86lphf.apps.googleusercontent.com';
const SCOPES = 'https://www.googleapis.com/auth/drive.file';
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest';

let tokenClient;
let gapiInited = false;
let gapiLoading = false;
let gisInited = false;
const fetchWithTimeout = async (url, options = {}, timeoutMs = 25000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } catch (err) {
        if (err && err.name === 'AbortError') {
            throw new Error('Cloud request timed out. Check your internet connection and try again.');
        }
        throw err;
    } finally {
        clearTimeout(timer);
    }
};
const escapeDriveQuery = (str) => String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const isAuth401Error = (err) => {
    const code = err && (err.status || (err.result && err.result.error && err.result.error.code));
    return code === 401;
};
const stringifyToBlob = async (data) => {
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
        return new Blob([JSON.stringify(data)], { type: 'application/json' });
    }
    try {
        return await new Promise((resolveWorker, rejectWorker) => {
            const workerCode = 'self.onmessage=function(e){try{self.postMessage({success:true,payload:JSON.stringify(e.data)});}catch(err){self.postMessage({success:false,error:err.message});}};';
            const blobUrl = URL.createObjectURL(new Blob([workerCode], { type: 'application/javascript' }));
            const worker = new Worker(blobUrl);
            worker.onmessage = function(e) {
                if (e.data && e.data.success) resolveWorker(new Blob([e.data.payload], { type: 'application/json' }));
                else rejectWorker(new Error((e.data && e.data.error) || 'Worker stringification failed'));
                worker.terminate();
                URL.revokeObjectURL(blobUrl);
            };
            worker.onerror = function(err) {
                rejectWorker(err);
                worker.terminate();
                URL.revokeObjectURL(blobUrl);
            };
            worker.postMessage(data);
        });
    } catch (workerErr) {
        console.warn('Web Worker JSON stringify fallback triggered:', workerErr);
        return new Blob([JSON.stringify(data)], { type: 'application/json' });
    }
};
const countBackupRecords = (data) => {
    if (!data || typeof data !== 'object') return 0;
    const skip = new Set(['appSettings', 'firms', 'businessProfile', 'trash']);
    return Object.keys(data).reduce((sum, key) => {
        if (skip.has(key) || !Array.isArray(data[key])) return sum;
        return sum + data[key].length;
    }, 0);
};
const compressBackupBlob = async (jsonBlob) => {
    const rawBytes = jsonBlob ? jsonBlob.size : 0;
    if (typeof CompressionStream !== 'undefined' && jsonBlob && typeof jsonBlob.stream === 'function') {
        try {
            const compressedStream = jsonBlob.stream().pipeThrough(new CompressionStream('gzip'));
            const gzBlob = await new Response(compressedStream).blob();
            return { blob: gzBlob, mimeType: 'application/gzip', isGzip: true, rawBytes, finalBytes: gzBlob.size };
        } catch (e) {
            console.warn('Gzip compression fallback to JSON:', e);
        }
    }
    return { blob: jsonBlob, mimeType: 'application/json', isGzip: false, rawBytes, finalBytes: rawBytes };
};
const parseBackupResponse = async (res) => {
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
        if (typeof DecompressionStream === 'undefined') {
            throw new Error('This backup is Gzip-compressed and requires a newer browser or Android System WebView to restore.');
        }
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        const text = await new Response(stream).text();
        return JSON.parse(text);
    }
    return JSON.parse(new TextDecoder('utf-8').decode(bytes));
};

// 1. Initialize Google API Client
window.gapiLoaded = () => {
    if (gapiInited || gapiLoading || typeof gapi === 'undefined') return;
    gapiLoading = true;
    gapi.load('client', async () => {
        try {
            // ENTERPRISE FIX: Wrap the Google API in a shield to prevent ad-blockers from crashing the app!
            await gapi.client.init({ discoveryDocs: [DISCOVERY_DOC] });
            gapiInited = true;
            gapiLoading = false;
            maybeEnableButtons();
        } catch (err) {
            gapiLoading = false;
            console.error("Google API Blocked by Firewall/Ad-Blocker:", err);
            const statusEl = document.getElementById('cloud-status-tab');
            if (statusEl && statusEl.innerText === 'Checking...') {
                statusEl.innerText = navigator.onLine ? 'Cloud Unavailable' : 'Offline (Local)';
                statusEl.style.color = 'var(--md-error)';
                statusEl.style.background = 'rgba(186, 26, 26, 0.1)';
            }
            if (window.Utils) window.Utils.showToast("⚠️ Cloud Sync blocked by your network or ad-blocker!");
        }
    });
};

// 2. Initialize Google Identity Services
window.gisLoaded = () => {
    if (gisInited || typeof google === 'undefined' || !google.accounts || !google.accounts.oauth2) return;
    tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: '', // Defined dynamically at request time
    });
    gisInited = true;
    maybeEnableButtons();
};

const maybeEnableButtons = () => {
    if (gapiInited && gisInited) {
        // 🚨 ENTERPRISE FIX: Trigger the exact pending sync count if the app is ready!
        if (window.app && typeof window.app.checkPendingSyncs === 'function') {
            window.app.checkPendingSyncs();
        } else {
            const statusEl = document.getElementById('cloud-status-tab');
            if (statusEl) {
                statusEl.innerText = 'Google Drive Sync Ready';
                statusEl.style.color = 'var(--md-success)';
                statusEl.style.background = 'rgba(20, 108, 46, 0.1)';
            }
        }
    }
};
window.addEventListener('load', () => {
    if (!gapiInited && typeof gapi !== 'undefined') window.gapiLoaded();
    if (!gisInited && typeof google !== 'undefined' && google.accounts && google.accounts.oauth2) window.gisLoaded();
    setTimeout(() => {
        if (!gapiInited && typeof gapi !== 'undefined') window.gapiLoaded();
        if (!gisInited && typeof google !== 'undefined' && google.accounts && google.accounts.oauth2) window.gisLoaded();
        if (!(gapiInited && gisInited)) {
            const statusEl = document.getElementById('cloud-status-tab');
            if (statusEl && statusEl.innerText === 'Checking...') {
                const isNative = localStorage.getItem('sollo_native_google_connected') === '1';
                statusEl.innerText = navigator.onLine ? (isNative ? 'Auto-Sync Active' : 'Tap Backup to Connect') : (isNative ? 'Offline (Up to Date)' : 'Offline (Local)');
                statusEl.style.color = (navigator.onLine && isNative) ? 'var(--md-success)' : 'var(--md-text-muted)';
                statusEl.style.background = (navigator.onLine && isNative) ? 'rgba(20, 108, 46, 0.1)' : 'rgba(100, 116, 139, 0.14)';
            }
        }
    }, 6000);
});

const Cloud = {
    ensureNativeSilentAuth: async (forceRefresh = false) => {
        if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.GoogleAuth)) return false;
        if (!navigator.onLine || localStorage.getItem('sollo_native_google_connected') !== '1') return false;
        try {
            if (typeof gapi === 'undefined') {
                await new Promise((res) => {
                    const s = document.createElement('script');
                    s.src = 'https://apis.google.com/js/api.js';
                    s.async = true;
                    s.onload = () => res();
                    s.onerror = () => res();
                    document.head.appendChild(s);
                });
            }
            if (!gapiInited && typeof gapi !== 'undefined') {
                await new Promise((res) => gapi.load('client', async () => {
                    try { await gapi.client.init({ discoveryDocs: [DISCOVERY_DOC] }); gapiInited = true; } catch (e) {}
                    res();
                }));
            }
            if (typeof gapi === 'undefined' || !gapi.client) return false;
            const existing = gapi.client.getToken();
            if (!forceRefresh && existing && existing.access_token) {
                gisInited = true;
                return true;
            }
            try { await window.Capacitor.Plugins.GoogleAuth.initialize(); } catch (e) {}
            const ref = await window.Capacitor.Plugins.GoogleAuth.refresh();
            const token = (ref && (ref.accessToken || (ref.authentication && ref.authentication.accessToken))) || '';
            if (!token) return false;
            gapi.client.setToken({ access_token: token });
            if (ref && ref.email) localStorage.setItem('sollo_google_email', ref.email);
            gisInited = true;
            if (typeof Cloud.fetchConnectedEmail === 'function') Cloud.fetchConnectedEmail();
            if (window.UI && typeof window.UI.updateSettingsHealth === 'function') window.UI.updateSettingsHealth();
            return true;
        } catch (err) {
            console.warn('Silent native Google refresh skipped:', err);
            return false;
        }
    },
    authenticate: async (callback) => {
        if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.GoogleAuth) {
            if (!navigator.onLine) {
                if (window.Utils) window.Utils.alertModal("You are offline. Please connect to the internet and try again.", "Offline");
                return;
            }
            try {
                if (window.Utils) window.Utils.showToast("Connecting to Google Drive...");
                if (typeof gapi === 'undefined') {
                    await new Promise((res) => {
                        const s = document.createElement('script');
                        s.src = 'https://apis.google.com/js/api.js';
                        s.async = true;
                        s.onload = () => res();
                        s.onerror = () => res();
                        document.head.appendChild(s);
                    });
                }
                if (!gapiInited && typeof gapi !== 'undefined') {
                    await new Promise((res) => gapi.load('client', async () => {
                        try { await gapi.client.init({ discoveryDocs: [DISCOVERY_DOC] }); gapiInited = true; } catch (e) {}
                        res();
                    }));
                }
                if (typeof gapi === 'undefined' || !gapi.client) {
                    if (window.Utils) window.Utils.alertModal("Could not load Google Drive API. Check your internet and try again.", "Connection Failed");
                    return;
                }
                const existing = gapi.client.getToken();
                if (!existing || !existing.access_token) {
                    const silentOk = await Cloud.ensureNativeSilentAuth(false);
                    if (!silentOk) {
                        try { await window.Capacitor.Plugins.GoogleAuth.initialize(); } catch (e) {}
                        const user = await window.Capacitor.Plugins.GoogleAuth.signIn();
                        const token = user && user.authentication && user.authentication.accessToken;
                        if (!token) throw new Error('No access token returned');
                        gapi.client.setToken({ access_token: token });
                        localStorage.setItem('sollo_native_google_connected', '1');
                        if (user && user.email) localStorage.setItem('sollo_google_email', user.email);
                        if (typeof Cloud.fetchConnectedEmail === 'function') Cloud.fetchConnectedEmail();
                        if (window.UI && typeof window.UI.updateSettingsHealth === 'function') window.UI.updateSettingsHealth();
                    }
                }
                gisInited = true;
                callback();
            } catch (err) {
                console.error("Native Google Auth Error:", err);
                if (window.Utils) window.Utils.alertModal("Google Drive login failed or was cancelled: " + (err && err.message ? err.message : "Auth Error"), "Auth Failed");
            }
            return;
        }
        if (!gapiInited || !gisInited) {
            if (!navigator.onLine) {
                if (window.Utils) window.Utils.alertModal("You are offline. Please connect to the internet and try again.", "Offline");
                return;
            }
            if (window.Utils) window.Utils.showToast("Connecting to Google Drive...");
            const loadExt = (src, checkFn, initFn) => new Promise((res) => {
                if (checkFn()) { initFn(); return res(); }
                const s = document.createElement('script');
                s.src = src;
                s.async = true;
                s.onload = () => { initFn(); res(); };
                s.onerror = () => res();
                document.head.appendChild(s);
            });
            if (!gapiInited) await loadExt('https://apis.google.com/js/api.js', () => typeof gapi !== 'undefined', () => window.gapiLoaded && window.gapiLoaded());
            if (!gisInited) await loadExt('https://accounts.google.com/gsi/client', () => typeof google !== 'undefined' && google.accounts && google.accounts.oauth2, () => window.gisLoaded && window.gisLoaded());
            for (let w = 0; w < 25 && (!gapiInited || !gisInited); w++) {
                await new Promise(r => setTimeout(r, 200));
            }
            if (!gapiInited || !gisInited) {
                if (window.Utils) window.Utils.alertModal("Could not reach Google Drive Services. Please check your internet or ad-blocker and try again.", "Connection Failed");
                return;
            }
        }
        if (gapi.client.getToken() === null) {
            // Prompt the user to log in
            tokenClient.callback = async (resp) => {
                // ENTERPRISE FIX: Gracefully handle aborted logins instead of throwing an unhandled exception that breaks the app!
                if (resp.error !== undefined) {
                    console.error("Google Auth Error:", resp.error);
                    if (window.Utils) window.Utils.alertModal("Google Drive login was cancelled or failed.", "Auth Failed");
                    return; 
                }
                if (typeof Cloud.fetchConnectedEmail === 'function') Cloud.fetchConnectedEmail();
                callback();
            };
            tokenClient.requestAccessToken({ prompt: 'consent' });
        } else {
            // Already logged in
            callback();
            // FIX: Removed Cloud.autoBackup() from here to prevent a massive Race Condition!
            // Running a manual backup and an auto-backup at the exact same millisecond causes Drive API crashes.
        }
    },

    fetchConnectedEmail: async () => {
        if (localStorage.getItem('sollo_google_email')) return;
        try {
            if (typeof gapi === 'undefined' || !gapi.client || !gapi.client.drive || !gapi.client.getToken()) return;
            const aboutRes = await gapi.client.drive.about.get({ fields: 'user(emailAddress)' });
            const email = aboutRes && aboutRes.result && aboutRes.result.user && aboutRes.result.user.emailAddress;
            if (email) {
                localStorage.setItem('sollo_google_email', email);
                if (window.UI && typeof window.UI.updateSettingsHealth === 'function') window.UI.updateSettingsHealth();
            }
        } catch (e) {}
    },
    disconnect: async () => {
        if (window.isCloudSyncing) {
            if (window.Utils) window.Utils.showToast('Cloud sync in progress. Please wait...');
            return;
        }
        if (window.Utils && typeof window.Utils.confirmModal === 'function') {
            const ok = await window.Utils.confirmModal('Disconnect your Google Drive account from this device? Your existing backups on Google Drive will NOT be deleted, and you can sign in with another account anytime.', 'Disconnect', true);
            if (!ok) return;
        }
        try {
            if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.GoogleAuth) {
                try { await window.Capacitor.Plugins.GoogleAuth.initialize(); } catch (e) {}
                await window.Capacitor.Plugins.GoogleAuth.signOut().catch(() => {});
            } else if (typeof google !== 'undefined' && google.accounts && google.accounts.oauth2 && typeof gapi !== 'undefined' && gapi.client && gapi.client.getToken()) {
                const tok = gapi.client.getToken();
                if (tok && tok.access_token) google.accounts.oauth2.revoke(tok.access_token, () => {});
            }
        } catch (e) {}
        if (typeof gapi !== 'undefined' && gapi.client && typeof gapi.client.setToken === 'function') {
            gapi.client.setToken(null);
        }
        localStorage.removeItem('sollo_native_google_connected');
        localStorage.removeItem('sollo_google_email');
        const statusEl = document.getElementById('cloud-status-tab');
        if (statusEl) {
            statusEl.innerText = 'Tap Backup to Connect';
            statusEl.style.color = 'var(--md-text-muted)';
            statusEl.style.background = 'rgba(100, 116, 139, 0.14)';
        }
        if (window.UI && typeof window.UI.updateSettingsHealth === 'function') window.UI.updateSettingsHealth();
        if (window.Utils && typeof window.Utils.alertModal === 'function') {
            await window.Utils.alertModal('Google Drive account disconnected. Tap Backup anytime to sign in with the same or a different Google account.', 'Account Disconnected');
        }
    },
    autoBackup: async () => {
        // Halt if API isn't loaded
        if (!gapiInited || !gisInited) return;
        
        // ENTERPRISE FIX: COMPLETELY KILL THE SILENT TOKEN REQUEST!
        // Google Auth violently interrupts the screen to check accounts even when prompt is set to ''.
        // Auto-backup will now ONLY run if the user is already actively logged in!
        if (gapi.client.getToken() === null) {
            console.warn("Cloud Sync skipped: User not logged in this session.");
            const statusEl = document.getElementById('cloud-status-tab');
            if (statusEl && (statusEl.innerText === 'Sync Up to Date' || statusEl.innerText === 'Google Drive Sync Ready')) {
                statusEl.innerText = 'Tap Backup to Auto-Sync';
                statusEl.style.color = 'var(--md-text-muted)';
                statusEl.style.background = 'rgba(100, 116, 139, 0.14)';
            }
            return; 
        }
        
        const activeFirmId = (window.app && window.app.state && window.app.state.firmId) ? window.app.state.firmId : 'firm1';
        const lastBackup = localStorage.getItem(`sollo_last_backup_${activeFirmId}`);
        const isDirty = localStorage.getItem(`sollo_data_dirty_${activeFirmId}`) === '1' || localStorage.getItem('sollo_data_dirty') === '1';
        const elapsed = lastBackup ? (Date.now() - parseInt(lastBackup, 10)) : Infinity;
        if (lastBackup && !isDirty) return false;
        const triggerSilentRenew = async () => {
            if (!Cloud._autoBackup401Retried && typeof Cloud.ensureNativeSilentAuth === 'function') {
                Cloud._autoBackup401Retried = true;
                const ok = await Cloud.ensureNativeSilentAuth(true);
                if (ok) {
                    return await window.Cloud.autoBackup();
                } else {
                    Cloud._autoBackup401Retried = false;
                    gapi.client.setToken(null);
                    if (window.Utils) window.Utils.showToast("⚠️ Cloud Sync Paused. Tap Backup to reconnect.");
                    const statusEl = document.getElementById('cloud-status-tab');
                    if (statusEl) {
                        statusEl.innerText = 'Sync Paused (Tap Backup)';
                        statusEl.style.color = 'var(--md-error)';
                        statusEl.style.background = 'rgba(186, 26, 26, 0.1)';
                    }
                    return false;
                }
            }
            console.warn("⚠️ Cloud token expired during background sync. Pausing cleanly without popup.");
            Cloud._autoBackup401Retried = false;
            gapi.client.setToken(null);
            if (window.Utils) window.Utils.showToast("⚠️ Cloud Sync Paused. Tap Backup to reconnect.");
            const statusEl = document.getElementById('cloud-status-tab');
            if (statusEl) {
                statusEl.innerText = 'Sync Paused (Tap Backup)';
                statusEl.style.color = 'var(--md-error)';
                statusEl.style.background = 'rgba(186, 26, 26, 0.1)';
            }
        };
        if (!lastBackup || elapsed > 300000) {
            console.log("Triggering silent background auto-backup...");
            try {
                const data = await window.exportDatabase();
                const currentFirmNow = (window.app && window.app.state && window.app.state.firmId) ? window.app.state.firmId : 'firm1';
                if (currentFirmNow !== activeFirmId) return false;
                const localRecordCount = countBackupRecords(data);
                const rawBlob = await stringifyToBlob(data);
                const packed = await compressBackupBlob(rawBlob);
                const backupFileName = `SOLLO_ERP_Backup_${activeFirmId}.json`;
                const metadata = { 'name': backupFileName, 'mimeType': packed.mimeType };
                let finalFileId = localStorage.getItem(`sollo_drive_file_id_${activeFirmId}`);
                let existingRemoteSize = 0;
                let remoteMtime = '';
                if (finalFileId) {
                    try {
                        const metaCheck = await gapi.client.drive.files.get({ fileId: finalFileId, fields: 'id, size, modifiedTime, trashed' });
                        if (metaCheck && metaCheck.result && !metaCheck.result.trashed) {
                            existingRemoteSize = parseInt(metaCheck.result.size || '0', 10) || 0;
                            remoteMtime = metaCheck.result.modifiedTime || '';
                        } else {
                            localStorage.removeItem(`sollo_drive_file_id_${activeFirmId}`);
                            finalFileId = null;
                        }
                    } catch (metaErr) {
                        if (isAuth401Error(metaErr)) { return await triggerSilentRenew(); }
                        const errCode = metaErr && (metaErr.status || (metaErr.result && metaErr.result.error && metaErr.result.error.code));
                        if (errCode === 404) {
                            localStorage.removeItem(`sollo_drive_file_id_${activeFirmId}`);
                            finalFileId = null;
                        } else if (localRecordCount === 0) {
                            console.warn('Auto-backup blocked: local database has 0 records and cloud backup could not be verified.');
                            return false;
                        }
                    }
                }
                if (!finalFileId) {
                    let response = await gapi.client.drive.files.list({
                        q: `name='${escapeDriveQuery(backupFileName)}' and trashed=false`,
                        spaces: 'drive',
                        orderBy: 'modifiedTime desc',
                        fields: 'files(id, size, modifiedTime)'
                    });
                    if (response.result.files.length > 0) {
                        finalFileId = response.result.files[0].id;
                        existingRemoteSize = parseInt(response.result.files[0].size || '0', 10) || 0;
                        remoteMtime = response.result.files[0].modifiedTime || '';
                        localStorage.setItem(`sollo_drive_file_id_${activeFirmId}`, finalFileId);
                        if (response.result.files.length > 1) {
                            for (let i = 1; i < response.result.files.length; i++) {
                                await gapi.client.drive.files.delete({ fileId: response.result.files[i].id }).catch(() => {});
                            }
                        }
                    } else if (localRecordCount === 0) {
                        console.warn('Auto-backup skipped: local database is empty.');
                        return false;
                    } else {
                        const metaRes = await fetchWithTimeout('https://www.googleapis.com/drive/v3/files', {
                            method: 'POST',
                            headers: new Headers({
                                'Authorization': 'Bearer ' + (gapi.client.getToken()?.access_token || ''),
                                'Content-Type': 'application/json'
                            }),
                            body: JSON.stringify(metadata)
                        });
                        if (metaRes.status === 401) { return await triggerSilentRenew(); }
                        if (!metaRes.ok) throw new Error('Drive file creation failed (' + metaRes.status + ')');
                        const metaData = await metaRes.json();
                        finalFileId = metaData.id;
                        localStorage.setItem(`sollo_drive_file_id_${activeFirmId}`, finalFileId);
                    }
                }
                const knownRemoteMtime = localStorage.getItem(`sollo_drive_remote_mtime_${activeFirmId}`) || '';
                const lastBackupMs = parseInt(localStorage.getItem(`sollo_last_backup_${activeFirmId}`) || '0', 10) || 0;
                const remoteMs = remoteMtime ? Date.parse(remoteMtime) : 0;
                const knownMs = knownRemoteMtime ? Date.parse(knownRemoteMtime) : lastBackupMs;
                if (remoteMs && existingRemoteSize > 500 && (!knownMs || (remoteMs - knownMs) > 5000)) {
                    console.warn('Auto-backup paused: newer cloud backup detected from another device.');
                    const statusEl = document.getElementById('cloud-status-tab');
                    if (statusEl) {
                        statusEl.innerText = 'Newer Cloud Backup';
                        statusEl.style.color = '#b45309';
                        statusEl.style.background = 'rgba(245, 158, 11, 0.14)';
                    }
                    return false;
                }
                if (localRecordCount === 0 && existingRemoteSize > 500) {
                    console.warn('Auto-backup blocked: local database has 0 records while cloud backup exists.');
                    return false;
                }
                let uploadRes = await fetchWithTimeout(`https://www.googleapis.com/upload/drive/v3/files/${finalFileId}?uploadType=media&fields=id,modifiedTime`, {
                    method: 'PATCH',
                    headers: new Headers({
                        'Authorization': 'Bearer ' + (gapi.client.getToken()?.access_token || ''),
                        'Content-Type': packed.mimeType
                    }),
                    body: packed.blob
                });
                if (uploadRes.ok) {
                    const uploadedMeta = await uploadRes.json().catch(() => null);
                    Cloud._autoBackup401Retried = false;
                    Cloud._autoBackup404Retried = false;
                    const doneTs = Date.now().toString();
                    if (uploadedMeta && uploadedMeta.modifiedTime) localStorage.setItem(`sollo_drive_remote_mtime_${activeFirmId}`, uploadedMeta.modifiedTime);
                    localStorage.setItem(`sollo_last_backup_${activeFirmId}`, doneTs);
                    localStorage.removeItem(`sollo_data_dirty_${activeFirmId}`);
                    localStorage.setItem('sollo_last_backup', doneTs);
                    localStorage.removeItem('sollo_data_dirty');
                    if (window.app && typeof window.app.checkPendingSyncs === 'function') window.app.checkPendingSyncs();
                    if (window.UI && typeof window.UI.updateSettingsHealth === 'function') window.UI.updateSettingsHealth();
                    return true;
                } else if (uploadRes.status === 404) {
                    localStorage.removeItem(`sollo_drive_file_id_${activeFirmId}`);
                    localStorage.removeItem(`sollo_drive_remote_mtime_${activeFirmId}`);
                    if (!Cloud._autoBackup404Retried) {
                        Cloud._autoBackup404Retried = true;
                        return window.Cloud.autoBackup();
                    }
                    Cloud._autoBackup404Retried = false;
                } else if (uploadRes.status === 401) {
                    return await triggerSilentRenew();
                }
            } catch (e) {
                if (isAuth401Error(e)) {
                    return await triggerSilentRenew();
                }
                console.error("Auto backup failed quietly", e);
            }
        } else if (isDirty) {
            const waitMs = Math.max(5000, (300000 - elapsed) + 2000);
            if (Cloud._deferredSyncTimer) clearTimeout(Cloud._deferredSyncTimer);
            Cloud._deferredSyncTimer = setTimeout(() => {
                if (window.Cloud && typeof window.Cloud.safeAutoSync === 'function') window.Cloud.safeAutoSync();
            }, waitMs);
        }
        return false;
    },

    backup: async () => {
        if (window.isCloudSyncing) {
            if (window.Utils) window.Utils.showToast("Cloud sync already in progress. Please wait...");
            return;
        }
        if (!Cloud._backup404Retried && window.Utils && typeof window.Utils.confirmModal === 'function') {
            const allowBackup = await window.Utils.confirmModal('Upload your latest business data to Google Drive now?', 'Backup Now', false);
            if (!allowBackup) return;
        }
        Cloud.authenticate(async () => {
            if (window.isCloudSyncing) return;
            window.isCloudSyncing = true;
            localStorage.setItem('sollo_sync_lock', Date.now().toString());
            let shouldRetry404 = false;
            window.Utils.showToast("Preparing Backup...");
            try {
                const activeFirmId = (window.app && window.app.state && window.app.state.firmId) ? window.app.state.firmId : 'firm1';
                const data = await window.exportDatabase();
                const currentFirmNow = (window.app && window.app.state && window.app.state.firmId) ? window.app.state.firmId : 'firm1';
                if (currentFirmNow !== activeFirmId) return;
                const localRecordCount = countBackupRecords(data);
                const rawBlob = await stringifyToBlob(data);
                const packed = await compressBackupBlob(rawBlob);
                const backupFileName = `SOLLO_ERP_Backup_${activeFirmId}.json`;
                const metadata = { 'name': backupFileName, 'mimeType': packed.mimeType };
                window.Utils.showToast(packed.isGzip ? "Uploading Compressed Backup..." : "Uploading to Google Drive...");
                let finalFileId = localStorage.getItem(`sollo_drive_file_id_${activeFirmId}`);
                let existingRemoteSize = 0;
                let remoteMtime = '';
                if (finalFileId) {
                    try {
                        const metaCheck = await gapi.client.drive.files.get({ fileId: finalFileId, fields: 'id, size, modifiedTime, trashed' });
                        if (metaCheck && metaCheck.result && !metaCheck.result.trashed) {
                            existingRemoteSize = parseInt(metaCheck.result.size || '0', 10) || 0;
                            remoteMtime = metaCheck.result.modifiedTime || '';
                        } else {
                            localStorage.removeItem(`sollo_drive_file_id_${activeFirmId}`);
                            finalFileId = null;
                        }
                    } catch (metaErr) {
                        if (isAuth401Error(metaErr)) throw metaErr;
                        const errCode = metaErr && (metaErr.status || (metaErr.result && metaErr.result.error && metaErr.result.error.code));
                        if (errCode === 404) {
                            localStorage.removeItem(`sollo_drive_file_id_${activeFirmId}`);
                            finalFileId = null;
                        } else {
                            existingRemoteSize = -1;
                        }
                    }
                }
                if (!finalFileId) {
                    let response = await gapi.client.drive.files.list({
                        q: `name='${escapeDriveQuery(backupFileName)}' and trashed=false`,
                        spaces: 'drive',
                        orderBy: 'modifiedTime desc',
                        fields: 'files(id, size, modifiedTime)'
                    });
                    if (response.result.files.length > 0) {
                        finalFileId = response.result.files[0].id;
                        existingRemoteSize = parseInt(response.result.files[0].size || '0', 10) || 0;
                        remoteMtime = response.result.files[0].modifiedTime || '';
                        localStorage.setItem(`sollo_drive_file_id_${activeFirmId}`, finalFileId);
                        if (response.result.files.length > 1) {
                            for (let i = 1; i < response.result.files.length; i++) {
                                await gapi.client.drive.files.delete({ fileId: response.result.files[i].id }).catch(() => {});
                            }
                        }
                    } else {
                        const metaRes = await fetchWithTimeout('https://www.googleapis.com/drive/v3/files', {
                            method: 'POST',
                            headers: new Headers({
                                'Authorization': 'Bearer ' + (gapi.client.getToken()?.access_token || ''),
                                'Content-Type': 'application/json'
                            }),
                            body: JSON.stringify(metadata)
                        });
                        if (metaRes.status === 401) {
                            gapi.client.setToken(null);
                            if (window.Utils) window.Utils.alertModal("Cloud session expired. Please click Backup again to re-authenticate.", "Session Expired");
                            return;
                        }
                        if (!metaRes.ok) throw new Error('Drive file creation failed (' + metaRes.status + ')');
                        const metaData = await metaRes.json();
                        finalFileId = metaData.id;
                        localStorage.setItem(`sollo_drive_file_id_${activeFirmId}`, finalFileId);
                    }
                }
                const knownRemoteMtime = localStorage.getItem(`sollo_drive_remote_mtime_${activeFirmId}`) || '';
                const lastBackupMs = parseInt(localStorage.getItem(`sollo_last_backup_${activeFirmId}`) || '0', 10) || 0;
                const remoteMs = remoteMtime ? Date.parse(remoteMtime) : 0;
                const knownMs = knownRemoteMtime ? Date.parse(knownRemoteMtime) : lastBackupMs;
                if (localRecordCount === 0 && (existingRemoteSize > 500 || existingRemoteSize === -1) && window.Utils && typeof window.Utils.confirmModal === 'function') {
                    const remoteDesc = existingRemoteSize > 500 ? `an existing cloud backup (${Math.max(1, Math.round(existingRemoteSize / 1024))} KB) was found` : `an existing cloud backup file could not be verified`;
                    const allowOverwrite = await window.Utils.confirmModal(
                        `WARNING: This device has 0 business records, and ${remoteDesc} on Google Drive.\n\nContinuing will OVERWRITE your cloud data with an empty backup. Tap Cancel and use Restore instead.`,
                        "Overwrite Anyway",
                        true
                    );
                    if (!allowOverwrite) {
                        window.Utils.showToast("Backup cancelled safely.");
                        return;
                    }
                } else if (remoteMs && existingRemoteSize > 500 && (!knownMs || (remoteMs - knownMs) > 5000) && window.Utils && typeof window.Utils.confirmModal === 'function') {
                    const allowOverwrite = await window.Utils.confirmModal(
                        `A newer cloud backup from another device was found (${new Date(remoteMs).toLocaleString()}).\n\nContinuing will OVERWRITE those cloud changes. Tap Cancel and use Restore → Smart Merge to combine both devices safely.`,
                        "Overwrite Cloud",
                        true
                    );
                    if (!allowOverwrite) {
                        window.Utils.showToast("Backup cancelled safely.");
                        return;
                    }
                }
                let uploadRes = await fetchWithTimeout(`https://www.googleapis.com/upload/drive/v3/files/${finalFileId}?uploadType=media&fields=id,modifiedTime`, {
                    method: 'PATCH',
                    headers: new Headers({
                        'Authorization': 'Bearer ' + (gapi.client.getToken()?.access_token || ''),
                        'Content-Type': packed.mimeType
                    }),
                    body: packed.blob
                });
                if (uploadRes.ok) {
                    const uploadedMeta = await uploadRes.json().catch(() => null);
                    Cloud._backup404Retried = false;
                    const doneTs = Date.now().toString();
                    if (uploadedMeta && uploadedMeta.modifiedTime) localStorage.setItem(`sollo_drive_remote_mtime_${activeFirmId}`, uploadedMeta.modifiedTime);
                    localStorage.setItem(`sollo_last_backup_${activeFirmId}`, doneTs);
                    localStorage.removeItem(`sollo_data_dirty_${activeFirmId}`);
                    localStorage.setItem('sollo_last_backup', doneTs);
                    localStorage.removeItem('sollo_data_dirty');
                    if (window.app && typeof window.app.checkPendingSyncs === 'function') window.app.checkPendingSyncs();
                    if (window.UI && typeof window.UI.updateSettingsHealth === 'function') window.UI.updateSettingsHealth();
                    const finalKb = Math.max(1, Math.round(packed.finalBytes / 1024));
                    const savedPct = packed.isGzip && packed.rawBytes > 0 ? Math.max(0, Math.round((1 - (packed.finalBytes / packed.rawBytes)) * 100)) : 0;
                    const sizeNote = packed.isGzip ? `\n\nCompressed size: ${finalKb} KB (${savedPct}% smaller via Gzip)` : `\n\nBackup size: ${finalKb} KB`;
                    if (window.Utils) window.Utils.alertModal("Your data has been securely backed up to Google Drive." + sizeNote, "✅ Backup Successful");
                } else {
                    if (uploadRes.status === 404) {
                        localStorage.removeItem(`sollo_drive_file_id_${activeFirmId}`);
                        localStorage.removeItem(`sollo_drive_remote_mtime_${activeFirmId}`);
                        if (!Cloud._backup404Retried) {
                            Cloud._backup404Retried = true;
                            shouldRetry404 = true;
                            return;
                        }
                        Cloud._backup404Retried = false;
                        if (window.Utils) window.Utils.alertModal("Google Drive backup file could not be recreated (404). Please try again.", "Backup Failed");
                        return;
                    }
                    if (uploadRes.status === 401) {
                        gapi.client.setToken(null);
                        if (window.Utils) window.Utils.alertModal("Cloud session expired. Please click Backup again to re-authenticate.", "Session Expired");
                        return;
                    }
                    throw new Error('Upload failed (' + uploadRes.status + ')');
                }
            } catch (e) {
                if (isAuth401Error(e)) {
                    gapi.client.setToken(null);
                    if (window.Utils) window.Utils.alertModal("Cloud session expired. Please click Backup again to re-authenticate.", "Session Expired");
                    return;
                }
                console.error(e);
                if (window.Utils) window.Utils.alertModal("Cloud Backup Failed: " + (e.message || "Connection Error"), "Backup Error");
            } finally {
                window.isCloudSyncing = false;
                localStorage.removeItem('sollo_sync_lock');
                if (shouldRetry404) setTimeout(() => window.Cloud.backup(), 50);
            }
        });
    },

    // ==========================================
    // 🚨 ENTERPRISE UPGRADE: SMART SYNC MERGE ENGINE
    // ==========================================
    smartMerge: async (cloudData) => {
        window.Utils.showToast("Analyzing and Merging Data...");
        const storeNames = Object.keys(cloudData);
        let puts = [];
        let deletes = []; // <-- Added to track items that must die!
        
        const maxAllowedIso = new Date(Date.now() + 300000).toISOString();
        const clampIso = (ts) => (ts && ts > maxAllowedIso) ? maxAllowedIso : (ts || '');

        // 🚨 CRITICAL BUG FIX: The "Zombie Data" Shield!
        // Process the Cloud's Recycle Bin first. If an item was deleted on another device, 
        // we must explicitly delete it from THIS device, otherwise it resurrects!
        const trashedKeys = new Set();
        const localTrashMap = new Map();
        try {
            const localTrash = window.getAllRecords ? await window.getAllRecords('trash') : [];
            localTrash.forEach(tr => {
                if (tr._module && tr.id) {
                    localTrashMap.set(`${tr._module}:${tr.id}`, {
                        id: tr.id,
                        deletedAt: tr._deletedAt || tr._lastModified || ''
                    });
                }
            });
        } catch (e) { console.warn('Could not read local trash'); }
        if (cloudData.trash && Array.isArray(cloudData.trash)) {
            for (let t = 0; t < cloudData.trash.length; t++) {
                const trashedRecord = cloudData.trash[t];
                if (trashedRecord._module && trashedRecord.id) {
                    let localActive = null;
                    try {
                        if (window.getRecordById) localActive = await window.getRecordById(trashedRecord._module, trashedRecord.id);
                    } catch (e) {}
                    const deletedAt = clampIso(trashedRecord._deletedAt || trashedRecord._lastModified || '');
                    const localMod = clampIso((localActive && localActive._lastModified) ? localActive._lastModified : '');
                    if (localActive && localMod && deletedAt && localMod > deletedAt) continue;
                    trashedKeys.add(`${trashedRecord._module}:${trashedRecord.id}`);
                    deletes.push({ store: trashedRecord._module, id: trashedRecord.id });
                    puts.push({ store: 'trash', data: trashedRecord });
                }
            }
        }
        
        for (let i = 0; i < storeNames.length; i++) {
            const storeName = storeNames[i];
            if (storeName === 'appSettings' || storeName === 'trash') continue; // Skip trash here since we just handled it safely!
            
            const cloudRecords = cloudData[storeName];
            if (!Array.isArray(cloudRecords)) continue;
            
            // Get local records safely to compare
            let localRecords = [];
            try {
                if (window.getAllRecords) localRecords = await window.getAllRecords(storeName);
            } catch (e) { console.warn(`Could not read local store: ${storeName}`); }
            
            const localMap = {};
            // 🚨 ENTERPRISE FIX: Fallback to firmId so Business Profiles don't get permanently lost!
            localRecords.forEach(r => { 
                const key = r.id || r.firmId;
                if (key) localMap[key] = r; 
            });
            
            for (let j = 0; j < cloudRecords.length; j++) {
                const cloudRecord = cloudRecords[j];
                const key = cloudRecord.id || cloudRecord.firmId;
                const compositeKey = `${storeName}:${key}`;
                if (!key || trashedKeys.has(compositeKey)) continue;
                if (localTrashMap.has(compositeKey)) {
                    const localTr = localTrashMap.get(compositeKey);
                    const cloudMod = clampIso(cloudRecord._lastModified || '');
                    const localDel = clampIso(localTr.deletedAt || '');
                    if (!cloudMod || !localDel || cloudMod <= localDel) continue;
                    deletes.push({ store: 'trash', id: localTr.id });
                }
                const localRecord = localMap[key];
                if (!localRecord) {
                    puts.push({ store: storeName, data: cloudRecord });
                } else {
                    const cloudTime = clampIso(cloudRecord._lastModified || '');
                    const localTime = clampIso(localRecord._lastModified || '');
                    if (cloudTime > localTime) {
                        puts.push({ store: storeName, data: cloudRecord });
                    }
                }
            }
        }
        if ((puts.length > 0 || deletes.length > 0) && window.executeAtomicBatch) {
            console.log(`Merging ${puts.length} updates and ${deletes.length} deletions from the cloud...`);
            await window.executeAtomicBatch(puts, deletes, true);
            if (window.AppCache) {
                window.AppCache.items = null;
                window.AppCache.ledgers = null;
                window.AppCache.accounts = null;
            }
            const stockTouched = puts.some(p => ['sales', 'purchases', 'expenses', 'adjustments', 'items'].includes(p.store)) || deletes.some(d => ['sales', 'purchases', 'expenses', 'adjustments', 'items'].includes(d.store));
            if (stockTouched && window.app && typeof window.app.recalculateAllStock === 'function') {
                await window.app.recalculateAllStock(true);
            }
        } else {
            console.log("Local database is already perfectly up to date!");
        }
        if (cloudData.appSettings && cloudData.appSettings.length > 0 && cloudData.appSettings[0] && typeof cloudData.appSettings[0] === 'object') {
            const settings = cloudData.appSettings[0];
            const deviceKeys = new Set(['sollo_sync_lock', 'sollo_last_backup', 'sollo_app_pin', 'sollo_pin_fails', 'sollo_pin_cooldown', 'sollo_biometric_enabled', 'sollo_gst_api_key', 'sollo_active_firm', 'sollo_native_google_connected', 'sollo_google_email']);
            Object.keys(settings).forEach(key => {
                if (!deviceKeys.has(key) && !key.startsWith('sollo_drive_file_id_') && !key.startsWith('sollo_drive_remote_mtime_') && !key.startsWith('sollo_last_backup_') && !key.startsWith('sollo_data_dirty_')) {
                    try { localStorage.setItem(key, settings[key]); } catch (e) {}
                }
            });
            console.log("⚙️ App Settings & Themes Restored via Smart Merge!");
        }
    },

    restore: async () => {
        if (window.isCloudSyncing) {
            if (window.Utils) window.Utils.showToast("Cloud sync already in progress. Please wait...");
            return;
        }
        Cloud.authenticate(async () => {
            if (window.isCloudSyncing) return;
            window.isCloudSyncing = true;
            localStorage.setItem('sollo_sync_lock', Date.now().toString());
            window.Utils.showToast("Searching Google Drive...");
            try {
                const activeFirmId = (window.app && window.app.state && window.app.state.firmId) ? window.app.state.firmId : 'firm1';
                const backupFileName = `SOLLO_ERP_Backup_${activeFirmId}.json`;
                let response = await gapi.client.drive.files.list({
                    q: `name = '${escapeDriveQuery(backupFileName)}' and trashed=false`,
                    spaces: 'drive',
                    orderBy: 'modifiedTime desc',
                    fields: 'files(id, name, modifiedTime)'
                });
                if (!response.result.files || response.result.files.length === 0) {
                    response = await gapi.client.drive.files.list({
                        q: `name contains 'SOLLO_ERP_Backup_' and trashed=false`,
                        spaces: 'drive',
                        orderBy: 'modifiedTime desc',
                        fields: 'files(id, name, modifiedTime)'
                    });
                }
                if (!response.result.files || response.result.files.length === 0) {
                    if (window.Utils) await window.Utils.alertModal("No backup found on your Google Drive. Please create a backup first.", "No Backup Found");
                    return;
                }
                const fileId = response.result.files[0].id;
                const foundName = response.result.files[0].name;
                const remoteModTime = response.result.files[0].modifiedTime || '';
                const modDate = new Date(remoteModTime).toLocaleString();
                if (window.Utils) {
                    const isConfirmed = await window.Utils.confirmModal(`Found backup: ${foundName}\nDate: ${modDate}\n\nDo you want to download and restore this cloud backup?`, "Continue", false);
                    if (!isConfirmed) return;
                }
                window.Utils.showToast("Downloading Backup...");
                let fileRes = await fetchWithTimeout(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
                    headers: new Headers({ 'Authorization': 'Bearer ' + (gapi.client.getToken()?.access_token || '') }),
                }, 35000);
                if (fileRes.ok) {
                    let jsonData = await parseBackupResponse(fileRes);
                    const nameFirmMatch = foundName ? foundName.match(/^SOLLO_ERP_Backup_(.+)\.json$/) : null;
                    const fileFirmId = nameFirmMatch ? nameFirmMatch[1] : '';
                    const firmList = (jsonData && Array.isArray(jsonData.firms)) ? jsonData.firms : [];
                    const restoredFirmId = (fileFirmId && firmList.some(f => f && f.id === fileFirmId)) ? fileFirmId : (firmList.some(f => f && f.id === activeFirmId) ? activeFirmId : ((firmList[0] && firmList[0].id) || activeFirmId));
                    const applyRestoredFirm = () => {
                        if (restoredFirmId) {
                            localStorage.setItem('sollo_active_firm', restoredFirmId);
                            if (window.app && window.app.state) window.app.state.firmId = restoredFirmId;
                        }
                    };
                    let usedSmartMerge = false;
                    if (typeof window.importDatabase === 'function' && window.Utils && typeof window.Utils.confirmModal === 'function') {
                        const useSmartMerge = await window.Utils.confirmModal(
                            "Recommended: Use Smart Merge?\n\n• Smart Merge = Keeps newer local edits & syncs deletions\n• Cancel = Choose Full Replace or Abort",
                            "Smart Merge",
                            false
                        );
                        if (useSmartMerge) {
                            usedSmartMerge = true;
                            applyRestoredFirm();
                            await Cloud.smartMerge(jsonData);
                        } else {
                            const confirmFullReplace = await window.Utils.confirmModal(
                                "Do you want to FULL REPLACE all local data with this backup?\n\nWARNING: This permanently overwrites all local data on this device. Tap Cancel to abort safely.",
                                "Full Replace",
                                true
                            );
                            if (!confirmFullReplace) {
                                window.Utils.showToast("Restore cancelled.");
                                return;
                            }
                            applyRestoredFirm();
                            await window.importDatabase(jsonData);
                        }
                    } else {
                        usedSmartMerge = true;
                        applyRestoredFirm();
                        await Cloud.smartMerge(jsonData);
                    }
                    const doneTs = Date.now().toString();
                    localStorage.setItem(`sollo_drive_file_id_${restoredFirmId}`, fileId);
                    if (remoteModTime) localStorage.setItem(`sollo_drive_remote_mtime_${restoredFirmId}`, remoteModTime);
                    if (usedSmartMerge) {
                        localStorage.setItem(`sollo_data_dirty_${restoredFirmId}`, '1');
                        localStorage.setItem('sollo_data_dirty', '1');
                    } else {
                        localStorage.setItem(`sollo_last_backup_${restoredFirmId}`, doneTs);
                        localStorage.removeItem(`sollo_data_dirty_${restoredFirmId}`);
                        localStorage.setItem('sollo_last_backup', doneTs);
                        localStorage.removeItem('sollo_data_dirty');
                    }
                    if (window.Utils && typeof window.Utils.alertModal === 'function') {
                        const modeLabel = usedSmartMerge ? 'Smart Merge' : 'Full Replace';
                        await window.Utils.alertModal('Your Google Drive backup has been restored successfully using ' + modeLabel + '. The app will now restart to apply changes.', '✅ Restore Complete');
                    } else if (window.Utils) {
                        window.Utils.showToast('✅ Restore Successful! Reloading...');
                    }
                    window.location.reload();
                } else {
                    if (fileRes.status === 401) {
                        gapi.client.setToken(null);
                        if (window.Utils) window.Utils.alertModal("Cloud session expired. Please click Restore again to re-authenticate.", "Session Expired");
                        return;
                    }
                    throw new Error('Download failed (' + fileRes.status + ')');
                }
            } catch (e) {
                if (isAuth401Error(e)) {
                    gapi.client.setToken(null);
                    if (window.Utils) window.Utils.alertModal("Cloud session expired. Please click Restore again to re-authenticate.", "Session Expired");
                    return;
                }
                console.error(e);
                if (window.Utils) window.Utils.alertModal("Cloud Sync Failed: " + (e.message || "Connection Error"), "Sync Error");
            } finally {
                window.isCloudSyncing = false;
                localStorage.removeItem('sollo_sync_lock');
            }
        });
    }
};

window.Cloud = Cloud;

// ==========================================
// ENTERPRISE UPGRADE: SILENT BACKGROUND SYNC
// ==========================================
const executeBackgroundBackup = async (bypassLock = false) => {
    if (!window.Cloud || typeof window.Cloud.autoBackup !== 'function') return;
    
    // 🚨 ENTERPRISE UPGRADE: BACKGROUND SYNC API
    // If offline, register a sync event so the Service Worker remembers to do it later!
    if (!navigator.onLine) {
        if ('serviceWorker' in navigator && 'SyncManager' in window) {
            navigator.serviceWorker.ready.then(reg => {
                return reg.sync.register('sollo-auto-backup');
            }).then(() => {
                console.log("☁️ Offline: Background Sync registered for Drive Backup.");
            }).catch(err => {
                console.warn("Background Sync registration skipped:", err);
            });
        }
        return;
    }

    // 🚨 STABILITY FIX: The Cross-Tab Sync Shield!
    // If you have multiple tabs open, this prevents them all from attacking Google Drive at the exact same millisecond!
    if (window.isCloudSyncing) return;
    if (typeof gapi === 'undefined' || !gapi.client || gapi.client.getToken() === null) {
        const silentOk = window.Cloud && typeof window.Cloud.ensureNativeSilentAuth === 'function' ? await window.Cloud.ensureNativeSilentAuth(false) : false;
        if (!silentOk) return;
    }
    const lastSyncAttempt = parseInt(localStorage.getItem('sollo_sync_lock')) || 0;
    if (!bypassLock && Date.now() - lastSyncAttempt < 15000) {
        console.log("☁️ Another tab is already syncing. Yielding to prevent API crash.");
        return; // Another tab claimed the lock less than 15 seconds ago!
    }
    localStorage.setItem('sollo_sync_lock', Date.now().toString());

    // 🚨 ENTERPRISE FIX: The Multi-Thread Sync Shield!
    // Physically locks the local tab engine so it cannot fire multiple simultaneous uploads!
    if (window.isCloudSyncing) return;
    window.isCloudSyncing = true; 

    // 🚨 ENTERPRISE FIX: 60-Second Timeout Fallback
    const safetyUnlock = setTimeout(() => { window.isCloudSyncing = false; }, 60000);

    try {
        const firms = await window.getAllRecords('firms');
        if (firms && firms.length > 0) {
            if (typeof gapi !== 'undefined' && gapi.client && gapi.client.getToken() !== null) {
                await window.Cloud.autoBackup();
            }
        }
    } catch (err) { 
        console.warn("Database not ready for auto-backup yet."); 
    } finally {
        clearTimeout(safetyUnlock);
        // Safely unlock the engine immediately when the process finishes!
        window.isCloudSyncing = false;
        localStorage.removeItem('sollo_sync_lock');
    }
};

// 1. Initial boot backup (Runs 15 seconds after app opens)
setTimeout(executeBackgroundBackup, 15000);

// 2. ENTERPRISE FIX: The "App Switch" Trigger!
// Backgrounding an app kills active fetch streams! We MUST defer the backup until the exact millisecond the user RETURNS to the app!
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        // App is back in focus and network is active. Safe to run background checks!
        if (window.visibilityBackupTimeout) clearTimeout(window.visibilityBackupTimeout);
        window.visibilityBackupTimeout = setTimeout(executeBackgroundBackup, 2000); // 2-second buffer to let the UI render first
    }
});

// 3. (REMOVED) The "Offline Recovery" Trigger was causing a Race Condition! 
// It is now strictly handled by the safe 2-second debouncer in app.js.

// ==========================================
// 🚀 CLOUD ENGINE: GOOGLE DRIVE THROTTLER
// ==========================================
// Prevents Google Drive API rate-limiting by bundling rapid sync requests
if (!window.Cloud) window.Cloud = {};

window.Cloud.syncDebounceTimer = null;
window.Cloud.safeAutoSync = (bypassLock = false) => {
    // If another sync was requested recently, cancel it and restart the 3-second timer
    if (window.Cloud.syncDebounceTimer) clearTimeout(window.Cloud.syncDebounceTimer);
    
    window.Cloud.syncDebounceTimer = setTimeout(() => {
        executeBackgroundBackup(bypassLock);
    }, 3000); 
};
