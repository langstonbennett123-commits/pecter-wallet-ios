/* ============================================================
 Specter Wallet Simulator — event wiring & action handlers
 Click delegation, form models, modal flows, engine calls,
 import/export, live-mode glue, chart hover, routing.
 ============================================================ */
(function () {
 'use strict';

 var SP = window.SP;
 var Store = window.SpecterStore;
 var Engine = window.SpecterEngine;
 var O = window.SpecterOverlays;
 var C = window.SpecterCharts;
 var ICONS = window.SpecterIcons;
 var A = window.SpecterActions = window.SpecterActions || {};

 var attached = false;
 var lastHash = null;
 var SYSTEM_THEME_QUERY = '(prefers-color-scheme: light)';

 function render() { SP.render(); }

 function isLocked() {
 var m = SP.ui.modal;
 if (!m) return false;
 if (m.type === 'send') return SP.ui.forms.send.step === 'processing';
 if (m.type === 'buy') return SP.ui.forms.buy.step === 'processing';
 if (m.type === 'sell') return SP.ui.forms.sell.step === 'processing';
 return false;
 }

 function dismissModal() {
 if (!SP.ui.modal || isLocked()) return;
 if (SP.ui.modal.type === 'confirm') SP.ui.pendingImport = null;
 SP.ui.modal = null;
 render();
 }

 function openConfirm(opts) {
 SP.ui.modal = {
 type: 'confirm',
 title: opts.title || 'Are you sure?',
 message: opts.message || '',
 confirmLabel: opts.confirmLabel || 'Confirm',
 cancelLabel: opts.cancelLabel || 'Cancel',
 danger: !!opts.danger,
 icon: opts.icon || '',
 sigKey: opts.sigKey || opts.title || '',
 onConfirm: opts.onConfirm
 };
 render();
 }

 function notifyTx(msg) {
 if (SP.state.settings.notifications && SP.state.settings.notifications.transactions) SP.toast(msg, 'success');
 }

 function defaultTokenId(preferred) {
 var t = preferred ? SP.token(preferred) : null;
 if (!t) t = SP.token('sol') || SP.tokenList()[0] || null;
 return t ? t.id : '';
 }

 /* ============================================================
 data-model bindings (ui state <-> inputs)
 ============================================================ */

 function setModel(path, value) {
 var parts = String(path || '').split('.');
 if (parts[0] === 'ui') parts.shift();
 if (!parts.length) return;
 var obj = SP.ui;
 for (var i = 0; i < parts.length - 1; i++) {
 if (obj[parts[i]] == null || typeof obj[parts[i]] !== 'object') obj[parts[i]] = {};
 obj = obj[parts[i]];
 }
 obj[parts[parts.length - 1]] = value;
 }

 function syncBind(el) {
 var path = el.dataset.model;
 if (!path) return;
 var bind = el.dataset.bind || 'text';
 var val;
 if (bind === 'checkbox') {
 val = !!el.checked;
 } else if (bind === 'select') {
 val = el.value;
 } else if (bind === 'decimal') {
 var allowNeg = el.dataset.allowNeg === 'true';
 var clean = SP.sanitizeDecimal(el.value, allowNeg);
 if (clean !== el.value) el.value = clean;
 val = clean;
 } else if (bind === 'ticker') {
 var tk = String(el.value || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10);
 if (tk !== el.value) el.value = tk;
 val = tk;
 } else {
 val = el.value;
 }
 setModel(path, val);
 if (el.dataset.rerender === 'true') render();
 }

 /* ============================================================
 Modal / form flows
 ============================================================ */

 function openReceive(tokenId) {
 SP.ui.forms.receive = SP.defaultReceiveForm(defaultTokenId(tokenId));
 SP.ui.modal = { type: 'receive' };
 render();
 }

 function openSend(tokenId) {
 SP.ui.forms.send = SP.defaultSendForm(defaultTokenId(tokenId));
 SP.ui.modal = { type: 'send' };
 render();
 }

 function openBuy(tokenId) {
 SP.ui.forms.buy = SP.defaultBuyForm(defaultTokenId(tokenId));
 SP.ui.modal = { type: 'buy' };
 render();
 }

 function openSell(tokenId) {
 SP.ui.forms.sell = SP.defaultSellForm(defaultTokenId(tokenId));
 SP.ui.modal = { type: 'sell' };
 render();
 }

 function handleFaucet() {
 var f = SP.ui.forms.receive;
 var t = SP.token(f.tokenId) || SP.tokenList()[0];
 if (!t) return;
 var amt = SP.num(f.amount);
 if (!isFinite(amt) || amt <= 0) { SP.toast('Enter an amount greater than zero', 'error'); return; }
 var res = Engine.receive(SP.state, { tokenId: t.id, amount: amt, memo: ' deposit' });
 if (!res.ok) { SP.toast(res.error || 'Deposit failed', 'error'); return; }
 f.amount = '';
 SP.commit();
 notifyTx('Received ' + SP.fmtAmount(amt, { maxDp: 6 }) + ' ' + t.symbol + ' · ');
 render();
 }

 /* ---------- send ---------- */

 function validateSend(f) {
 var t = SP.token(f.tokenId);
 if (!t) return { error: 'Select a token to send' };
 var amt = SP.num(f.amount);
 if (!isFinite(amt) || amt <= 0) return { error: 'Enter an amount greater than zero', token: t };
 if (amt > t.balance + 1e-12) return { error: 'Insufficient ' + t.symbol + ' balance. You have ' + SP.fmtAmount(t.balance) + ' ' + t.symbol + '.', token: t };
 var to = String(f.recipient || '').trim();
 if (to.length < 6) return { error: 'Enter a recipient address (at least 6 characters)', token: t };
 return { token: t, amt: amt, to: to };
 }

 function beginSendProcessing() {
 var f = SP.ui.forms.send;
 var v = validateSend(f);
 if (v.error) {
 f.error = v.error;
 if (f.step === 'review' && v.error.indexOf('Insufficient') === 0) f.step = 'form';
 render();
 return;
 }
 f.error = '';
 f.step = 'processing';
 f.processing = true;
 render();
 var tokenId = f.tokenId, amt = v.amt, to = v.to, memo = String(f.memo || '').trim().slice(0, 140), sym = v.token.symbol;
 SP.later(function () {
 var res = Engine.send(SP.state, { tokenId: tokenId, amount: amt, to: to, memo: memo });
 if (!res.ok) {
 var cur = SP.ui.forms.send;
 cur.step = 'review';
 cur.processing = false;
 cur.error = res.error || 'Send failed';
 SP.toast(cur.error, 'error');
 render();
 return;
 }
 SP.ui.forms.send = SP.defaultSendForm();
 SP.ui.modal = null;
 SP.commit();
 notifyTx('Sent ' + SP.fmtAmount(amt, { maxDp: 6 }) + ' ' + sym + ' · ');
 render();
 }, 950);
 }

 /* ---------- buy ---------- */

 function validateBuy(f) {
 var t = SP.token(f.tokenId);
 if (!t) return { error: 'Select a token to buy' };
 var spend = SP.num(f.spend);
 if (!isFinite(spend) || spend <= 0) return { error: 'Enter an amount greater than zero', token: t };
 if (spend > SP.state.cashUSD + 1e-9) return { error: 'Insufficient USD cash. Available: ' + SP.fmtFiatUSD(SP.state.cashUSD) + '.', token: t };
 return { token: t, spend: spend };
 }

 function beginBuyProcessing() {
 var f = SP.ui.forms.buy;
 var v = validateBuy(f);
 if (v.error) {
 f.error = v.error;
 if (f.step === 'review' && v.error.indexOf('Insufficient') === 0) f.step = 'form';
 render();
 return;
 }
 f.error = '';
 f.step = 'processing';
 f.processing = true;
 render();
 var tokenId = f.tokenId, spend = v.spend;
 SP.later(function () {
 var res = Engine.buy(SP.state, { tokenId: tokenId, spend: spend, memo: '' });
 if (!res.ok) {
 var cur = SP.ui.forms.buy;
 cur.step = 'review';
 cur.processing = false;
 cur.error = res.error || 'Purchase failed';
 SP.toast(cur.error, 'error');
 render();
 return;
 }
 SP.ui.forms.buy = SP.defaultBuyForm();
 SP.ui.modal = null;
 SP.commit();
 notifyTx('Bought ' + SP.fmtAmount(res.tx.amount, { maxDp: 6 }) + ' ' + res.tx.symbol + ' · cash');
 render();
 }, 950);
 }

 /* ---------- sell ---------- */

 function validateSell(f) {
 var t = SP.token(f.tokenId);
 if (!t) return { error: 'Select a token to sell' };
 var amt = SP.num(f.amount);
 if (!isFinite(amt) || amt <= 0) return { error: 'Enter an amount greater than zero', token: t };
 if (amt > t.balance + 1e-12) return { error: 'Insufficient ' + t.symbol + ' balance. You have ' + SP.fmtAmount(t.balance) + ' ' + t.symbol + '.', token: t };
 return { token: t, amt: amt };
 }

 function beginSellProcessing() {
 var f = SP.ui.forms.sell;
 var v = validateSell(f);
 if (v.error) {
 f.error = v.error;
 if (f.step === 'review' && v.error.indexOf('Insufficient') === 0) f.step = 'form';
 render();
 return;
 }
 f.error = '';
 f.step = 'processing';
 f.processing = true;
 render();
 var tokenId = f.tokenId, amt = v.amt;
 SP.later(function () {
 var res = Engine.sell(SP.state, { tokenId: tokenId, amount: amt, memo: '' });
 if (!res.ok) {
 var cur = SP.ui.forms.sell;
 cur.step = 'review';
 cur.processing = false;
 cur.error = res.error || 'Sale failed';
 SP.toast(cur.error, 'error');
 render();
 return;
 }
 SP.ui.forms.sell = SP.defaultSellForm();
 SP.ui.modal = null;
 SP.commit();
 notifyTx('Sold ' + SP.fmtAmount(amt, { maxDp: 6 }) + ' ' + v.token.symbol + ' for ' + SP.fmtFiatUSD(res.tx.cashUSD != null ? res.tx.cashUSD : res.tx.usdValue) + ' cash');
 render();
 }, 950);
 }

 /* ---------- swap ---------- */

 function handleReviewSwap() {
 var q = SP.swapQuote();
 if (!q.from || !q.to || q.from.id === q.to.id) { SP.toast('Select two different tokens first', 'error'); return; }
 if (!q.valid) { SP.toast('Enter an amount greater than zero', 'error'); return; }
 if (q.insufficient) { SP.toast('Insufficient ' + q.from.symbol + ' balance', 'error'); return; }
 SP.ui.modal = { type: 'review-swap' };
 render();
 }

 function handleConfirmSwap() {
 var q = SP.swapQuote();
 if (!q.valid) { SP.toast('Enter an amount greater than zero', 'error'); return; }
 if (q.insufficient) { SP.toast('Insufficient ' + q.from.symbol + ' balance', 'error'); return; }
 var res = Engine.swap(SP.state, { fromId: q.from.id, toId: q.to.id, amountIn: q.amountIn, feeUSD: q.feeUSD, memo: '' });
 if (!res.ok) { SP.toast(res.error || 'Swap failed', 'error'); render(); return; }
 var tx = res.tx;
 SP.ui.swap.fromAmount = '';
 SP.ui.modal = { type: 'swap-success', txId: tx.id };
 SP.commit();
 notifyTx('Swapped ' + SP.fmtAmount(tx.swapIn.amount, { maxDp: 6 }) + ' ' + tx.swapIn.symbol + ' for ' + SP.fmtAmount(tx.swapOut.amount, { maxDp: 6 }) + ' ' + tx.swapOut.symbol);
 render();
 }

 /* ---------- token picker ---------- */

 function handlePickToken(id) {
 var m = SP.ui.modal;
 var t = SP.token(id);
 if (!m || !t) return;
 var ctx = m.context;

 if (ctx === 'swap-from' || ctx === 'swap-to') {
 var sw = SP.ui.swap;
 if (ctx === 'swap-from') {
 if (id === sw.toId) sw.toId = sw.fromId;
 sw.fromId = id;
 if (t.balance <= 0) sw.fromAmount = '';
 } else {
 if (id === sw.fromId) sw.fromId = sw.toId;
 sw.toId = id;
 }
 if (sw.fromId === sw.toId) {
 var alt = SP.state.tokens.filter(function (x) { return x.id !== sw.fromId; })[0];
 if (alt) { if (ctx === 'swap-from') sw.toId = alt.id; else sw.fromId = alt.id; }
 }
 SP.ui.modal = null;
 render();
 return;
 }

 if (ctx === 'send' || ctx === 'buy' || ctx === 'sell' || ctx === 'receive') {
 var f = SP.ui.forms[ctx];
 if (!f) return;
 f.tokenId = id;
 if (ctx === 'send') { f.amount = ''; f.error = ''; }
 else if (ctx === 'sell') { f.amount = ''; f.error = ''; }
 else if (ctx === 'buy') { f.error = ''; }
 else if (ctx === 'receive') { f.amount = SP.defaultReceiveForm(id).amount; }
 SP.ui.modal = { type: ctx };
 render();
 return;
 }

 if (ctx === 'simtx-token' || ctx === 'simtx-to') {
 var d = SP.ui.sim.txDraft;
 if (ctx === 'simtx-token') {
 if (d.toTokenId === id) d.toTokenId = d.tokenId;
 d.tokenId = id;
 } else {
 if (d.tokenId === id) d.tokenId = d.toTokenId;
 d.toTokenId = id;
 }
 d.error = '';
 SP.ui.modal = null;
 render();
 }
 }

 /* ---------- account / pickers ---------- */

 function handlePickOption(value) {
 var m = SP.ui.modal;
 if (!m || m.type !== 'picker') return;
 var key = m.key;
 var msg = '';
 if (key === 'theme') {
 if (['dark', 'light', 'system'].indexOf(value) < 0) return;
 SP.state.settings.theme = value;
 SP.applySettingsToDom();
 msg = 'Appearance: ' + (value === 'system' ? 'System' : value.charAt(0).toUpperCase() + value.slice(1));
 } else if (key === 'currency') {
 if (!SP.CURRENCIES[value]) return;
 SP.state.settings.currency = value;
 msg = 'Display currency: ' + value;
 } else if (key === 'network') {
 if (!SP.NETWORKS[value]) return;
 SP.state.network = value;
 msg = 'Network label: ' + SP.NETWORKS[value].label + ' ()';
 } else if (key === 'lockTimer') {
 if (!(value in SP.LOCK_TIMERS)) return;
 SP.state.settings.lockTimer = value;
 msg = 'Auto-lock: ' + SP.LOCK_TIMERS[value];
 } else {
 return;
 }
 SP.ui.modal = null;
 SP.commit();
 if (msg) SP.toast(msg, 'success');
 render();
 }

 function handleNameSave() {
 var draft = String(SP.ui.nameDraft != null ? SP.ui.nameDraft : SP.state.account.name).trim().slice(0, 28);
 if (!draft) { SP.toast('Account name cannot be empty', 'error'); return; }
 SP.state.account.name = draft;
 SP.ui.modal = null;
 SP.commit();
 SP.toast('Account name updated', 'success');
 render();
 }

 /* ============================================================
 Simulation Studio
 ============================================================ */

 function handleSetMarketMode(mode) {
 if (mode === 'live') {
 if (SP.state.marketMode === 'live') return;
 SP.state.marketMode = 'live';
 SP.state.live = { status: 'idle', lastSuccess: SP.state.live.lastSuccess || 0, lastAttempt: 0, message: '' };
 SP.commit();
 SP.startMarket();
 render();
 SP.toast('Live market mode on · prices refresh every 30s', 'info');
 } else {
 if (SP.state.marketMode === 'manual') return;
 SP.stopMarket();
 SP.state.marketMode = 'manual';
 SP.commit();
 render();
 SP.toast('Manual simulation mode · prices editable again', 'info');
 }
 }

 function handleSimTotal() {
 var sim = SP.ui.sim;
 var raw = String(sim.totalInput == null ? '' : sim.totalInput).trim();
 var n = SP.num(raw);
 if (raw === '' || !isFinite(n) || n <= 0) { sim.totalError = 'Enter a total value greater than zero'; render(); return; }
 var res = Engine.setTotalValue(SP.state, n);
 if (!res.ok) { sim.totalError = res.error || 'Could not apply total'; render(); return; }
 sim.totalInput = '';
 sim.totalError = '';
 SP.commit();
 SP.toast('Total portfolio value set to ' + SP.fmtFiat(res.total), 'success');
 render();
 }

 function handleSimCash() {
 var sim = SP.ui.sim;
 var raw = String(sim.cashInput == null ? '' : sim.cashInput).trim();
 var n = SP.num(raw);
 if (raw === '' || !isFinite(n) || n < 0) { sim.cashError = 'Enter a cash amount of 0 or more'; render(); return; }
 if (n > 1e15) { sim.cashError = 'Cash amount is too large'; render(); return; }
 SP.state.cashUSD = SP.round(n, 6);
 sim.cashInput = '';
 sim.cashError = '';
 SP.commit();
 SP.toast(' USD cash set to ' + SP.fmtFiatUSD(SP.state.cashUSD), 'success');
 render();
 }

 function handleSimTokenSave(form) {
 var id = form.dataset.id;
 var tok = SP.token(id);
 var sim = SP.ui.sim;
 var d = sim.drafts[id];
 if (!tok || !d) return;
 var live = SP.state.marketMode === 'live' && !!tok.cgId;
 var r = d.ranges || {};
 var patch = {
 name: d.name,
 symbol: d.symbol,
 balance: SP.num(d.balance),
 price: live ? tok.price : SP.num(d.price),
 ranges: {
 '1H': SP.num(r['1H']),
 '1D': live ? SP.rangeChange(tok, '1D') : SP.num(d.change24h),
 '1W': SP.num(r['1W']),
 '1M': SP.num(r['1M']),
 '1Y': SP.num(r['1Y']),
 'ALL': SP.num(r['ALL'])
 }
 };
 var res = Engine.updateToken(SP.state, id, patch);
 if (!res.ok) { d.error = res.error || 'Could not save token'; render(); return; }
 delete sim.drafts[id];
 SP.commit();
 SP.toast(tok.symbol + ' updated · ', 'success');
 render();
 }

 function handleRemoveToken(id) {
 var t = SP.token(id);
 if (!t) return;
 openConfirm({
 title: 'Remove ' + t.symbol + '?',
 message: 'This deletes ' + t.name + ' (' + t.symbol + ') and its balance from your portfolio. Transaction history that mentions it stays, but balances are not recalculated.',
 confirmLabel: 'Remove token',
 danger: true,
 icon: 'trash',
 sigKey: 'remove-token:' + id,
 onConfirm: function () {
 var res = Engine.removeToken(SP.state, id);
 if (!res.ok) { SP.toast(res.error || 'Could not remove token', 'error'); render(); return; }
 delete SP.ui.sim.drafts[id];
 if (SP.ui.sim.expanded === id) SP.ui.sim.expanded = null;
 var first = SP.tokenList()[0];
 var d = SP.ui.sim.txDraft;
 if (d.tokenId === id) d.tokenId = first ? first.id : '';
 if (d.toTokenId === id) d.toTokenId = first ? first.id : '';
 SP.ensureSwapPair();
 SP.commit();
 SP.toast(t.symbol + ' removed from simulation', 'success');
 if (SP.ui.route.name === 'token' && SP.ui.route.id === id) SP.navigate('home');
 else render();
 }
 });
 }

 /* ---------- chart history ---------- */

 function fmtDraftPct(v) {
 var n = SP.clamp(Math.round(v * 100) / 100, -99, 900);
 if (n === 0) n = 0;
 return n.toFixed(2);
 }

 function roundPct(v, lo, hi) {
 return fmtDraftPct(SP.clamp(v, lo == null ? -95 : lo, hi == null ? 900 : hi));
 }

 function openHistory(id) {
 var t = SP.token(id);
 if (!t) return;
 SP.ui.sim.historyDraft = {
 tokenId: t.id,
 name: t.name,
 h1: String(SP.rangeChange(t, '1H')),
 d1: String(SP.rangeChange(t, '1D')),
 w1: String(SP.rangeChange(t, '1W')),
 m1: String(SP.rangeChange(t, '1M')),
 y1: String(SP.rangeChange(t, '1Y')),
 all: String(SP.rangeChange(t, 'ALL')),
 seed: t.seed || t.id,
 error: ''
 };
 SP.ui.modal = { type: 'sim-history', id: t.id };
 render();
 }

 function handleHistoryShuffle() {
 var h = SP.ui.sim.historyDraft;
 if (!h) return;
 function j(span) { return (Math.random() * 2 - 1) * span; }
 var d = (Math.random() * 2 - 1) * 14;
 h.d1 = roundPct(d, -60, 80);
 h.h1 = roundPct(d * 0.2 + j(1.2), -20, 25);
 h.w1 = roundPct(d * 1.7 + j(7), -70, 120);
 h.m1 = roundPct(d * 2.6 + j(14), -80, 200);
 h.y1 = roundPct(d * 5 + j(45), -90, 500);
 h.all = roundPct(SP.num(h.y1) + j(35) + (Math.random() < 0.5 ? -10 : 30), -95, 800);
 h.seed = 'shape|' + Date.now().toString(36) + '|' + Math.random().toString(36).slice(2, 8);
 h.error = '';
 render();
 }

 function handleHistoryNoise() {
 var h = SP.ui.sim.historyDraft;
 if (!h) return;
 h.seed = 'shape|' + Date.now().toString(36) + '|' + Math.random().toString(36).slice(2, 8);
 h.error = '';
 render();
 SP.toast('Chart shape randomized — save to apply', 'info');
 }

 function handleHistorySave() {
 var h = SP.ui.sim.historyDraft;
 if (!h) return;
 var t = SP.token(h.tokenId);
 if (!t) { h.error = 'Token no longer exists'; render(); return; }
 var keys = ['h1', 'd1', 'w1', 'm1', 'y1', 'all'];
 var labels = { h1: '1H', d1: '1D', w1: '1W', m1: '1M', y1: '1Y', all: 'ALL' };
 var vals = {};
 for (var i = 0; i < keys.length; i++) {
 var k = keys[i];
 var raw = String(h[k] == null ? '' : h[k]).trim();
 var n = SP.num(raw);
 if (raw === '' || !isFinite(n)) { h.error = 'Enter a number for ' + labels[k] + ' (use a minus sign for declines)'; render(); return; }
 if (n < -99 || n > 1e6) { h.error = labels[k] + ' must be between -99% and 1,000,000%'; render(); return; }
 vals[k] = n;
 }
 var ranges = {
 '1H': vals.h1, '1D': vals.d1, '1W': vals.w1,
 '1M': vals.m1, '1Y': vals.y1, 'ALL': vals.all
 };
 var res = Engine.updateToken(SP.state, t.id, { ranges: ranges, seed: h.seed });
 if (!res.ok) { h.error = res.error || 'Could not save history'; render(); return; }
 var d = SP.ui.sim.drafts[t.id];
 if (d) {
 d.change24h = String(SP.rangeChange(t, '1D'));
 d.ranges = {
 '1H': String(SP.rangeChange(t, '1H')), '1W': String(SP.rangeChange(t, '1W')),
 '1M': String(SP.rangeChange(t, '1M')), '1Y': String(SP.rangeChange(t, '1Y')),
 'ALL': String(SP.rangeChange(t, 'ALL'))
 };
 d.seed = t.seed;
 d.error = '';
 }
 SP.ui.sim.historyDraft = null;
 SP.ui.modal = null;
 SP.commit();
 SP.toast('Chart history updated · ' + t.symbol, 'success');
 render();
 }

 /* ---------- transactions ---------- */

 function handleSimTxAdd() {
 var sim = SP.ui.sim;
 var d = sim.txDraft;
 d.error = '';
 if (!SP.state.tokens.length) { d.error = 'Add a token first — transactions need an asset'; render(); return; }
 var ts = SP.fromLocalInput(d.timestamp);
 if (!isFinite(ts)) { d.error = 'Pick a valid date and time'; render(); return; }
 var status = ['confirmed', 'pending', 'failed'].indexOf(d.status) >= 0 ? d.status : 'confirmed';
 var type = d.type;
 var amount = SP.num(d.amount);
 var memo = String(d.memo || '').trim().slice(0, 140);
 var apply = !!d.applyBalances;
 var base = { status: status, timestamp: ts, memo: memo, applyBalances: apply };
 var res;
 if (type === 'receive' || type === 'airdrop') {
 res = Engine.receive(SP.state, Object.assign({}, base, { tokenId: d.tokenId, amount: amount, type: type }));
 } else if (type === 'send') {
 res = Engine.send(SP.state, Object.assign({}, base, {
 tokenId: d.tokenId, amount: amount,
 to: Store.simAddress('SimDst', 'simtx|' + ts + '|' + Math.random())
 }));
 } else if (type === 'buy') {
 var tb = SP.token(d.tokenId);
 res = Engine.buy(SP.state, Object.assign({}, base, {
 tokenId: d.tokenId, amount: amount,
 spend: tb && isFinite(amount) ? amount * tb.price : NaN
 }));
 } else if (type === 'sell') {
 res = Engine.sell(SP.state, Object.assign({}, base, { tokenId: d.tokenId, amount: amount }));
 } else if (type === 'swap') {
 if (!d.tokenId || !d.toTokenId || d.tokenId === d.toTokenId) { d.error = 'Choose two different tokens for a swap'; render(); return; }
 var outRaw = String(d.outAmount == null ? '' : d.outAmount).trim();
 var outAmt = outRaw === '' ? null : SP.num(outRaw);
 res = Engine.swap(SP.state, Object.assign({}, base, {
 fromId: d.tokenId, toId: d.toTokenId, amountIn: amount, amountOut: outAmt
 }));
 } else {
 d.error = 'Unsupported transaction type'; render(); return;
 }
 if (!res || !res.ok) { d.error = (res && res.error) || 'Could not add transaction'; render(); return; }

 var title = res.tx ? SP.txTitle(res.tx) : 'Transaction';
 var applied = res.applied !== false && status === 'confirmed' && apply;
 var note = applied ? 'balances updated' : (status === 'confirmed' ? 'history only' : status + ' · balances unchanged');
 SP.ui.sim.txDraft = SP.defaultTxDraft();
 SP.ui.sim.txDraft.timestamp = SP.toLocalInput(Date.now());
 SP.commit();
 SP.toast(title + ' added · ' + note, 'success');
 render();
 }

 function handleTxEditOpen(id) {
 var tx = null;
 for (var i = 0; i < SP.state.transactions.length; i++) if (SP.state.transactions[i].id === id) tx = SP.state.transactions[i];
 if (!tx) { SP.toast('Transaction no longer exists', 'error'); render(); return; }
 SP.ui.sim.txEdit = {
 id: tx.id,
 status: tx.status,
 timestamp: SP.toLocalInput(tx.timestamp),
 memo: tx.memo || '',
 error: ''
 };
 SP.ui.modal = { type: 'sim-tx-edit', id: tx.id };
 render();
 }

 function handleTxEditSave() {
 var e = SP.ui.sim.txEdit;
 if (!e) return;
 var ts = SP.fromLocalInput(e.timestamp);
 if (!isFinite(ts)) { e.error = 'Pick a valid date and time'; render(); return; }
 var res = Engine.updateTx(SP.state, e.id, { status: e.status, timestamp: ts, memo: String(e.memo || '').trim().slice(0, 140) });
 if (!res.ok) { e.error = res.error || 'Could not save record'; render(); return; }
 SP.ui.sim.txEdit = null;
 SP.ui.modal = null;
 SP.commit();
 SP.toast('Transaction record updated', 'success');
 render();
 }

 function resetEverything() {
 SP.clearTimers();
 window.SpecterMarket.stop();
 SP.state = Store.defaultState();
 SP.freshUi();
 SP.ensureSwapPair();
 SP.ui.sim.txDraft.timestamp = SP.toLocalInput(Date.now());
 SP.applySettingsToDom();
 SP.commit();
 SP.navigate('home');
 SP.toast('Simulation reset to defaults', 'success');
 }

 function applyImportedState(next) {
 SP.clearTimers();
 window.SpecterMarket.stop();
 SP.state = next;
 if (SP.state.settings.hideOnOpen) SP.state.settings.hideBalances = true;
 SP.freshUi();
 SP.ensureSwapPair();
 SP.ui.sim.txDraft.timestamp = SP.toLocalInput(Date.now());
 SP.commit();
 SP.applySettingsToDom();
 SP.navigate('home');
 if (SP.state.marketMode === 'live') SP.startMarket();
 SP.toast('Simulation imported from backup', 'success');
 }

 /* ---------- backup ---------- */

 function handleExport() {
 try {
 var blob = new Blob([JSON.stringify(SP.state, null, 2)], { type: 'application/json' });
 var url = URL.createObjectURL(blob);
 var a = document.createElement('a');
 a.href = url;
 a.download = 'specter-simulation-backup.json';
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);
 setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
 SP.toast('Backup exported — specter-simulation-backup.json', 'success');
 } catch (err) {
 SP.toast('Export failed — ' + (err && err.message ? err.message : 'browser blocked the download'), 'error');
 }
 }

 function handleImportClick() {
 var input = document.getElementById('import-file');
 if (!input) { SP.toast('Import input unavailable', 'error'); return; }
 input.value = '';
 input.click();
 }

 function handleImportFile(el) {
 var file = el.files && el.files[0];
 if (!file) return;
 if (file.size > 5 * 1024 * 1024) {
 el.value = '';
 SP.toast('Import failed — file is larger than 5 MB', 'error');
 return;
 }
 var reader = new FileReader();
 reader.onerror = function () { el.value = ''; SP.toast('Import failed — could not read the file', 'error'); };
 reader.onload = function () {
 el.value = '';
 var parsed;
 try { parsed = JSON.parse(String(reader.result || '')); }
 catch (err) { SP.toast('Import failed — file is not valid JSON', 'error'); return; }
 if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.tokens)) {
 SP.toast('Import failed — not a Specter backup file', 'error');
 return;
 }
 var next = Store.normalize(parsed);
 if (!next) { SP.toast('Import failed — backup could not be read', 'error'); return; }
 SP.ui.pendingImport = next;
 openConfirm({
 title: 'Import simulation data?',
 message: 'This replaces your current portfolio, tokens, settings and history with the backup. Export your current data first if you want to keep it.',
 confirmLabel: 'Import backup',
 danger: true,
 icon: 'upload',
 sigKey: 'import-backup',
 onConfirm: function () {
 applyImportedState(next);
 }
 });
 };
 reader.readAsText(file);
 }

 /* ============================================================
 Import-file hidden input placement (settings view owns it)
 ============================================================ */

 function handleDataChange(el) {
 if (el.dataset.change === 'import-file') handleImportFile(el);
 }

 /* ============================================================
  Auth screens - login, signup, reset, verify, new password
  ============================================================ */

 var AUTH_BUSY_MS = 520;
 var resendTimer = null;
 var resendInFlight = false;

 function authState() {
  if (!SP.ui.auth) SP.freshAuthUi('login');
  return SP.ui.auth;
 }

 function authReducedMotion() {
  if (SP.state && SP.state.settings && SP.state.settings.reduceMotion) return true;
  try {
   return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { return false; }
 }

 function authSuccessDelay() { return authReducedMotion() ? 280 : 380; }

 function clearChallengeSafe() {
  var Auth = window.SpecterAuth;
  if (!Auth || typeof Auth.clearChallenge !== 'function') return;
  try { Auth.clearChallenge(); } catch (e) { /* memory-only challenge */ }
 }

 function focusAuthHeading() {
  var heading = document.getElementById('auth-heading');
  if (!heading || typeof heading.focus !== 'function') return;
  try { heading.focus({ preventScroll: true }); } catch (e) { heading.focus(); }
 }

 function focusAuthField(key) {
  var el = document.querySelector('[data-fk="auth-' + key + '"]');
  if (!el || typeof el.focus !== 'function') return false;
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  if (typeof el.scrollIntoView === 'function') {
   try { el.scrollIntoView({ block: 'center', behavior: authReducedMotion() ? 'auto' : 'smooth' }); }
   catch (e2) { /* older engines */ }
  }
  if (typeof el.select === 'function' && el.type !== 'checkbox') {
   try { el.select(); } catch (e3) { /* noop */ }
  }
  return true;
 }

 function focusCodeBox(index, select) {
  var el = document.querySelector('.auth-shell [data-code-index="' + index + '"]');
  if (!el || typeof el.focus !== 'function') return;
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  if (select && typeof el.select === 'function') {
   try { el.select(); } catch (e2) { /* noop */ }
  }
 }

 function firstEmptyCodeIndex() {
  var a = authState();
  for (var i = 0; i < 4; i++) {
   if (!a.code || !a.code[i]) return i;
  }
  return 0;
 }

 function revealAuthAlert() {
  window.setTimeout(function () {
   var alert = document.getElementById('auth-alert');
   if (!alert || typeof alert.scrollIntoView !== 'function') return;
   try { alert.scrollIntoView({ block: 'nearest', behavior: authReducedMotion() ? 'auto' : 'smooth' }); }
   catch (e) { alert.scrollIntoView(false); }
  }, 0);
 }

 function shakeAuthTarget(selector) {
  var el = document.querySelector(selector);
  if (!el || !el.classList) return;
  el.classList.remove('is-shake');
  // Force a reflow so the keyframe restarts on consecutive failures.
  void el.offsetWidth;
  el.classList.add('is-shake');
  window.setTimeout(function () {
   if (el.classList) el.classList.remove('is-shake');
  }, 520);
 }

 // Clears alerts and error rings in place so typing never replays entrance motion.
 function clearAuthFeedbackDom() {
  var a = SP.ui.auth;
  if (!a) return;
  a.error = '';
  a.notice = '';
  a.noticeKind = '';
  a.fieldErrors = {};
  var alerts = document.getElementById('auth-alerts');
  if (alerts) alerts.innerHTML = '';
  var boxes = document.querySelectorAll('.auth-shell .has-error');
  for (var i = 0; i < boxes.length; i++) boxes[i].classList.remove('has-error');
  var invalid = document.querySelectorAll('.auth-shell [aria-invalid="true"]');
  for (var j = 0; j < invalid.length; j++) {
   invalid[j].removeAttribute('aria-invalid');
   invalid[j].removeAttribute('aria-describedby');
  }
 }

 function setAuthErrors(errors, message, opts) {
  opts = opts || {};
  var a = authState();
  a.fieldErrors = errors || {};
  a.error = message || 'Check the highlighted fields and try again.';
  a.notice = '';
  a.noticeKind = '';
  render();
  if (opts.code) {
   shakeAuthTarget('.auth-code-row');
   var idx = opts.focusEmpty ? firstEmptyCodeIndex() : 0;
   focusAuthField('code-' + idx);
   return;
  }
  shakeAuthTarget('.auth-form');
  var order = ['email', 'password', 'confirm'];
  for (var i = 0; i < order.length; i++) {
   if (a.fieldErrors[order[i]] && focusAuthField(order[i])) return;
  }
  focusAuthHeading();
  revealAuthAlert();
 }

 function validateAuthStep(step, a) {
  var Auth = window.SpecterAuth || {};
  var errors = {};
  var pw = String(a.password || '');
  var cf = String(a.confirm || '');
  var emailCheck;

  function checkEmail() {
   if (typeof Auth.validateEmail === 'function') {
    emailCheck = Auth.validateEmail(a.email);
   } else {
    var value = String(a.email == null ? '' : a.email).trim().toLowerCase();
    if (!value) emailCheck = { ok: false, value: value, error: 'Enter your email address.' };
    else if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
     emailCheck = { ok: false, value: value, error: 'Enter a valid email address.' };
    } else emailCheck = { ok: true, value: value, error: '' };
   }
   a.email = emailCheck.value || a.email;
   if (!emailCheck.ok) errors.email = emailCheck.error || 'Enter a valid email address.';
  }

  function passwordError(pw, emptyMessage) {
   if (!pw) return emptyMessage;
   if (typeof Auth.passwordProblem === 'function') return Auth.passwordProblem(pw) || '';
   if (pw.length < 8) return 'Use at least 8 characters.';
   if (pw.length > 128) return 'Keep the password under 128 characters.';
   if (!/\S/.test(pw)) return 'Use at least 8 characters.';
   return '';
  }

  function checkConfirm(emptyMessage) {
   if (pw) {
    if (!cf) errors.confirm = emptyMessage;
    else if (cf !== pw) errors.confirm = 'Passwords do not match.';
   } else if (cf) {
    errors.confirm = 'Passwords do not match.';
   }
  }

  if (step === 'login') {
   checkEmail();
   if (!pw) errors.password = 'Enter your password.';
  } else if (step === 'signup') {
   checkEmail();
   var prob = passwordError(pw, 'Choose a password.');
   if (prob) errors.password = prob;
   checkConfirm('Confirm your password.');
  } else if (step === 'forgot') {
   checkEmail();
  } else if (step === 'verify') {
   var digits = (a.code || []).join('').replace(/\D/g, '');
   if (digits.length !== 4) errors.code = 'Enter the 4-digit code.';
   else a.code = digits.split('');
  } else if (step === 'newpass') {
   var probNew = passwordError(pw, 'Choose a new password.');
   if (probNew) errors.password = probNew;
   checkConfirm('Confirm your new password.');
  }

  var order = step === 'verify' ? ['code']
   : step === 'forgot' ? ['email']
   : step === 'newpass' ? ['password', 'confirm']
   : ['email', 'password', 'confirm'];
  var message = '';
  for (var i = 0; i < order.length; i++) {
   if (errors[order[i]]) { message = errors[order[i]]; break; }
  }
  return { errors: errors, message: message };
 }

 /* ---------- verify: code boxes + resend ticker ---------- */

 function codeBoxEls() {
  return document.querySelectorAll('.auth-shell [data-code-index]');
 }

 function syncCodeDom() {
  var a = authState();
  var boxes = codeBoxEls();
  for (var i = 0; i < boxes.length; i++) {
   var idx = Number(boxes[i].dataset.codeIndex);
   var val = (a.code && a.code[idx]) ? String(a.code[idx]) : '';
   if (boxes[i].value !== val) boxes[i].value = val;
   if (boxes[i].classList) boxes[i].classList.toggle('has-value', !!val);
  }
 }

 function popCodeBox(index) {
  var box = document.querySelector('.auth-shell [data-code-index="' + index + '"]');
  if (!box || !box.classList) return;
  box.classList.remove('is-pop');
  void box.offsetWidth;
  box.classList.add('is-pop');
  window.setTimeout(function () {
   if (box.classList) box.classList.remove('is-pop');
  }, 240);
 }

 function applyCodeDigits(startIndex, digits) {
  var a = authState();
  if (!a.code || a.code.length !== 4) a.code = ['', '', '', ''];
  var filled = [];
  for (var k = 0; k < digits.length; k++) {
   var idx = startIndex + k;
   if (idx > 3) break;
   a.code[idx] = digits.charAt(k);
   filled.push(idx);
  }
  clearAuthFeedbackDom();
  syncCodeDom();
  return filled;
 }

 function handleCodeInput(el) {
  var a = authState();
  if (a.submitting || a.success) return;
  var index = Number(el.dataset.codeIndex);
  if (!(index >= 0 && index <= 3)) return;
  if (!a.code || a.code.length !== 4) a.code = ['', '', '', ''];
  var raw = String(el.value || '');
  var digits = raw.replace(/\D/g, '');
  var prev = a.code[index] || '';

  if (!digits) {
   if (!raw) {
    a.code[index] = '';
    clearAuthFeedbackDom();
   }
   syncCodeDom();
   return;
  }

  // A digit typed into an already filled box replaces it.
  if (prev && raw.length === 2 && raw.charAt(0) === prev && digits.length === 2) {
   digits = digits.charAt(1);
  }

  if (digits.length > 1) {
   var start = digits.length >= 4 ? 0 : (index + digits.length > 4 ? 4 - digits.length : index);
   var filled = applyCodeDigits(start, digits.slice(0, 4));
   var last = filled[filled.length - 1];
   if (last == null) { syncCodeDom(); return; }
   popCodeBox(last);
   focusCodeBox(last < 3 ? last + 1 : 3, true);
   return;
  }

  a.code[index] = digits.charAt(0);
  clearAuthFeedbackDom();
  syncCodeDom();
  popCodeBox(index);
  focusCodeBox(index < 3 ? index + 1 : 3, true);
 }

 function handleCodeKeydown(e, el) {
  var a = authState();
  if (a.submitting || a.success) return;
  var index = Number(el.dataset.codeIndex);
  if (e.key === 'Enter') {
   e.preventDefault();
   submitAuthForm();
   return;
  }
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Backspace') {
   if (!el.value && index > 0) {
    e.preventDefault();
    if (!a.code || a.code.length !== 4) a.code = ['', '', '', ''];
    a.code[index - 1] = '';
    a.code[index] = '';
    clearAuthFeedbackDom();
    syncCodeDom();
    focusCodeBox(index - 1, true);
   }
   return;
  }
  if (e.key === 'ArrowLeft') {
   e.preventDefault();
   focusCodeBox(Math.max(0, index - 1), true);
   return;
  }
  if (e.key === 'ArrowRight') {
   e.preventDefault();
   focusCodeBox(Math.min(3, index + 1), true);
  }
 }

 function onPaste(e) {
  var el = e.target;
  if (!el || !el.matches || !el.matches('[data-code-index]')) return;
  var a = authState();
  if (a.submitting || a.success) return;
  var text = '';
  try {
   var cd = e.clipboardData || window.clipboardData;
   if (cd && typeof cd.getData === 'function') text = cd.getData('text') || '';
  } catch (err) { text = ''; }
  e.preventDefault();
  var digits = String(text).replace(/\D/g, '').slice(0, 4);
  if (!digits) return;
  var index = Number(el.dataset.codeIndex) || 0;
  var start = digits.length >= 4 ? 0 : (index + digits.length > 4 ? 4 - digits.length : index);
  var filled = applyCodeDigits(start, digits);
  var last = filled[filled.length - 1];
  if (last == null) return;
  popCodeBox(last);
  focusCodeBox(last < 3 ? last + 1 : 3, true);
 }

 function resendRemainingSeconds() {
  var a = SP.ui.auth;
  if (!a || !a.resendAt) return 0;
  return Math.max(0, Math.ceil((a.resendAt - Date.now()) / 1000));
 }

 function stopResendTicker() {
  if (resendTimer == null) return;
  window.clearInterval(resendTimer);
  resendTimer = null;
 }

 function tickResend() {
  var a = SP.ui.auth;
  if (!a || a.step !== 'verify' || SP.ui.authed !== false) {
   stopResendTicker();
   return;
  }
  var btn = document.getElementById('auth-resend');
  if (!btn) return;
  var remaining = resendRemainingSeconds();
  if (remaining > 0) {
   btn.textContent = 'Resend in ' + remaining + 's';
   btn.disabled = true;
   return;
  }
  btn.textContent = 'Resend Code';
  btn.disabled = !!(a.submitting || a.success);
  stopResendTicker();
 }

 function startResendTicker() {
  stopResendTicker();
  tickResend();
  if (resendRemainingSeconds() <= 0) return;
  resendTimer = window.setInterval(tickResend, 250);
 }

 function applyResendResult(res) {
  var a = authState();
  if (a.step !== 'verify' || a.submitting || a.success) return;
  if (res && res.ok) {
   if (!res.resendAt) {
    var info = null;
    try {
     info = window.SpecterAuth && window.SpecterAuth.getChallenge ? window.SpecterAuth.getChallenge() : null;
    } catch (e) { info = null; }
    if (info) {
     res.resendAt = info.resendAt;
     res.expiresAt = info.expiresAt;
    }
   }
   a.devCode = res.devCode || '';
   a.resendAt = res.resendAt || 0;
   a.codeExpiresAt = res.expiresAt || (Date.now() + 600000);
   a.code = ['', '', '', ''];
   a.error = '';
   a.notice = '';
   a.noticeKind = '';
   a.fieldErrors = {};
   render();
   startResendTicker();
   focusCodeBox(0, true);
   return;
  }
  if (res && res.code === 'cooldown') {
   a.resendAt = Date.now() + (res.waitMs || 0);
   a.error = res.error || 'Wait before requesting another code.';
   a.notice = '';
   a.noticeKind = '';
   a.fieldErrors = {};
   render();
   startResendTicker();
   revealAuthAlert();
   return;
  }
  a.code = ['', '', '', ''];
  setAuthErrors({ code: true }, (res && res.error) || 'Could not resend the code. Try again.', { code: true });
 }

 function resendAuthCode() {
  var Auth = window.SpecterAuth;
  var a = authState();
  if (!Auth || typeof Auth.resendCode !== 'function') return;
  if (a.step !== 'verify' || a.submitting || a.success || resendInFlight) return;
  var epoch = SP.ui.authEpoch || 0;
  resendInFlight = true;
  Promise.resolve(Auth.resendCode()).then(function (res) {
   resendInFlight = false;
   if ((SP.ui.authEpoch || 0) !== epoch) return;
   applyResendResult(res);
  }, function () {
   resendInFlight = false;
   if ((SP.ui.authEpoch || 0) !== epoch) return;
   applyResendResult({ ok: false, error: 'Could not resend the code. Try again.' });
  });
 }

 function autofillCode() {
  var a = authState();
  if (a.step !== 'verify' || a.submitting || a.success) return;
  var code = String(a.devCode || '').replace(/\D/g, '');
  if (code.length !== 4) return;
  a.code = code.split('');
  clearAuthFeedbackDom();
  syncCodeDom();
  for (var i = 0; i < 4; i++) {
   (function (idx) {
    window.setTimeout(function () { popCodeBox(idx); }, idx * 28);
   })(i);
  }
  var submit = document.querySelector('.auth-shell [data-fk="auth-submit"]');
  if (submit && typeof submit.focus === 'function') {
   try { submit.focus({ preventScroll: true }); } catch (e) { submit.focus(); }
  }
 }

 /* ---------- step transitions + back/nav ---------- */

 function switchAuthStep(step, patch) {
  if (SP.AUTH_STEPS.indexOf(step) < 0) return;
  var a = authState();
  var keepEmail = a.email || '';
  a.step = step;
  a.submitting = false;
  a.success = false;
  a.error = '';
  a.notice = '';
  a.noticeKind = '';
  a.fieldErrors = {};
  a.password = '';
  a.confirm = '';
  a.code = ['', '', '', ''];
  a.intent = '';
  a.pendingEmail = '';
  a.resetToken = '';
  a.devCode = '';
  a.resendAt = 0;
  a.codeExpiresAt = 0;
  a.email = keepEmail;
  if (patch) {
   Object.keys(patch).forEach(function (k) {
    if (k === 'code' && Array.isArray(patch[k])) {
     a.code = [0, 1, 2, 3].map(function (i) { return patch[k][i] ? String(patch[k][i]) : ''; });
    } else if (patch[k] !== undefined) {
     a[k] = patch[k];
    }
   });
  }
  stopResendTicker();
  SP.ui.scrollMem['auth:main'] = 0;
  render();
  var scroller = document.getElementById('auth-main');
  if (scroller) scroller.scrollTop = 0;
  if (step === 'verify' && a.resendAt) startResendTicker();
  focusAuthHeading();
 }

 function authBack() {
  var a = authState();
  if (a.submitting || a.success) return;
  if (a.step === 'login') {
   var active = document.activeElement;
   if (active && active.closest && active.closest('.auth-shell') && typeof active.blur === 'function') active.blur();
   a.error = '';
   a.notice = '';
   a.noticeKind = '';
   a.fieldErrors = {};
   stopResendTicker();
   SP.ui.scrollMem['auth:main'] = 0;
   var scroller = document.getElementById('auth-main');
   if (scroller) scroller.scrollTop = 0;
   render();
   return;
  }
  if (a.step === 'signup' || a.step === 'forgot') {
   clearChallengeSafe();
   switchAuthStep('login');
   return;
  }
  if (a.step === 'verify') {
   var intent = a.intent || 'reset';
   var email = a.pendingEmail || a.email || '';
   clearChallengeSafe();
   if (intent === 'signup') switchAuthStep('signup', { email: email });
   else switchAuthStep('forgot', { email: email });
   return;
  }
  if (a.step === 'newpass') {
   var mail = a.pendingEmail || a.email || '';
   clearChallengeSafe();
   switchAuthStep('forgot', { email: mail });
  }
 }

 function authNav(step) {
  var a = authState();
  if (a.submitting || a.success) return;
  if (['login', 'signup', 'forgot'].indexOf(step) < 0 || a.step === step) return;
  clearChallengeSafe();
  switchAuthStep(step);
 }

 function fillDemoCredentials() {
  var Auth = window.SpecterAuth;
  if (!Auth) return;
  var a = authState();
  if (a.submitting || a.success) return;
  var profile = null;
  try { profile = Auth.getProfile ? Auth.getProfile() : null; } catch (e) { profile = null; }
  if (!profile || !profile.demo) { render(); return; }
  clearChallengeSafe();
  a.step = 'login';
  a.intent = '';
  a.pendingEmail = '';
  a.resetToken = '';
  a.devCode = '';
  a.resendAt = 0;
  a.codeExpiresAt = 0;
  a.code = ['', '', '', ''];
  a.email = profile.email || Auth.DEFAULT_EMAIL || '';
  a.password = Auth.DEFAULT_PASSWORD || '';
  a.confirm = '';
  a.submitting = false;
  a.success = false;
  a.error = '';
  a.notice = '';
  a.noticeKind = '';
  a.fieldErrors = {};
  stopResendTicker();
  render();
  var submit = document.querySelector('[data-fk="auth-submit"]');
  if (submit && typeof submit.focus === 'function') {
   try { submit.focus({ preventScroll: true }); } catch (e2) { submit.focus(); }
  }
 }

 function providerNotice(provider) {
  var a = authState();
  if (a.submitting || a.success) return;
  var name, need;
  if (provider === 'apple') {
   name = 'Apple';
   need = 'an Apple Service ID and server-side token validation';
  } else if (provider === 'google') {
   name = 'Google';
   need = 'a Google OAuth client ID and server-side token validation';
  } else return;
  a.error = '';
  a.fieldErrors = {};
  a.noticeKind = 'info';
  a.notice = name + ' sign-in needs ' + need + '. Nothing was shared or created. Use email and password instead.';
  // Render at the current scroll offset, then nudge the alert into view if needed.
  var scroller = document.getElementById('auth-main');
  var keepScroll = scroller ? scroller.scrollTop : 0;
  render();
  var after = document.getElementById('auth-main');
  if (after) after.scrollTop = keepScroll;
  SP.ui.scrollMem['auth:main'] = keepScroll;
  revealAuthAlert();
 }

 /* ---------- submit pipeline ---------- */

 function finishAuthSuccess(a, epoch, kind) {
  stopResendTicker();
  a.submitting = false;
  a.success = true;
  a.error = '';
  a.notice = '';
  a.noticeKind = '';
  a.fieldErrors = {};
  render();
  SP.later(function () {
   if ((SP.ui.authEpoch || 0) !== epoch) return;
   var cur = SP.ui.auth;
   if (!cur || !cur.success) return;
   SP.onAuthSuccess(kind);
  }, authSuccessDelay());
 }

 function finishAuthFailure(step, res) {
  var a = authState();
  a.submitting = false;
  a.success = false;
  var message = (res && res.error) || 'Could not complete that request. Try again.';
  var fields = {};
  if (res && res.fields) {
   Object.keys(res.fields).forEach(function (k) {
    if (res.fields[k]) fields[k] = typeof res.fields[k] === 'string' ? res.fields[k] : message;
   });
  }
  if (!Object.keys(fields).length && res) {
   if (step === 'login' && res.code === 'bad-password') fields.password = message;
   else if (step === 'login' && res.code === 'no-profile') fields.email = message;
   else if (step === 'signup' && res.code === 'email-exists') fields.email = message;
   else if (step === 'forgot' && res.code === 'no-profile') fields.email = message;
   else if (step === 'newpass' && res.code === 'reuse') fields.password = message;
  }
  if (step === 'verify') {
   a.code = ['', '', '', ''];
   setAuthErrors({ code: message }, message, { code: true });
   return;
  }
  setAuthErrors(fields, message);
 }

 function finishAuthSubmit(step, epoch, startedAt, res) {
  var wait = Math.max(0, AUTH_BUSY_MS - (Date.now() - startedAt));
  SP.later(function () {
   // A lock/sign-out or reset may have replaced this attempt.
   if ((SP.ui.authEpoch || 0) !== epoch) return;
   var a = authState();
   if (a.step !== step || !a.submitting) return;
   res = res || { ok: false, error: 'Something went wrong. Try again.' };

   if (res.ok) {
    if (step === 'signup' || step === 'forgot') {
     var email = res.email || a.email;
     switchAuthStep('verify', {
      intent: step === 'signup' ? 'signup' : 'reset',
      email: email,
      pendingEmail: email,
      devCode: res.devCode || '',
      resendAt: res.resendAt || 0,
      codeExpiresAt: res.expiresAt || 0
     });
     return;
    }
    if (step === 'verify') {
     if (res.intent === 'signup') {
      finishAuthSuccess(a, epoch, 'signup');
      return;
     }
     stopResendTicker();
     a.submitting = false;
     a.success = true;
     a.error = '';
     a.notice = '';
     a.noticeKind = '';
     a.fieldErrors = {};
     a.intent = 'reset';
     a.pendingEmail = res.email || a.pendingEmail;
     a.resetToken = res.token || '';
     render();
     SP.later(function () {
      if ((SP.ui.authEpoch || 0) !== epoch) return;
      var cur = SP.ui.auth;
      if (!cur || cur.step !== 'verify' || !cur.success) return;
      switchAuthStep('newpass', {
       intent: 'reset',
       email: res.email || cur.pendingEmail,
       pendingEmail: res.email || cur.pendingEmail,
       resetToken: res.token || cur.resetToken
      });
     }, authSuccessDelay());
     return;
    }
    finishAuthSuccess(a, epoch, step === 'newpass' ? 'reset' : 'login');
    return;
   }

   finishAuthFailure(step, res);
  }, wait);
 }

 function submitAuthForm() {
  var Auth = window.SpecterAuth;
  if (!Auth) return;
  var a = authState();
  if (a.submitting || a.success) return;
  var step = a.step || 'login';
  if (SP.AUTH_STEPS.indexOf(step) < 0) step = 'login';
  var v = validateAuthStep(step, a);
  if (v.message) {
   setAuthErrors(v.errors, v.message, { code: step === 'verify', focusEmpty: step === 'verify' });
   return;
  }

  a.error = '';
  a.notice = '';
  a.noticeKind = '';
  a.fieldErrors = {};
  var epoch = SP.ui.authEpoch || 0;
  a.submitting = true;
  render();

  var startedAt = Date.now();
  var work;
  if (step === 'login') work = Auth.signIn({ email: a.email, password: a.password, remember: true });
  else if (step === 'signup') work = Auth.beginSignup({ email: a.email, password: a.password });
  else if (step === 'forgot') work = Auth.beginReset({ email: a.email });
  else if (step === 'verify') work = Auth.verifyCode({ code: (a.code || []).join('') });
  else work = Auth.completeReset({ email: a.pendingEmail || a.email, token: a.resetToken, password: a.password, remember: true });

  Promise.resolve(work).then(function (res) {
   finishAuthSubmit(step, epoch, startedAt, res);
  }, function () {
   finishAuthSubmit(step, epoch, startedAt, { ok: false, error: 'Local verification failed. Reload and try again.' });
  });
 }

 // When a mobile keyboard opens, keep the focused field visible inside the
 // login scroll area without fighting the browser's own scroll.
 var lastAuthReveal = 0;
 function revealFocusedAuthField(target) {
  if (!target || !target.closest || !target.closest('.auth-main')) return;
  var now = Date.now();
  if (now - lastAuthReveal < 120) return;
  lastAuthReveal = now;
  window.setTimeout(function () {
   var scroller = document.getElementById('auth-main');
   if (!scroller || !document.body.contains(target)) return;
   var wrap = target.closest('.auth-field') || target;
   var wr = wrap.getBoundingClientRect();
   var sr = scroller.getBoundingClientRect();
   var pad = 16;
   if (wr.top < sr.top + pad) scroller.scrollTop -= (sr.top + pad - wr.top);
   else if (wr.bottom > sr.bottom - pad) scroller.scrollTop += (wr.bottom - sr.bottom + pad);
  }, 260);
 }

 /* ============================================================
  Action table
  ============================================================ */

 var actions = {
 /* ----- auth screens ----- */
 'auth-back': function () { authBack(); },
 'auth-nav': function (el) { authNav(el.dataset.step || 'login'); },
 'auth-resend': function () { resendAuthCode(); },
 'auth-autofill-code': function () { autofillCode(); },
 'auth-provider': function (el) { providerNotice(el.dataset.provider || ''); },
 'auth-fill-demo': function () { fillDemoCredentials(); },
 'auth-lock': function () { SP.lockApp('manual'); },
 'auth-signout': function () { SP.lockApp('signout'); },

 'nav': function (el) {
 var tab = el.dataset.tab || 'home';
 if (['home', 'swap', 'activity', 'settings', 'simulate'].indexOf(tab) < 0) tab = 'home';
 SP.navigate(tab);
 },
 'back': function () {
 var r = SP.ui.route;
 if (r.name === 'simulate') SP.navigate('settings');
 else SP.navigate('home');
 },
 'close-modal': function () { dismissModal(); },
 'modal-backdrop': function (el, e) { if (e.target === el) dismissModal(); },
 'confirm-yes': function () {
 var m = SP.ui.modal;
 if (!m || m.type !== 'confirm') return;
 var fn = m.onConfirm;
 SP.ui.modal = null;
 SP.ui.pendingImport = null;
 if (typeof fn === 'function') fn();
 else render();
 },
 'copy': function (el) { SP.copy(el.dataset.copy || '', el.dataset.copyMsg || 'Copied'); },
 'open-account': function () { SP.ui.modal = { type: 'account' }; render(); },
 'cycle-avatar': function () {
 var n = ICONS && ICONS.AVATAR_PALETTES ? ICONS.AVATAR_PALETTES.length : 6;
 SP.state.account.avatar = ((Number(SP.state.account.avatar) || 0) + 1) % n;
 SP.commit();
 render();
 },
 'open-name-modal': function () {
 SP.ui.nameDraft = SP.state.account.name;
 SP.ui.modal = { type: 'name-edit' };
 render();
 },
 'pick-option': function (el) { handlePickOption(el.dataset.value); },
 'pick-token': function (el) { handlePickToken(el.dataset.id); },
 'clear-picker-search': function () {
 if (SP.ui.modal && SP.ui.modal.type === 'token-picker') SP.ui.modal.search = '';
 render();
 },

 /* ----- home / token ----- */
 'toggle-balance': function () {
 SP.state.settings.hideBalances = !SP.state.settings.hideBalances;
 SP.commit();
 render();
 },
 'set-range': function (el) {
 var r = el.dataset.range;
 if (!C.isValidRange(r)) return;
 SP.state.activeRange = r;
 SP.commit();
 render();
 },
 'open-receive': function (el) { openReceive(el.dataset.token); },
 'open-send': function (el) { openSend(el.dataset.token); },
 'open-buy': function (el) { openBuy(el.dataset.token); },
 'open-sell': function (el) { openSell(el.dataset.token); },
 'open-swap': function () { SP.navigate('swap'); },
 'open-token': function (el) { if (SP.token(el.dataset.id)) SP.navigate('token', el.dataset.id); },
 'toggle-home-search': function () {
 SP.ui.homeSearchOpen = !SP.ui.homeSearchOpen;
 if (!SP.ui.homeSearchOpen) SP.ui.homeSearch = '';
 render();
 },
 'clear-home-search': function () { SP.ui.homeSearch = ''; render(); },
 'open-add-token': function () {
 SP.ui.newToken = SP.defaultNewToken('home');
 SP.ui.modal = { type: 'add-token' };
 render();
 },
 'sim-edit-token': function (el) {
 var t = SP.token(el.dataset.id);
 if (!t) return;
 delete SP.ui.sim.drafts[t.id];
 SP.ui.sim.expanded = t.id;
 SP.ensureTokenDraft(t);
 SP.navigate('simulate');
 },
 'swap-token': function (el) {
 var id = el.dataset.token;
 if (!SP.token(id)) return;
 SP.ensureSwapPair();
 var sw = SP.ui.swap;
 if (sw.fromId === id) {
 // Picking the current pay token: swap the pair so the picked token is received instead.
 var alt = SP.tokenList().filter(function (x) { return x.id !== id; })[0];
 if (!alt) return;
 sw.fromId = sw.toId && sw.toId !== id ? sw.toId : alt.id;
 sw.toId = id;
 sw.fromAmount = '';
 } else {
 if (sw.toId === id) sw.toId = sw.fromId;
 sw.fromId = id;
 sw.fromAmount = '';
 }
 SP.ensureSwapPair();
 SP.navigate('swap');
 },
 'open-token-activity': function (el) {
 var t = SP.token(el.dataset.id);
 if (!t) return;
 SP.ui.activityFilter = 'all';
 SP.ui.activitySearchOpen = true;
 SP.ui.activitySearch = t.symbol;
 SP.navigate('activity');
 },

 /* ----- swap ----- */
 'swap-max': function () {
 var from = SP.token(SP.ui.swap.fromId);
 if (!from) return;
 SP.ui.swap.fromAmount = from.balance > 0 ? String(+from.balance.toFixed(10)) : '0';
 render();
 },
 'swap-direction': function () {
 var sw = SP.ui.swap;
 SP.ensureSwapPair();
 if (!sw.fromId || !sw.toId) return;
 var tmp = sw.fromId; sw.fromId = sw.toId; sw.toId = tmp;
 sw.fromAmount = '';
 render();
 },
 'open-token-picker': function (el) {
 var context = el.dataset.context || ('swap-' + (el.dataset.side === 'to' ? 'to' : 'from'));
 SP.ui.modal = { type: 'token-picker', context: context, search: '' };
 render();
 },
 'toggle-slippage': function () {
 SP.ui.swap.slippageOpen = !SP.ui.swap.slippageOpen;
 render();
 },
 'set-slippage': function (el) {
 var v = SP.num(el.dataset.value);
 if (!isFinite(v) || v <= 0 || v > 50) { SP.toast('Slippage must be between 0.01% and 50%', 'error'); return; }
 SP.state.settings.slippage = SP.clamp(v, 0.01, 50);
 SP.ui.swap.customSlippage = '';
 SP.commit();
 render();
 },
 'apply-custom-slippage': function () {
 var raw = String(SP.ui.swap.customSlippage == null ? '' : SP.ui.swap.customSlippage).trim();
 var v = SP.num(raw);
 if (raw === '' || !isFinite(v) || v <= 0 || v > 50) { SP.toast('Enter a custom slippage between 0.01% and 50%', 'error'); return; }
 SP.state.settings.slippage = SP.clamp(Math.round(v * 100) / 100, 0.01, 50);
 SP.ui.swap.customSlippage = '';
 SP.commit();
 SP.toast('Slippage tolerance set to ' + SP.fmtPctPlain(SP.state.settings.slippage), 'success');
 render();
 },
 'review-swap': function () { handleReviewSwap(); },
 'confirm-swap': function () { handleConfirmSwap(); },
 'swap-success-activity': function () { SP.navigate('activity'); },

 /* ----- activity ----- */
 'toggle-activity-search': function () {
 SP.ui.activitySearchOpen = !SP.ui.activitySearchOpen;
 if (!SP.ui.activitySearchOpen) SP.ui.activitySearch = '';
 render();
 },
 'clear-activity-search': function () { SP.ui.activitySearch = ''; render(); },
 'set-activity-filter': function (el) {
 var f = el.dataset.filter || 'all';
 if (f !== 'all' && !SP.ACTIVITY_FILTERS.some(function (x) { return x.key === f; })) return;
 SP.ui.activityFilter = f;
 render();
 },
 'reset-activity-filter': function () {
 SP.ui.activityFilter = 'all';
 SP.ui.activitySearch = '';
 render();
 },
 'open-tx': function (el) {
 SP.ui.modal = { type: 'tx-detail', id: el.dataset.id };
 render();
 },
 'tx-explorer': function () {
 SP.toast(' explorer — these hashes do not exist on any blockchain', 'info');
 },

 /* ----- send / buy / sell modals ----- */
 'send-max': function () {
 var f = SP.ui.forms.send;
 var t = SP.token(f.tokenId);
 if (!t) return;
 f.amount = t.balance > 0 ? String(+t.balance.toFixed(10)) : '0';
 f.error = '';
 render();
 },
 'send-sample': function () {
 var list = O.SAMPLE_RECIPIENTS || [];
 var f = SP.ui.forms.send;
 var cur = String(f.recipient || '').trim();
 var pick = list[Math.floor(Math.random() * list.length)] || 'SimFriend8uW2rT5yU7iP9aS3dF6gH1jK4lZ';
 if (list.length > 1 && pick === cur) pick = list[(list.indexOf(pick) + 1) % list.length];
 f.recipient = pick;
 f.error = '';
 render();
 },
 'send-edit': function () {
 var f = SP.ui.forms.send; f.step = 'form'; f.error = ''; render();
 },
 'send-confirm': function () {
 if (SP.ui.forms.send.step === 'review') beginSendProcessing();
 },
 'buy-quick': function (el) {
 var f = SP.ui.forms.buy;
 var a = el.dataset.amount;
 var val = a === 'max' ? SP.state.cashUSD : SP.num(a);
 if (!isFinite(val) || val < 0) return;
 f.spend = String(Math.round(val * 100) / 100);
 f.error = '';
 render();
 },
 'buy-edit': function () {
 var f = SP.ui.forms.buy; f.step = 'form'; f.error = ''; render();
 },
 'buy-confirm': function () {
 if (SP.ui.forms.buy.step === 'review') beginBuyProcessing();
 },
 'sell-max': function () {
 var f = SP.ui.forms.sell;
 var t = SP.token(f.tokenId);
 if (!t) return;
 f.amount = t.balance > 0 ? String(+t.balance.toFixed(10)) : '0';
 f.error = '';
 render();
 },
 'sell-edit': function () {
 var f = SP.ui.forms.sell; f.step = 'form'; f.error = ''; render();
 },
 'sell-confirm': function () {
 if (SP.ui.forms.sell.step === 'review') beginSellProcessing();
 },

 /* ----- add token modal ----- */
 'newtoken-color': function (el) {
 var i = Number(el.dataset.i);
 var pair = SP.COLOR_PRESETS[i];
 if (!pair) return;
 SP.ui.newToken.colorA = pair[0];
 SP.ui.newToken.colorB = pair[1];
 render();
 },

 /* ----- settings ----- */
 'open-picker': function (el) {
 var key = el.dataset.key;
 if (['theme', 'currency', 'network', 'lockTimer'].indexOf(key) < 0) return;
 SP.ui.modal = { type: 'picker', key: key };
 render();
 },
 'toggle-setting': function (el) {
 var parts = String(el.dataset.key || '').split('.');
 if (!parts.length) return;
 var obj = SP.state.settings;
 for (var i = 0; i < parts.length - 1; i++) {
 if (!obj || typeof obj !== 'object') return;
 obj = obj[parts[i]];
 }
 var leaf = parts[parts.length - 1];
 if (!obj || typeof obj[leaf] !== 'boolean') return;
 obj[leaf] = !obj[leaf];
 SP.commit();
 render();
 },
 'export-data': function () { handleExport(); },
 'import-data': function () { handleImportClick(); },
 'confirm-reset': function () {
 openConfirm({
 title: 'Reset everything?',
 message: 'This restores the default portfolio, tokens, settings and transaction history. Your current simulation data will be replaced.',
 confirmLabel: 'Reset simulation',
 danger: true,
 icon: 'refresh',
 sigKey: 'reset-all',
 onConfirm: resetEverything
 });
 },

 /* ----- Simulation Studio ----- */
 'set-market-mode': function (el) { handleSetMarketMode(el.dataset.mode === 'live' ? 'live' : 'manual'); },
 'live-refresh': function () { SP.refreshLive(); },
 'sim-toggle-token': function (el) {
 var id = el.dataset.id;
 var sim = SP.ui.sim;
 if (sim.expanded === id) { sim.expanded = null; render(); return; }
 var t = SP.token(id);
 if (!t) return;
 delete sim.drafts[id];
 sim.expanded = id;
 SP.ensureTokenDraft(t);
 render();
 },
 'sim-reset-draft': function (el) {
 var id = el.dataset.id;
 var t = SP.token(id);
 if (!t) return;
 delete SP.ui.sim.drafts[id];
 SP.ensureTokenDraft(t);
 render();
 SP.toast('Unsaved changes discarded', 'info');
 },
 'sim-remove-token': function (el) { handleRemoveToken(el.dataset.id); },
 'open-history': function (el) { openHistory(el.dataset.id); },
 'history-shuffle': function () { handleHistoryShuffle(); },
 'history-noise': function () { handleHistoryNoise(); },
 'sim-tx-edit': function (el) { handleTxEditOpen(el.dataset.id); },
 'sim-tx-delete': function (el) {
 var id = el.dataset.id;
 var tx = null;
 for (var i = 0; i < SP.state.transactions.length; i++) if (SP.state.transactions[i].id === id) tx = SP.state.transactions[i];
 if (!tx) { SP.toast('Transaction no longer exists', 'error'); render(); return; }
 var label = SP.txTitle(tx);
 openConfirm({
 title: 'Delete transaction?',
 message: 'This removes “' + label + '” from history. Token balances and USD cash stay exactly as they are.',
 confirmLabel: 'Delete record',
 danger: true,
 icon: 'trash',
 sigKey: 'delete-tx:' + id,
 onConfirm: function () {
 var res = Engine.deleteTx(SP.state, id);
 if (!res.ok) { SP.toast(res.error || 'Could not delete record', 'error'); render(); return; }
 if (SP.ui.sim.txEdit && SP.ui.sim.txEdit.id === id) SP.ui.sim.txEdit = null;
 SP.commit();
 SP.toast('Transaction deleted', 'success');
 render();
 }
 });
 },
 'sim-clear-history': function () {
 openConfirm({
 title: 'Clear all history?',
 message: 'Every transaction record is deleted. Token balances and USD cash stay exactly as they are.',
 confirmLabel: 'Clear history',
 danger: true,
 icon: 'trash',
 sigKey: 'clear-history',
 onConfirm: function () {
 SP.state.transactions = [];
 SP.ui.sim.txEdit = null;
 SP.commit();
 SP.toast('Transaction history cleared', 'success');
 render();
 }
 });
 },
 'sim-reset-all': function () {
 openConfirm({
 title: 'Reset everything?',
 message: 'This restores the default portfolio, tokens, settings and transaction history. Your current simulation data will be replaced.',
 confirmLabel: 'Reset simulation',
 danger: true,
 icon: 'refresh',
 sigKey: 'reset-all-sim',
 onConfirm: resetEverything
 });
 }
 };

 /* ============================================================
 Form submit table
 ============================================================ */

 var forms = {
 'auth-submit': function () { submitAuthForm(); },
 'sim-total': function () { handleSimTotal(); },
 'sim-cash': function () { handleSimCash(); },
 'sim-token-save': function (form) { handleSimTokenSave(form); },
 'sim-tx-add': function () { handleSimTxAdd(); },
 'name-save': function () { handleNameSave(); },
 'faucet': function () { handleFaucet(); },
 'send-submit': function () {
 var f = SP.ui.forms.send;
 var v = validateSend(f);
 if (v.error) { f.error = v.error; render(); return; }
 if (SP.state.settings.confirmSends) {
 f.error = '';
 f.step = 'review';
 render();
 } else {
 f.error = '';
 beginSendProcessing();
 }
 },
 'buy-submit': function () {
 var f = SP.ui.forms.buy;
 var v = validateBuy(f);
 f.error = v.error || '';
 if (v.error) { render(); return; }
 f.step = 'review';
 render();
 },
 'sell-submit': function () {
 var f = SP.ui.forms.sell;
 var v = validateSell(f);
 f.error = v.error || '';
 if (v.error) { render(); return; }
 f.step = 'review';
 render();
 },
 'newtoken-save': function () {
 var d = SP.ui.newToken;
 var res = Engine.addCustomToken(SP.state, {
 name: d.name, symbol: d.symbol, price: SP.num(d.price), balance: SP.num(d.balance),
 change24h: String(d.change24h == null ? '' : d.change24h).trim() === '' ? 0 : SP.num(d.change24h),
 colorA: d.colorA, colorB: d.colorB
 });
 if (!res.ok) { d.error = res.error || 'Could not add token'; render(); return; }
 var source = d.source || 'home';
 SP.ui.newToken = SP.defaultNewToken(source);
 SP.ui.modal = null;
 SP.commit();
 SP.toast(res.token.name + ' (' + res.token.symbol + ') added · ', 'success');
 render();
 },
 'history-save': function () { handleHistorySave(); },
 'tx-edit-save': function () { handleTxEditSave(); }
 };

 /* ============================================================
 Delegated listeners
 ============================================================ */

 function onClick(e) {
 var target = e.target;
 if (target && target.matches && target.matches('[data-code-index]')) {
  // Clicking a filled code box selects its digit so the next key replaces it.
  var box = target;
  window.setTimeout(function () {
   if (document.activeElement === box && typeof box.select === 'function') {
    try { box.select(); } catch (err) { /* noop */ }
   }
  }, 0);
 }
 var el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
 if (!el) return;
 var action = el.dataset.action;
 var fn = actions[action];
 if (!fn) return;
 try {
 fn(el, e);
 } catch (err) {
 if (window.console && console.error) console.error('[Specter] action "' + action + '" failed', err);
 SP.toast('Something went wrong: ' + (err && err.message ? err.message : 'unknown error'), 'error');
 }
 }

 function onInput(e) {
 var el = e.target;
 if (!el || !el.matches) return;
 if (el.matches('[data-code-index]')) { handleCodeInput(el); return; }
 if (!el.matches('[data-bind]')) return;
 var bind = el.dataset.bind;
 if (bind === 'select' || bind === 'checkbox') return;
 syncBind(el);
 // Typing in an auth field dismisses the inline alert without a full re-render.
 if (el.dataset.model && el.dataset.model.indexOf('ui.auth.') === 0) clearAuthFeedbackDom();
 }

 function onChange(e) {
 var el = e.target;
 if (!el || !el.matches) return;
 if (el.matches('[data-change]')) {
 try { handleDataChange(el); }
 catch (err) {
 if (window.console && console.error) console.error('[Specter] change handler failed', err);
 SP.toast('Something went wrong: ' + (err && err.message ? err.message : 'unknown error'), 'error');
 }
 }
 if (el.matches('[data-bind]')) {
 var bind = el.dataset.bind;
 if (bind === 'select' || bind === 'checkbox' || el.type === 'datetime-local') syncBind(el);
 }
 }

 function onSubmit(e) {
 var form = e.target;
 if (!form || !form.matches || !form.matches('form[data-form]')) return;
 e.preventDefault();
 var name = form.dataset.form;
 var fn = forms[name];
 if (!fn) return;
 try {
 fn(form, e.submitter || null);
 } catch (err) {
 if (window.console && console.error) console.error('[Specter] form "' + name + '" failed', err);
 SP.toast('Something went wrong: ' + (err && err.message ? err.message : 'unknown error'), 'error');
 }
 }

 function onKeydown(e) {
 var target = e.target;
 if (target && target.matches && target.matches('[data-code-index]')) {
  handleCodeKeydown(e, target);
  if (e.defaultPrevented) return;
 }
 if (e.key !== 'Escape' && e.key !== 'Esc') return;
 if (!SP.ui.modal) return;
 if (isLocked()) return;
 e.preventDefault();
 dismissModal();
 }

 /* ---------- routing ---------- */

 function handleRoute() {
 var hash = window.location.hash || '';
 lastHash = hash;
 var r = SP.parseRoute(hash);
 SP.ui.route = r;
 SP.ui.modal = null;
 SP.ui.pendingImport = null;
 SP.render();
 }

 function onRouteEvent() {
 var hash = window.location.hash || '';
 if (hash === lastHash) return;
 handleRoute();
 }

 /* ---------- chart hover ---------- */

 function hideChart(wrap) {
 var cross = wrap.querySelector('.chart-cross');
 if (cross) cross.style.opacity = '0';
 var tip = wrap.querySelector('.chart-tip');
 if (tip) { tip.hidden = true; tip.innerHTML = ''; }
 }

 function hideAllCharts() {
 var wraps = document.querySelectorAll('[data-chart-wrap]');
 for (var i = 0; i < wraps.length; i++) hideChart(wraps[i]);
 }

 function updateChartHover(wrap, clientX, clientY) {
 if (wrap.classList.contains('is-masked')) { hideChart(wrap); return; }
 var svg = wrap.querySelector('.chart-svg');
 var tip = wrap.querySelector('.chart-tip');
 var cross = wrap.querySelector('.chart-cross');
 if (!svg || !tip || !cross) return;
 var data;
 try { data = JSON.parse(svg.getAttribute('data-chart') || ''); }
 catch (err) { return; }
 if (!data || !data.points || data.points.length < 2) return;
 var pts = data.points, n = pts.length;
 var geo = C.geometry(pts);
 var x, y;
 var rect = svg.getBoundingClientRect();
 if (!rect.width || !rect.height) return;
 try {
 if (svg.createSVGPoint && svg.getScreenCTM) {
 var ctm = svg.getScreenCTM();
 if (ctm) {
 var p = svg.createSVGPoint();
 p.x = clientX; p.y = clientY;
 var loc = p.matrixTransform(ctm.inverse());
 x = loc.x; y = loc.y;
 }
 }
 } catch (err2) { x = null; }
 if (x == null || !isFinite(x)) x = ((clientX - rect.left) / rect.width) * C.CHART_W;
 var padX = C.PAD_X;
 var usable = C.CHART_W - padX * 2;
 var t = (x - padX) / Math.max(1, usable);
 var idx = Math.round(SP.clamp(t, 0, 1) * (n - 1));
 var pt = geo.pts[idx];
 if (!pt) return;
 cross.style.opacity = '1';
 cross.setAttribute('transform', 'translate(' + pt.x + ',0)');
 var dots = wrap.querySelectorAll('.chart-dot, .chart-dot-glow');
 for (var i = 0; i < dots.length; i++) dots[i].setAttribute('cy', pt.y);
 var value = pts[idx];
 var shown = data.id === 'token-chart' ? SP.fmtPrice(value) : SP.fmtFiat(value);
 var label = C.timeLabel(data.times[idx], data.range, true);
 tip.innerHTML = '<b>' + SP.esc(shown) + '</b><span>' + SP.esc(label) + '</span>';
 tip.hidden = false;
 var pct = SP.clamp((pt.x / C.CHART_W) * 100, 14, 86);
 tip.style.left = pct + '%';
 }

 function onPointer(e) {
 var el = e.target && e.target.closest ? e.target.closest('[data-chart-wrap]') : null;
 if (!el) { hideAllCharts(); return; }
 updateChartHover(el, e.clientX, e.clientY);
 }

 /* ---------- system theme ---------- */

 function onSystemThemeChange() {
 if (SP.state && SP.state.settings && SP.state.settings.theme === 'system') {
 SP.applySettingsToDom();
 render();
 }
 }

 /* ============================================================
 Attach
 ============================================================ */

 A.attach = function () {
 if (attached) return;
 attached = true;

 lastHash = window.location.hash || '';
 document.addEventListener('click', onClick);
 document.addEventListener('input', onInput);
 document.addEventListener('change', onChange);
 document.addEventListener('submit', onSubmit);
 document.addEventListener('keydown', onKeydown);
 document.addEventListener('paste', onPaste);
 document.addEventListener('focusin', function (e) { revealFocusedAuthField(e.target); });
 document.addEventListener('pointermove', onPointer, { passive: true });
 document.addEventListener('pointerdown', onPointer, { passive: true });
 window.addEventListener('hashchange', onRouteEvent);
 window.addEventListener('popstate', onRouteEvent);

 try {
 var mq = window.matchMedia(SYSTEM_THEME_QUERY);
 if (mq) {
 if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSystemThemeChange);
 else if (typeof mq.addListener === 'function') mq.addListener(onSystemThemeChange);
 }
 } catch (e) { /* matchMedia unavailable — theme simply stays on load-time value */ }
 };

})();
