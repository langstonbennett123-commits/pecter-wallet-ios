/* ============================================================
 Specter Wallet Simulator — state, persistence, simulation engine
 All balances, prices, tokens and transactions are fictional and
 live only in this browser's localStorage.
 ============================================================ */
(function () {
 'use strict';

 var STORAGE_KEY = 'specter.sim.state.v1';
 var VERSION = 1;
var DEFAULTS_VERSION = 2;
 var B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

 var RANGE_KEYS = ['1H', '1D', '1W', '1M', '1Y', 'ALL'];

 /* ---------- small utils ---------- */

 function clampNum(n, fallback) {
 n = Number(n);
 return isFinite(n) ? n : fallback;
 }
 function nonNeg(n, fallback) {
 n = clampNum(n, fallback || 0);
 return n < 0 ? 0 : n;
 }
 function positive(n, fallback) {
 n = clampNum(n, fallback || 0);
 return n > 0 ? n : (fallback || 0);
 }
 function finitePct(n, fallback) {
 n = clampNum(n, fallback == null ? 0 : fallback);
 if (n < -99) n = -99;
 if (n > 1e7) n = 1e7;
 return n;
 }
 function round(n, dp) {
 var m = Math.pow(10, dp || 0);
 return Math.round((Number(n) + Number.EPSILON) * m) / m;
 }
 function uid(prefix) {
 return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
 }
 function randChars(rng, len) {
 var s = '';
 for (var i = 0; i < len; i++) s += B58[Math.floor(rng() * B58.length)];
 return s;
 }
 function seededRng(seed) {
 var C = window.SpecterCharts;
 return C && C.mulberry32 ? C.mulberry32(C.hashSeed(String(seed))) : Math.random;
 }
 function simAddress(prefix, seed, len) {
 var rng = seededRng(seed || Math.random());
 return prefix + randChars(rng, len || (34 - prefix.length));
 }
 function simHash(seed) {
 var rng = seededRng(seed);
 return 'SimTx' + randChars(rng, 82);
 }

 /* ---------- default portfolio ---------- */

 function tokenDefaults() {
 return [
 {
 id: 'sol', symbol: 'SOL', name: 'Solana', glyph: 'sol', cgId: 'solana',
 balance: 38.42, price: 182.64, seed: 'solana-genesis',
 ranges: { '1H': 0.32, '1D': 2.84, '1W': 7.9, '1M': 18.4, '1Y': 126.5, 'ALL': 980.2 },
 supply: 548000000, turnover: 0.055
 },
 {
 id: 'usdc', symbol: 'USDC', name: 'USD Coin', glyph: 'usdc', cgId: 'usd-coin',
 balance: 2850.0, price: 1.0001, seed: 'usd-coin-stable',
 ranges: { '1H': 0.02, '1D': 0.01, '1W': -0.03, '1M': 0.05, '1Y': 0.02, 'ALL': 0.4 },
 supply: 34200000000, turnover: 0.06
 },
 {
 id: 'jup', symbol: 'JUP', name: 'Jupiter', glyph: 'jup', cgId: 'jupiter-exchange-solana',
 balance: 4200, price: 0.842, seed: 'jupiter-swap',
 ranges: { '1H': -0.42, '1D': -1.76, '1W': 4.6, '1M': -8.2, '1Y': 42.5, 'ALL': 66.0 },
 supply: 2900000000, turnover: 0.12
 },
 {
 id: 'bonk', symbol: 'BONK', name: 'Bonk', glyph: 'bonk', cgId: 'bonk',
 balance: 18500000, price: 0.0000234, seed: 'bonk-dog',
 ranges: { '1H': 0.85, '1D': 6.42, '1W': 12.3, '1M': -14.8, '1Y': 88.0, 'ALL': 310.0 },
 supply: 74000000000000, turnover: 0.18
 },
 {
 id: 'ray', symbol: 'RAY', name: 'Raydium', glyph: 'ray', cgId: 'raydium',
 balance: 118.5, price: 4.62, seed: 'raydium-amm',
 ranges: { '1H': 0.24, '1D': 4.11, '1W': -2.4, '1M': 9.7, '1Y': 24.0, 'ALL': 140.0 },
 supply: 290000000, turnover: 0.09
 },
 {
 id: 'wif', symbol: 'WIF', name: 'dogwifhat', glyph: 'wif', cgId: 'dogwifcoin',
 balance: 96.4, price: 2.41, seed: 'wif-hat',
 ranges: { '1H': -0.36, '1D': -3.58, '1W': -8.9, '1M': 12.2, '1Y': -22.0, 'ALL': 175.0 },
 supply: 998920000, turnover: 0.14
 },
 {
 id: 'usdt', symbol: 'USDT', name: 'Tether USD', glyph: 'usdt', cgId: 'tether',
 balance: 420.0, price: 0.9998, seed: 'tether-stable',
 ranges: { '1H': -0.01, '1D': -0.03, '1W': 0.02, '1M': -0.04, '1Y': 0.08, 'ALL': 1.1 },
 supply: 142000000000, turnover: 0.05
 }
 ];
 }

 var ACCOUNT_ADDRESS = 'SimVault7xQ2mN8pR4tW9kL3cY6uB1dF5hJ0sAeZ2rT';

 function makeSeedTransactions(now) {
 var MIN = 60000, HOUR = 3600000, DAY = 86400000;
 var addrA = 'SimDexPool3mA9pK2tR7wX5nB8cL4vQ1sY6dF0hJ';
 var addrB = 'SimFriend8uW2rT5yU7iP9aS3dF6gH1jK4lZ';
 var addrC = 'SimTreasury4cV7bN2mQ9wE5rT8yU1iO6pA';
 var self = ACCOUNT_ADDRESS;
 function base(id, type, status, ts, seed, extra) {
 var t = {
 id: id, type: type, status: status, timestamp: ts,
 hash: simHash('specter-seed-' + seed),
 feeUSD: 0, memo: ''
 };
 for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) t[k] = extra[k];
 return t;
 }
 function tokenById(id) {
 var list = allDefaultTokens();
 for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
 return null;
 }
 function single(id, type, status, tsSeed, seed, tokenId, amount, price, opts) {
 var tok = tokenById(tokenId);
 var o = opts || {};
 return base(id, type, status, tsSeed, seed, {
 tokenId: tokenId, symbol: tok.symbol, amount: amount, price: price,
 usdValue: Math.round(amount * price * 100) / 100,
 from: o.from || self, to: o.to || self, feeUSD: o.feeUSD || 0, memo: o.memo || ''
 });
 }
 var list = [];
 var solPrice = 182.64;

 // 1. Pending incoming transfer (most recent)
 list.push(single('tx_seed_01', 'receive', 'pending', now - 11 * MIN, '01', 'sol', 0.75, 182.2, {
 from: addrB, to: self, memo: 'Split dinner'
 }));
 // 2. Incoming SOL
 list.push(single('tx_seed_02', 'receive', 'confirmed', now - 42 * MIN, '02', 'sol', 12.5, 181.35, {
 from: addrB, to: self, memo: 'Thanks for the design work'
 }));
 // 3. Swap USDC -> JUP
 list.push(base('tx_seed_03', 'swap', 'confirmed', now - 3 * HOUR - 12 * MIN, '03', {
 from: self, to: addrA, memo: '',
 swapIn: { tokenId: 'usdc', symbol: 'USDC', amount: 500, usd: 500, price: 1.0001 },
 swapOut: { tokenId: 'jup', symbol: 'JUP', amount: 597.42, usd: 500, price: 0.8369 },
 usdValue: 500, feeUSD: 0.0009
 }));
 // 4. Buy SOL with cash
 list.push(base('tx_seed_04', 'buy', 'confirmed', now - 1 * DAY - 2 * HOUR, '04', {
 from: 'SimCashReserve1xQ2mN8pR4tW9kL3cY6uB', to: self, memo: '',
 tokenId: 'sol', symbol: 'SOL', amount: 3.5, price: 182.86, usdValue: 640.01, cashUSD: 640.01
 }));
 // 5. Send USDC
 list.push(single('tx_seed_05', 'send', 'confirmed', now - 1 * DAY - 6 * HOUR, '05', 'usdc', 250, 1.0000, {
 from: self, to: addrB, memo: 'Rent share', feeUSD: 0.0009
 }));
 // 6. Sell RAY
 list.push(single('tx_seed_06', 'sell', 'confirmed', now - 2 * DAY - 1 * HOUR, '06', 'ray', 35, 4.55, {
 from: self, to: addrA, memo: ''
 }));
 // 7. Airdrop JUP
 list.push(single('tx_seed_07', 'airdrop', 'confirmed', now - 3 * DAY - 4 * HOUR, '07', 'jup', 1200, 0.801, {
 from: addrC, to: self, memo: 'Ecosystem reward ()'
 }));
 // 8. Swap SOL -> USDC
 list.push(base('tx_seed_08', 'swap', 'confirmed', now - 4 * DAY - 2 * HOUR, '08', {
 from: self, to: addrA, memo: '',
 swapIn: { tokenId: 'sol', symbol: 'SOL', amount: 2.25, usd: 401.4, price: 178.4 },
 swapOut: { tokenId: 'usdc', symbol: 'USDC', amount: 401.35, usd: 401.35, price: 1.0 },
 usdValue: 401.4, feeUSD: 0.0009
 }));
 // 9. Buy BONK
 list.push(base('tx_seed_09', 'buy', 'confirmed', now - 5 * DAY - 7 * HOUR, '09', {
 from: 'SimCashReserve1xQ2mN8pR4tW9kL3cY6uB', to: self, memo: '',
 tokenId: 'bonk', symbol: 'BONK', amount: 8500000, price: 0.0000221, usdValue: 187.85, cashUSD: 187.85
 }));
 // 10. Receive USDC
 list.push(single('tx_seed_10', 'receive', 'confirmed', now - 6 * DAY - 3 * HOUR, '10', 'usdc', 1200, 1.0, {
 from: addrC, to: self, memo: 'Invoice #0142'
 }));
 // 11. Failed send SOL
 list.push(single('tx_seed_11', 'send', 'failed', now - 7 * DAY - 5 * HOUR, '11', 'sol', 15, 176.1, {
 from: self, to: addrA, memo: 'Treasury rebalance', feeUSD: 0.0009
 }));
 // 12. Sell WIF
 list.push(single('tx_seed_12', 'sell', 'confirmed', now - 8 * DAY - 2 * HOUR, '12', 'wif', 20, 2.52, {
 from: self, to: addrA, memo: ''
 }));
 // 13. Buy JUP
 list.push(base('tx_seed_13', 'buy', 'confirmed', now - 9 * DAY - 6 * HOUR, '13', {
 from: 'SimCashReserve1xQ2mN8pR4tW9kL3cY6uB', to: self, memo: '',
 tokenId: 'jup', symbol: 'JUP', amount: 1500, price: 0.79, usdValue: 1185.0, cashUSD: 1185.0
 }));
 // 14. Swap USDT -> SOL
 list.push(base('tx_seed_14', 'swap', 'confirmed', now - 10 * DAY - 4 * HOUR, '14', {
 from: self, to: addrA, memo: '',
 swapIn: { tokenId: 'usdt', symbol: 'USDT', amount: 300, usd: 299.97, price: 0.9999 },
 swapOut: { tokenId: 'sol', symbol: 'SOL', amount: 1.64, usd: 299.96, price: 182.9 },
 usdValue: 300, feeUSD: 0.0009
 }));

 list.push(base('tx_seed_15', 'buy', 'confirmed', now - 11 * DAY - 3 * HOUR, '15', {
  from: 'SimCashReserve1xQ2mN8pR4tW9kL3cY6uB', to: self, memo: '',
  tokenId: 'btc', symbol: 'BTC', amount: 0.014, price: 94250, usdValue: 1319.5, cashUSD: 1319.5
}));
// 16. Swap ETH -> USDC
list.push(base('tx_seed_16', 'swap', 'confirmed', now - 12 * DAY - 5 * HOUR, '16', {
  from: self, to: addrA, memo: '',
  swapIn: { tokenId: 'eth', symbol: 'ETH', amount: 0.18, usd: 626.4, price: 3480 },
  swapOut: { tokenId: 'usdc', symbol: 'USDC', amount: 626.3, usd: 626.3, price: 1.0 },
  usdValue: 626.4, feeUSD: 0.0009
}));

// solPrice kept for clarity when extending seeds above
 void solPrice;
 return list;
 }

 function extraTokenDefaults() {
  return [
  { id: 'btc', symbol: 'BTC', name: 'Bitcoin', glyph: 'btc', cgId: 'bitcoin', balance: 0.045, price: 96400, seed: 'bitcoin-genesis', ranges: { '1H': 0.12, '1D': 1.84, '1W': 5.4, '1M': -3.2, '1Y': 88.0, 'ALL': 640.0 }, supply: 19700000, turnover: 0.06 },
  { id: 'eth', symbol: 'ETH', name: 'Ethereum', glyph: 'eth', cgId: 'ethereum', balance: 2.4, price: 3450, seed: 'ethereum-genesis', ranges: { '1H': -0.08, '1D': -1.42, '1W': 2.1, '1M': 6.8, '1Y': 74.0, 'ALL': 520.0 }, supply: 120000000, turnover: 0.07 },
  { id: 'xrp', symbol: 'XRP', name: 'Ripple', glyph: 'xrp', cgId: 'xrp', balance: 3200, price: 2.71, seed: 'xrp-genesis', ranges: { '1H': 0.3, '1D': 2.9, '1W': 9.4, '1M': -7.5, '1Y': 140.0, 'ALL': 780.0 }, supply: 59000000000, turnover: 0.11 },
  { id: 'doge', symbol: 'DOGE', name: 'Dogecoin', glyph: 'doge', cgId: 'dogecoin', balance: 45000, price: 0.135, seed: 'doge-genesis', ranges: { '1H': 0.6, '1D': 4.2, '1W': 11.8, '1M': -16.4, '1Y': 92.0, 'ALL': 340.0 }, supply: 145000000000, turnover: 0.22 },
  { id: 'bnb', symbol: 'BNB', name: 'BNB', glyph: 'bnb', cgId: 'binancecoin', balance: 6.5, price: 620, seed: 'bnb-genesis', ranges: { '1H': 0.1, '1D': 1.2, '1W': 3.6, '1M': 4.9, '1Y': 58.0, 'ALL': 320.0 }, supply: 145000000, turnover: 0.08 }
  ];
}

function allDefaultTokens() {
  return tokenDefaults().concat(extraTokenDefaults());
}

function defaultSettings() {
 return {
 theme: 'dark',
 currency: 'USD',
 hideBalances: false,
 hideOnOpen: false,
 compact: false,
 reduceMotion: false,
 slippage: 0.5,
 confirmSends: true,
 phishingWarning: true,
 lockTimer: 'never',
 notifications: { transactions: true, priceAlerts: true, productUpdates: false }
 };
 }

 function defaultState(now) {
 var t = now || Date.now();
 return {
 version: VERSION,
  defaultsVersion: DEFAULTS_VERSION,
 createdAt: t,
 settings: defaultSettings(),
 account: { name: 'Main Vault', address: ACCOUNT_ADDRESS, avatar: 0 },
 network: 'mainnet-beta',
 marketMode: 'manual',
 live: { status: 'idle', lastSuccess: 0, lastAttempt: 0, message: '' },
 cashUSD: 5000,
 activeRange: '1D',
 tokens: allDefaultTokens(),
 transactions: makeSeedTransactions(t)
 };
 }

 /* ---------- normalisation / validation ---------- */

 function normalizeToken(raw, index) {
 if (!raw || typeof raw !== 'object') return null;
 var id = typeof raw.id === 'string' && raw.id ? raw.id.replace(/[^A-Za-z0-9_-]/g, '') : 'tok_' + index;
 var symbol = String(raw.symbol || 'TOK').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10) || 'TOK';
 var glyph = ['sol', 'usdc', 'usdt', 'jup', 'bonk', 'ray', 'wif', 'btc', 'eth', 'xrp', 'doge', 'bnb'].indexOf(raw.glyph) >= 0 ? raw.glyph : 'custom';
 var ranges = {};
 RANGE_KEYS.forEach(function (k) {
 ranges[k] = finitePct(raw.ranges && raw.ranges[k], 0);
 });
 return {
 id: id,
 symbol: symbol,
 name: String(raw.name || symbol).slice(0, 40) || symbol,
 glyph: glyph,
 cgId: typeof raw.cgId === 'string' && raw.cgId ? raw.cgId : null,
 colorA: /^#[0-9a-fA-F]{3,8}$/.test(raw.colorA || '') ? raw.colorA : '#AB9FF2',
 colorB: /^#[0-9a-fA-F]{3,8}$/.test(raw.colorB || '') ? raw.colorB : '#7C5CFF',
 balance: nonNeg(raw.balance, 0),
 price: positive(raw.price, 1),
 seed: String(raw.seed || id),
 ranges: ranges,
 supply: positive(raw.supply, 1000000000),
 turnover: nonNeg(raw.turnover, 0.08)
 };
 }

 function normalizeTx(raw, index) {
 if (!raw || typeof raw !== 'object') return null;
 var types = ['receive', 'send', 'swap', 'buy', 'sell', 'airdrop'];
 var statuses = ['confirmed', 'pending', 'failed'];
 if (types.indexOf(raw.type) < 0) return null;
 var tx = {
 id: typeof raw.id === 'string' && raw.id ? raw.id : 'tx_' + index + '_' + Date.now().toString(36),
 type: raw.type,
 status: statuses.indexOf(raw.status) >= 0 ? raw.status : 'confirmed',
 timestamp: clampNum(raw.timestamp, Date.now()),
 hash: typeof raw.hash === 'string' && raw.hash ? raw.hash : simHash(raw.id || ('tx' + index)),
 from: typeof raw.from === 'string' ? raw.from : '',
 to: typeof raw.to === 'string' ? raw.to : '',
 feeUSD: nonNeg(raw.feeUSD, 0),
 memo: typeof raw.memo === 'string' ? raw.memo.slice(0, 140) : ''
 };
 if (raw.type === 'swap') {
 if (!raw.swapIn || !raw.swapOut) return null;
 tx.swapIn = {
 tokenId: String(raw.swapIn.tokenId || ''),
 symbol: String(raw.swapIn.symbol || '?'),
 amount: nonNeg(raw.swapIn.amount, 0),
 usd: nonNeg(raw.swapIn.usd, 0),
 price: nonNeg(raw.swapIn.price, 0)
 };
 tx.swapOut = {
 tokenId: String(raw.swapOut.tokenId || ''),
 symbol: String(raw.swapOut.symbol || '?'),
 amount: nonNeg(raw.swapOut.amount, 0),
 usd: nonNeg(raw.swapOut.usd, 0),
 price: nonNeg(raw.swapOut.price, 0)
 };
 tx.usdValue = nonNeg(raw.usdValue, tx.swapIn.usd);
 } else {
 tx.tokenId = String(raw.tokenId || '');
 tx.symbol = String(raw.symbol || '?');
 tx.amount = nonNeg(raw.amount, 0);
 tx.price = nonNeg(raw.price, 0);
 tx.usdValue = nonNeg(raw.usdValue, tx.amount * tx.price);
 if (raw.type === 'buy' || raw.type === 'sell') tx.cashUSD = nonNeg(raw.cashUSD, tx.usdValue);
 }
 return tx;
 }

 function normalize(raw) {
 if (!raw || typeof raw !== 'object') return null;
 var base = defaultState(Date.now());
 var out = {};
 var s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
 out.version = VERSION;
  out.defaultsVersion = typeof raw.defaultsVersion === 'number' ? raw.defaultsVersion : 0;
 out.createdAt = clampNum(raw.createdAt, base.createdAt);
 out.settings = {
 theme: ['dark', 'light', 'system'].indexOf(s.theme) >= 0 ? s.theme : 'dark',
 currency: ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD'].indexOf(s.currency) >= 0 ? s.currency : 'USD',
 hideBalances: !!s.hideBalances,
 hideOnOpen: !!s.hideOnOpen,
 compact: !!s.compact,
 reduceMotion: !!s.reduceMotion,
 slippage: clampNum(s.slippage, 0.5) > 0 && clampNum(s.slippage, 0.5) <= 50 ? clampNum(s.slippage, 0.5) : 0.5,
 confirmSends: s.confirmSends !== false,
 phishingWarning: s.phishingWarning !== false,
 lockTimer: ['never', '5m', '15m', '1h'].indexOf(s.lockTimer) >= 0 ? s.lockTimer : 'never',
 notifications: {
 transactions: !(s.notifications && s.notifications.transactions === false),
 priceAlerts: !(s.notifications && s.notifications.priceAlerts === false),
 productUpdates: !!(s.notifications && s.notifications.productUpdates)
 }
 };
 var acc = raw.account && typeof raw.account === 'object' ? raw.account : {};
 out.account = {
 name: String(acc.name || 'Main Vault').slice(0, 28) || 'Main Vault',
 address: typeof acc.address === 'string' && acc.address.length >= 16 ? acc.address : ACCOUNT_ADDRESS,
 avatar: clampNum(acc.avatar, 0) | 0
 };
 out.network = ['mainnet-beta', 'devnet', 'testnet', 'localnet'].indexOf(raw.network) >= 0 ? raw.network : 'mainnet-beta';
 out.marketMode = raw.marketMode === 'live' ? 'live' : 'manual';
 out.live = { status: 'idle', lastSuccess: nonNeg(raw.live && raw.live.lastSuccess, 0), lastAttempt: 0, message: '' };
 out.cashUSD = nonNeg(raw.cashUSD, 0);
 out.activeRange = window.SpecterCharts && window.SpecterCharts.isValidRange(raw.activeRange) ? raw.activeRange : '1D';
 var seenIds = {};
 var seenSymbols = {};
 out.tokens = [];
 if (Array.isArray(raw.tokens)) {
 raw.tokens.forEach(function (t, i) {
 var nt = normalizeToken(t, i);
 if (!nt) return;
 while (seenIds[nt.id]) nt.id = nt.id + '_' + i;
 var sym = nt.symbol;
 var suffix = 2;
 while (seenSymbols[sym]) { nt.symbol = sym.slice(0, 8) + suffix; suffix++; }
 seenIds[nt.id] = true;
 seenSymbols[nt.symbol] = true;
 out.tokens.push(nt);
 });
 }
 var seenTx = {};
 out.transactions = [];
 if (Array.isArray(raw.transactions)) {
 raw.transactions.forEach(function (t, i) {
 var nt = normalizeTx(t, i);
 if (!nt) return;
 while (seenTx[nt.id]) nt.id = nt.id + '_' + i;
 seenTx[nt.id] = true;
 out.transactions.push(nt);
 });
 }
 return out;
 }

 function ensureDefaultTokens(state) {
  var defaults = allDefaultTokens();
  var seen = {};
  state.tokens.forEach(function (t) { seen[t.id] = true; });
  defaults.forEach(function (d) {
    if (seen[d.id]) return;
    var nt = normalizeToken(d, state.tokens.length);
    if (nt) { state.tokens.push(nt); seen[nt.id] = true; }
  });
  return state;
}

/* ---------- persistence ---------- */

 function clone(obj) {
 return JSON.parse(JSON.stringify(obj));
 }

 function load() {
 var fresh = defaultState();
 try {
 var raw = window.localStorage.getItem(STORAGE_KEY);
 if (!raw) return { state: fresh, fresh: true, recovered: false };
 var parsed = JSON.parse(raw);
 var norm = normalize(parsed);
 if (!norm) throw new Error('invalid shape');
 if (parsed.defaultsVersion !== DEFAULTS_VERSION) {
  ensureDefaultTokens(norm);
  norm.defaultsVersion = DEFAULTS_VERSION;
  save(norm);
}
return { state: norm, fresh: false, recovered: false };
 } catch (err) {
 try {
 var corrupt = window.localStorage.getItem(STORAGE_KEY);
 if (corrupt) window.localStorage.setItem(STORAGE_KEY + '.corrupt', corrupt);
 } catch (e2) { /* storage unavailable */ }
 return { state: fresh, fresh: true, recovered: true };
 }
 }

 function save(state) {
 try {
 window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
 return true;
 } catch (err) {
 return false;
 }
 }

 function clearStorage() {
 try {
 window.localStorage.removeItem(STORAGE_KEY);
 return true;
 } catch (err) {
 return false;
 }
 }

 /* ---------- engine ---------- */

 function findToken(state, id) {
 if (!state || !Array.isArray(state.tokens)) return null;
 for (var i = 0; i < state.tokens.length; i++) if (state.tokens[i].id === id) return state.tokens[i];
 return null;
 }

 function tokenValue(t) {
 return (Number(t && t.balance) || 0) * (Number(t && t.price) || 0);
 }

 function portfolioValue(state) {
 var sum = 0;
 if (state && state.tokens) for (var i = 0; i < state.tokens.length; i++) sum += tokenValue(state.tokens[i]);
 return sum;
 }

 function solPrice(state) {
 var sol = findToken(state, 'sol');
 return sol ? sol.price : 0;
 }

 function networkFee(state) {
 // Solana-style network fee, ~0.000005 SOL.
 return Math.max(0, 0.000005 * (solPrice(state) || 150));
 }

 function validateAmount(n) {
 n = Number(n);
 return isFinite(n) && n > 0 ? n : null;
 }

 function fail(error) { return { ok: false, error: error }; }

 function pushTx(state, tx) {
 state.transactions.unshift(tx);
 return tx;
 }

 function shouldApply(opts, status) {
 return !opts || (opts.applyBalances !== false && status === 'confirmed');
 }

 function baseTx(state, type, status, opts, extra) {
 var o = opts || {};
 var tx = {
 id: uid('tx'),
 type: type,
 status: ['confirmed', 'pending', 'failed'].indexOf(status) >= 0 ? status : 'confirmed',
 timestamp: o.timestamp != null ? clampNum(o.timestamp, Date.now()) : Date.now(),
 hash: simHash((o.seed || '') + '|' + type + '|' + Math.random() + '|' + Date.now()),
 from: o.from || state.account.address,
 to: o.to || '',
 feeUSD: 0,
 memo: String(o.memo || '').slice(0, 140)
 };
 for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) tx[k] = extra[k];
 return tx;
 }

 function receive(state, opts) {
 opts = opts || {};
 var token = findToken(state, opts.tokenId);
 if (!token) return fail('Token not found');
 var amount = validateAmount(opts.amount);
 if (amount == null) return fail('Enter an amount greater than zero');
 var status = opts.status || 'confirmed';
 var type = opts.type === 'airdrop' ? 'airdrop' : 'receive';
 var apply = shouldApply(opts, status);
 if (apply) token.balance = round(token.balance + amount, 10);
 var tx = baseTx(state, type, status, {
 from: opts.from || simAddress('SimSrc', 'receive' + Date.now() + Math.random()),
 to: state.account.address,
 memo: opts.memo,
 timestamp: opts.timestamp,
 seed: opts.seed
 }, {
 tokenId: token.id, symbol: token.symbol, amount: amount, price: token.price,
 usdValue: amount * token.price
 });
 pushTx(state, tx);
 return { ok: true, tx: tx, applied: apply };
 }

 function send(state, opts) {
 opts = opts || {};
 var token = findToken(state, opts.tokenId);
 if (!token) return fail('Token not found');
 var amount = validateAmount(opts.amount);
 if (amount == null) return fail('Enter an amount greater than zero');
 var status = opts.status || 'confirmed';
 var apply = shouldApply(opts, status);
 var to = opts.to || opts.recipient;
 if (apply) {
 if (token.balance + 1e-12 < amount) return fail('Insufficient ' + token.symbol + ' balance');
 if (!to || String(to).trim().length < 6) return fail('Enter a recipient address');
 token.balance = Math.max(0, round(token.balance - amount, 10));
 }
 var tx = baseTx(state, 'send', status, {
 from: state.account.address, to: to || simAddress('SimDst', 'send' + Date.now() + Math.random()),
 memo: opts.memo, timestamp: opts.timestamp, seed: opts.seed
 }, {
 tokenId: token.id, symbol: token.symbol, amount: amount, price: token.price,
 usdValue: amount * token.price, feeUSD: opts.feeUSD != null ? nonNeg(opts.feeUSD, 0) : networkFee(state)
 });
 pushTx(state, tx);
 return { ok: true, tx: tx, applied: apply };
 }

 function buy(state, opts) {
 opts = opts || {};
 var token = findToken(state, opts.tokenId);
 if (!token) return fail('Token not found');
 var spend = validateAmount(opts.spend);
 if (spend == null) return fail('Enter an amount greater than zero');
 var status = opts.status || 'confirmed';
 var apply = shouldApply(opts, status);
 if (apply) {
 if (state.cashUSD + 1e-9 < spend) return fail('Insufficient USD cash');
 state.cashUSD = Math.max(0, round(state.cashUSD - spend, 6));
 token.balance = round(token.balance + spend / token.price, 10);
 }
 var amount = opts.amount != null ? nonNeg(opts.amount, 0) : spend / token.price;
 var tx = baseTx(state, 'buy', status, {
 from: 'SimCashReserve1xQ2mN8pR4tW9kL3cY6uB', to: state.account.address,
 memo: opts.memo, timestamp: opts.timestamp, seed: opts.seed
 }, {
 tokenId: token.id, symbol: token.symbol, amount: amount, price: token.price,
 usdValue: spend, cashUSD: spend
 });
 pushTx(state, tx);
 return { ok: true, tx: tx, applied: apply };
 }

 function sell(state, opts) {
 opts = opts || {};
 var token = findToken(state, opts.tokenId);
 if (!token) return fail('Token not found');
 var amount = validateAmount(opts.amount);
 if (amount == null) return fail('Enter an amount greater than zero');
 var status = opts.status || 'confirmed';
 var apply = shouldApply(opts, status);
 if (apply) {
 if (token.balance + 1e-12 < amount) return fail('Insufficient ' + token.symbol + ' balance');
 token.balance = Math.max(0, round(token.balance - amount, 10));
 state.cashUSD = round(state.cashUSD + amount * token.price, 6);
 }
 var proceeds = amount * token.price;
 var tx = baseTx(state, 'sell', status, {
 from: state.account.address, to: 'SimCashReserve1xQ2mN8pR4tW9kL3cY6uB',
 memo: opts.memo, timestamp: opts.timestamp, seed: opts.seed
 }, {
 tokenId: token.id, symbol: token.symbol, amount: amount, price: token.price,
 usdValue: proceeds, cashUSD: proceeds
 });
 pushTx(state, tx);
 return { ok: true, tx: tx, applied: apply };
 }

 function swap(state, opts) {
 opts = opts || {};
 var tokenIn = findToken(state, opts.fromId);
 var tokenOut = findToken(state, opts.toId);
 if (!tokenIn || !tokenOut) return fail('Select two valid tokens');
 if (tokenIn.id === tokenOut.id) return fail('Choose two different tokens');
 var amountIn = validateAmount(opts.amountIn);
 if (amountIn == null) return fail('Enter an amount greater than zero');
 var status = opts.status || 'confirmed';
 var apply = shouldApply(opts, status);
 if (apply && tokenIn.balance + 1e-12 < amountIn) return fail('Insufficient ' + tokenIn.symbol + ' balance');
 var usdIn = amountIn * tokenIn.price;
 var amountOut = opts.amountOut != null ? validateAmount(opts.amountOut) : usdIn / tokenOut.price;
 if (amountOut == null) return fail('Output amount must be greater than zero');
 if (apply) {
 tokenIn.balance = Math.max(0, round(tokenIn.balance - amountIn, 10));
 tokenOut.balance = round(tokenOut.balance + amountOut, 10);
 }
 var tx = baseTx(state, 'swap', status, {
 from: state.account.address, to: 'SimDexPool3mA9pK2tR7wX5nB8cL4vQ1sY6dF0hJ',
 memo: opts.memo, timestamp: opts.timestamp, seed: opts.seed
 }, {
 swapIn: { tokenId: tokenIn.id, symbol: tokenIn.symbol, amount: amountIn, usd: usdIn, price: tokenIn.price },
 swapOut: { tokenId: tokenOut.id, symbol: tokenOut.symbol, amount: amountOut, usd: amountOut * tokenOut.price, price: tokenOut.price },
 usdValue: usdIn,
 feeUSD: opts.feeUSD != null ? nonNeg(opts.feeUSD, 0) : networkFee(state)
 });
 pushTx(state, tx);
 return { ok: true, tx: tx, applied: apply, amountOut: amountOut };
 }

 function setTotalValue(state, target) {
 target = Number(target);
 if (!isFinite(target) || target <= 0) return fail('Total value must be greater than zero');
 var total = portfolioValue(state);
 if (!(total > 0)) {
 return fail('Portfolio has no value to scale. Set a token balance manually first.');
 }
 var scale = target / total;
 state.tokens.forEach(function (t) { t.balance = round(t.balance * scale, 10); });
 return { ok: true, total: portfolioValue(state) };
 }

 function updateToken(state, id, patch) {
 var token = findToken(state, id);
 if (!token || !patch) return fail('Token not found');
 var name = String(patch.name == null ? token.name : patch.name).trim();
 if (!name) return fail('Token name cannot be empty');
 var symbol = String(patch.symbol == null ? token.symbol : patch.symbol).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10);
 if (!symbol) return fail('Ticker is required (letters and numbers)');
 for (var i = 0; i < state.tokens.length; i++) {
 var other = state.tokens[i];
 if (other.id !== id && other.symbol.toUpperCase() === symbol) return fail('Ticker ' + symbol + ' is already in use');
 }
 var balance = Number(patch.balance == null ? token.balance : patch.balance);
 if (!isFinite(balance) || balance < 0) return fail('Balance must be zero or greater');
 var price = Number(patch.price == null ? token.price : patch.price);
 if (!isFinite(price) || price <= 0) return fail('Price must be greater than zero');
 var ranges = {};
 var badRange = false;
 RANGE_KEYS.forEach(function (k) {
 var v = patch.ranges && patch.ranges[k] != null ? Number(patch.ranges[k]) : token.ranges[k];
 if (!isFinite(v)) badRange = true;
 ranges[k] = finitePct(v, 0);
 });
 if (badRange) return fail('Performance values must be numbers');
 var old = { name: token.name, symbol: token.symbol, balance: token.balance, price: token.price, ranges: clone(token.ranges), seed: token.seed };
 token.name = name.slice(0, 40);
 token.symbol = symbol;
 token.balance = round(balance, 10);
 token.price = price;
 token.ranges = ranges;
 if (patch.seed != null) token.seed = String(patch.seed);
 return { ok: true, old: old };
 }

 function addCustomToken(state, input) {
 input = input || {};
 var name = String(input.name || '').trim();
 var symbol = String(input.symbol || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10);
 if (!name) return fail('Token name is required');
 if (!symbol) return fail('Ticker is required (letters and numbers)');
 if (state.tokens.some(function (t) { return t.symbol.toUpperCase() === symbol; })) return fail('Ticker ' + symbol + ' already exists');
 var price = Number(input.price);
 if (!isFinite(price) || price <= 0) return fail('Price must be greater than zero');
 var balance = Number(input.balance);
 if (!isFinite(balance) || balance < 0) return fail('Balance must be zero or greater');
 var change = Number(input.change24h);
 if (!isFinite(change)) change = 0;
 change = finitePct(change, 0);
 var cA = /^#[0-9a-fA-F]{6}$/.test(input.colorA || '') ? input.colorA : '#AB9FF2';
 var cB = /^#[0-9a-fA-F]{6}$/.test(input.colorB || '') ? input.colorB : '#7C5CFF';
 var id = uid('c');
 var rng = seededRng(id + '|' + symbol);
 function jitter(span) { return (rng() * 2 - 1) * span; }
 var tokens = {
 id: id, symbol: symbol, name: name.slice(0, 40), glyph: 'custom', cgId: null,
 colorA: cA, colorB: cB, balance: round(balance, 10), price: price, seed: 'custom|' + id,
 ranges: {
 '1H': finitePct(change * 0.2 + jitter(0.6), 0),
 '1D': change,
 '1W': finitePct(change * 1.6 + jitter(6), 0),
 '1M': finitePct(change * 2.4 + jitter(14), 0),
 '1Y': finitePct(change * 5 + jitter(45), 0),
 'ALL': finitePct(change * 8 + jitter(90) + 25, 0)
 },
 supply: positive(input.supply, 1000000000),
 turnover: 0.08
 };
 state.tokens.push(tokens);
 return { ok: true, token: tokens };
 }

 function removeToken(state, id) {
 var idx = -1;
 for (var i = 0; i < state.tokens.length; i++) if (state.tokens[i].id === id) { idx = i; break; }
 if (idx < 0) return fail('Token not found');
 var removed = state.tokens.splice(idx, 1)[0];
 return { ok: true, removed: removed };
 }

 function deleteTx(state, id) {
 for (var i = 0; i < state.transactions.length; i++) {
 if (state.transactions[i].id === id) {
 state.transactions.splice(i, 1);
 return { ok: true };
 }
 }
 return fail('Transaction not found');
 }

 function updateTx(state, id, patch) {
 for (var i = 0; i < state.transactions.length; i++) {
 var tx = state.transactions[i];
 if (tx.id !== id) continue;
 if (patch.timestamp != null && isFinite(Number(patch.timestamp))) tx.timestamp = Number(patch.timestamp);
 if (patch.status && ['confirmed', 'pending', 'failed'].indexOf(patch.status) >= 0) tx.status = patch.status;
 if (patch.memo != null) tx.memo = String(patch.memo).slice(0, 140);
 return { ok: true, tx: tx };
 }
 return fail('Transaction not found');
 }

 window.SpecterStore = {
 STORAGE_KEY: STORAGE_KEY,
 VERSION: VERSION,
 RANGE_KEYS: RANGE_KEYS,
 ACCOUNT_ADDRESS: ACCOUNT_ADDRESS,
 defaultState: defaultState,
 defaultSettings: defaultSettings,
 load: load,
 save: save,
 clearStorage: clearStorage,
 normalize: normalize,
 normalizeToken: normalizeToken,
 clone: clone,
 simAddress: simAddress,
 simHash: simHash
 };

 window.SpecterEngine = {
 findToken: findToken,
 tokenValue: tokenValue,
 portfolioValue: portfolioValue,
 networkFee: networkFee,
 receive: receive,
 send: send,
 buy: buy,
 sell: sell,
 swap: swap,
 setTotalValue: setTotalValue,
 updateToken: updateToken,
 addCustomToken: addCustomToken,
 removeToken: removeToken,
 deleteTx: deleteTx,
 updateTx: updateTx
 };
})();
