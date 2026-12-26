/* ============================================================
 Specter Wallet Simulator — live market data adapter
 Public, keyless CoinGecko simple/price endpoint. Read-only:
 prices are only ever applied to the local simulation state,
 never to any real wallet or transaction.
 ============================================================ */
(function () {
 'use strict';

 var ENDPOINT = 'https://api.coingecko.com/api/v3/simple/price';
 var POLL_MS = 30000;
 var TIMEOUT_MS = 9000;

 var hooks = {};
 var timer = null;
 var running = false;
 var inflight = false;
 var runId = 0;
 var failureNotified = false;

 function cgIds(state) {
 var seen = {};
 var ids = [];
 if (state && Array.isArray(state.tokens)) {
 state.tokens.forEach(function (t) {
 if (t && t.cgId && !seen[t.cgId]) { seen[t.cgId] = true; ids.push(t.cgId); }
 });
 }
 return ids;
 }

 function fetchPrices(ids) {
 var url = ENDPOINT + '?ids=' + encodeURIComponent(ids.join(',')) +
 '&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true';
 var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
 var to = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);
 return fetch(url, {
 method: 'GET',
 headers: { accept: 'application/json' },
 cache: 'no-store',
 signal: controller ? controller.signal : undefined
 }).then(function (res) {
 clearTimeout(to);
 if (!res.ok) {
 var e = new Error('Market request failed (' + res.status + ')');
 e.status = res.status;
 throw e;
 }
 return res.json();
 }).catch(function (err) {
 clearTimeout(to);
 throw err;
 });
 }

 function tick(manual) {
 if (!running) return Promise.resolve({ ok: false, error: 'stopped' });
 if (inflight) return Promise.resolve({ ok: false, skipped: true });
 var state = hooks.getState ? hooks.getState() : null;
 if (!state || state.marketMode !== 'live') {
 stop();
 return Promise.resolve({ ok: false, error: 'not-live' });
 }
 var ids = cgIds(state);
 if (!ids.length) {
 if (hooks.onStatus) hooks.onStatus('error', 'No live-mapped tokens to fetch', { notify: !!manual });
 return Promise.resolve({ ok: false, error: 'no-ids' });
 }
 var myRun = runId;
 inflight = true;
 if (hooks.onStatus) hooks.onStatus('loading', manual ? 'Refreshing live prices…' : '', { notify: false, manual: !!manual });

 return fetchPrices(ids).then(function (data) {
 inflight = false;
 if (myRun !== runId) return { ok: false, error: 'stale' };
 var updates = {};
 var count = 0;
 ids.forEach(function (id) {
 var row = data && data[id];
 if (row && isFinite(Number(row.usd)) && Number(row.usd) > 0) {
 updates[id] = {
 usd: Number(row.usd),
 change: isFinite(Number(row.usd_24h_change)) ? Number(row.usd_24h_change) : null,
 updatedAt: isFinite(Number(row.last_updated_at)) ? Number(row.last_updated_at) * 1000 : Date.now()
 };
 count++;
 }
 });
 if (!count) throw new Error('Empty market response');
 failureNotified = false;
 if (hooks.onPrices) hooks.onPrices(updates, { manual: !!manual, at: Date.now() });
 if (hooks.onStatus) hooks.onStatus('ok', '', { notify: false, manual: !!manual });
 return { ok: true, updates: updates };
 }).catch(function (err) {
 inflight = false;
 if (myRun !== runId) return { ok: false, error: 'stale' };
 var msg = err && err.name === 'AbortError' ? 'Live market request timed out' : 'Live market data unavailable';
 if (err && err.message && /Market request failed/.test(err.message)) msg = 'Live market rate-limited — retrying shortly';
 var notify = !!manual || !failureNotified;
 failureNotified = true;
 if (hooks.onStatus) hooks.onStatus('error', msg, { notify: notify, manual: !!manual });
 return { ok: false, error: msg };
 });
 }

 function schedule() {
 clearTimeout(timer);
 if (!running) return;
 timer = setTimeout(function () {
 if (!running) return;
 tick(false).then(function () { if (running) schedule(); });
 }, POLL_MS);
 }

 function start(h) {
 hooks = h || hooks || {};
 if (running) return;
 running = true;
 runId++;
 failureNotified = false;
 tick(false).then(function () { if (running) schedule(); });
 }

 function stop() {
 running = false;
 runId++;
 inflight = false;
 clearTimeout(timer);
 timer = null;
 }

 function refreshNow() {
 if (!running) return Promise.resolve({ ok: false, error: 'stopped' });
 return tick(true);
 }

 window.SpecterMarket = {
 ENDPOINT: ENDPOINT,
 POLL_MS: POLL_MS,
 start: start,
 stop: stop,
 refreshNow: refreshNow,
 isRunning: function () { return running; },
 cgIds: cgIds
 };
})();
