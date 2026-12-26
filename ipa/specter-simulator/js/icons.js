/* ============================================================
 Specter Wallet Simulator — icon set, token logos, brand marks
 All artwork is original inline SVG. No external assets.
 ============================================================ */
(function () {
 'use strict';

 var PATHS = {
 home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
 swap: '<path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/>',
 activity: '<path d="M3 12h4l2.5-7 5 14 2.5-7h4"/>',
 settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
 eye: '<path d="M2.2 12S5.8 5.5 12 5.5 21.8 12 21.8 12 18.2 18.5 12 18.5 2.2 12 2.2 12Z"/><circle cx="12" cy="12" r="3"/>',
 'eye-off': '<path d="M9.9 4.7A9.7 9.7 0 0 1 12 4.5c6.2 0 9.8 6.5 9.8 6.5a17 17 0 0 1-2.5 3.4"/><path d="M6.4 6.4A16.8 16.8 0 0 0 2.2 11s3.6 6.5 9.8 6.5a9.3 9.3 0 0 0 4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m2 2 20 20"/>',
 search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.4-3.4"/>',
 'chevron-down': '<path d="m6 9 6 6 6-6"/>',
 'chevron-up': '<path d="m18 15-6-6-6 6"/>',
 'chevron-left': '<path d="m15 18-6-6 6-6"/>',
 'chevron-right': '<path d="m9 18 6-6-6-6"/>',
 'arrow-up': '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
 'arrow-down': '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
 'arrow-up-right': '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
 'arrow-down-left': '<path d="M17 7 7 17"/><path d="M17 17H7V7"/>',
 'arrow-left': '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
 'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
 'arrow-down-up': '<path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="m21 8-4-4-4 4"/><path d="M17 4v16"/>',
 plus: '<path d="M12 5v14M5 12h14"/>',
 minus: '<path d="M5 12h14"/>',
 x: '<path d="M18 6 6 18M6 6l12 12"/>',
 copy: '<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
 check: '<path d="M20 6 9 17l-5-5"/>',
 'check-circle': '<circle cx="12" cy="12" r="9.5"/><path d="m8.2 12.2 2.5 2.5 5.2-5.4"/>',
 'x-circle': '<circle cx="12" cy="12" r="9.5"/><path d="m15 9-6 6M9 9l6 6"/>',
 external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
 refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/>',
 trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6M14 11v6"/>',
 pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
 'alert-triangle': '<path d="M10.3 3.9 2.2 17.4A2 2 0 0 0 4 20.4h16a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
 'alert-circle': '<circle cx="12" cy="12" r="9.5"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
 info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
 'credit-card': '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/>',
 wallet: '<path d="M20 12V8a2 2 0 0 0-2-2H5a2 2 0 0 1 0-4h13v4"/><path d="M3 6v12a3 3 0 0 0 3 3h14a2 2 0 0 0 2-2v-5"/><path d="M21 12h-5a2.5 2.5 0 0 0 0 5h5z"/>',
 qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM21 14v.01M14 21h.01M17 21h4v-4"/>',
 shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
 moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
 sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 monitor: '<rect x="2" y="3" width="20" height="14" rx="2.5"/><path d="M8 21h8M12 17v4"/>',
 globe: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19"/><path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19Z"/>',
 bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
 sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
 sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
 filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5Z"/>',
 clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3.2 1.9"/>',
 zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
 upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
 'more-horizontal': '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
 'trending-up': '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
 'trending-down': '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
 coins: '<circle cx="8" cy="8" r="6"/><path d="M18.1 10.4A6 6 0 1 1 10.4 18.1"/><path d="M7 6.5h2.2M7 9.5h2.2M8 5v6"/>',
 banknote: '<rect x="2" y="6" width="20" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
 'circle-help': '<circle cx="12" cy="12" r="9.5"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
 loader: '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>',
 receipt: '<path d="M4 2v20l2.5-1.5L9 22l2.5-1.5L14 22l2.5-1.5L19 22V2l-2.5 1.5L14 2l-2.5 1.5L9 2 6.5 3.5Z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 layers: '<path d="m12 2 10 5-10 5L2 7Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>',
 send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
 user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 palette: '<circle cx="12" cy="12" r="9.5"/><circle cx="8" cy="10" r="1" fill="currentColor"/><circle cx="12" cy="7.5" r="1" fill="currentColor"/><circle cx="16" cy="10" r="1" fill="currentColor"/><path d="M12 21.5a2.5 2.5 0 0 1 0-5c1.4 0 2.2-1 1.6-2.2"/>',
 history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3.2 1.9"/>',
 database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
 gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
 percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
 mail: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="m3.5 7.5 8.5 6 8.5-6"/>',
 'user-plus': '<path d="M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
 'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
 key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.8-8.8M16 7l3 3M13.5 9.5l2 2"/>'
 };

 function icon(name, size, cls) {
 var inner = PATHS[name] || PATHS.info;
 var s = size || 20;
 return '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
 }

 function brandMark(size) {
 var s = size || 26;
 return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">' +
 '<defs><linearGradient id="sp-bm" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">' +
 '<stop stop-color="#D6CCFF"/><stop offset=".5" stop-color="#AB9FF2"/><stop offset="1" stop-color="#7B63EA"/></linearGradient></defs>' +
 '<path d="M16 2.8C9.2 2.8 4 7.6 4 14.2v10.3c0 2.6 3 3.9 4.9 2.2l1.5-1.3c.8-.7 1.9-.7 2.7 0l.9.8c.9.8 2.2.8 3 0l.9-.8c.8-.7 1.9-.7 2.7 0l1.5 1.3c1.9 1.7 4.9.4 4.9-2.2V14.2c0-6.6-5.2-11.4-12-11.4Z" fill="url(#sp-bm)"/>' +
 '<circle cx="11.6" cy="14.2" r="2" fill="#17131F"/><circle cx="20.4" cy="14.2" r="2" fill="#17131F"/>' +
 '<path d="M12.8 18.8c2 1.3 4.4 1.3 6.4 0" stroke="#17131F" stroke-width="1.9" stroke-linecap="round"/>' +
 '</svg>';
 }

 // Provider marks for the auth screens. Apple is a monochrome glyph; Google keeps its
 // official four-colour G so the button reads correctly on the dark surface.
 function appleMark(size, cls) {
 var s = size || 18;
 return '<svg class="brand-svg' + (cls ? ' ' + cls : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' +
 '<path d="M16.7 12.9c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.7-1.8-3.3-1.8-1.4-.1-2.7.8-3.4.8-.7 0-1.8-.8-2.9-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.7-.4 6.7 1.1 8.9.7 1.1 1.6 2.3 2.8 2.2 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.9.7 1.2 0 1.9-1.1 2.7-2.2.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.2-.9-2.2-3.3ZM14.4 5.9c.6-.8 1-1.8.9-2.9-.9 0-2 .6-2.6 1.4-.6.7-1.1 1.8-.9 2.8 1 .1 2-.5 2.6-1.3Z"/>' +
 '</svg>';
 }

 function googleMark(size, cls) {
 var s = size || 18;
 return '<svg class="brand-svg' + (cls ? ' ' + cls : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
 '<path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>' +
 '<path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>' +
 '<path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>' +
 '<path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>' +
 '</svg>';
 }

 var AVATAR_PALETTES = [
 ['#C4B5FD', '#7C5CFF'],
 ['#5EEAD4', '#0EA5E9'],
 ['#F9A8D4', '#F43F5E'],
 ['#FDE68A', '#F97316'],
 ['#A5B4FC', '#6366F1'],
 ['#86EFAC', '#10B981']
 ];

 function avatarSvg(account, size) {
 var s = size || 32;
 var pal = AVATAR_PALETTES[(account && account.avatar) % AVATAR_PALETTES.length] || AVATAR_PALETTES[0];
 var initial = ((account && account.name) || 'S').trim().charAt(0).toUpperCase() || 'S';
 return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
 '<defs><linearGradient id="av-' + s + '-' + ((account && account.avatar) || 0) + '" x1="0" y1="0" x2="1" y2="1">' +
 '<stop stop-color="' + pal[0] + '"/><stop offset="1" stop-color="' + pal[1] + '"/></linearGradient></defs>' +
 '<circle cx="20" cy="20" r="20" fill="url(#av-' + s + '-' + ((account && account.avatar) || 0) + ')"/>' +
 '<circle cx="13" cy="12" r="7" fill="#fff" opacity=".16"/>' +
 '<text x="20" y="26.5" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="17" fill="#fff">' + escapeXml(initial) + '</text>' +
 '</svg>';
 }

 function escapeXml(s) {
 return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 function initials(symbol) {
 var clean = String(symbol || '?').replace(/[^A-Za-z0-9]/g, '');
 return (clean.slice(0, 2) || '?').toUpperCase();
 }

 function tokenLogo(token, size, cls) {
 var s = size || 32;
 var t = token || {};
 var glyph = t.glyph || 'custom';
 var gid = 'tl-' + String(t.id || 'x').replace(/[^A-Za-z0-9_-]/g, '');
 var body = '';
 var bg = '';

 if (glyph === 'sol') {
 bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="0">' +
 '<stop offset="0" stop-color="#9945FF"/><stop offset=".45" stop-color="#8752F3"/><stop offset=".72" stop-color="#1FCFF1"/><stop offset="1" stop-color="#14F195"/></linearGradient></defs>' +
 '<circle cx="20" cy="20" r="20" fill="#0B0B10"/>' +
 '<g fill="url(#' + gid + ')">' +
 '<path d="M13.6 10.6h16.9l-3.7 4.2H9.9z"/>' +
 '<path d="M9.9 17.9h16.9l3.7 4.2H13.6z"/>' +
 '<path d="M13.6 25.2h16.9l-3.7 4.2H9.9z"/>' +
 '</g>';
 } else if (glyph === 'usdc') {
 bg = '<circle cx="20" cy="20" r="20" fill="#2775CA"/>' +
 '<path d="M9.6 15.2a11.6 11.6 0 0 0 0 9.6M30.4 15.2a11.6 11.6 0 0 1 0 9.6" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".72" fill="none"/>' +
 '<text x="20" y="26.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="21" fill="#fff">$</text>';
 } else if (glyph === 'usdt') {
 bg = '<circle cx="20" cy="20" r="20" fill="#26A17B"/>' +
 '<path d="M11.4 11.2h17.2v3.5h-6.8V28h-3.6V14.7h-6.8z" fill="#fff"/>' +
 '<ellipse cx="20" cy="18.4" rx="8.4" ry="2.3" fill="none" stroke="#26A17B" stroke-width="1.5"/>';
 } else if (glyph === 'bonk') {
 bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFC53D"/><stop offset="1" stop-color="#FF7A00"/></linearGradient></defs>' +
 '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
 '<path d="M10.2 18.4 12 9.6l6.1 4.3zM29.8 18.4 28 9.6l-6.1 4.3z" fill="#FFE7B0"/>' +
 '<ellipse cx="20" cy="21.8" rx="8.6" ry="7.6" fill="#FFF4DC"/>' +
 '<circle cx="16.5" cy="20.2" r="1.3" fill="#3B2300"/><circle cx="23.5" cy="20.2" r="1.3" fill="#3B2300"/>' +
 '<ellipse cx="20" cy="23" rx="1.7" ry="1.25" fill="#3B2300"/>' +
 '<path d="M17.6 25.7c1.5 1.1 3.3 1.1 4.8 0" stroke="#3B2300" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
 } else if (glyph === 'jup') {
 bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#9945FF"/><stop offset=".55" stop-color="#5B7CFA"/><stop offset="1" stop-color="#14F195"/></linearGradient></defs>' +
 '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
 '<path d="M9.8 17.8 11.6 9.9l6 4h4.8l6-4 1.8 7.9c0 6.3-4.4 10.6-10.2 10.6S9.8 24.1 9.8 17.8z" fill="#fff"/>' +
 '<path d="M15.2 19.6c.9-1 2.3-1 3.2 0M21.6 19.6c.9-1 2.3-1 3.2 0" stroke="#2A1B48" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
 '<path d="M18.3 22.7h3.4l-1.7 2.1z" fill="#2A1B48"/>';
 } else if (glyph === 'ray') {
 bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7C5CFF"/><stop offset="1" stop-color="#22B8F5"/></linearGradient></defs>' +
 '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
 '<path d="M20 8.8 31 28.4H9z" fill="#fff" opacity=".96"/>' +
 '<path d="M20 16.2 25.4 25.4H14.6z" fill="#4F5BEA"/>';
 } else if (glyph === 'wif') {
 bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFC2DC"/><stop offset="1" stop-color="#F472B6"/></linearGradient></defs>' +
 '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
 '<path d="M10.4 16.6c.5-4.7 4.5-7.7 9.6-7.7s9.1 3 9.6 7.7c-3-1.3-6-2-9.6-2s-6.6.7-9.6 2z" fill="#E0418A"/>' +
 '<path d="M12 18.4 10.2 13l5.4 2zM28 18.4l1.8-5.4-5.4 2z" fill="#9A6A44"/>' +
 '<ellipse cx="20" cy="22.8" rx="7.8" ry="6.9" fill="#FFF7EC"/>' +
 '<circle cx="16.8" cy="21.3" r="1.25" fill="#2A1608"/><circle cx="23.2" cy="21.3" r="1.25" fill="#2A1608"/>' +
 '<ellipse cx="20" cy="24" rx="1.6" ry="1.15" fill="#2A1608"/>' +
 '<path d="M17.8 26.1c1.3.9 3.1.9 4.4 0" stroke="#2A1608" stroke-width="1" fill="none" stroke-linecap="round"/>';
 } else if (glyph === 'btc') {
  bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#F7931A"/><stop offset="1" stop-color="#FFB347"/></linearGradient></defs>' +
  '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
  '<circle cx="20" cy="20" r="16.1" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>' +
  '<text x="20" y="26.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="24" fill="#fff">₿</text>';
  } else if (glyph === 'eth') {
  bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#627EEA"/><stop offset="1" stop-color="#2A3CA8"/></linearGradient></defs>' +
  '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
  '<path d="M20 11.4 26.8 20.2 20 29.6 13.2 20.2z" fill="#fff" opacity=".97"/>' +
  '<path d="M20 11.4 16.2 17.2 20 21.4l3.8-4.2z" fill="#DCE3FF"/>' +
  '<path d="M20 29.6 16.2 22.8 20 18.6l3.8 4.2z" fill="#B4C1F4"/>';
  } else if (glyph === 'xrp') {
  bg = '<circle cx="20" cy="20" r="20" fill="#00AEEF"/>' +
  '<text x="20" y="25.4" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="15" fill="#fff" letter-spacing="-.3">XRP</text>';
  } else if (glyph === 'doge') {
  bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8247E5"/><stop offset="1" stop-color="#3B82F6"/></linearGradient></defs>' +
  '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
  '<text x="20" y="25.2" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="12.5" fill="#fff" letter-spacing="-.2">DOGE</text>';
  } else if (glyph === 'bnb') {
  bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#F0B90B"/><stop offset="1" stop-color="#F7C948"/></linearGradient></defs>' +
  '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
  '<text x="20" y="25.2" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="13.5" fill="#2A1B00" letter-spacing="-.2">BNB</text>';
  } else {
 var cA = t.colorA || '#AB9FF2';
 var cB = t.colorB || '#7C5CFF';
 var label = initials(t.symbol);
 var fs = label.length > 1 ? 14.5 : 18;
 bg = '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + escapeXml(cA) + '"/><stop offset="1" stop-color="' + escapeXml(cB) + '"/></linearGradient></defs>' +
 '<circle cx="20" cy="20" r="20" fill="url(#' + gid + ')"/>' +
 '<circle cx="13" cy="11.5" r="8" fill="#fff" opacity=".14"/>' +
 '<text x="20" y="' + (label.length > 1 ? 25 : 26) + '" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="' + fs + '" fill="#fff" letter-spacing="-.5">' + escapeXml(label) + '</text>';
 }

 return '<svg class="token-svg' + (cls ? ' ' + cls : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' + body + bg + '</svg>';
 }

 /* Deterministic, decorative QR-looking block. NOT a real QR code. */
 function fakeQr(address, size) {
 var n = 25;
 var grid = [];
 var r, c;
 for (r = 0; r < n; r++) { grid.push([]); for (c = 0; c < n; c++) grid[r].push(false); }
 function finder(r0, c0) {
 for (var rr = 0; rr < 7; rr++) {
 for (var cc = 0; cc < 7; cc++) {
 var border = rr === 0 || rr === 6 || cc === 0 || cc === 6;
 var core = rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4;
 if (r0 + rr < n && c0 + cc < n) grid[r0 + rr][c0 + cc] = border || core;
 }
 }
 }
 finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
 // timing lines + reserve
 for (var i = 8; i < n - 8; i++) { grid[6][i] = i % 2 === 0; grid[i][6] = i % 2 === 0; }
 function hash(str) {
 var h = 2166136261 >>> 0;
 for (var k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); }
 return h >>> 0;
 }
 function reserved(rr, cc) {
 if ((rr < 9 && cc < 9) || (rr < 9 && cc > n - 10) || (rr > n - 10 && cc < 9)) return true;
 if (rr === 6 || cc === 6) return true;
 return false;
 }
 for (r = 0; r < n; r++) {
 for (c = 0; c < n; c++) {
 if (reserved(r, c)) continue;
 var h = hash(address + '|' + r + '|' + c);
 var bit = ((h >>> 7) & 1) === 1;
 var align = (r === 16 || r === 17 || r === 18) && (c === 16 || c === 17 || c === 18) && (r !== 17 || c !== 17);
 grid[r][c] = bit || align;
 }
 }
 var rects = '';
 for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (grid[r][c]) rects += '<rect x="' + (c + 2) + '" y="' + (r + 2) + '" width="1" height="1"/>';
 var px = size || 168;
 return '<svg class="qr-svg" width="' + px + '" height="' + px + '" viewBox="0 0 29 29" role="img" aria-label="Decorative address pattern (not scannable)">' +
 '<rect width="29" height="29" rx="2.4" fill="#fff"/><g fill="#141118">' + rects + '</g></svg>';
 }

 window.SpecterIcons = {
 icon: icon,
 brandMark: brandMark,
 appleMark: appleMark,
 googleMark: googleMark,
 avatarSvg: avatarSvg,
 tokenLogo: tokenLogo,
 fakeQr: fakeQr,
 escapeXml: escapeXml,
 PATHS: PATHS,
 AVATAR_PALETTES: AVATAR_PALETTES
 };
})();
