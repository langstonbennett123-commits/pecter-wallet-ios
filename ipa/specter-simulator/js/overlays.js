/* ============================================================
 Specter Wallet Simulator — sheets, dialogs & interactive flows
 Receive, Send, Buy, Sell, Swap review, token picker, token
 detail, add-token, history editor, transaction detail.
 ============================================================ */
(function () {
 'use strict';

 var SP = window.SP;
 var O = window.SpecterOverlays = window.SpecterOverlays || {};
 var icon = SP.icon;
 var esc = SP.esc;

 var SAMPLE_RECIPIENTS = [
 'SimFriend8uW2rT5yU7iP9aS3dF6gH1jK4lZ',
 'SimDexPool3mA9pK2tR7wX5nB8cL4vQ1sY6dF0hJ',
 'SimTreasury4cV7bN2mQ9wE5rT8yU1iO6pA',
 'SimLab5bQ8wN2rT6yU1iO3pA7sD9fG4hJ',
 'SimMarket6cV3bN9mQ2wE8rT5yU4iO1pA'
 ];
 O.SAMPLE_RECIPIENTS = SAMPLE_RECIPIENTS;

 function sheet(modal, title, body, opts) {
 opts = opts || {};
 var step = opts.stepKey != null ? opts.stepKey : '';
 var key = 'sheet:' + modal.type + ':' + step + ':' + (opts.unique || '');
 var hideClose = !!opts.hideClose;
 return '<div class="overlay" data-action="modal-backdrop">' +
 '<div class="sheet' + (opts.tall ? ' tall' : '') + (opts.small ? ' small' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" tabindex="-1">' +
 '<div class="sheet-grip" aria-hidden="true"></div>' +
 '<div class="sheet-head">' + (opts.headLeft || '') +
 '<span class="sheet-title">' + esc(title) + '</span>' +
 (hideClose ? '<span class="sheet-head-spacer"></span>' :
 '<button class="icon-btn sm" type="button" data-action="close-modal" aria-label="Close" ' + (opts.locked ? 'disabled' : '') + '>' + icon('x', 18) + '</button>') +
 '</div>' +
 '<div class="sheet-body" data-scroll-key="' + esc(key) + '">' + body + '</div>' +
 '</div></div>';
 }

 function summaryRow(label, value, cls) {
 return '<div class="summary-row"><span class="summary-label">' + label + '</span><span class="summary-value num ' + (cls || '') + '">' + value + '</span></div>';
 }

 function summaryRows(rows) {
 return '<div class="summary-card">' + rows.map(function (r) {
 return summaryRow(r[0], r[1], r[2] || '');
 }).join('') + '</div>';
 }

 function errorBanner(msg) {
 if (!msg) return '';
 return '<div class="form-banner error" role="alert">' + icon('alert-circle', 15) + '<span>' + esc(msg) + '</span></div>';
 }

 function infoBanner(ic, text, cls) {
 return '<div class="form-banner ' + (cls || 'accent') + '">' + icon(ic || 'info', 15) + '<span>' + text + '</span></div>';
 }

 function tokenSelectButton(t, action, attrs, right) {
 return '<button class="token-select wide" type="button" data-action="' + action + '" ' + (attrs || '') + '>' +
 SP.tokenLogo(t, 28) +
 '<span class="token-select-main"><b>' + esc(t.symbol) + '</b><span>' + esc(t.name) + '</span></span>' +
 '<span class="spacer"></span>' + (right || '') + icon('chevron-down', 16) +
 '</button>';
 }

 function processingView(ic, title, copy) {
 return '<div class="processing-view"><div class="processing-ring">' + icon(ic || 'loader', 26, 'spin') + '</div>' +
 '<div class="processing-title">' + esc(title) + '</div><div class="processing-copy">' + esc(copy) + '</div></div>';
 }

 function notFound(title, msg) {
 return sheet({ type: 'missing' }, title || 'Not found',
 '<div class="processing-view"><div class="processing-ring">' + icon('alert-circle', 26) + '</div>' +
 '<div class="processing-title">' + esc(msg || 'This item is no longer available.') + '</div>' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="close-modal">Close</button></div>');
 }

 /* ============================================================
 Individual modal bodies
 ============================================================ */

 function confirmModal(m) {
 var body = '<div class="confirm-body">' +
 '<div class="confirm-ic ' + (m.danger ? 'danger' : 'accent') + '">' + icon(m.icon || (m.danger ? 'alert-triangle' : 'info'), 24) + '</div>' +
 '<div class="confirm-title">' + esc(m.title || 'Are you sure?') + '</div>' +
 '<div class="confirm-msg">' + esc(m.message || '') + '</div>' +
 '<div class="btn-row confirm-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="close-modal" data-autofocus>' + esc(m.cancelLabel || 'Cancel') + '</button>' +
 '<button class="btn ' + (m.danger ? 'btn-danger-solid' : 'btn-primary') + '" type="button" data-action="confirm-yes">' + esc(m.confirmLabel || 'Confirm') + '</button>' +
 '</div></div>';
 return sheet(m, m.title || 'Confirm', body, { small: true });
 }

 function accountModal() {
 var acc = SP.state.account;
 var net = SP.NETWORKS[SP.state.network] || SP.NETWORKS['mainnet-beta'];
 var body =
 '<div class="account-hero">' +
 '<span class="account-avatar">' + SP.avatarSvg(68) + '</span>' +
 '<div class="account-name">' + esc(acc.name) + '</div>' +
 '<div class="account-sub">' + icon('wallet', 13) + ' account · no keys</div>' +
 '</div>' +
 '<div class="addr-box"><div class="addr-label">Your address</div><div class="addr-full mono">' + esc(acc.address) + '</div>' +
 '<div class="btn-row"><button class="btn btn-primary btn-sm" type="button" data-action="copy" data-copy="' + esc(acc.address) + '" data-copy-msg=" address copied">' + icon('copy', 14) + 'Copy address</button>' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="cycle-avatar">' + icon('palette', 14) + 'Change avatar</button></div></div>' +
 summaryRows([
 ['Account name', esc(acc.name)],
 ['Network', esc(net.label + ' ()')],
 ['Portfolio', SP.state.settings.hideBalances ? '••••••' : SP.fmtFiat(SP.portfolioValue())]
 ]) +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="open-name-modal">' + icon('pencil', 14) + 'Edit name</button>' +
 '<button class="btn btn-primary" type="button" data-action="close-modal">Done</button>' +
 '</div>' +
 '<div class="footnote">Fictional address for display only. Never send real assets to it — it does not exist on any chain.</div>';
 return sheet({ type: 'account' }, 'Account', body);
 }

 function nameModal() {
 var draft = SP.ui.nameDraft != null ? SP.ui.nameDraft : SP.state.account.name;
 var body = '<form class="form-stack" data-form="name-save" novalidate>' +
 '<div class="field"><label class="field-label" for="acct-name">Account name</label>' +
 '<input class="input" id="acct-name" type="text" maxlength="28" autocomplete="off" data-fk="account-name" data-model="ui.nameDraft" data-bind="text" data-autofocus data-select="true" value="' + esc(draft) + '" placeholder="e.g. Main Vault">' +
 '<div class="field-hint">A local label only. Up to 28 characters.</div></div>' +
 '<div class="btn-row"><button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>' +
 '<button class="btn btn-primary" type="submit">' + icon('check', 16) + 'Save name</button></div></form>';
 return sheet({ type: 'name-edit' }, 'Account name', body);
 }

 var PICKERS = {
 theme: {
 title: 'Appearance',
 note: 'Choose how Specter looks on this device.',
 options: function () {
 return [
 { value: 'dark', label: 'Dark', desc: 'Midnight surfaces with lavender accents', icon: 'moon' },
 { value: 'light', label: 'Light', desc: 'Soft off-white surfaces with lavender accents', icon: 'sun' },
 { value: 'system', label: 'System', desc: 'Follow your device appearance setting', icon: 'monitor' }
 ];
 },
 current: function () { return SP.state.settings.theme; }
 },
 currency: {
 title: 'Currency display',
 note: 'Fiat values are converted at fixed rates. Token prices and the simulation engine stay in USD internally.',
 options: function () {
 return Object.keys(SP.CURRENCIES).map(function (k) {
 var c = SP.CURRENCIES[k];
 return { value: k, label: c.code + ' — ' + c.name, desc: '1 USD = ' + c.rate + ' ' + c.code + (k === 'USD' ? ' (base currency)' : ''), icon: 'globe', meta: c.symbol };
 });
 },
 current: function () { return SP.state.settings.currency; }
 },
 network: {
 title: 'Network label',
 note: 'Display only. Specter makes no RPC calls and holds no real assets on any network.',
 options: function () {
 return Object.keys(SP.NETWORKS).map(function (k) {
 var n = SP.NETWORKS[k];
 return { value: k, label: n.label, desc: n.desc, icon: 'globe' };
 });
 },
 current: function () { return SP.state.network; }
 },
 lockTimer: {
 title: 'Auto-lock',
 note: 'Locks the local session after a period without activity. Inactivity is measured from the last click, tap or key press in this tab.',
 options: function () {
 return Object.keys(SP.LOCK_TIMERS).map(function (k) {
 return { value: k, label: SP.LOCK_TIMERS[k], desc: k === 'never' ? 'Stay signed in until you sign out or close the tab' : 'Require sign-in again after inactivity', icon: 'lock' };
 });
 },
 current: function () { return SP.state.settings.lockTimer; }
 }
 };

 function pickerModal(m) {
 var def = PICKERS[m.key];
 if (!def) return notFound('Options unavailable');
 var cur = def.current();
 var body = '<div class="option-list">' + def.options().map(function (o) {
 var on = o.value === cur;
 return '<button class="option-row' + (on ? ' active' : '') + '" type="button" data-action="pick-option" data-value="' + esc(o.value) + '">' +
 '<span class="option-ic">' + icon(o.icon || 'check', 18) + '</span>' +
 '<span class="option-main"><b>' + esc(o.label) + '</b><span>' + esc(o.desc) + '</span></span>' +
 (o.meta ? '<span class="option-meta">' + esc(o.meta) + '</span>' : '') +
 '<span class="option-check">' + (on ? icon('check', 17) : '') + '</span></button>';
 }).join('') + '</div>' +
 '<div class="footnote left">' + esc(def.note) + '</div>';
 return sheet(m, def.title, body);
 }

 /* ---------- token picker ---------- */

 function pickerContextInfo(context) {
 switch (context) {
 case 'swap-from': return { title: 'Select pay token', selected: SP.ui.swap.fromId, mask: false };
 case 'swap-to': return { title: 'Select receive token', selected: SP.ui.swap.toId, mask: false };
 case 'send': return { title: 'Select token to send', selected: SP.ui.forms.send.tokenId, mask: true };
 case 'buy': return { title: 'Select token to buy', selected: SP.ui.forms.buy.tokenId, mask: false };
 case 'sell': return { title: 'Select token to sell', selected: SP.ui.forms.sell.tokenId, mask: true };
 case 'receive': return { title: 'Select token to deposit', selected: SP.ui.forms.receive.tokenId, mask: false };
 case 'simtx-token': return { title: 'Select pay token', selected: SP.ui.sim.txDraft.tokenId, mask: false };
 case 'simtx-to': return { title: 'Select receive token', selected: SP.ui.sim.txDraft.toTokenId, mask: false };
 default: return { title: 'Select a token', selected: '', mask: false };
 }
 }

 function tokenPickerModal(m) {
 var info = pickerContextInfo(m.context);
 var masked = SP.state.settings.hideBalances && info.mask;
 var q = String(m.search || '').trim().toLowerCase();
 var list = SP.tokenList().filter(function (t) {
 return !q || t.name.toLowerCase().indexOf(q) >= 0 || t.symbol.toLowerCase().indexOf(q) >= 0;
 });
 var rows = list.map(function (t) {
 var on = t.id === info.selected;
 return '<button class="token-row picker-row' + (on ? ' selected' : '') + '" type="button" data-action="pick-token" data-id="' + esc(t.id) + '">' +
 '<span class="token-logo">' + SP.tokenLogo(t, 36) + '</span>' +
 '<span class="token-main"><span class="token-name">' + esc(t.name) + '</span><span class="token-sub">' + esc(t.symbol) + ' · ' + (masked ? '••••' : SP.fmtPrice(t.price)) + '</span></span>' +
 '<span class="token-right"><span class="token-usd num">' + (masked ? '••••' : SP.fmtAmount(t.balance) + ' ' + esc(t.symbol)) + '</span>' +
 '<span class="token-change muted num">' + (masked ? 'Hidden' : SP.fmtFiat(t.balance * t.price)) + '</span></span>' +
 (on ? '<span class="picker-check">' + icon('check', 16) + '</span>' : '') +
 '</button>';
 }).join('');
 var body = '<div class="picker-search"><span class="search-ic">' + icon('search', 16) + '</span>' +
 '<input class="input" type="text" inputmode="search" autocomplete="off" spellcheck="false" placeholder="Search tokens" aria-label="Search tokens" data-fk="picker-search" data-model="ui.modal.search" data-bind="plain" data-rerender="true" data-autofocus value="' + esc(m.search || '') + '">' +
 (m.search ? '<button class="search-clear" type="button" data-action="clear-picker-search" aria-label="Clear search">' + icon('x', 14) + '</button>' : '') +
 '</div>' +
 (list.length ? '<div class="token-list picker-list">' + rows + '</div>' :
 '<div class="empty-state">' +
 '<div class="empty-ic">' + icon('search', 22) + '</div>' +
 '<div class="empty-title">No tokens match</div>' +
 '<div class="empty-copy">Try a different name or ticker.</div>' +
 '</div>') +
 '<div class="footnote">' + SP.state.tokens.length + ' token' + (SP.state.tokens.length === 1 ? '' : 's') + ' in this wallet</div>';
 return sheet(m, info.title, body, { tall: true });
 }

 /* ---------- receive ---------- */

 function receiveModal() {
 var f = SP.ui.forms.receive;
 var t = SP.token(f.tokenId) || SP.state.tokens[0];
 if (!t) return notFound('Receive', 'Add a token in Simulation Studio first.');
 f.tokenId = t.id;
 var addr = SP.state.account.address;
 var body =
 '<div class="qr-card">' +
 '<div class="qr-frame">' + window.SpecterIcons.fakeQr(addr, 168) + '</div>' +
 '<div class="qr-caption">' + icon('info', 12) + ' Decorative pattern — not a scannable QR code</div>' +
 '</div>' +
 '<div class="addr-box">' +
 '<div class="addr-label">Your receive address</div>' +
 '<div class="addr-full mono">' + esc(addr) + '</div>' +
 '<button class="btn btn-primary btn-block" type="button" data-action="copy" data-copy="' + esc(addr) + '" data-copy-msg=" address copied">' + icon('copy', 15) + 'Copy address</button>' +
 '</div>' +
 '<div class="section-divider"><span>Faucet · simulate an incoming transfer</span></div>' +
 '<form class="form-stack" data-form="faucet" novalidate>' +
 tokenSelectButton(t, 'open-token-picker', 'data-context="receive"', '<span class="token-select-bal muted num">' + SP.fmtAmount(t.balance) + ' ' + esc(t.symbol) + '</span>') +
 '<label class="field"><span class="field-label">Amount to deposit</span>' +
 '<div class="input-group"><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="faucet-amount" data-model="ui.forms.receive.amount" data-bind="decimal" value="' + esc(f.amount) + '" placeholder="0.00"><span class="input-suffix">' + esc(t.symbol) + '</span></div></label>' +
 '<button class="btn btn-secondary btn-block" type="submit">' + icon('plus', 16) + 'Simulate deposit</button>' +
 '<div class="field-hint">Adds the amount to your ' + esc(t.symbol) + ' balance and records an incoming transaction. Nothing leaves this browser.</div>' +
 '</form>';
 return sheet({ type: 'receive' }, 'Receive', body);
 }

 /* ---------- send ---------- */

 function renderSend() {
 var f = SP.ui.forms.send;
 var t = SP.token(f.tokenId) || SP.state.tokens[0];
 if (!t) return notFound('Send', 'Add a token in Simulation Studio first.');
 f.tokenId = t.id;
 var masked = SP.state.settings.hideBalances;

 if (f.step === 'processing') {
 return sheet({ type: 'send' }, 'Send', processingView('loader', 'Sending ' + f.amount + ' ' + t.symbol + '…', 'Simulating the transfer and updating your balances.'), { locked: true, hideClose: true });
 }

 if (f.step === 'review') {
 var amt = SP.num(f.amount);
 var usd = isFinite(amt) ? amt * t.price : 0;
 var body = '<div class="review-hero">' +
 '<div class="review-amt num">' + esc(f.amount) + ' <span>' + esc(t.symbol) + '</span></div>' +
 '<div class="review-usd num">≈ ' + SP.fmtFiat(usd) + '</div>' +
 '<div class="review-route"><span class="review-avatar">' + SP.avatarSvg(22) + '</span>' + icon('arrow-right', 14) + '<span class="review-to mono">' + esc(SP.shortAddr(f.recipient, 8)) + '</span></div>' +
 '</div>' +
 summaryRows([
 ['From', esc(SP.shortAddr(SP.state.account.address, 8))],
 ['To', '<span class="mono">' + esc(SP.shortAddr(f.recipient, 10)) + '</span>'],
 ['Amount', SP.fmtAmount(amt, { maxDp: 6 }) + ' ' + esc(t.symbol)],
 ['Value', SP.fmtFiat(usd)],
 ['Network fee <span class="hint-tag"></span>', '~' + SP.fmtFee(window.SpecterEngine.networkFee(SP.state))],
 ['Network', (SP.NETWORKS[SP.state.network] || SP.NETWORKS['mainnet-beta']).label + ' ()']
 ]) +
 (f.memo ? summaryRows([['Memo', esc(f.memo)]]) : '') +
 errorBanner(f.error) +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="send-edit">' + icon('arrow-left', 15) + 'Edit</button>' +
 '<button class="btn btn-primary" type="submit" form="send-form-submit-placeholder" data-action="send-confirm">' + icon('send', 15) + 'Confirm &amp; send</button>' +
 '</div>' +
 '<div class="footnote"> transfer. No funds move on any blockchain.</div>';
 return sheet({ type: 'send' }, 'Review transfer', body, { stepKey: 'review' });
 }

 var amount = SP.num(f.amount);
 var usdVal = isFinite(amount) && amount > 0 ? amount * t.price : 0;
 var body2 = '<form class="form-stack" data-form="send-submit" novalidate>' +
 tokenSelectButton(t, 'open-token-picker', 'data-context="send"', '<span class="token-select-bal muted num">' + (masked ? '••••' : SP.fmtAmount(t.balance) + ' ' + esc(t.symbol)) + '</span>') +
 '<label class="field"><span class="field-label"><span>Amount</span><button class="link-btn small" type="button" data-action="send-max">Use max</button></span>' +
 '<div class="input-group big"><input class="input num amount-input" type="text" inputmode="decimal" autocomplete="off" data-fk="send-amount" data-model="ui.forms.send.amount" data-bind="decimal" data-rerender="true" placeholder="0.00" value="' + esc(f.amount) + '"><span class="input-suffix">' + esc(t.symbol) + '</span></div>' +
 '<span class="field-hint num">' + (usdVal > 0 ? '≈ ' + SP.fmtFiat(usdVal) : 'Balance: ' + (masked ? '••••' : SP.fmtAmount(t.balance) + ' ' + t.symbol)) + '</span></label>' +
 '<label class="field"><span class="field-label"><span>Recipient address</span><button class="link-btn small" type="button" data-action="send-sample">Use sample address</button></span>' +
 '<input class="input mono" type="text" autocomplete="off" spellcheck="false" data-fk="send-recipient" data-model="ui.forms.send.recipient" data-bind="text" placeholder="Sim… (fictional address)" value="' + esc(f.recipient) + '"></label>' +
 '<label class="field"><span class="field-label">Memo <span class="muted">optional</span></span>' +
 '<input class="input" type="text" autocomplete="off" maxlength="140" data-fk="send-memo" data-model="ui.forms.send.memo" data-bind="text" placeholder="What is this for?" value="' + esc(f.memo) + '"></label>' +
 summaryRows([
 ['Network fee <span class="hint-tag"></span>', '~' + SP.fmtFee(window.SpecterEngine.networkFee(SP.state))],
 ['Network', (SP.NETWORKS[SP.state.network] || SP.NETWORKS['mainnet-beta']).label + ' ()']
 ]) +
 errorBanner(f.error) +
 (SP.state.settings.confirmSends ? '' : '<div class="field-hint">Confirmation is turned off in Settings — this transfer is sent immediately.</div>') +
 '<button class="btn btn-primary btn-lg btn-block" type="submit">' + (SP.state.settings.confirmSends ? 'Review transfer' : 'Send now') + '</button>' +
 '</form>';
 return sheet({ type: 'send' }, 'Send', body2, { stepKey: 'form', unique: t.id });
 }

 /* ---------- buy ---------- */

 function renderBuy() {
 var f = SP.ui.forms.buy;
 var t = SP.token(f.tokenId) || SP.state.tokens[0];
 if (!t) return notFound('Buy', 'Add a token in Simulation Studio first.');
 f.tokenId = t.id;
 var cash = SP.state.cashUSD;

 if (f.step === 'processing') {
 return sheet({ type: 'buy' }, 'Buy', processingView('loader', 'Buying ' + t.symbol + '…', 'Using USD cash and updating your holdings.'), { locked: true, hideClose: true });
 }

 if (f.step === 'review') {
 var spend = SP.num(f.spend);
 var qty = isFinite(spend) ? spend / t.price : 0;
 var body = '<div class="review-hero">' +
 '<div class="review-token">' + SP.tokenLogo(t, 46) + '</div>' +
 '<div class="review-amt num">+' + SP.fmtAmount(qty, { maxDp: 6 }) + ' <span>' + esc(t.symbol) + '</span></div>' +
 '<div class="review-usd num">for ' + SP.fmtFiatUSD(isFinite(spend) ? spend : 0) + ' cash</div>' +
 '</div>' +
 summaryRows([
 ['Pay with', ' USD cash'],
 ['You pay', SP.fmtFiatUSD(isFinite(spend) ? spend : 0)],
 ['You receive', SP.fmtAmount(qty, { maxDp: 6 }) + ' ' + esc(t.symbol)],
 ['Price', SP.fmtPrice(t.price) + ' per ' + esc(t.symbol)],
 [' cash after', SP.fmtFiatUSD(cash - (isFinite(spend) ? spend : 0))],
 ['Network fee', '$0.00 · included']
 ]) +
 errorBanner(f.error) +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="buy-edit">' + icon('arrow-left', 15) + 'Edit</button>' +
 '<button class="btn btn-primary" type="button" data-action="buy-confirm">' + icon('check', 15) + 'Confirm purchase</button>' +
 '</div>' +
 '<div class="footnote"> purchase at the current price. No real currency or token changes hands.</div>';
 return sheet({ type: 'buy' }, 'Review purchase', body, { stepKey: 'review' });
 }

 var spendVal = SP.num(f.spend);
 var validSpend = isFinite(spendVal) && spendVal > 0;
 var estQty = validSpend ? spendVal / t.price : 0;
 var body2 = '<form class="form-stack" data-form="buy-submit" novalidate>' +
 tokenSelectButton(t, 'open-token-picker', 'data-context="buy"', '<span class="token-select-bal muted num">' + SP.fmtPrice(t.price) + '</span>') +
 '<label class="field"><span class="field-label"><span>Spend USD</span><span class="muted num">Available: ' + SP.fmtFiatUSD(cash) + '</span></span>' +
 '<div class="input-affix"><span class="affix">$</span><input class="input num amount-input" type="text" inputmode="decimal" autocomplete="off" data-fk="buy-spend" data-model="ui.forms.buy.spend" data-bind="decimal" data-rerender="true" placeholder="0.00" value="' + esc(f.spend) + '"></div>' +
 '<span class="field-hint num">' + (spendVal > cash && validSpend ? '<span class="neg">Exceeds cash by ' + SP.fmtFiatUSD(spendVal - cash) + '</span>' : 'Quick amounts below') + '</span></label>' +
 '<div class="chip-row quick-amounts">' +
 [100, 250, 500].map(function (v) { return '<button class="chip sm" type="button" data-action="buy-quick" data-amount="' + v + '">$' + v + '</button>'; }).join('') +
 '<button class="chip sm" type="button" data-action="buy-quick" data-amount="max">Max</button>' +
 '</div>' +
 '<div class="estimate-box"><div><span class="estimate-label">You receive</span><span class="estimate-sub">at current price</span></div>' +
 '<div class="estimate-value num">' + (estQty > 0 ? SP.fmtAmount(estQty, { maxDp: 6 }) + ' ' + esc(t.symbol) : '0 ' + esc(t.symbol)) + '</div></div>' +
 errorBanner(f.error) +
 '<button class="btn btn-primary btn-lg btn-block" type="submit">Review purchase</button>' +
 '<div class="field-hint">Buys use <b> USD cash</b> only. Token quantity = spend ÷ current token price.</div>' +
 '</form>';
 return sheet({ type: 'buy' }, 'Buy ' + t.symbol, body2, { stepKey: 'form', unique: t.id });
 }

 /* ---------- sell ---------- */

 function renderSell() {
 var f = SP.ui.forms.sell;
 var t = SP.token(f.tokenId) || SP.state.tokens[0];
 if (!t) return notFound('Sell', 'Add a token in Simulation Studio first.');
 f.tokenId = t.id;
 var masked = SP.state.settings.hideBalances;

 if (f.step === 'processing') {
 return sheet({ type: 'sell' }, 'Sell', processingView('loader', 'Selling ' + f.amount + ' ' + t.symbol + '…', 'Crediting USD cash and updating your holdings.'), { locked: true, hideClose: true });
 }

 if (f.step === 'review') {
 var amt = SP.num(f.amount);
 var proceeds = isFinite(amt) ? amt * t.price : 0;
 var body = '<div class="review-hero">' +
 '<div class="review-token">' + SP.tokenLogo(t, 46) + '</div>' +
 '<div class="review-amt num">-' + esc(f.amount) + ' <span>' + esc(t.symbol) + '</span></div>' +
 '<div class="review-usd num">receive ' + SP.fmtFiatUSD(proceeds) + ' cash</div>' +
 '</div>' +
 summaryRows([
 ['You sell', SP.fmtAmount(amt, { maxDp: 6 }) + ' ' + esc(t.symbol)],
 ['You receive', SP.fmtFiatUSD(proceeds) + ' USD'],
 ['Price', SP.fmtPrice(t.price) + ' per ' + esc(t.symbol)],
 [' cash after', SP.fmtFiatUSD(SP.state.cashUSD + proceeds)],
 ['Network fee <span class="hint-tag"></span>', '~' + SP.fmtFee(window.SpecterEngine.networkFee(SP.state))]
 ]) +
 errorBanner(f.error) +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="sell-edit">' + icon('arrow-left', 15) + 'Edit</button>' +
 '<button class="btn btn-primary" type="button" data-action="sell-confirm">' + icon('check', 15) + 'Confirm sale</button>' +
 '</div>' +
 '<div class="footnote">Credits go to USD cash inside Specter. Nothing is withdrawn to a bank or chain.</div>';
 return sheet({ type: 'sell' }, 'Review sale', body, { stepKey: 'review' });
 }

 var amount = SP.num(f.amount);
 var validAmt = isFinite(amount) && amount > 0;
 var proceeds2 = validAmt ? amount * t.price : 0;
 var body2 = '<form class="form-stack" data-form="sell-submit" novalidate>' +
 tokenSelectButton(t, 'open-token-picker', 'data-context="sell"', '<span class="token-select-bal muted num">' + (masked ? '••••' : SP.fmtAmount(t.balance) + ' ' + esc(t.symbol)) + '</span>') +
 '<label class="field"><span class="field-label"><span>Amount to sell</span><button class="link-btn small" type="button" data-action="sell-max">Use max</button></span>' +
 '<div class="input-group big"><input class="input num amount-input" type="text" inputmode="decimal" autocomplete="off" data-fk="sell-amount" data-model="ui.forms.sell.amount" data-bind="decimal" data-rerender="true" placeholder="0.00" value="' + esc(f.amount) + '"><span class="input-suffix">' + esc(t.symbol) + '</span></div>' +
 '<span class="field-hint num">' + (amount > t.balance && validAmt ? '<span class="neg">Exceeds your balance of ' + (masked ? '••••' : SP.fmtAmount(t.balance) + ' ' + t.symbol) + '</span>' : 'Balance: ' + (masked ? '••••' : SP.fmtAmount(t.balance) + ' ' + t.symbol)) + '</span></label>' +
 '<div class="estimate-box"><div><span class="estimate-label">You receive</span><span class="estimate-sub"> USD cash · ' + esc(SP.fmtPrice(t.price)) + ' per ' + esc(t.symbol) + '</span></div>' +
 '<div class="estimate-value num">' + SP.fmtFiatUSD(proceeds2) + '</div></div>' +
 errorBanner(f.error) +
 '<button class="btn btn-primary btn-lg btn-block" type="submit">Review sale</button>' +
 '<div class="field-hint">Proceeds are credited to <b> USD cash</b>. Sell amount × current price.</div>' +
 '</form>';
 return sheet({ type: 'sell' }, 'Sell ' + t.symbol, body2, { stepKey: 'form', unique: t.id });
 }

 /* ---------- swap review + success ---------- */

 var ROUTES = ['Orca Whirlpool', 'Raydium AMM', 'Meteora DLMM', 'Jupiter Aggregator'];

 function swapRouteName(from, to) {
 var idx = window.SpecterCharts.hashSeed(from.id + '>' + to.id) % ROUTES.length;
 return from.symbol + ' → ' + to.symbol + ' via ' + ROUTES[idx];
 }

 function reviewSwapModal() {
 var q = SP.swapQuote();
 if (!q.from || !q.to || q.from.id === q.to.id) return notFound('Swap', 'Select two different tokens first.');
 var disabled = !q.valid || q.insufficient;
 var body = '<div class="review-hero">' +
 '<div class="review-pair">' +
 '<span class="review-leg">' + SP.tokenLogo(q.from, 36) + '<b class="num">' + (q.valid ? SP.fmtAmount(q.amountIn, { maxDp: 6 }) : '0') + '</b><span>' + esc(q.from.symbol) + '</span></span>' +
 '<span class="review-arrow">' + icon('arrow-right', 18) + '</span>' +
 '<span class="review-leg">' + SP.tokenLogo(q.to, 36) + '<b class="num">' + (q.valid ? SP.fmtAmount(q.amountOut, { maxDp: 6 }) : '0') + '</b><span>' + esc(q.to.symbol) + '</span></span>' +
 '</div>' +
 '<div class="review-usd num">' + (q.valid ? '≈ ' + SP.fmtFiat(q.usdIn) : 'Enter an amount to continue') + '</div>' +
 '</div>' +
 (q.insufficient ? '<div class="form-banner error">' + icon('alert-triangle', 15) + '<span>Insufficient ' + esc(q.from.symbol) + ' balance. Close this dialog and lower the amount.</span></div>' : '') +
 summaryRows([
 ['Rate', q.valid ? '1 ' + esc(q.from.symbol) + ' = ' + SP.fmtAmount(q.rate, { maxDp: 6 }) + ' ' + esc(q.to.symbol) : '—'],
 ['Price impact', q.valid ? (q.impact < 0.005 ? '&lt;0.01%' : q.impact.toFixed(2) + '%') : '—'],
 ['Slippage tolerance', SP.fmtPctPlain(q.slippage)],
 ['Minimum received', q.valid ? SP.fmtAmount(q.minReceived, { maxDp: 6 }) + ' ' + esc(q.to.symbol) : '—'],
 ['Network fee <span class="hint-tag"></span>', q.valid ? '~' + SP.fmtFee(q.feeUSD) : '—'],
 ['Route', q.valid ? '<span class="route-name">' + esc(swapRouteName(q.from, q.to)) + '</span><span class="hint-tag"></span>' : '—']
 ]) +
 '<div class="form-banner accent">' + icon('info', 15) + '<span>Review the quote before confirming. Confirming updates both token balances instantly and adds the swap to Activity at the current prices.</span></div>' +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="close-modal">' + icon('arrow-left', 15) + 'Back</button>' +
 '<button class="btn btn-primary" type="button" data-action="confirm-swap" data-testid="confirm-swap"' + (disabled ? ' disabled' : '') + '>' + icon('check', 15) + 'Confirm swap</button>' +
 '</div>' +
 '<div class="footnote"> swap. No router, blockchain, or real funds are involved.</div>';
 return sheet({ type: 'review-swap' }, 'Review swap', body);
 }

 function swapSuccessModal(m) {
 var tx = null;
 for (var i = 0; i < SP.state.transactions.length; i++) if (SP.state.transactions[i].id === m.txId) tx = SP.state.transactions[i];
 if (!tx || tx.type !== 'swap') return notFound('Swap complete', 'The swap record is no longer in your history.');
 var inLeg = tx.swapIn, outLeg = tx.swapOut;
 var rate = inLeg.amount > 0 ? outLeg.amount / inLeg.amount : 0;
 var body = '<div class="success-view">' +
 '<div class="success-check" aria-hidden="true"><svg viewBox="0 0 52 52" width="58" height="58"><circle class="sc-circle" cx="26" cy="26" r="24" fill="none"/><path class="sc-mark" fill="none" d="M15 27.2l7.2 7.2L37.5 19"/></svg></div>' +
 '<div class="success-title">Swap complete</div>' +
 '<div class="success-sub">You swapped <b class="num">' + SP.fmtAmount(inLeg.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'in')) + '</b> for <b class="num">' + SP.fmtAmount(outLeg.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'out')) + '</b></div>' +
 '</div>' +
 summaryRows([
 ['You paid', SP.fmtAmount(inLeg.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'in')) + ' <span class="muted">(' + SP.fmtFiat(inLeg.usd) + ')</span>'],
 ['You received', SP.fmtAmount(outLeg.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'out')) + ' <span class="muted">(' + SP.fmtFiat(outLeg.usd) + ')</span>'],
 ['Rate', '1 ' + esc(SP.txSymbol(tx, 'in')) + ' = ' + SP.fmtAmount(rate, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'out'))],
 ['Network fee <span class="hint-tag"></span>', SP.fmtFee(tx.feeUSD)],
 ['Transaction ID', '<span class="mono">' + esc(SP.shortAddr(tx.hash, 10)) + '</span>']
 ]) +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="swap-success-activity" data-id="' + esc(tx.id) + '">View in Activity</button>' +
 '<button class="btn btn-primary" type="button" data-action="close-modal">Done</button>' +
 '</div>' +
 '<div class="footnote">Balances updated instantly. Marked as a transaction in Activity.</div>';
 return sheet({ type: 'swap-success', txId: m.txId }, 'Swap complete', body);
 }

 /* ---------- tx detail ---------- */

 function renderTxDetail(m) {
 var tx = null;
 for (var i = 0; i < SP.state.transactions.length; i++) if (SP.state.transactions[i].id === m.id) tx = SP.state.transactions[i];
 if (!tx) return notFound('Transaction', 'This transaction no longer exists in your history.');
 var flow = SP.txFlow(tx);
 var st = tx.status;
 var statusBadge = '<span class="badge ' + (st === 'confirmed' ? 'green' : (st === 'pending' ? 'amber' : 'red')) + '">' + (st === 'confirmed' ? 'Confirmed' : (st === 'pending' ? 'Pending' : 'Failed')) + '</span>';

 var fiatLine = '', amtLine = '';
 if (tx.type === 'swap') {
 fiatLine = '<span class="tx-detail-fiat num">≈ ' + SP.fmtFiat(tx.swapIn.usd) + '</span>';
 amtLine = SP.fmtAmount(tx.swapIn.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'in')) + ' → ' + SP.fmtAmount(tx.swapOut.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'out'));
 } else {
 var sign = flow.dir === 'in' ? '+' : '-';
 var cls = flow.dir === 'in' ? 'pos' : 'neg';
 fiatLine = '<span class="tx-detail-fiat num ' + cls + (st === 'failed' ? ' strike' : '') + '">' + sign + SP.fmtFiat(tx.usdValue) + '</span>';
 amtLine = (sign === '+' ? '+' : '-') + SP.fmtAmount(tx.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx));
 }

 var rows = '';
 rows += summaryRow('Status', statusBadge);
 rows += summaryRow('Date', esc(SP.fmtDateTime(tx.timestamp)));
 rows += summaryRow('From', '<span class="mono">' + esc(SP.shortAddr(tx.from, 8)) + '</span><button class="icon-btn xs copy-inline" type="button" data-action="copy" data-copy="' + esc(tx.from) + '" data-copy-msg="From address copied" aria-label="Copy from address">' + icon('copy', 12) + '</button>');
 rows += summaryRow('To', '<span class="mono">' + esc(SP.shortAddr(tx.to, 8)) + '</span><button class="icon-btn xs copy-inline" type="button" data-action="copy" data-copy="' + esc(tx.to) + '" data-copy-msg="To address copied" aria-label="Copy to address">' + icon('copy', 12) + '</button>');
 rows += summaryRow('Network', esc((SP.NETWORKS[SP.state.network] || SP.NETWORKS['mainnet-beta']).label) + ' · ');
 if (tx.type === 'swap') {
 rows += summaryRow('You paid', SP.fmtAmount(tx.swapIn.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'in')) + ' <span class="muted">(' + SP.fmtFiat(tx.swapIn.usd) + ')</span>');
 rows += summaryRow('You received', SP.fmtAmount(tx.swapOut.amount, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'out')) + ' <span class="muted">(' + SP.fmtFiat(tx.swapOut.usd) + ')</span>');
 var rate = tx.swapIn.amount > 0 ? tx.swapOut.amount / tx.swapIn.amount : 0;
 rows += summaryRow('Rate', '1 ' + esc(SP.txSymbol(tx, 'in')) + ' = ' + SP.fmtAmount(rate, { maxDp: 6 }) + ' ' + esc(SP.txSymbol(tx, 'out')));
 rows += summaryRow('Price impact', '&lt;0.01%');
 } else if (tx.type === 'buy') {
 rows += summaryRow(' cash spent', SP.fmtFiatUSD(tx.cashUSD != null ? tx.cashUSD : tx.usdValue));
 rows += summaryRow('Price at time', SP.fmtPrice(tx.price));
 } else if (tx.type === 'sell') {
 rows += summaryRow(' cash received', SP.fmtFiatUSD(tx.cashUSD != null ? tx.cashUSD : tx.usdValue));
 rows += summaryRow('Price at time', SP.fmtPrice(tx.price));
 } else {
 rows += summaryRow('Price at time', SP.fmtPrice(tx.price));
 }
 if (tx.feeUSD > 0) rows += summaryRow('Network fee <span class="hint-tag"></span>', SP.fmtFee(tx.feeUSD));
 if (tx.memo) rows += summaryRow('Memo', esc(tx.memo));
 rows += summaryRow('Transaction ID', '<span class="mono">' + esc(SP.shortAddr(tx.hash, 10)) + '</span><button class="icon-btn xs copy-inline" type="button" data-action="copy" data-copy="' + esc(tx.hash) + '" data-copy-msg=" transaction ID copied" aria-label="Copy transaction ID">' + icon('copy', 12) + '</button>');

 var body = '<div class="tx-detail-hero">' +
 '<span class="tx-ic big ' + tx.type + '">' + icon(SP.txIcon(tx), 26) + '</span>' +
 '<div class="tx-detail-title">' + esc(SP.txTitle(tx)) + '</div>' +
 fiatLine +
 '<div class="tx-detail-amt num">' + amtLine + '</div>' +
 statusBadge +
 '</div>' +
 '<div class="summary-card detail-rows">' + rows + '</div>' +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="tx-explorer">' + icon('external', 15) + ' explorer</button>' +
 '<button class="btn btn-primary" type="button" data-action="copy" data-copy="' + esc(tx.hash) + '" data-copy-msg=" transaction ID copied">' + icon('copy', 15) + 'Copy TX ID</button>' +
 '</div>' +
 '<div class="footnote"> transaction · fictional hash and addresses · no real chain activity</div>';
 return sheet({ type: 'tx-detail', id: tx.id }, 'Transaction details', body);
 }

 /* ---------- add token ---------- */

 function addTokenBody(d) {
 var preview = { id: 'preview', glyph: 'custom', symbol: d.symbol || '?', colorA: d.colorA, colorB: d.colorB };
 var body = '<form class="form-stack" data-form="newtoken-save" novalidate>' +
 '<div class="newtoken-preview"><span class="newtoken-logo">' + SP.tokenLogo(preview, 46) + '</span>' +
 '<div><b>' + esc(d.name || 'New token') + '</b><span>' + esc((d.symbol || 'TICKER').toUpperCase()) + ' · custom asset</span></div></div>' +
 '<div class="form-grid">' +
 '<label class="field"><span class="field-label">Name</span><input class="input" type="text" autocomplete="off" maxlength="40" data-fk="nt-name" data-model="ui.newToken.name" data-bind="text" data-rerender="true" placeholder="e.g. Specter Points" value="' + esc(d.name) + '"' + (d.source === 'home' ? ' data-autofocus' : '') + '></label>' +
 '<label class="field"><span class="field-label">Ticker</span><input class="input" type="text" autocomplete="off" spellcheck="false" maxlength="10" data-fk="nt-symbol" data-model="ui.newToken.symbol" data-bind="ticker" data-rerender="true" placeholder="e.g. SPCT" value="' + esc(d.symbol) + '"></label>' +
 '<label class="field"><span class="field-label">Price <span class="muted">USD</span></span><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="nt-price" data-model="ui.newToken.price" data-bind="decimal" placeholder="0.00" value="' + esc(d.price) + '"></label>' +
 '<label class="field"><span class="field-label">Starting balance</span><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="nt-balance" data-model="ui.newToken.balance" data-bind="decimal" placeholder="0" value="' + esc(d.balance) + '"></label>' +
 '<label class="field span-2"><span class="field-label">24h change <span class="muted">%</span></span><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="nt-change" data-model="ui.newToken.change24h" data-bind="decimal" data-allow-neg="true" placeholder="e.g. 4.2 or -1.5" value="' + esc(d.change24h) + '"></label>' +
 '</div>' +
 '<div class="field"><span class="field-label">Icon colours</span><div class="swatch-row">' +
 SP.COLOR_PRESETS.map(function (pair, i) {
 var on = pair[0].toLowerCase() === String(d.colorA).toLowerCase() && pair[1].toLowerCase() === String(d.colorB).toLowerCase();
 return '<button class="swatch' + (on ? ' active' : '') + '" type="button" data-action="newtoken-color" data-i="' + i + '" aria-label="Colour preset ' + (i + 1) + '" style="background:linear-gradient(135deg,' + pair[0] + ',' + pair[1] + ')">' + (on ? icon('check', 14) : '') + '</button>';
 }).join('') + '</div></div>' +
 errorBanner(d.error) +
 '<button class="btn btn-primary btn-lg btn-block" type="submit">' + icon('plus', 16) + 'Add token to portfolio</button>' +
 '<div class="field-hint">Only name, ticker, price and balance are required. Longer-term chart ranges are generated automatically; edit them afterwards in Simulation Studio.</div>' +
 '</form>';
 return body;
 }

 function addTokenModal(m) {
 return sheet({ type: 'add-token' }, 'Add custom token', addTokenBody(SP.ui.newToken), { tall: false });
 }

 /* ---------- chart history editor ---------- */

 function historyModal(m) {
 var h = SP.ui.sim.historyDraft;
 if (!h) return notFound('Chart history', 'Choose a token first.');
 var fields = [
 ['h1', '1H', 'Last hour'], ['d1', '1D', 'Last 24 hours'], ['w1', '1W', 'Last week'],
 ['m1', '1M', 'Last month'], ['y1', '1Y', 'Last year'], ['all', 'ALL', 'All time']
 ];
 var body = '<form class="form-stack" data-form="history-save" novalidate>' +
 '<div class="form-banner accent">' + icon('info', 15) + '<span>Set the total performance for each chart range for <b>' + esc(h.name) + '</b>. Each series is reshaped deterministically and always ends at the current price of ' + SP.fmtPrice((SP.token(h.tokenId) || {}).price || 0) + '.</span></div>' +
 '<div class="form-grid">' + fields.map(function (f) {
 return '<label class="field"><span class="field-label">' + f[1] + ' <span class="muted">' + f[2] + '</span></span>' +
 '<div class="input-group"><input class="input num" type="text" inputmode="decimal" autocomplete="off" data-fk="hist-' + f[0] + '" data-model="ui.sim.historyDraft.' + f[0] + '" data-bind="decimal" data-allow-neg="true" data-rerender="true" value="' + esc(h[f[0]]) + '"><span class="input-suffix">%</span></div></label>';
 }).join('') + '</div>' +
 errorBanner(h.error) +
 '<div class="btn-row">' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="history-shuffle">' + icon('sparkles', 15) + 'Randomize history</button>' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="history-noise">' + icon('refresh', 15) + 'New chart shape</button>' +
 '</div>' +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>' +
 '<button class="btn btn-primary" type="submit">' + icon('check', 15) + 'Save history</button>' +
 '</div>' +
 '<div class="field-hint">“Randomize history” picks new performance numbers; “New chart shape” keeps the numbers and changes the path noise. Use negative numbers for a decline.</div>' +
 '</form>';
 return sheet({ type: 'sim-history' }, 'Edit chart history', body);
 }

 function addTokenInline() {
 return '<div class="card sim-card add-token-inline" id="add-token-inline">' +
 '<div class="sim-section-head" style="margin-bottom:8px"><h3>Add custom token</h3><span class="sim-section-note">Instant</span></div>' +
 addTokenBody(SP.ui.newToken) +
 '</div>';
 }
 O.addTokenInline = addTokenInline;

 /* ---------- sim tx edit ---------- */

 function txEditModal(m) {
 var e = SP.ui.sim.txEdit;
 if (!e) return notFound('Edit record', 'Transaction no longer available.');
 var body = '<form class="form-stack" data-form="tx-edit-save" novalidate>' +
 '<div class="form-banner warn">' + icon('alert-triangle', 15) + '<span>Editing changes the record only — <b>balances are not re-applied</b>. To change holdings, edit the token balance or create a new transaction.</span></div>' +
 '<label class="field"><span class="field-label">Status</span><select class="select" data-fk="txe-status" data-model="ui.sim.txEdit.status" data-bind="select">' +
 ['confirmed', 'pending', 'failed'].map(function (s) { return '<option value="' + s + '"' + (e.status === s ? ' selected' : '') + '>' + s.charAt(0).toUpperCase() + s.slice(1) + '</option>'; }).join('') +
 '</select></label>' +
 '<label class="field"><span class="field-label">Date &amp; time</span><input class="input" type="datetime-local" data-fk="txe-when" data-model="ui.sim.txEdit.timestamp" data-bind="text" value="' + esc(e.timestamp) + '"></label>' +
 '<label class="field"><span class="field-label">Memo</span><input class="input" type="text" autocomplete="off" maxlength="140" data-fk="txe-memo" data-model="ui.sim.txEdit.memo" data-bind="text" value="' + esc(e.memo) + '"></label>' +
 errorBanner(e.error) +
 '<div class="btn-row sheet-actions">' +
 '<button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>' +
 '<button class="btn btn-primary" type="submit">' + icon('check', 15) + 'Save record</button>' +
 '</div></form>';
 return sheet({ type: 'sim-tx-edit', id: e.id }, 'Edit transaction record', body);
 }

 /* ============================================================
 Dispatcher
 ============================================================ */

 O.modalSig = function (m) {
 if (!m) return null;
 switch (m.type) {
 case 'send': return 'send:' + SP.ui.forms.send.step + ':' + (SP.ui.forms.send.processing ? 'p' : 'f');
 case 'buy': return 'buy:' + SP.ui.forms.buy.step + ':' + (SP.ui.forms.buy.processing ? 'p' : 'f');
 case 'sell': return 'sell:' + SP.ui.forms.sell.step + ':' + (SP.ui.forms.sell.processing ? 'p' : 'f');
 case 'token-picker': return 'token-picker:' + m.context;
 case 'tx-detail': return 'tx-detail:' + m.id;
 case 'confirm': return 'confirm:' + (m.sigKey || m.title || '');
 case 'picker': return 'picker:' + m.key;
 case 'sim-tx-edit': return 'sim-tx-edit:' + (m.id || '');
 default: return m.type;
 }
 };

 O.renderOverlay = function () {
 var m = SP.ui.modal;
 if (!m) return '';
 try {
 switch (m.type) {
 case 'confirm': return confirmModal(m);
 case 'account': return accountModal();
 case 'name-edit': return nameModal();
 case 'picker': return pickerModal(m);
 case 'token-picker': return tokenPickerModal(m);
 case 'receive': return receiveModal();
 case 'send': return renderSend();
 case 'buy': return renderBuy();
 case 'sell': return renderSell();
 case 'review-swap': return reviewSwapModal();
 case 'swap-success': return swapSuccessModal(m);
 case 'tx-detail': return renderTxDetail(m);
 case 'add-token': return addTokenModal(m);
 case 'sim-history': return historyModal(m);
 case 'sim-tx-edit': return txEditModal(m);
 default: return '';
 }
 } catch (err) {
 return sheet(m, 'Something went wrong',
 '<div class="processing-view"><div class="processing-ring">' + icon('alert-triangle', 26) + '</div>' +
 '<div class="processing-title">This dialog hit an unexpected error.</div>' +
 '<div class="processing-copy">' + esc(err && err.message ? err.message : String(err)) + '</div>' +
 '<button class="btn btn-secondary btn-sm" type="button" data-action="close-modal">Close dialog</button></div>');
 }
 };

})();
