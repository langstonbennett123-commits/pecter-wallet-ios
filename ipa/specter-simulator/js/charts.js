/* ============================================================
 Specter Wallet Simulator — deterministic charts
 Pure functions: seeded Brownian-bridge series, Catmull-Rom
 smoothing, and SVG chart markup. No network, no randomness
 at render time.
 ============================================================ */
(function () {
 'use strict';

 var RANGES = [
 { key: '1H', label: '1H', span: 3600e3, points: 36, name: 'Past hour' },
 { key: '1D', label: '1D', span: 86400e3, points: 48, name: 'Today' },
 { key: '1W', label: '1W', span: 7 * 86400e3, points: 56, name: 'Past week' },
 { key: '1M', label: '1M', span: 30 * 86400e3, points: 64, name: 'Past month' },
 { key: '1Y', label: '1Y', span: 365 * 86400e3, points: 72, name: 'Past year' },
 { key: 'ALL', label: 'ALL', span: 5 * 365 * 86400e3, points: 84, name: 'All time' }
 ];
 var RANGE_BY_KEY = {};
 RANGES.forEach(function (r) { RANGE_BY_KEY[r.key] = r; });

 var VOL_BY_RANGE = { '1H': 0.007, '1D': 0.015, '1W': 0.025, '1M': 0.033, '1Y': 0.052, 'ALL': 0.078 };

 var CHART_W = 340;
 var CHART_H = 144;
 var PAD_X = 4;
 var PAD_TOP = 14;
 var PAD_BOTTOM = 8;

 function hashSeed(str) {
 var h = 2166136261 >>> 0;
 str = String(str);
 for (var i = 0; i < str.length; i++) {
 h ^= str.charCodeAt(i);
 h = Math.imul(h, 16777619);
 }
 return h >>> 0;
 }

 function mulberry32(seed) {
 var a = seed >>> 0;
 return function () {
 a |= 0; a = (a + 0x6D2B79F5) | 0;
 var t = Math.imul(a ^ (a >>> 15), 1 | a);
 t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
 return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
 };
 }

 function finite(n, fallback) {
 n = Number(n);
 return isFinite(n) ? n : (fallback || 0);
 }

 /**
 * Generate a deterministic price walk ending at `end` with total
 * change `changePct` over the window. First point === start,
 * last point === end. Amplitude scales with `volatility`.
 */
 function generateSeries(endValue, changePct, points, seed, volatility) {
 var n = Math.max(2, points | 0);
 var end = finite(endValue, 0);
 if (!(end > 0)) {
 var zeros = [];
 for (var z = 0; z < n; z++) zeros.push(0);
 return zeros;
 }
 var chg = finite(changePct, 0);
 if (chg < -95) chg = -95;
 if (chg > 1e7) chg = 1e7;
 var start = end / (1 + chg / 100);
 if (!(start > 0)) start = end;
 var vol = volatility == null ? 0.025 : finite(volatility, 0.025);
 var rng = mulberry32(hashSeed(seed));
 var raw = [];
 var walk = 0;
 var i;
 for (i = 0; i < n; i++) {
 // sum of uniforms -> roughly normal, bounded
 var g = (rng() + rng() + rng() + rng() - 2) * 0.85;
 walk += g;
 raw.push(walk);
 }
 var lastRaw = raw[n - 1] || 0;
 var bridged = [];
 var maxAbs = 1e-9;
 for (i = 0; i < n; i++) {
 var t = i / (n - 1);
 var v = raw[i] - lastRaw * t; // pinned to 0 at both ends
 bridged.push(v);
 if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
 }
 var out = [];
 for (i = 0; i < n; i++) {
 if (i === 0) { out.push(start); continue; }
 if (i === n - 1) { out.push(end); continue; }
 var tt = i / (n - 1);
 var base = start * Math.pow(end / start, tt);
 var taper = Math.sin(Math.PI * tt);
 var wig = (bridged[i] / maxAbs) * vol * (0.35 + 0.65 * taper);
 var val = base * (1 + wig);
 if (!(val > 0)) val = base * 0.1;
 out.push(val);
 }
 return out;
 }

 function isValidRange(rangeKey) { return !!RANGE_BY_KEY[rangeKey]; }

 function tokenSeries(token, rangeKey) {
 var rk = isValidRange(rangeKey) ? rangeKey : '1D';
 var def = RANGE_BY_KEY[rk];
 var ranges = (token && token.ranges) || {};
 var chg = finite(ranges[rk], 0);
 var seed = String((token && token.seed) || (token && token.id) || 'token') + '|' + rk;
 return generateSeries(finite(token && token.price, 0), chg, def.points, seed, VOL_BY_RANGE[rk]);
 }

 /**
 * Portfolio series = sum over tokens of balance_i * series_i(t).
 * Uses only tokens passed in (the caller filters valid ones).
 */
 function portfolioSeries(tokens, rangeKey) {
 var rk = isValidRange(rangeKey) ? rangeKey : '1D';
 var def = RANGE_BY_KEY[rk];
 var out = new Array(def.points);
 var i, j;
 for (i = 0; i < def.points; i++) out[i] = 0;
 if (!tokens || !tokens.length) return out;
 for (j = 0; j < tokens.length; j++) {
 var tok = tokens[j];
 var bal = finite(tok && tok.balance, 0);
 if (!(bal > 0)) continue;
 var s = tokenSeries(tok, rk);
 for (i = 0; i < def.points; i++) out[i] += s[i] * bal;
 }
 return out;
 }

 function pctChange(series) {
 if (!series || series.length < 2) return 0;
 var first = series[0];
 var last = series[series.length - 1];
 if (first === 0) return last === 0 ? 0 : 100;
 return ((last - first) / first) * 100;
 }

 function delta(series) {
 if (!series || series.length < 2) return 0;
 return series[series.length - 1] - series[0];
 }

 function timesForRange(rangeKey, count, now) {
 var def = RANGE_BY_KEY[rangeKey] || RANGE_BY_KEY['1D'];
 var n = count || def.points;
 var end = now == null ? Date.now() : now;
 var arr = [];
 for (var i = 0; i < n; i++) arr.push(end - def.span + (def.span * i) / (n - 1));
 return arr;
 }

 var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
 var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

 function pad2(n) { return (n < 10 ? '0' : '') + n; }

 function timeLabel(ts, rangeKey, longForm) {
 var d = new Date(ts);
 var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
 if (rangeKey === '1H' || rangeKey === '1D') return longForm ? DAYS[d.getDay()] + ' ' + hm : hm;
 if (rangeKey === '1W') return longForm ? DAYS[d.getDay()] + ' ' + hm : DAYS[d.getDay()] + ' ' + pad2(d.getHours()) + ':00';
 if (rangeKey === '1M') return longForm ? MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + hm : MONTHS[d.getMonth()] + ' ' + d.getDate();
 if (rangeKey === '1Y') return longForm ? MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : MONTHS[d.getMonth()] + ' ' + d.getFullYear();
 return longForm ? MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : MONTHS[d.getMonth()] + ' ' + d.getFullYear();
 }

 /* ---------- SVG path helpers ---------- */

 function round2(n) { return Math.round(n * 100) / 100; }

 function geometry(series) {
 var n = series.length;
 var min = Infinity, max = -Infinity, i;
 for (i = 0; i < n; i++) {
 if (series[i] < min) min = series[i];
 if (series[i] > max) max = series[i];
 }
 if (!isFinite(min) || !isFinite(max)) { min = 0; max = 1; }
 if (min === max) {
 var padFlat = Math.abs(min) * 0.04 || 1;
 min -= padFlat; max += padFlat;
 } else {
 var pad = (max - min) * 0.12;
 min -= pad; max += pad;
 }
 var top = PAD_TOP;
 var bottom = CHART_H - PAD_BOTTOM;
 var pts = [];
 for (i = 0; i < n; i++) {
 var x = PAD_X + (i * (CHART_W - PAD_X * 2)) / Math.max(1, n - 1);
 var y = top + ((max - series[i]) / (max - min)) * (bottom - top);
 pts.push({ x: x, y: y });
 }
 return { pts: pts, min: min, max: max, bottom: bottom };
 }

 function smoothD(pts) {
 if (!pts.length) return '';
 if (pts.length === 1) return 'M' + round2(pts[0].x) + ',' + round2(pts[0].y);
 var d = 'M' + round2(pts[0].x) + ',' + round2(pts[0].y);
 var t = 0.2;
 for (var i = 0; i < pts.length - 1; i++) {
 var p0 = pts[i - 1] || pts[i];
 var p1 = pts[i];
 var p2 = pts[i + 1];
 var p3 = pts[i + 2] || p2;
 var c1x = p1.x + (p2.x - p0.x) * t;
 var c1y = p1.y + (p2.y - p0.y) * t;
 var c2x = p2.x - (p3.x - p1.x) * t;
 var c2y = p2.y - (p3.y - p1.y) * t;
 d += ' C' + round2(c1x) + ',' + round2(c1y) + ' ' + round2(c2x) + ',' + round2(c2y) + ' ' + round2(p2.x) + ',' + round2(p2.y);
 }
 return d;
 }

 /**
 * Full chart markup. `animate` adds the draw-on animation so
 * unrelated re-renders don't restart it.
 */
 function chartHtml(opts) {
 var id = String(opts.id || 'chart').replace(/[^A-Za-z0-9_-]/g, '');
 var series = opts.series || [];
 var range = isValidRange(opts.range) ? opts.range : '1D';
 var animate = !!opts.animate;
 var masked = !!opts.masked;
 var geo = geometry(series);
 var line = smoothD(geo.pts);
 var bottom = geo.bottom;
 var first = geo.pts[0] || { x: PAD_X, y: bottom };
 var last = geo.pts[geo.pts.length - 1] || { x: CHART_W - PAD_X, y: bottom };
 var area = line + ' L' + round2(last.x) + ',' + round2(bottom) + ' L' + round2(first.x) + ',' + round2(bottom) + ' Z';
 var times = timesForRange(range, series.length, opts.now);
 var payload = JSON.stringify({ id: id, range: range, points: series, times: times }).replace(/'/g, '&#39;');
 var gradId = 'cg-' + id;
 var axisIdx = [0, Math.round((series.length - 1) / 3), Math.round(((series.length - 1) * 2) / 3), series.length - 1];
 var axis = '';
 for (var a = 0; a < axisIdx.length; a++) {
 var t = times[axisIdx[a]];
 axis += '<span>' + timeLabel(t, range, false) + '</span>';
 }
 return '<div class="chart-wrap' + (masked ? ' is-masked' : '') + '" data-chart-wrap>' +
 '<div class="chart-inner">' +
 '<svg class="chart-svg" viewBox="0 0 ' + CHART_W + ' ' + CHART_H + '" width="' + CHART_W + '" height="' + CHART_H + '" role="img" aria-label=" price chart" data-chart=\'' + payload + '\'>' +
 '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
 '<stop offset="0" class="chart-stop-top"/><stop offset="1" class="chart-stop-bot"/></linearGradient></defs>' +
 '<line class="chart-base" x1="' + PAD_X + '" x2="' + (CHART_W - PAD_X) + '" y1="' + round2(first.y) + '" y2="' + round2(first.y) + '"/>' +
 '<path class="chart-area' + (animate ? ' chart-anim' : '') + '" d="' + area + '" fill="url(#' + gradId + ')"/>' +
 '<path class="chart-line' + (animate ? ' chart-draw' : '') + '" d="' + line + '" pathLength="1" fill="none"/>' +
 '<g class="chart-cross" style="opacity:0">' +
 '<line x1="0" x2="0" y1="' + (PAD_TOP - 4) + '" y2="' + (CHART_H - 2) + '"/>' +
 '<circle class="chart-dot" cx="0" cy="0" r="4.5"/>' +
 '<circle class="chart-dot-glow" cx="0" cy="0" r="9"/>' +
 '</g>' +
 '</svg>' +
 '<div class="chart-tip" hidden></div>' +
 (masked ? '<div class="chart-mask"><span>' + (window.SpecterIcons ? window.SpecterIcons.icon('eye-off', 15) : '') + ' Chart hidden</span></div>' : '') +
 '</div>' +
 '<div class="chart-axis">' + axis + '</div>' +
 '</div>';
 }

 window.SpecterCharts = {
 RANGES: RANGES,
 RANGE_BY_KEY: RANGE_BY_KEY,
 VOL_BY_RANGE: VOL_BY_RANGE,
 CHART_W: CHART_W,
 CHART_H: CHART_H,
 PAD_X: PAD_X,
 PAD_TOP: PAD_TOP,
 PAD_BOTTOM: PAD_BOTTOM,
 hashSeed: hashSeed,
 mulberry32: mulberry32,
 generateSeries: generateSeries,
 tokenSeries: tokenSeries,
 portfolioSeries: portfolioSeries,
 pctChange: pctChange,
 delta: delta,
 timesForRange: timesForRange,
 timeLabel: timeLabel,
 geometry: geometry,
 smoothD: smoothD,
 chartHtml: chartHtml,
 isValidRange: isValidRange
 };
})();
