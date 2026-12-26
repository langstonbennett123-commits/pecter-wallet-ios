/* ============================================================
 Specter Wallet Simulator — core runtime
 State boot, formatters, UI state, toasts, theme, market glue,
 and the render scheduler shared by views/overlays/actions.
 ============================================================ */
(function () {
 'use strict';

 var SP = window.SP = window.SP || {};
 var C = window.SpecterCharts;
 var Store = window.SpecterStore;
 var Engine = window.SpecterEngine;

 SP.CURRENCIES = {
 USD: { code: 'USD', symbol: '$', rate: 1, name: 'US Dollar', decimals: 2 },
 EUR: { code: 'EUR', symbol: '€', rate: 0.92, name: 'Euro', decimals: 2 },
 GBP: { code: 'GBP', symbol: '£', rate: 0.79, name: 'British Pound', decimals: 2 },
 JPY: { code: 'JPY', symbol: '¥', rate: 151.2, name: 'Japanese Yen', decimals: 0 },
 AUD: { code: 'AUD', symbol: 'A$', rate: 1.52, name: 'Australian Dollar', decimals: 2 },
 CAD: { code: 'CAD', symbol: 'C$', rate: 1.37, name: 'Canadian Dollar', decimals: 2 }
 };

 SP.NETWORKS = {
 'mainnet-beta': { label: 'Mainnet Beta', short: 'Mainnet', desc: 'Default network label' },
 'devnet': { label: 'Devnet', short: 'Devnet', desc: ' developer network label' },
 'testnet': { label: 'Testnet', short: 'Testnet', desc: ' test network label' },
 'localnet': { label: 'Localnet', short: 'Localnet', desc: ' local validator label' }
 };

 SP.LOCK_TIMERS = {
 'never': 'Never',
 '5m': 'After 5 minutes',
 '15m': 'After 15 minutes',
 '1h': 'After 1 hour'
 };

 SP.SLIPPAGE_PRESETS = [0.1, 0.5, 1.0, 2.0];

 SP.ACTIVITY_FILTERS = [
 { key: 'all', label: 'All' },
 { key: 'sent', label: 'Sent' },
 { key: 'received', label: 'Received' },
 { key: 'swaps', label: 'Swaps' },
 { key: 'buys', label: 'Buys' },
 { key: 'sells', label: 'Sells' }
 ];

 SP.TX_TYPES = [
 { value: 'receive', label: 'Receive' },
 { value: 'send', label: 'Send' },
 { value: 'swap', label: 'Swap' },
 { value: 'buy', label: 'Buy' },
 { value: 'sell', label: 'Sell' },
 { value: 'airdrop', label: 'Airdrop' }
 ];

 SP.COLOR_PRESETS = [
 ['#AB9FF2', '#7C5CFF'], ['#22D3EE', '#2563EB'], ['#4ADE80', '#059669'],
 ['#FBBF24', '#F97316'], ['#F472B6', '#DB2777'], ['#F87171', '#B91C1C']
 ];

 /* ---------- small utils ---------- */

 SP.esc = function (s) {
 return String(s == null ? '' : s)
 .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
 .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
 };
 SP.attr = function (s) { return SP.esc(s); };
 SP.icon = function (name, size, cls) { return window.SpecterIcons.icon(name, size, cls); };
 SP.brandMark = function (size) { return window.SpecterIcons.brandMark(size); };
 SP.appleMark = function (size) { return window.SpecterIcons.appleMark(size); };
 SP.googleMark = function (size) { return window.SpecterIcons.googleMark(size); };
 SP.tokenLogo = function (token, size, cls) { return window.SpecterIcons.tokenLogo(token, size, cls); };
 SP.avatarSvg = function (size) { return window.SpecterIcons.avatarSvg(SP.state.account, size); };

 SP.num = function (v) {
 if (typeof v === 'number') return v;
 var s = String(v == null ? '' : v).replace(/,/g, '').trim();
 if (s === '' || s === '-' || s === '.' || s === '-.') return NaN;
 return Number(s);
 };

 SP.sanitizeDecimal = function (raw, allowNeg) {
 var s = String(raw == null ? '' : raw).replace(/,/g, '').replace(/[^\d.\-]/g, '');
 var neg = !!allowNeg && s.trim().charAt(0) === '-';
 s = s.replace(/-/g, '');
 var parts = s.split('.');
 s = parts.shift() + (parts.length ? '.' + parts.join('').slice(0, 12) : '');
 if (s.charAt(0) === '.') s = '0' + s;
 s = s.replace(/^0+(?=\d)/, '');
 return (neg ? '-' : '') + s;
 };

 SP.finite = function (n, fb) { n = Number(n); return isFinite(n) ? n : (fb || 0); };
 SP.round = function (n, dp) { var m = Math.pow(10, dp || 0); return Math.round((Number(n) + Number.EPSILON) * m) / m; };
 SP.clamp = function (n, lo, hi) { return Math.min(hi, Math.max(lo, n)); };

 SP.uid = function (p) { return p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };

 /* ---------- currency + number formatting ---------- */

 SP.cur = function () {
 var code = (SP.state && SP.state.settings && SP.state.settings.currency) || 'USD';
 return SP.CURRENCIES[code] || SP.CURRENCIES.USD;
 };
 SP.convert = function (usd) { return SP.finite(usd, 0) * SP.cur().rate; };

 SP.fmtFiat = function (usd, opts) {
 opts = opts || {};
 var c = SP.cur();
 var v = SP.convert(usd);
 var dec = opts.decimals != null ? opts.decimals : c.decimals;
 var useCompact = opts.compact != null ? opts.compact : false;
 try {
 return new Intl.NumberFormat('en-US', {
 style: 'currency', currency: c.code,
 minimumFractionDigits: useCompact ? 0 : dec,
 maximumFractionDigits: useCompact ? 1 : dec,
 notation: useCompact ? 'compact' : 'standard'
 }).format(v);
 } catch (e) {
 return c.symbol + v.toFixed(dec);
 }
 };

 SP.fmtFiatUSD = function (usd, opts) {
 opts = opts || {};
 var dec = opts.decimals != null ? opts.decimals : 2;
 var v = SP.finite(usd, 0);
 try {
 return new Intl.NumberFormat('en-US', {
 style: 'currency', currency: 'USD',
 minimumFractionDigits: dec, maximumFractionDigits: dec
 }).format(v);
 } catch (e) { return '$' + v.toFixed(dec); }
 };

 SP.fmtSignedFiat = function (usd, opts) {
 var v = SP.finite(usd, 0);
 var abs = SP.fmtFiat(Math.abs(v), opts);
 var sign = v > 0 ? '+' : (v < 0 ? '-' : '');
 return sign + abs;
 };

 SP.fmtFee = function (usd) {
 var v = Math.abs(SP.finite(usd, 0));
 if (v > 0 && v < 0.01) return '<' + SP.fmtFiat(0.01);
 return SP.fmtFiat(v, { decimals: v === 0 ? 2 : Math.min(4, SP.cur().decimals) });
 };

 SP.fmtPrice = function (usd) {
 var c = SP.cur();
 var v = SP.convert(usd);
 if (!(v > 0)) return c.symbol + (0).toFixed(2);
 if (v >= 1000) {
 return new Intl.NumberFormat('en-US', { style: 'currency', currency: c.code, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
 }
 if (v >= 1) {
 return new Intl.NumberFormat('en-US', { style: 'currency', currency: c.code, minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(v);
 }
 if (v >= 0.01) {
 return new Intl.NumberFormat('en-US', { style: 'currency', currency: c.code, minimumFractionDigits: 4, maximumFractionDigits: 4 }).format(v);
 }
 var s = Number(v.toPrecision(3)).toFixed(Math.max(0, Math.min(12, Math.ceil(-Math.log10(v)) + 2)));
 return c.symbol + s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
 };

 SP.fmtAmount = function (n, opts) {
 opts = opts || {};
 n = SP.finite(n, 0);
 var compact = opts.compact != null ? opts.compact : !!(SP.state && SP.state.settings && SP.state.settings.compact);
 if (compact) {
 try {
 return new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 4 }).format(n);
 } catch (e) { /* fallthrough */ }
 }
 var abs = Math.abs(n);
 if (abs > 0 && abs < 0.000001) return '<0.000001';
 var maxDp = opts.maxDp != null ? opts.maxDp : (abs >= 1000 ? 2 : (abs >= 1 ? 4 : (abs >= 0.001 ? 6 : 9)));
 try {
 return new Intl.NumberFormat('en-US', { maximumFractionDigits: maxDp }).format(n);
 } catch (e) { return String(n); }
 };

 SP.fmtCompact = function (n) {
 n = SP.finite(n, 0);
 try {
 return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n);
 } catch (e) { return String(n); }
 };

 SP.fmtPct = function (p, opts) {
 opts = opts || {};
 p = SP.finite(p, 0);
 var abs = Math.abs(p);
 var dp = opts.dp != null ? opts.dp : 2;
 if (opts.noSign) return abs.toFixed(dp) + '%';
 return (p > 0 ? '+' : (p < 0 ? '-' : '')) + abs.toFixed(dp) + '%';
 };

 SP.fmtPctPlain = function (p) {
 p = SP.finite(p, 0);
 return p.toFixed(2) + '%';
 };

 SP.signClass = function (n) { return n > 0 ? 'pos' : (n < 0 ? 'neg' : 'muted'); };

 /* ---------- time formatting ---------- */

 SP.fmtDateTime = function (ts) {
 var d = new Date(ts);
 try {
 return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
 } catch (e) { return d.toLocaleString(); }
 };

 SP.fmtDateShort = function (ts) {
 var d = new Date(ts);
 try {
 return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
 } catch (e) { return d.toDateString(); }
 };

 SP.fmtTimeOnly = function (ts) {
 var d = new Date(ts);
 try {
 return new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
 } catch (e) { return d.toTimeString().slice(0, 5); }
 };

 SP.dayKey = function (ts) {
 var d = new Date(ts);
 return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
 };

 SP.dayLabel = function (ts) {
 var now = new Date();
 var d = new Date(ts);
 var today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
 var that = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
 var diff = Math.round((today - that) / 86400000);
 if (diff === 0) return 'Today';
 if (diff === 1) return 'Yesterday';
 var sameYear = now.getFullYear() === d.getFullYear();
 try {
 return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric' }).format(d);
 } catch (e) { return SP.fmtDateShort(ts); }
 };

 SP.timeAgo = function (ts) {
 var s = Math.max(0, Math.round((Date.now() - ts) / 1000));
 if (s < 5) return 'just now';
 if (s < 60) return s + 's ago';
 var m = Math.round(s / 60);
 if (m < 60) return m + 'm ago';
 var h = Math.round(m / 60);
 if (h < 24) return h + 'h ago';
 var d = Math.round(h / 24);
 return d + 'd ago';
 };

 SP.toLocalInput = function (ts) {
 var d = new Date(ts);
 function p(n) { return (n < 10 ? '0' : '') + n; }
 return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
 };

 SP.fromLocalInput = function (str) {
 if (!str) return NaN;
 var t = new Date(str).getTime();
 return isFinite(t) ? t : NaN;
 };

 /* ---------- addresses & tokens ---------- */

 SP.shortAddr = function (addr, n) {
 addr = String(addr || '');
 n = n || 6;
 if (addr.length <= n * 2 + 1) return addr;
 return addr.slice(0, n) + '…' + addr.slice(-4);
 };

 SP.token = function (id) { return Engine.findToken(SP.state, id); };

 SP.tokenList = function () {
 return SP.state.tokens.slice().sort(function (a, b) {
 return (b.balance * b.price) - (a.balance * a.price);
 });
 };

 SP.portfolioValue = function () { return Engine.portfolioValue(SP.state); };

 SP.portfolioSeries = function (range) {
 return C.portfolioSeries(SP.state.tokens, range || SP.state.activeRange);
 };

 SP.tokenSeries = function (token, range) {
 return C.tokenSeries(token, range || SP.state.activeRange);
 };

 SP.rangeMeta = function (key) {
 return C.RANGE_BY_KEY[key] || C.RANGE_BY_KEY['1D'];
 };

 SP.rangeChange = function (token, range) {
 return SP.finite(token && token.ranges && token.ranges[range], 0);
 };

 SP.txSymbol = function (tx, leg) {
 if (!tx) return '?';
 if (tx.type === 'swap') {
 var l = leg === 'out' ? tx.swapOut : tx.swapIn;
 if (l && l.tokenId) {
 var tk = SP.token(l.tokenId);
 if (tk) return tk.symbol;
 }
 return (l && l.symbol) || '?';
 }
 if (tx.tokenId) {
 var t = SP.token(tx.tokenId);
 if (t) return t.symbol;
 }
 return tx.symbol || '?';
 };

 SP.txIcon = function (tx) {
 if (!tx) return 'receipt';
 switch (tx.type) {
 case 'receive': return 'arrow-down-left';
 case 'airdrop': return 'gift';
 case 'send': return 'arrow-up-right';
 case 'swap': return 'swap';
 case 'buy': return 'plus';
 case 'sell': return 'minus';
 default: return 'receipt';
 }
 };

 SP.txTitle = function (tx) {
 var sym = SP.txSymbol(tx);
 switch (tx.type) {
 case 'receive': return 'Received ' + sym;
 case 'airdrop': return 'Airdrop: ' + sym;
 case 'send': return 'Sent ' + sym;
 case 'buy': return 'Bought ' + sym;
 case 'sell': return 'Sold ' + sym;
 case 'swap': return 'Swapped ' + SP.txSymbol(tx, 'in') + ' for ' + SP.txSymbol(tx, 'out');
 default: return 'Transaction';
 }
 };

 SP.txFlow = function (tx) {
 // Returns signed fiat flow for the account (USD), and a direction class.
 if (!tx) return { fiat: 0, dir: 'neutral' };
 switch (tx.type) {
 case 'receive':
 case 'airdrop':
 case 'sell':
 return { fiat: SP.finite(tx.usdValue, 0), dir: 'in' };
 case 'send':
 case 'buy':
 return { fiat: -SP.finite(tx.usdValue, 0), dir: 'out' };
 case 'swap':
 return { fiat: 0, dir: 'neutral' };
 default:
 return { fiat: 0, dir: 'neutral' };
 }
 };

 SP.txTokenIds = function (tx) {
 if (!tx) return [];
 if (tx.type === 'swap') return [tx.swapIn && tx.swapIn.tokenId, tx.swapOut && tx.swapOut.tokenId].filter(Boolean);
 return tx.tokenId ? [tx.tokenId] : [];
 };

 /* ---------- swap quote ---------- */

 SP.swapQuote = function () {
 var s = SP.ui.swap;
 var from = SP.token(s.fromId);
 var to = SP.token(s.toId);
 var amountIn = SP.num(s.fromAmount);
 var valid = from && to && from.id !== to.id && isFinite(amountIn) && amountIn > 0;
 var usdIn = valid ? amountIn * from.price : 0;
 var amountOut = valid ? (usdIn / to.price) : 0;
 var rate = from && to && to.price > 0 ? from.price / to.price : 0;
 var balance = from ? from.balance : 0;
 var insufficient = valid && balance + 1e-12 < amountIn;
 var slip = SP.clamp(SP.finite(SP.state.settings.slippage, 0.5), 0.01, 50);
 var minReceived = amountOut * (1 - slip / 100);
 var impact = 0;
 if (valid) {
 var mcap = Math.max(1, to.price * to.supply);
 impact = (usdIn / mcap) * 100;
 }
 var fee = Engine.networkFee(SP.state);
 return {
 from: from, to: to, amountIn: amountIn, amountOut: amountOut, rate: rate, usdIn: usdIn,
 usdOut: valid ? amountOut * to.price : 0, balance: balance, insufficient: insufficient,
 valid: !!valid, slippage: slip, minReceived: minReceived, impact: impact, feeUSD: fee
 };
 };

 /* ---------- UI state ---------- */

 SP.defaultNewToken = function (source) {
 return {
 name: '', symbol: '', price: '', balance: '', change24h: '',
 colorA: '#AB9FF2', colorB: '#7C5CFF', source: source || 'home', error: ''
 };
 };

 SP.defaultTxDraft = function () {
 return {
 type: 'receive', tokenId: 'sol', toTokenId: 'usdc', amount: '', outAmount: '',
 status: 'confirmed', timestamp: SP.toLocalInput(Date.now()), memo: '', applyBalances: true, error: ''
 };
 };

 SP.defaultSendForm = function (tokenId) {
 return { tokenId: tokenId || (SP.state.tokens[0] && SP.state.tokens[0].id) || 'sol', amount: '', recipient: '', memo: '', step: 'form', processing: false, error: '' };
 };
 SP.defaultBuyForm = function (tokenId) {
 return { tokenId: tokenId || 'sol', spend: '250', step: 'form', processing: false, error: '' };
 };
 SP.defaultSellForm = function (tokenId) {
 return { tokenId: tokenId || 'sol', amount: '', step: 'form', processing: false, error: '' };
 };
 SP.defaultReceiveForm = function (tokenId) {
 return { tokenId: tokenId || 'sol', amount: '1.5' };
 };

 SP.parseRoute = function (hash) {
 var h = String(hash || '').replace(/^#\/?/, '');
 var parts = h.split('/').filter(Boolean);
 var name = parts[0] || 'home';
 var allowed = ['home', 'token', 'swap', 'activity', 'settings', 'simulate'];
 if (allowed.indexOf(name) < 0) return { name: 'home', id: null };
 if (name === 'token') {
 var id = '';
 try { id = decodeURIComponent(parts[1] || ''); } catch (e) { id = parts[1] || ''; }
 return { name: 'token', id: id || null };
 }
 return { name: name, id: null };
 };

 SP.routeHash = function (route) {
 if (!route || route.name === 'home') return '#/home';
 if (route.name === 'token') return '#/token/' + encodeURIComponent(route.id || '');
 return '#/' + route.name;
 };

 SP.ui = {
 booting: true,
 authed: true,
 authEpoch: 0,
 auth: null,
 route: { name: 'home', id: null },
 modal: null,
 lastModalSig: null,
 homeSearchOpen: false,
 homeSearch: '',
 activityFilter: 'all',
 activitySearchOpen: false,
 activitySearch: '',
 swap: { fromId: 'sol', toId: 'usdc', fromAmount: '', slippageOpen: false, customSlippage: '' },
 forms: {
 send: { tokenId: 'sol', amount: '', recipient: '', memo: '', step: 'form', processing: false, error: '' },
 buy: { tokenId: 'sol', spend: '250', step: 'form', processing: false, error: '' },
 sell: { tokenId: 'sol', amount: '', step: 'form', processing: false, error: '' },
 receive: { tokenId: 'sol', amount: '1.5' }
 },
 newToken: { name: '', symbol: '', price: '', balance: '', change24h: '', colorA: '#AB9FF2', colorB: '#7C5CFF', source: 'home', error: '' },
 pickerSearch: '',
 sim: {
 expanded: null, drafts: {}, history: null, historyDraft: null,
 totalInput: '', totalError: '', cashInput: '', cashError: '',
 txDraft: { type: 'receive', tokenId: 'sol', toTokenId: 'usdc', amount: '', outAmount: '', status: 'confirmed', timestamp: '', memo: '', applyBalances: true, error: '' },
 txEdit: null, txError: ''
 },
 scrollMem: {},
 pendingImport: null,
 lastLiveErrorAt: 0,
 _chartSigs: {},
 _saveWarned: false,
 _sessionAlerts: {}
 };

 SP.AUTH_STEPS = ['login', 'signup', 'forgot', 'verify', 'newpass'];

 // Single auth view state machine: login -> signup/forgot -> verify -> (signup home | newpass).
 SP.defaultAuthState = function (step) {
 var s = step || 'login';
 if (SP.AUTH_STEPS.indexOf(s) < 0) s = 'login';
 return {
 step: s,
 intent: '',
 email: '', password: '', confirm: '',
 pendingEmail: '',
 resetToken: '',
 devCode: '',
 code: ['', '', '', ''],
 submitting: false,
 success: false,
 error: '',
 notice: '', noticeKind: '',
 fieldErrors: {},
 resendAt: 0,
 codeExpiresAt: 0
 };
 };

 SP.freshAuthUi = function (step) {
 SP.ui.auth = SP.defaultAuthState(step || 'login');
 return SP.ui.auth;
 };

 // Login notices shown when the gate is reached from a live session.
 SP.AUTH_NOTICES = {
 manual: { text: 'Wallet locked. Sign in again to continue.', kind: 'lock' },
 timeout: { text: 'Locked after inactivity. Sign in again to continue.', kind: 'lock' },
 expired: { text: 'Session expired. Sign in again to continue.', kind: 'clock' },
 signout: { text: 'Signed out. Your portfolio is saved on this device.', kind: 'check' }
 };

 SP.freshUi = function () {
 var u = SP.ui;
 u.homeSearch = '';
 u.homeSearchOpen = false;
 u.activityFilter = 'all';
 u.activitySearch = '';
 u.activitySearchOpen = false;
 u.swap = { fromId: (SP.state.tokens[0] && SP.state.tokens[0].id) || 'sol', toId: '', fromAmount: '', slippageOpen: false, customSlippage: '' };
 u.forms.send = SP.defaultSendForm();
 u.forms.buy = SP.defaultBuyForm();
 u.forms.sell = SP.defaultSellForm();
 u.forms.receive = SP.defaultReceiveForm();
 u.newToken = SP.defaultNewToken('home');
 u.sim.expanded = null;
 u.sim.drafts = {};
 u.sim.history = null;
 u.sim.historyDraft = null;
 u.sim.totalInput = '';
 u.sim.totalError = '';
 u.sim.cashInput = '';
 u.sim.cashError = '';
 u.sim.txDraft = SP.defaultTxDraft();
 u.sim.txDraft.timestamp = SP.toLocalInput(Date.now());
 u.sim.txEdit = null;
 u.sim.txError = '';
 u.pendingImport = null;
 u._chartSigs = {};
 };

 /* ---------- theme / DOM settings ---------- */

 SP.effectiveTheme = function () {
 var t = SP.state.settings.theme;
 if (t === 'system') {
 try {
 return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
 } catch (e) { return 'dark'; }
 }
 return t === 'light' ? 'light' : 'dark';
 };

 SP.applySettingsToDom = function () {
 var app = document.getElementById('app');
 if (!app) return;
 var authed = SP.ui.authed !== false;
 var eff = SP.effectiveTheme();
 // The auth gate is always dark, regardless of the saved app theme.
 app.dataset.theme = authed ? eff : 'dark';
 app.dataset.reduce = SP.state.settings.reduceMotion ? 'true' : 'false';
 document.documentElement.dataset.theme = authed ? eff : 'dark';
 var stage = document.getElementById('stage');
 if (stage && stage.classList) stage.classList.toggle('is-auth', !authed);
 var meta = document.querySelector('meta[name="theme-color"]');
 if (!meta) {
 meta = document.createElement('meta');
 meta.name = 'theme-color';
 document.head.appendChild(meta);
 }
 meta.content = !authed ? '#121212' : (eff === 'light' ? '#f5f3fb' : '#131218');
 };

 var viewportBound = false;

 // Keeps mobile browsers honest when the keyboard opens or toolbars slide.
 SP.syncViewport = function () {
 var h = window.innerHeight || 0;
 try {
 var vv = window.visualViewport;
 if (vv && vv.height && (!h || vv.height < h)) h = vv.height;
 } catch (e) { /* noop */ }
 if (h > 0) document.documentElement.style.setProperty('--app-height', Math.round(h) + 'px');
 };

 SP.bindViewport = function () {
 SP.syncViewport();
 if (viewportBound) return;
 viewportBound = true;
 window.addEventListener('resize', SP.syncViewport);
 window.addEventListener('orientationchange', SP.syncViewport);
 try {
 if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
 window.visualViewport.addEventListener('resize', SP.syncViewport);
 }
 } catch (e) { /* visualViewport unavailable — CSS dvh still applies */ }
 };

 /* ---------- toasts ---------- */

 SP.toast = function (message, type, opts) {
 opts = opts || {};
 var root = document.getElementById('toast-root');
 if (!root) return;
 type = type || 'info';
 while (root.children.length >= 3) root.removeChild(root.firstElementChild);
 var map = { success: 'check-circle', error: 'alert-circle', warn: 'alert-triangle', info: 'info' };
 var el = document.createElement('div');
 el.className = 'toast toast-' + type + ' ' + type;
 el.setAttribute('role', type === 'error' ? 'alert' : 'status');
 el.innerHTML = '<span class="toast-ic">' + SP.icon(map[type] || 'info', 14) + '</span><span class="toast-msg">' + SP.esc(message) + '</span>';
 root.appendChild(el);
 var ms = opts.duration || (type === 'error' ? 3800 : 2800);
 setTimeout(function () {
 el.classList.add('leaving');
 setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
 }, ms);
 };

 /* ---------- clipboard ---------- */

 SP.copy = function (text, message) {
 var done = function (ok) {
 if (ok) SP.toast(message || 'Copied', 'success');
 else SP.toast('Copy failed — select and copy manually', 'error');
 };
 if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
 navigator.clipboard.writeText(String(text)).then(function () { done(true); }, function () { done(SP.legacyCopy(text)); });
 } else {
 done(SP.legacyCopy(text));
 }
 };

 SP.legacyCopy = function (text) {
 try {
 var ta = document.createElement('textarea');
 ta.value = String(text);
 ta.setAttribute('readonly', '');
 ta.style.position = 'fixed';
 ta.style.left = '-9999px';
 ta.style.top = '0';
 document.body.appendChild(ta);
 ta.select();
 ta.setSelectionRange(0, ta.value.length);
 var ok = document.execCommand('copy');
 document.body.removeChild(ta);
 return ok;
 } catch (e) { return false; }
 };

 /* ---------- persistence + market glue ---------- */

 SP.commit = function () {
 var ok = Store.save(SP.state);
 if (!ok && !SP.ui._saveWarned) {
 SP.ui._saveWarned = true;
 SP.toast('Local storage unavailable — changes last for this session only', 'warn');
 }
 return ok;
 };

 SP.setMarketStatus = function (status, message, opts) {
 opts = opts || {};
 if (SP.state.marketMode !== 'live' && status !== 'idle') return;
 var live = SP.state.live;
 var prevStatus = live.status;
 live.status = status;
 live.message = message || '';
 if (status === 'loading' || status === 'error') live.lastAttempt = Date.now();
 if (status === 'error') {
 if (opts.notify) {
 SP.ui.lastLiveErrorAt = Date.now();
 SP.toast(message || 'Live market data unavailable — keeping last prices', 'warn', { duration: 3600 });
 }
 }
 if (SP.ui.booting) return;
 if (prevStatus !== status || status === 'error') SP.render();
 };

 SP.applyLivePrices = function (updates, meta) {
 if (SP.state.marketMode !== 'live') return;
 var at = (meta && meta.at) || Date.now();
 var alerts = [];
 SP.state.tokens.forEach(function (t) {
 if (!t.cgId) return;
 var u = updates[t.cgId];
 if (!u) return;
 var price = Number(u.usd);
 if (!isFinite(price) || price <= 0) return;
 var prevAlerted = SP.ui._sessionAlerts[t.id];
 t.price = price;
 if (u.change != null && isFinite(u.change)) {
 var chg = SP.clamp(u.change, -99, 1e6);
 var crossed = Math.abs(chg) >= 5 && !prevAlerted;
 t.ranges['1D'] = Math.round(chg * 100) / 100;
 if (crossed) {
 SP.ui._sessionAlerts[t.id] = true;
 alerts.push(t.symbol + (chg >= 0 ? ' is up ' : ' is down ') + Math.abs(chg).toFixed(1) + '% in 24h');
 }
 }
 });
 SP.state.live.status = 'ok';
 SP.state.live.lastSuccess = at;
 SP.state.live.lastAttempt = at;
 SP.state.live.message = '';
 SP.commit();
 if (SP.state.settings.notifications.priceAlerts && alerts.length) {
 SP.toast(alerts[0] + ' · live market', alerts[0].indexOf('up') >= 0 ? 'success' : 'warn', { duration: 3400 });
 }
 SP.render();
 };

 SP.startMarket = function () {
 window.SpecterMarket.start({
 getState: function () { return SP.state; },
 onPrices: SP.applyLivePrices,
 onStatus: SP.setMarketStatus
 });
 };

 SP.stopMarket = function () {
 window.SpecterMarket.stop();
 SP.state.live = { status: 'idle', lastSuccess: SP.state.live.lastSuccess || 0, lastAttempt: 0, message: '' };
 };

 SP.refreshLive = function () {
 if (SP.state.marketMode !== 'live') return;
 window.SpecterMarket.refreshNow();
 };

 SP.isLiveLoading = function () {
 return SP.state.marketMode === 'live' && SP.state.live.status === 'loading';
 };

 SP.liveBadge = function () {
 if (SP.state.marketMode !== 'live') return { cls: 'manual', label: 'Manual' };
 if (SP.state.live.status === 'ok') return { cls: 'live', label: 'Live' };
 if (SP.state.live.status === 'error') return { cls: 'error', label: 'Live · offline' };
 return { cls: 'loading', label: 'Live · syncing' };
 };

 /* ---------- local auth session glue ---------- */

 function authApi() { return window.SpecterAuth || null; }

 SP.checkAutoLock = function () {
 var A = authApi();
 if (!A || !SP.ui || SP.ui.booting || SP.ui.authed === false) return;
 var session = A.getSession();
 if (!session) { SP.lockApp('timeout'); return; }
 if (typeof A.isSessionExpired === 'function' && A.isSessionExpired()) { SP.lockApp('expired'); return; }
 if (typeof A.isIdleExpired === 'function' && A.isIdleExpired(SP.state.settings.lockTimer)) SP.lockApp('timeout');
 };

 // Closes the gate: clears the session, stops live polling and returns to login.
 SP.lockApp = function (reason) {
 var A = authApi();
 if (!A) return;
 try { A.clearSession(); } catch (e) { /* session storage unavailable */ }
 try { if (typeof A.clearChallenge === 'function') A.clearChallenge(); } catch (eC) { /* no challenge to clear */ }
 SP.stopMarket();
 SP.ui.authed = false;
 SP.ui.authEpoch = (SP.ui.authEpoch || 0) + 1;
 SP.ui.modal = null;
 SP.ui.lastModalSig = null;
 SP.ui.pendingImport = null;
 SP.ui.scrollMem['auth:main'] = 0;
 // Fields always start blank so the reference placeholders show; notices still explain the lock.
 SP.freshAuthUi('login');
 var notice = SP.AUTH_NOTICES[reason];
 if (notice) { SP.ui.auth.notice = notice.text; SP.ui.auth.noticeKind = notice.kind; }
 SP.ui.route = { name: 'home', id: null };
 var hash = SP.routeHash(SP.ui.route);
 if (window.location.hash && window.location.hash !== hash) {
 try { window.history.replaceState(null, '', hash); } catch (e3) { /* file:// may refuse history writes */ }
 }
 SP.render();
 };

 // Opens the wallet after a successful sign-in / sign-up / local reset.
 SP.onAuthSuccess = function (kind) {
 var A = authApi();
 SP.ui.authed = true;
 SP.ui.modal = null;
 SP.ui.lastModalSig = null;
 SP.freshUi();
 SP.freshAuthUi('login');
 if (SP.state.settings.hideOnOpen) SP.state.settings.hideBalances = true;
 if (A && typeof A.touchSession === 'function') A.touchSession();
 SP.ui.route = { name: 'home', id: null };
 var hash = SP.routeHash(SP.ui.route);
 if (window.location.hash !== hash) {
 try { window.history.pushState(null, '', hash); } catch (e) { window.location.hash = hash; }
 }
 SP.render();
 if (SP.state.marketMode === 'live') SP.startMarket();
 if (kind === 'signup') SP.toast('Local profile created — welcome to Specter', 'success');
 else if (kind === 'reset' || kind === 'forgot') SP.toast('Password updated — signed in', 'success');
 else SP.toast('Signed in to your local workspace', 'success');
 };

 var authWatchStarted = false;
 var lastActivityPing = 0;

 function noteActivity() {
 if (!SP.ui || SP.ui.booting || SP.ui.authed === false) return;
 SP.checkAutoLock();
 if (SP.ui.authed === false) return;
 var now = Date.now();
 if (now - lastActivityPing < 5000) return;
 lastActivityPing = now;
 var A = authApi();
 if (A && typeof A.touchSession === 'function') A.touchSession();
 }

 function onAuthVisibility() {
 if (document.visibilityState === 'visible') {
 SP.checkAutoLock();
 } else if (SP.ui && SP.ui.authed !== false) {
 // Mark the moment the tab was left; returning later counts from here.
 var A = authApi();
 if (A && typeof A.touchSession === 'function') A.touchSession();
 }
 }

 function onAuthFocus() {
 if (SP.ui && SP.ui.authed !== false) SP.checkAutoLock();
 }

 SP.startAuthWatch = function () {
 if (authWatchStarted) return;
 authWatchStarted = true;
 document.addEventListener('pointerdown', noteActivity, { passive: true, capture: true });
 document.addEventListener('keydown', noteActivity, { passive: true, capture: true });
 window.addEventListener('focus', onAuthFocus);
 document.addEventListener('visibilitychange', onAuthVisibility);
 setInterval(function () {
 if (SP.ui && !SP.ui.booting && SP.ui.authed !== false) SP.checkAutoLock();
 }, 10000);
 };

 /* ---------- render scheduler ---------- */

 SP._pendingTimers = [];

 SP.later = function (fn, ms) {
 var id = setTimeout(function () {
 var i = SP._pendingTimers.indexOf(id);
 if (i >= 0) SP._pendingTimers.splice(i, 1);
 fn();
 }, ms);
 SP._pendingTimers.push(id);
 return id;
 };

 SP.clearTimers = function () {
 SP._pendingTimers.forEach(function (id) { clearTimeout(id); });
 SP._pendingTimers = [];
 };

 SP.render = function () {
 var viewRoot = document.getElementById('view-root');
 var overlayRoot = document.getElementById('overlay-root');
 if (!viewRoot || !overlayRoot) return;

 if (SP.ui.booting) {
 overlayRoot.innerHTML = '';
 SP.ui.lastModalSig = null;
 return;
 }

 SP.applySettingsToDom();

 // Snapshot focus + caret + scroll so live re-renders never yank the user's place.
 var ae = document.activeElement;
 var fk = ae && ae.dataset ? ae.dataset.fk : null;
 var selStart = null, selEnd = null;
 if (fk) {
 try { selStart = ae.selectionStart; selEnd = ae.selectionEnd; } catch (e) { selStart = selEnd = null; }
 }
 var scrolled = document.querySelectorAll('[data-scroll-key]');
 for (var i = 0; i < scrolled.length; i++) {
 SP.ui.scrollMem[scrolled[i].dataset.scrollKey] = scrolled[i].scrollTop;
 }

 if (SP.ui.authed === false) {
 SP.ui.modal = null;
 SP.ui.lastModalSig = null;
 }

 viewRoot.innerHTML = window.SpecterViews.renderScreen();
 overlayRoot.innerHTML = SP.ui.authed !== false && SP.ui.modal ? window.SpecterOverlays.renderOverlay() : '';

 // Restore scroll
 var after = document.querySelectorAll('[data-scroll-key]');
 for (var j = 0; j < after.length; j++) {
 var key = after[j].dataset.scrollKey;
 if (SP.ui.scrollMem[key] != null) after[j].scrollTop = SP.ui.scrollMem[key];
 }

 // Restore focus/caret unless a new modal just opened.
 var sig = SP.ui.modal ? window.SpecterOverlays.modalSig(SP.ui.modal) : null;
 var justOpened = sig !== SP.ui.lastModalSig;
 SP.ui.lastModalSig = sig;

 if (justOpened && SP.ui.modal) {
 var auto = overlayRoot.querySelector('[data-autofocus]');
 if (auto && typeof auto.focus === 'function') {
 try { auto.focus({ preventScroll: true }); } catch (e) { auto.focus(); }
 if (auto.select && auto.dataset && auto.dataset.select === 'true') { try { auto.select(); } catch (e2) { /* noop */ } }
 }
 } else if (fk) {
 var el = document.querySelector('[data-fk="' + String(fk).replace(/"/g, '\\"') + '"]');
 if (el && el !== document.activeElement) {
 try { el.focus({ preventScroll: true }); } catch (e3) { /* noop */ }
 if (selStart != null && typeof el.setSelectionRange === 'function') {
 try { el.setSelectionRange(selStart, selEnd == null ? selStart : selEnd); } catch (e4) { /* noop */ }
 }
 }
 }
 };

 SP.chartAnimate = function (id, sig) {
 var prev = SP.ui._chartSigs[id];
 SP.ui._chartSigs[id] = sig;
 return prev !== sig;
 };

 SP.mask = function (value) {
 return SP.state.settings.hideBalances ? value : value;
 };

 /* ---------- boot ---------- */

 SP.init = function () {
 var loaded = Store.load();
 SP.state = loaded.state;
 if (SP.state.settings.hideOnOpen) SP.state.settings.hideBalances = true;

 SP.ui.route = SP.parseRoute(window.location.hash);

 // Initial swap pair
 var ids = SP.state.tokens.map(function (t) { return t.id; });
 SP.ui.swap.fromId = ids.indexOf('sol') >= 0 ? 'sol' : (ids[0] || 'sol');
 SP.ui.swap.toId = ids.indexOf('usdc') >= 0 && SP.ui.swap.fromId !== 'usdc' ? 'usdc' : (ids.filter(function (x) { return x !== SP.ui.swap.fromId; })[0] || '');
 SP.ui.sim.txDraft.timestamp = SP.toLocalInput(Date.now());

 if (!window.SpecterViews || !window.SpecterOverlays) {
 SP.ui.booting = false;
 var vr = document.getElementById('view-root');
 if (vr) vr.innerHTML = '<div style="padding:32px;text-align:center;color:#f7f6fb;font-family:Inter,sans-serif">Specter failed to load its view modules. Check that all files in <code>js/</code> are present.</div>';
 return;
 }

 if (window.SpecterActions && typeof window.SpecterActions.attach === 'function') {
 window.SpecterActions.attach();
 }

 SP.bindViewport();

 function finishBoot() {
 SP.later(function () {
 SP.ui.booting = false;
 SP.render();
 if (SP.ui.authed !== false) {
 if (SP.state.marketMode === 'live') SP.startMarket();
 if (loaded.recovered) {
 SP.toast('Saved data was unreadable — restored a fresh simulation', 'warn', { duration: 4000 });
 } else if (loaded.fresh) {
 // First boot: gentle hint that everything is editable.
 SP.later(function () { SP.toast('Welcome to Specter — all data stays local. Edit anything in Simulation Studio.', 'info', { duration: 4200 }); }, 700);
 }
 }
 // First-paint history fix: ensure a timestamp draft exists.
 if (!SP.ui.sim.txDraft.timestamp) SP.ui.sim.txDraft.timestamp = SP.toLocalInput(Date.now());
 SP.startAuthWatch();
 }, 560);
 }

 // Restores the local session (if any) and decides whether the gate shows.
 function resolveBootAuth(profile) {
 var A = authApi();
 if (!A) {
 SP.ui.authed = true;
 SP.applySettingsToDom();
 finishBoot();
 return;
 }
 SP.freshAuthUi('login');
 SP.ui.authEpoch = 1;
 try { if (typeof A.clearChallenge === 'function') A.clearChallenge(); } catch (eCh) { /* nothing pending at boot */ }
 var session = null;
 try { session = A.getSession(); } catch (e) { session = null; }
 var reason = '';
 if (session) {
 if (typeof A.isSessionExpired === 'function' && A.isSessionExpired(session)) {
 A.clearSession(); session = null; reason = 'expired';
 } else if (typeof A.isIdleExpired === 'function' && A.isIdleExpired(SP.state.settings.lockTimer)) {
 A.clearSession(); session = null; reason = 'timeout';
 }
 }
 if (session) {
 SP.ui.authed = true;
 if (typeof A.touchSession === 'function') A.touchSession();
 } else {
 SP.ui.authed = false;
 var notice = SP.AUTH_NOTICES[reason];
 if (notice) { SP.ui.auth.notice = notice.text; SP.ui.auth.noticeKind = notice.kind; }
 }
 SP.applySettingsToDom();
 finishBoot();
 }

 var A = authApi();
 if (A && typeof A.ensureProfile === 'function') {
 SP.ui.authed = false;
 SP.freshAuthUi('login');
 SP.applySettingsToDom();
 A.ensureProfile().then(function (profile) {
 resolveBootAuth(profile);
 }, function () {
 resolveBootAuth(null);
 });
 } else {
 SP.ui.authed = true;
 SP.applySettingsToDom();
 finishBoot();
 }
 };

})();
