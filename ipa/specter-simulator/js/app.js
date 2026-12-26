/* ============================================================
 Specter Wallet Simulator — boot
 Waits for the DOM, then hands control to SP.init().
 ============================================================ */
(function () {
 'use strict';

 try {
 var params = new URLSearchParams(window.location.search);
 if (params.get('app') === '1' || params.get('app') === 'true') {
 document.documentElement.classList.add('app-only');
 }
 // Native Capacitor / WKWebView: full-screen app, no fake phone frame
 if (window.Capacitor) {
 document.documentElement.classList.add('app-only');
 }
 } catch (e) { /* noop */ }

 function boot() {
 try {
 if (!window.SP || typeof window.SP.init !== 'function') throw new Error('Core runtime missing');
 window.SP.init();
 } catch (err) {
 var vr = document.getElementById('view-root');
 if (vr) {
 vr.innerHTML = '<div style="padding:32px;text-align:center;color:#f7f6fb;font-family:Inter,sans-serif">' +
 'Specter could not start. Check that all files in <code>js/</code> are present and reload.' +
 '</div>';
 }
 if (window.console && console.error) console.error('[Specter] boot failed', err);
 }
 }

 if (document.readyState === 'loading') {
 document.addEventListener('DOMContentLoaded', boot);
 } else {
 boot();
 }

 if ('serviceWorker' in navigator) {
 window.addEventListener('load', function () {
 navigator.serviceWorker.register('./sw.js').catch(function () {});
 });
 }
})();
