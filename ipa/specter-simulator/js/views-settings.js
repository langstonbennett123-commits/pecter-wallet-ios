/* ============================================================
 Specter Wallet Simulator — Settings + Simulation Studio views
 ============================================================ */
(function () {
 'use strict';

 var SP = window.SP;
 var V = window.SpecterViews = window.SpecterViews || {};
 var icon = SP.icon;
 var esc = SP.esc;

 function toggleRow(key, title, desc) {
 var parts = key.split('.');
 var val = SP.state.settings;
 parts.forEach(function (p) { val = val && val[p]; });
 return '<div class="list-row">' +
 '<div class="row-main"><div class="row-title">' + esc(title) + '</div>' + (desc ? '<div class="row-desc">' + esc(desc) + '</div>' : '') + '</div>' +
 '<button class="switch" type="button" role="switch" aria-checked="' + (val ? 'true' : 'false') + '" aria-label="' + esc(title) + '" data-action="toggle-setting" data-key="' + key + '"></button>' +
 '</div>';
 }

 function navRow(action, title, value, iconName, attrs, danger) {
 return '<button class="list-row row-btn' + (danger ? ' danger' : '') + '" type="button" data-action="' + action + '" ' + (attrs || '') + '>' +
 (iconName ? '<span class="row-ic">' + icon(iconName, 17) + '</span>' : '') +
 '<span class="row-main"><span class="row-title">' + esc(title) + '</span></span>' +
 (value ? '<span class="row-value">' + esc(value) + '</span>' : '') +
 '<span class="row-chev">' + icon('chevron-right', 16) + '</span>' +
 '</button>';
 }

 /* ============================================================
 SETTINGS
 ============================================================ */

 V.renderSettings = function () {
 var st = SP.state;
 var s = st.settings;
 var net = SP.NETWORKS[st.network] || SP.NETWORKS['mainnet-beta'];
 var themeLabel = s.theme === 'dark' ? 'Dark' : (s.theme === 'light' ? 'Light' : 'System');
 var cur = SP.cur();
 var masked = s.hideBalances;

 var security = '<div class="list-card">' +
 toggleRow('confirmSends', 'Confirm before sending', 'Show a review step before a send leaves the wallet.') +
 toggleRow('phishingWarning', 'Show safety banner', 'Keep the simulation safety reminder visible in Settings.') +
 navRow('open-picker', 'Auto-lock', SP.LOCK_TIMERS[s.lockTimer] || 'Never', 'lock', 'data-key="lockTimer"') +
 '</div>';

 var authProfile = null;
 try { authProfile = window.SpecterAuth && window.SpecterAuth.getProfile ? window.SpecterAuth.getProfile() : null; } catch (e) { authProfile = null; }
 var accessEmail = authProfile && authProfile.email ? authProfile.email : '';
 var accessRow = accessEmail
 ? '<div class="list-row">' +
 '<span class="row-ic">' + icon('user', 17) + '</span>' +
 '<span class="row-main"><span class="row-title">Local profile</span><span class="row-desc">' + esc(accessEmail) + (authProfile.demo ? ' · demo profile' : '') + '</span></span>' +
 '</div>'
 : '';
 var access = window.SpecterAuth
 ? '<div class="list-card">' +
 accessRow +
 navRow('auth-lock', 'Lock wallet', 'Login required', 'lock') +
 navRow('auth-signout', 'Sign out', 'Keep local data', 'log-out') +
 '</div>'
 : '';

 var notifications = '<div class="list-card">' +
 toggleRow('notifications.transactions', 'Transaction alerts', 'Toast confirmations when transactions complete.') +
 toggleRow('notifications.priceAlerts', 'Price alerts', 'Notify when live-market tokens move more than 5% in 24h.') +
 toggleRow('notifications.productUpdates', 'Simulation updates', 'Occasional in-app notices about simulator features.') +
 '</div>';

 return '<main class="scroll" data-scroll-key="main:settings" id="main-scroll"><div class="view settings-view">' +
 '<div class="page-heading"><h1>Settings</h1><p>Preferences, account labels and simulation controls</p></div>' +

 '<section class="profile-card card">' +
 '<span class="profile-avatar">' + SP.avatarSvg(48) + '</span>' +
 '<div class="profile-main"><div class="profile-name">' + esc(st.account.name) +
 '<button class="icon-btn sm inline-ic" type="button" data-action="open-name-modal" aria-label="Edit account name">' + icon('pencil', 14) + '</button></div>' +
 '<button class="addr-chip" type="button" data-action="copy" data-copy="' + esc(st.account.address) + '" data-copy-msg=" address copied"><span class="mono">' + esc(SP.shortAddr(st.account.address, 10)) + '</span>' + icon('copy', 13) + '</button></div>' +
 '<span class="sim-chip small">SIM</span>' +
 '</section>' +
 '<div class="profile-note">' + icon('info', 13) + '<span> account · no private keys exist for this address</span></div>' +

 (s.phishingWarning ? '<div class="sim-warning">' + icon('shield', 16) + '<div><b>Simulation environment.</b> Never enter a real seed phrase, private key, or exchange login. Specter never asks for one and cannot touch real funds.</div></div>' : '') +

 (access ? '<h3 class="group-title">Access</h3>' + access : '') +

 '<h3 class="group-title">Preferences</h3>' +
 '<div class="list-card">' +
 navRow('open-picker', 'Appearance', themeLabel, 'palette', 'data-key="theme"') +
 navRow('open-picker', 'Currency display', cur.code + ' · ' + cur.name, 'globe', 'data-key="currency"') +
 toggleRow('hideOnOpen', 'Hide balances on open', 'Start every session with portfolio values masked.') +
 toggleRow('compact', 'Compact token amounts', 'Show large token quantities in shorthand, e.g. 18.5M BONK.') +
 toggleRow('reduceMotion', 'Reduce motion', 'Disable chart draw-ins, view transitions and other animation.') +
 '</div>' +

 '<h3 class="group-title">Account &amp; network</h3>' +
 '<div class="list-card">' +
 navRow('open-name-modal', 'Account name', st.account.name, 'user') +
 navRow('open-picker', 'Network', net.label + ' (sim)', 'globe', 'data-key="network"') +
 '</div>' +

 '<h3 class="group-title">Security (simulation)</h3>' + security +
 '<h3 class="group-title">Notifications</h3>' + notifications +

 '<h3 class="group-title">Simulation</h3>' +
 '<button class="sim-entry" type="button" data-action="nav" data-tab="simulate">' +
 '<span class="sim-entry-ic">' + icon('sliders', 21) + '</span>' +
 '<span class="sim-entry-main"><b>Simulation Studio</b><span>Total balance, token balances &amp; prices, market mode, custom tokens, transaction history</span></span>' +
 '<span class="sim-entry-chev">' + icon('chevron-right', 18) + '</span>' +
 '</button>' +
 '<div class="list-card">' +
 navRow('nav', 'Market data mode', SP.state.marketMode === 'live' ? 'Live market' : 'Manual simulation', 'activity', 'data-tab="simulate"') +
 navRow('export-data', 'Export simulation data', 'JSON backup', 'download') +
 navRow('import-data', 'Import simulation data', 'Replace from backup', 'upload') +
 navRow('confirm-reset', 'Reset everything', 'Restore defaults', 'refresh', '', true) +
 '</div>' +
 '<input type="file" id="import-file" class="visually-hidden" accept=".json,application/json" data-change="import-file" tabindex="-1" aria-hidden="true">' +

 '<h3 class="group-title">About</h3>' +
 '<div class="about-card card">' +
 '<div class="about-head">' + SP.brandMark(30) + '<div><b>Specter</b><span>Wallet Simulator · v1.0.0</span></div></div>' +
 '<p>An independent, local-only recreation of a modern crypto wallet interface. Every balance, token, address, price and transaction in this app is fictional and stored in this browser only.</p>' +
 '<p><b>Not affiliated with Phantom Technologies, Inc.</b> or any wallet, exchange, or blockchain. No real wallet connections, no private keys, no blockchain transactions, no deposits or withdrawals.</p>' +
 '<div class="about-badges"><span class="badge accent">No real keys</span><span class="badge accent">No real transactions</span><span class="badge accent">Local data only</span></div>' +
 '</div>' +

 '<div class="footnote">Specter Wallet Simulator · built for exploration, not for holding value.</div>' +
 '</div></main>';
 };

 /* ============================================================
 SIMULATION STUDIO — helpers
 ============================================================ */

 SP.ensureTokenDraft = function (t) {
 var drafts = SP.ui.sim.drafts;
 if (!drafts[t.id]) {
 drafts[t.id] = {
 name: t.name, symbol: t.symbol,
 balance: String(t.balance), price: String(t.price),
 change24h: String(SP.rangeChange(t, '1D')),
 ranges: {
 '1H': String(SP.rangeChange(t, '1H')),
 '1W': String(SP.rangeChange(t, '1W')),
 '1M': String(SP.rangeChange(t, '1M')),
 '1Y': String(SP.rangeChange(t, '1Y')),
 'ALL': String(SP.rangeChange(t, 'ALL'))
 },
 seed: t.seed, error: ''
 };
 }
 return drafts[t.id];
 };

 function tokenOptions(selectedId) {
 return SP.state.tokens.map(function (t) {
 return '<option value="' + esc(t.id) + '"' + (t.id === selectedId ? ' selected' : '') + '>' + esc(t.symbol) + ' — ' + esc(t.name) + '</option>';
 }).join('');
 }

 function historySummary(t) {
 return ['1H', '1D', '1W', '1M', '1Y', 'ALL'].map(function (k) {
 var v = SP.rangeChange(t, k);
 return '<span class="range-chip"><b>' + k + '</b><em class="' + SP.signClass(v) + '">' + SP.fmtPct(v) + '</em></span>';
 }).join('');
 }

 /* ============================================================
 SIMULATION STUDIO
 ============================================================ */

 V.renderSimulate = function () {
 var st = SP.state;
 var ui = SP.ui;
 var sim = ui.sim;
 var live = st.marketMode === 'live';
 var total = SP.portfolioValue();
 var badge = SP.liveBadge();
 var liveTokens = st.tokens.filter(function (t) { return !!t.cgId; }).length;
 var liveStatus = st.live.status;

 /* --- overview --- */
 var overview = '<section class="sim-overview">' +
 '<div class="ov-cell"><span class="ov-label">Total portfolio value</span><span class="ov-value num" data-testid="sim-total-value">' + SP.fmtFiat(total) + '</span><span class="ov-sub">' + st.tokens.length + ' tokens · ' + SP.fmtFiat(total, { compact: true }) + '</span></div>' +
 '<div class="ov-cell"><span class="ov-label"> USD cash</span><span class="ov-value num">' + SP.fmtFiatUSD(st.cashUSD) + '</span><span class="ov-sub">Used for buys &amp; sells</span></div>' +
 '<div class="ov-cell"><span class="ov-label">Market data</span><span class="ov-value"><span class="mini-mode ' + badge.cls + '"><i></i>' + esc(badge.label) + '</span></span><span class="ov-sub">' + (live ? liveTokens + ' live-mapped tokens' : 'Full manual control') + '</span></div>' +
 '<div class="ov-cell"><span class="ov-label">Transactions</span><span class="ov-value num">' + st.transactions.length + '</span><span class="ov-sub">Editable history</span></div>' +
 '</section>';

 /* --- market mode --- */
 var livePanel = '';
 if (live) {
 var isErr = liveStatus === 'error';
 var isLoading = liveStatus === 'loading';
 var statusTitle = isLoading ? 'Fetching live prices…' : (isErr ? 'Live prices unavailable' : (liveStatus === 'ok' ? 'Live market connected' : 'Live market starting…'));
 var statusDetail = '';
 if (liveStatus === 'ok') statusDetail = 'Updated ' + SP.timeAgo(st.live.lastSuccess || Date.now()) + ' · ' + liveTokens + ' live-mapped tokens';
 else if (isErr) statusDetail = (st.live.message || 'Request failed') + ' · showing last known prices';
 else statusDetail = 'Contacting CoinGecko public API · read-only';
 livePanel = '<div class="live-panel ' + esc(liveStatus) + '">' +
 '<div class="live-head">' +
 '<span class="live-dot ' + esc(liveStatus) + '"></span>' +
 '<div class="live-main"><b>' + esc(statusTitle) + '</b><span>' + esc(statusDetail) + '</span></div>' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="live-refresh"' + (isLoading ? ' disabled' : '') + '>' + icon(isLoading ? 'loader' : 'refresh', 14, isLoading ? 'spin' : '') + (isLoading ? 'Syncing' : 'Refresh') + '</button>' +
 '</div>' +
 '<div class="field-hint">CoinGecko <span class="mono">simple/price</span> is polled every 30 seconds while Live mode is on. Only mapped tokens get live prices; custom tokens stay manually editable. Live data can never execute or alter transactions.</div>' +
 '</div>';
 }

 var market = '<section class="sim-section">' +
 '<div class="sim-section-head"><h3>Market data</h3><span class="sim-section-note">Prices only — never transactions</span></div>' +
 '<div class="card sim-card">' +
 '<div class="segmented" role="group" aria-label="Market data mode">' +
 '<button class="seg-btn' + (!live ? ' active' : '') + '" type="button" data-action="set-market-mode" data-mode="manual" aria-pressed="' + (!live) + '">' + icon('sliders', 15) + 'Manual simulation</button>' +
 '<button class="seg-btn' + (live ? ' active' : '') + '" type="button" data-action="set-market-mode" data-mode="live" aria-pressed="' + (live) + '">' + icon('activity', 15) + 'Live market</button>' +
 '</div>' +
 '<p class="sim-help">' + (live
 ? '<b>Live Market Mode.</b> Prices and 24h changes for mapped tokens come from a public market API every 30 seconds. Edits to live prices are locked; switch to Manual to override them. Your holdings never leave this device.'
 : '<b>Manual Simulation Mode.</b> Every price, balance and 24h change is yours to edit below. No network requests are made in this mode.') + '</p>' +
 livePanel +
 '</div></section>';

 /* --- totals --- */
 var totals = '<section class="sim-section">' +
 '<div class="sim-section-head"><h3>Portfolio totals</h3><span class="sim-section-note">Instant, proportional edits</span></div>' +
 '<div class="card sim-card">' +
 '<form class="sim-form" data-form="sim-total" novalidate>' +
 '<label class="field"><span class="field-label">Set total portfolio value <span class="muted">USD</span></span>' +
 '<div class="input-group"><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="sim-total" data-model="ui.sim.totalInput" data-bind="decimal" placeholder="' + esc(total.toFixed(2)) + '" value="' + esc(sim.totalInput) + '"><span class="input-suffix">USD</span></div></label>' +
 '<button class="btn btn-secondary btn-sm" type="submit">' + icon('check', 15) + 'Apply total</button>' +
 '</form>' +
 (sim.totalError ? '<div class="field-error">' + icon('alert-circle', 13) + esc(sim.totalError) + '</div>' : '') +
 '<div class="field-hint">Current value: <b class="num">' + SP.fmtFiat(total) + '</b>. Applying scales every token balance proportionally so the portfolio equals the target.</div>' +
 '<div class="sim-divider"></div>' +
 '<form class="sim-form" data-form="sim-cash" novalidate>' +
 '<label class="field"><span class="field-label"> USD cash <span class="muted">USD</span></span>' +
 '<div class="input-group"><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="sim-cash" data-model="ui.sim.cashInput" data-bind="decimal" placeholder="' + esc(st.cashUSD.toFixed(2)) + '" value="' + esc(sim.cashInput) + '"><span class="input-suffix">USD</span></div></label>' +
 '<button class="btn btn-secondary btn-sm" type="submit">' + icon('check', 15) + 'Apply cash</button>' +
 '</form>' +
 (sim.cashError ? '<div class="field-error">' + icon('alert-circle', 13) + esc(sim.cashError) + '</div>' : '') +
 '<div class="field-hint">Cash is the funding source for <b>Buy</b>; <b>Sell</b> credits it. It is not part of portfolio value.</div>' +
 '</div></section>';

 /* --- token editor --- */
 var tokenCards = st.tokens.map(function (t) {
 var open = sim.expanded === t.id;
 var draft = open ? SP.ensureTokenDraft(t) : null;
 var liveLocked = live && !!t.cgId;
 var editor = '';
 if (open) {
 var ranges = draft.ranges || {};
 editor = '<form class="token-editor" data-form="sim-token-save" data-id="' + esc(t.id) + '" novalidate>' +
 '<div class="form-grid">' +
 '<label class="field"><span class="field-label">Name</span><input class="input" type="text" autocomplete="off" data-fk="st-name-' + esc(t.id) + '" data-model="ui.sim.drafts.' + esc(t.id) + '.name" data-bind="text" value="' + esc(draft.name) + '"></label>' +
 '<label class="field"><span class="field-label">Ticker</span><input class="input" type="text" autocomplete="off" spellcheck="false" data-fk="st-sym-' + esc(t.id) + '" data-model="ui.sim.drafts.' + esc(t.id) + '.symbol" data-bind="ticker" value="' + esc(draft.symbol) + '"></label>' +
 '<label class="field"><span class="field-label">Balance <span class="muted">' + esc(t.symbol) + '</span></span><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="st-bal-' + esc(t.id) + '" data-model="ui.sim.drafts.' + esc(t.id) + '.balance" data-bind="decimal" value="' + esc(draft.balance) + '"></label>' +
 '<label class="field"><span class="field-label">Price <span class="muted">USD</span>' + (liveLocked ? '<span class="live-tag">LIVE</span>' : '') + '</span><input class="input num" type="text" inputmode="decimal" autocomplete="off"' + (liveLocked ? ' disabled' : '') + ' data-fk="st-price-' + esc(t.id) + '" data-model="ui.sim.drafts.' + esc(t.id) + '.price" data-bind="decimal" value="' + esc(draft.price) + '"></label>' +
 '<label class="field span-2"><span class="field-label">24h change <span class="muted">%</span>' + (liveLocked ? '<span class="live-tag">LIVE</span>' : '') + '</span><input class="input num" type="text" inputmode="decimal" autocomplete="off"' + (liveLocked ? ' disabled' : '') + ' data-fk="st-chg-' + esc(t.id) + '" data-model="ui.sim.drafts.' + esc(t.id) + '.change24h" data-bind="decimal" data-allow-neg="true" value="' + esc(draft.change24h) + '"></label>' +
 '</div>' +
 (liveLocked ? '<div class="field-hint">' + icon('activity', 12) + ' Price and 24h change follow live market data. Switch to Manual to override.</div>' : '') +
 '<div class="perf-block"><div class="field-label">Chart performance <button class="link-btn small" type="button" data-action="open-history" data-id="' + esc(t.id) + '">' + icon('pencil', 12) + 'Edit history</button></div>' +
 '<div class="range-chips">' + historySummary(t) + '</div></div>' +
 (draft.error ? '<div class="form-banner error">' + icon('alert-circle', 15) + '<span>' + esc(draft.error) + '</span></div>' : '') +
 '<div class="editor-actions">' +
 '<button class="btn btn-primary btn-sm" type="submit">' + icon('check', 15) + 'Save changes</button>' +
 '<button class="btn btn-ghost btn-sm" type="button" data-action="sim-reset-draft" data-id="' + esc(t.id) + '">Discard</button>' +
 '<div class="spacer"></div>' +
 '<button class="btn btn-danger btn-sm" type="button" data-action="sim-remove-token" data-id="' + esc(t.id) + '">' + icon('trash', 14) + 'Remove</button>' +
 '</div>' +
 '</form>';
 }
 return '<div class="sim-token' + (open ? ' open' : '') + '">' +
 '<button class="sim-token-head" type="button" data-action="sim-toggle-token" data-id="' + esc(t.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
 SP.tokenLogo(t, 34) +
 '<span class="sim-token-main"><b>' + esc(t.name) + ' <span class="muted">' + esc(t.symbol) + '</span></b>' +
 '<span>' + SP.fmtAmount(t.balance) + ' ' + esc(t.symbol) + ' · ' + SP.fmtPrice(t.price) + ' · <em class="' + SP.signClass(SP.rangeChange(t, '1D')) + '">' + SP.fmtPct(SP.rangeChange(t, '1D')) + '</em></span></span>' +
 '<span class="sim-token-val num">' + SP.fmtFiat(t.balance * t.price) + '</span>' +
 '<span class="sim-token-chev' + (open ? ' rot' : '') + '">' + icon('chevron-down', 17) + '</span>' +
 '</button>' + editor + '</div>';
 }).join('');

 var tokensSection = '<section class="sim-section">' +
 '<div class="sim-section-head"><h3>Tokens</h3><button class="link-btn small" type="button" data-action="open-add-token">' + icon('plus', 13) + 'Add token</button></div>' +
 (st.tokens.length ? '<div class="sim-tokens">' + tokenCards + '</div>' : V.emptyState('coins', 'No tokens in the simulation', 'Add a custom token below or reset everything to restore the sample portfolio.')) +
 '</section>';

 /* --- transaction studio --- */
 var d = sim.txDraft;
 var type = d.type || 'receive';
 var selectedToken = SP.token(d.tokenId) || st.tokens[0];
 if (!selectedToken) {
 // no tokens: simple notice
 }
 var needPayToken = true;
 var needReceiveToken = type === 'swap';
 var amountLabel = type === 'buy' ? 'Token amount to buy' : (type === 'sell' ? 'Token amount to sell' : 'Amount');
 if (type === 'swap') amountLabel = 'Amount you pay';

 var txFields = '';
 if (!st.tokens.length) {
 txFields = '<div class="field-hint">Add a token first — transactions need an asset.</div>';
 } else {
 txFields = '<div class="form-grid">' +
 '<label class="field span-2"><span class="field-label">Type</span><select class="select" data-fk="simtx-type" data-model="ui.sim.txDraft.type" data-bind="select" data-rerender="true">' +
 SP.TX_TYPES.map(function (x) { return '<option value="' + x.value + '"' + (x.value === type ? ' selected' : '') + '>' + x.label + '</option>'; }).join('') +
 '</select></label>' +
 '<label class="field' + (needReceiveToken ? '' : ' span-2') + '"><span class="field-label">' + (needReceiveToken ? 'Pay token' : 'Token') + '</span><select class="select" data-fk="simtx-token" data-model="ui.sim.txDraft.tokenId" data-bind="select" data-rerender="true">' + tokenOptions(d.tokenId) + '</select></label>' +
 (needReceiveToken ? '<label class="field"><span class="field-label">Receive token</span><select class="select" data-fk="simtx-to" data-model="ui.sim.txDraft.toTokenId" data-bind="select" data-rerender="true">' + tokenOptions(d.toTokenId) + '</select></label>' : '') +
 '<label class="field' + (needReceiveToken ? '' : ' span-2') + '"><span class="field-label">' + amountLabel + '</span><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="simtx-amount" data-model="ui.sim.txDraft.amount" data-bind="decimal" data-rerender="true" placeholder="0.00" value="' + esc(d.amount) + '"></label>' +
 (needReceiveToken ? '<label class="field span-2"><span class="field-label">Output amount <span class="muted">optional — auto at current prices</span></span><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="simtx-out" data-model="ui.sim.txDraft.outAmount" data-bind="decimal" data-rerender="true" placeholder="Auto" value="' + esc(d.outAmount) + '"></label>' : '') +
 '</div>';

 // live estimate line
 var amt = SP.num(d.amount);
 var estLine = '';
 var payTok = SP.token(d.tokenId) || st.tokens[0];
 var recvTok = SP.token(d.toTokenId) || st.tokens[1] || st.tokens[0];
 if (type === 'swap' && payTok && recvTok && isFinite(amt) && amt > 0) {
 var autoOut = payTok.id === recvTok.id ? 0 : (amt * payTok.price) / recvTok.price;
 var outVal = d.outAmount !== '' && isFinite(SP.num(d.outAmount)) && SP.num(d.outAmount) > 0 ? SP.num(d.outAmount) : autoOut;
 estLine = 'Swap ' + SP.fmtAmount(amt, { maxDp: 6 }) + ' ' + esc(payTok.symbol) + ' → ' + SP.fmtAmount(outVal, { maxDp: 6 }) + ' ' + esc(recvTok.symbol) + ' (≈ ' + SP.fmtFiat(amt * payTok.price) + ')' + (payTok.id === recvTok.id ? ' — choose two different tokens.' : '');
 } else if (type === 'buy' && payTok && isFinite(amt) && amt > 0) {
 estLine = 'Costs ' + SP.fmtFiatUSD(amt * payTok.price) + ' from USD cash.';
 } else if (type === 'sell' && payTok && isFinite(amt) && amt > 0) {
 estLine = 'Credits ' + SP.fmtFiatUSD(amt * payTok.price) + ' to USD cash.';
 } else if ((type === 'receive' || type === 'airdrop' || type === 'send') && payTok && isFinite(amt) && amt > 0) {
 estLine = 'Value ≈ ' + SP.fmtFiat(amt * payTok.price) + '.';
 }
 if (estLine) txFields += '<div class="field-hint est-line">' + estLine + '</div>';
 txFields += '<div class="form-grid" style="margin-top:10px">' +
 '<label class="field"><span class="field-label">Status</span><select class="select" data-fk="simtx-status" data-model="ui.sim.txDraft.status" data-bind="select">' +
 ['confirmed', 'pending', 'failed'].map(function (s) { return '<option value="' + s + '"' + (d.status === s ? ' selected' : '') + '>' + s.charAt(0).toUpperCase() + s.slice(1) + '</option>'; }).join('') +
 '</select></label>' +
 '<label class="field"><span class="field-label">Date &amp; time</span><input class="input" type="datetime-local" data-fk="simtx-when" data-model="ui.sim.txDraft.timestamp" data-bind="text" value="' + esc(d.timestamp) + '"></label>' +
 '<label class="field span-2"><span class="field-label">Memo <span class="muted">optional</span></span><input class="input" type="text" autocomplete="off" data-fk="simtx-memo" data-model="ui.sim.txDraft.memo" data-bind="text" placeholder="e.g. Rent share" value="' + esc(d.memo) + '"></label>' +
 '</div>' +
 '<label class="check-row"><input type="checkbox" data-fk="simtx-apply" data-model="ui.sim.txDraft.applyBalances" data-bind="checkbox" data-rerender="true"' + (d.applyBalances ? ' checked' : '') + '><span>Also apply to balances <em>' + (d.status === 'confirmed' ? 'updates holdings and/or cash' : 'status is ' + d.status + ' — history record only') + '</em></span></label>';
 }

 var txStudio = '<section class="sim-section">' +
 '<div class="sim-section-head"><h3>Create a transaction</h3><span class="sim-section-note">Engine-backed</span></div>' +
 '<form class="card sim-card sim-form" data-form="sim-tx-add" novalidate>' +
 (d.error ? '<div class="form-banner error">' + icon('alert-circle', 15) + '<span>' + esc(d.error) + '</span></div>' : '') +
 txFields +
 (st.tokens.length ? '<button class="btn btn-primary btn-block" type="submit">' + icon('plus', 16) + 'Add transaction</button>' : '') +
 '<div class="field-hint">Confirmed transactions with “Apply to balances” checked run through the same engine as Swap, Send, Buy and Sell. Pending and failed records never move balances.</div>' +
 '</form></section>';

 /* --- history editor --- */
 var txSorted = st.transactions.slice().sort(function (a, b) { return b.timestamp - a.timestamp; });
 var historyRows = txSorted.map(function (tx) {
 var flow = SP.txFlow(tx);
 var val;
 if (tx.type === 'swap') val = '≈ ' + SP.fmtFiat(tx.swapIn.usd);
 else val = (flow.dir === 'in' ? '+' : (flow.dir === 'out' ? '-' : '')) + SP.fmtFiat(Math.abs(flow.fiat));
 return '<div class="sim-tx">' +
 '<span class="tx-ic ' + tx.type + '">' + icon(SP.txIcon(tx), 15) + '</span>' +
 '<div class="sim-tx-main"><div class="sim-tx-title">' + esc(SP.txTitle(tx)) + ' <span class="badge ' + (tx.status === 'confirmed' ? 'green' : (tx.status === 'pending' ? 'amber' : 'red')) + '">' + tx.status + '</span></div>' +
 '<div class="sim-tx-meta">' + esc(SP.fmtDateTime(tx.timestamp)) + ' · <span class="num">' + val + '</span> · <span class="mono">' + esc(SP.shortAddr(tx.hash, 8)) + '</span></div></div>' +
 '<div class="sim-tx-actions">' +
 '<button class="icon-btn sm" type="button" data-action="sim-tx-edit" data-id="' + esc(tx.id) + '" aria-label="Edit transaction record" title="Edit record">' + icon('pencil', 15) + '</button>' +
 '<button class="icon-btn sm" type="button" data-action="sim-tx-delete" data-id="' + esc(tx.id) + '" aria-label="Delete transaction" title="Delete">' + icon('trash', 15) + '</button>' +
 '</div></div>';
 }).join('');

 var historySection = '<section class="sim-section">' +
 '<div class="sim-section-head"><h3>Transaction history</h3>' +
 (st.transactions.length ? '<button class="link-btn small danger-text" type="button" data-action="sim-clear-history">' + icon('trash', 13) + 'Clear all</button>' : '') +
 '</div>' +
 (st.transactions.length ? '<div class="sim-tx-list">' + historyRows + '</div>' : V.emptyState('receipt', 'No transactions in history', 'Create one above and it will appear in Activity immediately.')) +
 '<div class="field-hint">Editing a record changes its timestamp, status label or memo only. Balance changes are applied once, when the transaction is created.</div>' +
 '</section>';

 /* --- backup --- */
 var backup = '<section class="sim-section">' +
 '<div class="sim-section-head"><h3>Backup &amp; reset</h3><span class="sim-section-note">Local only</span></div>' +
 '<div class="card sim-card backup-card">' +
 '<div class="backup-row">' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="export-data">' + icon('download', 15) + 'Export JSON</button>' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="import-data">' + icon('upload', 15) + 'Import JSON</button>' +
 '<button class="btn btn-danger btn-sm" type="button" data-action="sim-reset-all">' + icon('refresh', 15) + 'Reset everything</button>' +
 '</div>' +
 '<div class="field-hint">Everything lives in this browser’s localStorage. Export a backup before clearing site data. Import replaces the current simulation after confirmation.</div>' +
 '</div></section>';

 return '<main class="scroll" data-scroll-key="main:simulate" id="main-scroll"><div class="view sim-view">' +
 '<div class="page-heading"><div class="sim-title-row"><h1>Simulation Studio</h1><span class="sim-chip">SIMULATION</span></div><p>Complete control over every number in this wallet</p></div>' +
 overview + market + totals + tokensSection + txStudio + historySection + backup +
 '<div class="footnote">Simulation Studio always displays true values, even when balances are hidden elsewhere. Nothing here touches a real wallet, chain, or network except optional read-only live prices.</div>' +
 '</div></main>';
 };

})();
