/* ============================================================
 Specter Wallet Simulator — primary views
 Home, Token detail, Swap, Activity + shared chrome.
 ============================================================ */
(function () {
 'use strict';

 var SP = window.SP;
 var V = window.SpecterViews = window.SpecterViews || {};
 var C = window.SpecterCharts;

 var icon = SP.icon;
 var esc = SP.esc;

 function simChip() {
 return '<span class="sim-chip" title="Simulation only — no real assets, keys, or transactions">SIMULATION</span>';
 }

 V.simChip = simChip;

 V.topbar = function (opts) {
 opts = opts || {};
 if (opts.back) {
 return '<header class="topbar">' +
 '<div class="topbar-left">' +
 '<button class="icon-btn bordered" type="button" data-action="back" aria-label="Go back">' + icon('chevron-left', 20) + '</button>' +
 '<span class="topbar-title">' + esc(opts.title || '') + '</span>' +
 '</div>' +
 '<div class="topbar-right"></div>' +
 '</header>';
 }
 return '<header class="topbar">' +
 '<div class="topbar-left">' +
 '<button class="brand" type="button" data-action="nav" data-tab="home" aria-label="Specter home">' + SP.brandMark(26) + '<span class="brand-name">Specter Wallet</span></button>' +
 '</div>' +
 '<div class="topbar-right">' +
 '<button class="avatar-btn" type="button" data-action="open-account" aria-label="Account and address">' + SP.avatarSvg(28) + '</button>' +
 '</div>' +
 '</header>';
 };

 V.tabbar = function (active) {
 var tabs = [
 { id: 'home', label: 'Home', icon: 'home' },
 { id: 'swap', label: 'Swap', icon: 'swap' },
 { id: 'activity', label: 'Activity', icon: 'activity' },
 { id: 'settings', label: 'Settings', icon: 'settings' }
 ];
 return '<nav class="tabbar" aria-label="Primary">' + tabs.map(function (t) {
 var on = t.id === active;
 return '<button class="tab' + (on ? ' active' : '') + '" type="button" data-action="nav" data-tab="' + t.id + '"' + (on ? ' aria-current="page"' : '') + '>' +
 '<span class="tab-ic">' + icon(t.icon, 21) + '</span><span>' + t.label + '</span></button>';
 }).join('') + '</nav>';
 };

 V.rangeRow = function (active) {
 return '<div class="range-row" role="tablist" aria-label="Chart range">' + C.RANGES.map(function (r) {
 var on = active === r.key;
 return '<button class="range-btn' + (on ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-action="set-range" data-range="' + r.key + '">' + r.label + '</button>';
 }).join('') + '</div>';
 };

 V.chart = function (opts) {
 var sig = [opts.id, opts.range, SP.effectiveTheme(), opts.signature].join('|');
 var animate = SP.chartAnimate(opts.id, sig);
 return C.chartHtml({
 id: opts.id, series: opts.series, range: opts.range,
 masked: !!opts.masked, animate: animate, now: Date.now()
 });
 };

 V.emptyState = function (iconName, title, copy, actionHtml) {
 return '<div class="empty-state">' +
 '<div class="empty-ic">' + icon(iconName || 'search', 22) + '</div>' +
 '<div class="empty-title">' + esc(title) + '</div>' +
 (copy ? '<div class="empty-copy">' + esc(copy) + '</div>' : '') +
 (actionHtml || '') +
 '</div>';
 };

 V.tokenRow = function (t, masked) {
 var value = t.balance * t.price;
 var chg = SP.rangeChange(t, '1D');
 var cls = SP.signClass(chg);
 return '<button class="token-row" type="button" data-action="open-token" data-id="' + esc(t.id) + '">' +
 '<span class="token-logo">' + SP.tokenLogo(t, 38) + '</span>' +
 '<span class="token-main"><span class="token-name">' + esc(t.name) + '</span>' +
 '<span class="token-sub">' + (masked ? '•••• ' + esc(t.symbol) : SP.fmtAmount(t.balance) + ' ' + esc(t.symbol)) + '</span></span>' +
 '<span class="token-right"><span class="token-usd num">' + (masked ? '••••' : SP.fmtFiat(value)) + '</span>' +
 '<span class="token-change num ' + (masked ? 'muted' : cls) + '">' + (masked ? 'Balance hidden' : SP.fmtPct(chg)) + '</span></span>' +
 '</button>';
 };

 /* ---------- Home ---------- */

 V.renderHome = function () {
 var st = SP.state;
 var ui = SP.ui;
 var masked = st.settings.hideBalances;
 var range = st.activeRange;
 var total = EnginePortfolio();
 var series = SP.portfolioSeries(range);
 var pct = C.pctChange(series);
 var delta = C.delta(series);
 var meta = SP.rangeMeta(range);
 var deltaCls = SP.signClass(delta);
 var deltaHtml;
 if (masked) {
 deltaHtml = '<span class="muted">Balances hidden</span>';
 } else {
 var arrow = delta >= 0 ? 'trending-up' : 'trending-down';
 deltaHtml = '<span class="delta-main ' + deltaCls + '">' + icon(arrow, 15) + '<span class="num">' + SP.fmtSignedFiat(delta) + ' (' + SP.fmtPct(pct) + ')</span></span>' +
 '<span class="delta-period">' + esc(meta.name) + '</span>';
 }

 var tokens = SP.tokenList();
 var q = ui.homeSearch.trim().toLowerCase();
 var filtered = q ? tokens.filter(function (t) {
 return t.name.toLowerCase().indexOf(q) >= 0 || t.symbol.toLowerCase().indexOf(q) >= 0;
 }) : tokens;
 var badge = SP.liveBadge();

 var listHtml;
 if (!tokens.length) {
 listHtml = V.emptyState('coins', 'No tokens yet', 'Add a custom token or restore the default portfolio from Simulation Studio.',
 '<button class="btn btn-secondary btn-sm" type="button" data-action="open-add-token">Add custom token</button>');
 } else if (!filtered.length) {
 listHtml = V.emptyState('search', 'No tokens match “' + ui.homeSearch.trim() + '”', 'Try another name or ticker, or add it as a custom token.',
 '<button class="btn btn-secondary btn-sm" type="button" data-action="open-add-token">Add custom token</button>');
 } else {
 listHtml = '<div class="token-list">' + filtered.map(function (t) { return V.tokenRow(t, masked); }).join('') + '</div>';
 }

 var actions = [
 { action: 'open-receive', icon: 'arrow-down', label: 'Receive', primary: false },
 { action: 'open-send', icon: 'arrow-up', label: 'Send', primary: false },
 { action: 'open-buy', icon: 'plus', label: 'Buy', primary: true },
 { action: 'open-swap', icon: 'swap', label: 'Swap', primary: false }
 ];

 return '<main class="scroll" data-scroll-key="main:home" id="main-scroll">' +
 '<div class="view home-view">' +
 '<section class="balance-hero">' +
 '<div class="balance-label"><span>Total Balance</span>' +
 '<button class="eye-btn" type="button" data-action="toggle-balance" aria-label="' + (masked ? 'Show balances' : 'Hide balances') + '" aria-pressed="' + (masked ? 'true' : 'false') + '">' + icon(masked ? 'eye-off' : 'eye', 15) + '</button></div>' +
 '<div class="balance-value num" data-testid="portfolio-value">' + (masked ? '••••••' : SP.fmtFiat(total)) + '</div>' +
 '<div class="balance-delta">' + deltaHtml + '</div>' +
 '</section>' +

 '<section class="chart-card">' +
 V.chart({
 id: 'home-chart', series: series, range: range, masked: masked,
 signature: [total.toFixed(2), SP.state.tokens.length, SP.state.tokens.map(function (t) { return t.price; }).join(',')].join('|')
 }) +
 V.rangeRow(range) +
 '</section>' +

 '<div class="actions-grid">' + actions.map(function (a) {
 return '<button class="quick-action' + (a.primary ? ' is-primary' : '') + '" type="button" data-action="' + a.action + '">' +
 '<span class="qa-icon">' + icon(a.icon, 20) + '</span><span class="qa-label">' + a.label + '</span></button>';
 }).join('') + '</div>' +

 '<section class="tokens-section">' +
 '<div class="section-head">' +
 '<h2>Tokens</h2><span class="count-pill">' + tokens.length + '</span>' +
 '<span class="mini-mode ' + badge.cls + '"><i></i>' + esc(badge.label) + '</span>' +
 '<div class="spacer"></div>' +
 '<button class="icon-btn sm" type="button" data-action="toggle-home-search" aria-label="Search tokens" aria-expanded="' + (ui.homeSearchOpen ? 'true' : 'false') + '">' + icon(ui.homeSearchOpen ? 'x' : 'search', 18) + '</button>' +
 '<button class="icon-btn sm" type="button" data-action="open-add-token" aria-label="Add custom token">' + icon('plus', 18) + '</button>' +
 '</div>' +
 (ui.homeSearchOpen ? '<div class="search-bar"><span class="search-ic">' + icon('search', 16) + '</span>' +
 '<input class="input" type="text" inputmode="search" autocomplete="off" spellcheck="false" data-fk="home-search" data-model="ui.homeSearch" data-bind="plain" data-rerender="true" placeholder="Search tokens by name or ticker" value="' + esc(ui.homeSearch) + '" aria-label="Search tokens">' +
 (ui.homeSearch ? '<button class="search-clear" type="button" data-action="clear-home-search" aria-label="Clear search">' + icon('x', 14) + '</button>' : '') +
 '</div>' : '') +
 listHtml +
 '</section>' +

 '<div class="footnote"> portfolio · prices and balances update instantly · <button class="link-btn" type="button" data-action="nav" data-tab="simulate">Simulation Studio</button></div>' +
 '</div></main>';
 };

 function EnginePortfolio() { return SP.portfolioValue(); }

 /* ---------- Token detail ---------- */

 V.renderToken = function (t) {
 var st = SP.state;
 var masked = st.settings.hideBalances;
 var range = st.activeRange;
 var series = SP.tokenSeries(t, range);
 var pct = C.pctChange(series);
 var chg24 = SP.rangeChange(t, '1D');
 var value = t.balance * t.price;
 var total = SP.portfolioValue();
 var share = total > 0 ? (value / total) * 100 : 0;
 var sig = [t.price, t.balance, range, SP.rangeChange(t, range)].join('|');

 var series24 = C.tokenSeries(t, '1D');
 var hi = Math.max.apply(null, series24) * 1.002;
 var lo = Math.min.apply(null, series24) * 0.998;
 var mcap = t.price * t.supply;
 var vol = mcap * t.turnover;
 var athFactor = 1.35 + ((C.hashSeed(t.seed + '|ath') % 260) / 100);
 var ath = t.price * athFactor;
 var maskOr = function (v) { return masked ? '••••' : v; };

 var stats = [
 { label: 'Market cap', value: maskOr(SP.fmtFiat(mcap, { compact: true })) },
 { label: '24h volume', value: maskOr(SP.fmtFiat(vol, { compact: true })) },
 { label: 'Circulating supply', value: SP.fmtCompact(t.supply) + ' ' + t.symbol },
 { label: '24h high', value: maskOr(SP.fmtPrice(hi)) },
 { label: '24h low', value: maskOr(SP.fmtPrice(lo)) },
 { label: 'All-time high', value: maskOr(SP.fmtPrice(ath)) }
 ];

 var txs = st.transactions.filter(function (x) {
 return SP.txTokenIds(x).indexOf(t.id) >= 0;
 }).sort(function (a, b) { return b.timestamp - a.timestamp; });

 var txHtml = txs.length
 ? '<div class="list-card tx-list">' + txs.slice(0, 5).map(function (tx) { return V.txRow(tx, { compact: true }); }).join('') + '</div>'
 : '<div class="empty-inline">' + icon('receipt', 16) + '<span>No transactions for ' + esc(t.symbol) + ' yet.</span></div>';

 return '<main class="scroll" data-scroll-key="main:token:' + esc(t.id) + '" id="main-scroll">' +
 '<div class="view token-view">' +

 '<section class="token-hero">' +
 '<div class="token-hero-top"><span class="token-logo xl">' + SP.tokenLogo(t, 56) + '</span>' +
 '<div class="token-hero-names"><h1>' + esc(t.name) + '</h1><div class="ticker-line">' + esc(t.symbol) + '<span class="dot">·</span> asset' + (t.cgId ? '<span class="dot">·</span>Live-mappable' : '') + '</div></div>' +
 '<button class="icon-btn sm bordered" type="button" data-action="sim-edit-token" data-id="' + esc(t.id) + '" aria-label="Edit token in Simulation Studio" title="Edit in simulator">' + icon('sliders', 16) + '</button>' +
 '</div>' +
 '<div class="token-price-row"><span class="token-price num">' + maskOr(SP.fmtPrice(t.price)) + '</span>' +
 '<span class="change-pill ' + SP.signClass(chg24) + '">' + icon(chg24 >= 0 ? 'trending-up' : 'trending-down', 13) + '<span class="num">' + SP.fmtPct(chg24) + '</span></span></div>' +
 '<div class="token-price-sub">' + (masked ? 'Price hidden' : SP.fmtFiat(t.price) + ' USD per ' + esc(t.symbol)) + ' · 24h change' + (masked ? '' : '') + '</div>' +
 '</section>' +

 '<section class="chart-card">' +
 V.chart({ id: 'token-chart', series: series, range: range, masked: masked, signature: sig }) +
 V.rangeRow(range) +
 '</section>' +

 '<section class="card holdings-card">' +
 '<div class="card-label">Your holdings</div>' +
 '<div class="holdings-amount num">' + (masked ? '•••• ' + esc(t.symbol) : SP.fmtAmount(t.balance) + ' ' + esc(t.symbol)) + '</div>' +
 '<div class="holdings-usd num">' + (masked ? '••••' : SP.fmtFiat(value)) + (masked ? '' : ' <span class="muted">· ' + share.toFixed(1) + '% of portfolio</span>') + '</div>' +
 '<div class="holdings-actions">' +
 '<button class="btn btn-primary" type="button" data-action="open-buy" data-token="' + esc(t.id) + '">' + icon('plus', 16) + 'Buy</button>' +
 '<button class="btn btn-secondary" type="button" data-action="open-sell" data-token="' + esc(t.id) + '">Sell</button>' +
 '<button class="btn btn-secondary" type="button" data-action="swap-token" data-token="' + esc(t.id) + '">' + icon('swap', 15) + 'Swap</button>' +
 '</div>' +
 '</section>' +

 '<section class="stats-grid">' + stats.map(function (s) {
 return '<div class="stat-cell"><div class="stat-label">' + esc(s.label) + '</div><div class="stat-value num">' + s.value + '</div></div>';
 }).join('') + '</section>' +

 '<section class="tx-section">' +
 '<div class="section-head"><h2>Activity</h2><div class="spacer"></div>' +
 (txs.length ? '<button class="link-btn small" type="button" data-action="open-token-activity" data-id="' + esc(t.id) + '">View all</button>' : '') +
 '</div>' + txHtml + '</section>' +

 '<div class="footnote">Market statistics are from local supply, volume and chart settings.</div>' +
 '</div></main>';
 };

 /* ---------- Swap ---------- */

 function tokenButton(t, side) {
 return '<button class="token-select" type="button" data-action="open-token-picker" data-side="' + side + '">' +
 SP.tokenLogo(t, 24) + '<span class="token-select-sym">' + esc(t.symbol) + '</span>' + icon('chevron-down', 16) + '</button>';
 }

 V.renderSwap = function () {
 var st = SP.state;
 var ui = SP.ui;
 var sw = ui.swap;
 SP.ensureSwapPair();
 var from = SP.token(sw.fromId);
 var to = SP.token(sw.toId);
 var tokens = st.tokens;
 var masked = st.settings.hideBalances;

 var heading = '<div class="page-heading"><h1>Swap</h1><p>Trade one token for another</p></div>';

 if (tokens.length < 2 || !from || !to || from.id === to.id) {
 return '<main class="scroll" data-scroll-key="main:swap" id="main-scroll"><div class="view swap-view">' + heading +
 '<div class="empty-card card">' +
 '<div class="empty-ic big">' + icon('swap', 26) + '</div>' +
 '<div class="empty-title">Two tokens needed to swap</div>' +
 '<div class="empty-copy">Your simulation currently has ' + tokens.length + ' token' + (tokens.length === 1 ? '' : 's') + '. Add a custom token in Simulation Studio, then come back here.</div>' +
 '<button class="btn btn-primary" type="button" data-action="nav" data-tab="simulate">' + icon('sliders', 16) + 'Open Simulation Studio</button>' +
 '</div></div></main>';
 }

 var q = SP.swapQuote();
 var amountStr = sw.fromAmount;
 var hasInput = String(amountStr).trim() !== '';
 var usdIn = q.valid ? q.usdIn : 0;
 var usdOut = q.valid ? q.usdOut : 0;
 var disabled = !q.valid || q.insufficient;
 var btnLabel = 'Review swap';
 if (!q.valid) btnLabel = hasInput ? 'Enter a valid amount' : 'Enter an amount';
 if (q.valid && q.insufficient) btnLabel = 'Insufficient ' + from.symbol + ' balance';

 var metaRows = '';
 metaRows += '<div class="meta-row"><span>Rate</span><span class="num">' + (q.valid ? '1 ' + esc(from.symbol) + ' = ' + SP.fmtAmount(q.rate, { maxDp: 6 }) + ' ' + esc(to.symbol) : '—') + '</span></div>';
 metaRows += '<div class="meta-row"><span>Price impact</span><span class="num">' + (q.valid ? (q.impact < 0.005 ? '&lt;0.01%' : q.impact.toFixed(2) + '%') : '—') + '</span></div>';
 metaRows += '<div class="meta-row"><span>Network fee <span class="hint-tag"></span></span><span class="num">' + (q.valid ? '~' + SP.fmtFee(q.feeUSD) : '—') + '</span></div>';
 metaRows += '<div class="meta-row"><span>Minimum received</span><span class="num">' + (q.valid ? SP.fmtAmount(q.minReceived, { maxDp: 6 }) + ' ' + esc(to.symbol) : '—') + '</span></div>';
 metaRows += '<div class="meta-row"><span>Slippage tolerance</span><button class="link-btn small inline-edit" type="button" data-action="toggle-slippage" aria-expanded="' + (sw.slippageOpen ? 'true' : 'false') + '">' + SP.fmtPctPlain(q.slippage) + ' ' + icon('pencil', 12) + '</button></div>';

 var slippagePop = '';
 if (sw.slippageOpen) {
 slippagePop = '<div class="slippage-pop">' +
 '<div class="slippage-chips">' + SP.SLIPPAGE_PRESETS.map(function (p) {
 var active = Math.abs(q.slippage - p) < 0.0001;
 return '<button class="chip sm' + (active ? ' active' : '') + '" type="button" data-action="set-slippage" data-value="' + p + '">' + p + '%</button>';
 }).join('') + '</div>' +
 '<div class="slippage-custom">' +
 '<input class="input" type="text" inputmode="decimal" autocomplete="off" data-fk="slippage-custom" data-model="ui.swap.customSlippage" data-bind="decimal" placeholder="Custom %" value="' + esc(sw.customSlippage) + '" aria-label="Custom slippage percentage">' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="apply-custom-slippage">Set</button>' +
 '</div>' +
 '<div class="field-hint">Maximum 50%. Minimum received = quoted output minus slippage tolerance. This only affects the quote.</div>' +
 '</div>';
 }

 return '<main class="scroll" data-scroll-key="main:swap" id="main-scroll"><div class="view swap-view">' + heading +
 '<div class="swap-cards">' +
 '<section class="swap-card">' +
 '<div class="swap-card-head"><span>You pay</span><span class="swap-bal">Balance: <b class="num">' + (masked ? '••••' : SP.fmtAmount(from.balance) + ' ' + esc(from.symbol)) + '</b>' +
 '<button class="link-btn small max-btn" type="button" data-action="swap-max"' + (masked ? '' : '') + '>MAX</button></span></div>' +
 '<div class="swap-input-row">' +
 '<input class="swap-amount" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-fk="swap-from" data-model="ui.swap.fromAmount" data-bind="decimal" data-rerender="true" placeholder="0.00" value="' + esc(amountStr) + '" aria-label="Amount to swap">' +
 tokenButton(from, 'from') +
 '</div>' +
 '<div class="swap-card-foot"><span class="swap-usd num">' + (q.valid ? '≈ ' + SP.fmtFiat(usdIn) : '$0.00') + '</span>' +
 '<span class="muted small">' + (masked ? '' : '≈ ' + SP.fmtFiat(from.balance * from.price)) + '</span></div>' +
 '</section>' +

 '<div class="swap-flip-wrap"><button class="swap-flip" type="button" data-action="swap-direction" aria-label="Flip swap direction">' + icon('arrow-down-up', 18) + '</button></div>' +

 '<section class="swap-card">' +
 '<div class="swap-card-head"><span>You receive</span><span class="swap-bal">Balance: <b class="num">' + (masked ? '••••' : SP.fmtAmount(to.balance) + ' ' + esc(to.symbol)) + '</b></span></div>' +
 '<div class="swap-input-row">' +
 '<div class="swap-amount out num' + (q.valid ? '' : ' placeholder') + '" data-testid="swap-output">' + (q.valid ? SP.fmtAmount(q.amountOut, { maxDp: 6 }) : '0.00') + '</div>' +
 tokenButton(to, 'to') +
 '</div>' +
 '<div class="swap-card-foot"><span class="swap-usd num">' + (q.valid ? '≈ ' + SP.fmtFiat(usdOut) : '$0.00') + '</span>' +
 '<span class="muted small">' + (q.valid ? 'You pay ' + SP.fmtAmount(q.amountIn) + ' ' + esc(from.symbol) : '') + '</span></div>' +
 '</section>' +
 '</div>' +

 (q.insufficient ? '<div class="form-banner error" style="margin-top:10px">' + icon('alert-triangle', 15) + '<span>Insufficient ' + esc(from.symbol) + ' balance. You have ' + SP.fmtAmount(from.balance) + ' ' + esc(from.symbol) + '. <button class="link-btn small" type="button" data-action="swap-max">Use MAX</button></span></div>' : '') +

 '<section class="swap-meta card">' + metaRows + slippagePop + '</section>' +

 '<button class="btn btn-primary btn-lg btn-block" type="button" data-action="review-swap"' + (disabled ? ' disabled' : '') + ' data-testid="review-swap">' + btnLabel + '</button>' +
 '<div class="footnote">Quotes come from your current prices. No blockchain, router, or real funds are involved.</div>' +
 '</div></main>';
 };

 /* ---------- Activity rows ---------- */

 V.txRow = function (tx, opts) {
 opts = opts || {};
 var masked = SP.state.settings.hideBalances && !opts.reveal;
 var sym = SP.txSymbol(tx);
 var flow = SP.txFlow(tx);
 var st = tx.status;
 var sub = '';
 var rightTop = '';
 var rightClass = '';
 var title = SP.txTitle(tx);

 if (tx.type === 'swap') {
 sub = (masked ? '•••• ' : SP.fmtAmount(tx.swapIn.amount, { maxDp: 5 }) + ' ') + esc(SP.txSymbol(tx, 'in')) +
 ' ' + icon('arrow-right', 11) + ' ' + (masked ? '•••• ' : SP.fmtAmount(tx.swapOut.amount, { maxDp: 5 }) + ' ') + esc(SP.txSymbol(tx, 'out'));
 rightTop = masked ? '≈ ••••' : '≈ ' + SP.fmtFiat(tx.swapIn.usd);
 rightClass = 'muted';
 } else if (tx.type === 'buy') {
 sub = (masked ? '••••' : SP.fmtAmount(tx.amount, { maxDp: 6 }) + ' ' + esc(sym)) + ' · ' + (masked ? '••••' : SP.fmtFiat(tx.usdValue));
 rightTop = masked ? '••••' : '-' + SP.fmtFiat(tx.usdValue);
 rightClass = masked ? 'muted' : 'neg';
 } else if (tx.type === 'sell') {
 sub = (masked ? '••••' : SP.fmtAmount(tx.amount, { maxDp: 6 }) + ' ' + esc(sym)) + ' · ' + (masked ? '••••' : SP.fmtFiat(tx.usdValue));
 rightTop = masked ? '••••' : '+' + SP.fmtFiat(tx.usdValue);
 rightClass = masked ? 'muted' : 'pos';
 } else if (tx.type === 'send') {
 sub = (masked ? '•••• ' : SP.fmtAmount(tx.amount, { maxDp: 6 }) + ' ') + esc(sym);
 rightTop = masked ? '••••' : '-' + SP.fmtFiat(tx.usdValue);
 rightClass = masked ? 'muted' : 'neg';
 } else {
 sub = (masked ? '•••• ' : SP.fmtAmount(tx.amount, { maxDp: 6 }) + ' ') + esc(sym);
 rightTop = masked ? '••••' : '+' + SP.fmtFiat(tx.usdValue);
 rightClass = masked ? 'muted' : 'pos';
 }

 var rightBottom;
 if (st === 'confirmed') rightBottom = '<span class="tx-time">' + SP.fmtTimeOnly(tx.timestamp) + '</span>';
 else if (st === 'pending') rightBottom = '<span class="badge amber">Pending</span>';
 else rightBottom = '<span class="badge red">Failed</span>';

 if (opts.compact) {
 return '<button class="tx-row compact" type="button" data-action="open-tx" data-id="' + esc(tx.id) + '">' +
 '<span class="tx-ic ' + tx.type + '">' + icon(SP.txIcon(tx), 16) + '</span>' +
 '<span class="tx-main"><span class="tx-title">' + esc(title) + '</span><span class="tx-sub">' + SP.fmtDateShort(tx.timestamp) + ' · ' + sub + '</span></span>' +
 '<span class="tx-right"><span class="tx-fiat ' + rightClass + '">' + rightTop + '</span>' + rightBottom + '</span>' +
 '</button>';
 }

 return '<button class="tx-row' + (st === 'failed' ? ' is-failed' : '') + '" type="button" data-action="open-tx" data-id="' + esc(tx.id) + '">' +
 '<span class="tx-ic ' + tx.type + '">' + icon(SP.txIcon(tx), 17) + '</span>' +
 '<span class="tx-main"><span class="tx-title">' + esc(title) + '</span><span class="tx-sub">' + sub + '</span></span>' +
 '<span class="tx-right"><span class="tx-fiat num ' + rightClass + (st === 'failed' ? ' strike' : '') + '">' + rightTop + '</span>' + rightBottom + '</span>' +
 '</button>';
 };

 V.filterTx = function (list, filterKey, query) {
 var q = String(query || '').trim().toLowerCase();
 return list.filter(function (tx) {
 var ok = true;
 if (filterKey === 'sent') ok = tx.type === 'send';
 else if (filterKey === 'received') ok = tx.type === 'receive' || tx.type === 'airdrop';
 else if (filterKey === 'swaps') ok = tx.type === 'swap';
 else if (filterKey === 'buys') ok = tx.type === 'buy';
 else if (filterKey === 'sells') ok = tx.type === 'sell';
 if (!ok) return false;
 if (!q) return true;
 var hay = [SP.txTitle(tx), SP.txSymbol(tx), SP.txSymbol(tx, 'in'), SP.txSymbol(tx, 'out'), tx.memo || '', tx.hash || ''].join(' ').toLowerCase();
 return hay.indexOf(q) >= 0;
 });
 };

 /* ---------- Activity ---------- */

 V.renderActivity = function () {
 var ui = SP.ui;
 var all = SP.state.transactions.slice().sort(function (a, b) { return b.timestamp - a.timestamp; });
 var list = V.filterTx(all, ui.activityFilter, ui.activitySearch);
 var masked = SP.state.settings.hideBalances;

 var groupsHtml = '';
 if (!all.length) {
 groupsHtml = V.emptyState('activity', 'No activity yet', 'Send, receive, buy, sell or swap tokens and every move will show up here.',
 '<button class="btn btn-secondary btn-sm" type="button" data-action="nav" data-tab="simulate">Create a transaction</button>');
 } else if (!list.length) {
 groupsHtml = V.emptyState('filter', 'Nothing matches this filter', 'Try a different activity type or clear the search.',
 '<button class="btn btn-secondary btn-sm" type="button" data-action="reset-activity-filter">Reset filters</button>');
 } else {
 var groups = [];
 var lastKey = null;
 list.forEach(function (tx) {
 var key = SP.dayKey(tx.timestamp);
 if (key !== lastKey) { groups.push({ key: key, ts: tx.timestamp, items: [] }); lastKey = key; }
 groups[groups.length - 1].items.push(tx);
 });
 groupsHtml = groups.map(function (g) {
 return '<section class="tx-group"><div class="day-head"><span>' + SP.dayLabel(g.ts) + '</span><span class="count">' + g.items.length + '</span></div>' +
 '<div class="list-card tx-list">' + g.items.map(function (tx) { return V.txRow(tx, {}); }).join('') + '</div></section>';
 }).join('');
 }

 var counts = { all: all.length };
 SP.ACTIVITY_FILTERS.forEach(function (f) {
 if (f.key !== 'all') counts[f.key] = V.filterTx(all, f.key, '').length;
 });

 return '<main class="scroll" data-scroll-key="main:activity" id="main-scroll"><div class="view activity-view">' +
 '<div class="page-heading row"><div><h1>Activity</h1><p>' + all.length + ' transaction' + (all.length === 1 ? '' : 's') + (masked ? ' · values hidden' : '') + '</p></div>' +
 '<button class="icon-btn bordered" type="button" data-action="toggle-activity-search" aria-label="Search activity" aria-expanded="' + (ui.activitySearchOpen ? 'true' : 'false') + '">' + icon(ui.activitySearchOpen ? 'x' : 'search', 18) + '</button></div>' +
 (ui.activitySearchOpen ? '<div class="search-bar"><span class="search-ic">' + icon('search', 16) + '</span>' +
 '<input class="input" type="text" inputmode="search" autocomplete="off" spellcheck="false" data-fk="activity-search" data-model="ui.activitySearch" data-bind="plain" data-rerender="true" placeholder="Search by token, type, memo or hash" value="' + esc(ui.activitySearch) + '" aria-label="Search activity">' +
 (ui.activitySearch ? '<button class="search-clear" type="button" data-action="clear-activity-search" aria-label="Clear search">' + icon('x', 14) + '</button>' : '') +
 '</div>' : '') +
 '<div class="chip-row activity-filters">' + SP.ACTIVITY_FILTERS.map(function (f) {
 return '<button class="chip' + (ui.activityFilter === f.key ? ' active' : '') + '" type="button" data-action="set-activity-filter" data-filter="' + f.key + '">' + f.label +
 '<span class="chip-count">' + (counts[f.key] || 0) + '</span></button>';
 }).join('') + '</div>' +
 groupsHtml +
 '<div class="footnote">All activity is local. Transaction hashes and addresses are fictional.</div>' +
 '</div></main>';
 };

 /* ---------- Shared helpers for actions/overlays ---------- */

 SP.ensureSwapPair = function () {
 var sw = SP.ui.swap;
 var tokens = SP.state.tokens;
 if (!tokens.length) { sw.fromId = ''; sw.toId = ''; return; }
 var fromOk = tokens.some(function (t) { return t.id === sw.fromId; });
 if (!fromOk) sw.fromId = tokens[0].id;
 var toOk = tokens.some(function (t) { return t.id === sw.toId; }) && sw.toId !== sw.fromId;
 if (!toOk) {
 var alt = tokens.filter(function (t) { return t.id !== sw.fromId; })[0];
 sw.toId = alt ? alt.id : '';
 }
 };

 /* ---------- Screen router ---------- */

 V.renderScreen = function () {
 // Local access gate: when locked, the login view owns the whole screen.
 if (SP.ui.authed === false && typeof V.renderAuth === 'function' && window.SpecterAuth) {
 return V.renderAuth();
 }
 var r = SP.ui.route;
 var tabs = ['home', 'swap', 'activity', 'settings'];
 if (r.name === 'token') {
 var t = SP.token(r.id);
 if (!t) {
 SP.ui.route = { name: 'home', id: null };
 r = SP.ui.route;
 } else {
 return '<div class="screen">' + V.topbar({ back: true, title: t.name }) + V.renderToken(t) + '</div>';
 }
 }
 if (r.name === 'simulate') {
 return '<div class="screen">' + V.topbar({ back: true, title: 'Simulation Studio' }) + V.renderSimulate() + '</div>';
 }
 var body;
 if (r.name === 'swap') body = V.renderSwap();
 else if (r.name === 'activity') body = V.renderActivity();
 else if (r.name === 'settings') body = V.renderSettings();
 else { r = SP.ui.route = { name: 'home', id: null }; body = V.renderHome(); }
 return '<div class="screen">' + V.topbar({}) + body + V.tabbar(r.name) + '</div>';
 };

 SP.navigate = function (name, id, opts) {
 opts = opts || {};
 var route = { name: name, id: id || null };
 SP.ui.route = route;
 var hash = SP.routeHash(route);
 if (window.location.hash !== hash) {
 try { window.history.pushState(null, '', hash); } catch (e) { window.location.hash = hash; }
 }
 if (!opts.keepModal) SP.ui.modal = null;
 SP.ui.lastModalSig = null;
 SP.render();
 };

})();
