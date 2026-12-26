/* ============================================================
 Specter Wallet Simulator — local auth gate
 A local-only profile and session layer. Nothing here is real
 security: credentials never leave this browser, and no
 server, chain or wallet is contacted.
 ============================================================ */
(function () {
 'use strict';

 var PROFILE_KEY = 'specter.auth.v1';
 var SESSION_KEY = 'specter.auth.session.v1';
 var SESSION_V = 1;

 var ITERATIONS = 20000;
 var KEY_BYTES = 32;
 var SALT_BYTES = 16;
 var REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;

 // Local verification challenge (signup + password reset). Memory only.
 var CODE_LENGTH = 4;
 var CODE_TTL_MS = 10 * 60 * 1000;
 var RESEND_COOLDOWN_MS = 30 * 1000;
 var MAX_CODE_ATTEMPTS = 5;
 var RESET_TOKEN_TTL_MS = 15 * 60 * 1000;

 var DEFAULT_EMAIL = 'demo@specter.local';
 var DEFAULT_PASSWORD = 'specter123';

 var LOCK_MS = {
 '5m': 5 * 60 * 1000,
 '15m': 15 * 60 * 1000,
 '1h': 60 * 60 * 1000
 };

 /* ---------- storage (with in-memory fallback) ---------- */

 var mem = {};
 var cachedProfile = null;

 function lsGet(key) {
 try {
 var v = window.localStorage.getItem(key);
 if (v != null) return v;
 } catch (e) { /* fall through to memory */ }
 return Object.prototype.hasOwnProperty.call(mem, 'l:' + key) ? mem['l:' + key] : null;
 }
 function lsSet(key, val) {
 mem['l:' + key] = val;
 try { window.localStorage.setItem(key, val); return true; } catch (e) { return false; }
 }
 function lsRemove(key) {
 delete mem['l:' + key];
 try { window.localStorage.removeItem(key); } catch (e) { /* noop */ }
 }
 function ssGet(key) {
 try {
 var v = window.sessionStorage.getItem(key);
 if (v != null) return v;
 } catch (e) { /* fall through to memory */ }
 return Object.prototype.hasOwnProperty.call(mem, 's:' + key) ? mem['s:' + key] : null;
 }
 function ssSet(key, val) {
 mem['s:' + key] = val;
 try { window.sessionStorage.setItem(key, val); return true; } catch (e) { return false; }
 }
 function ssRemove(key) {
 delete mem['s:' + key];
 try { window.sessionStorage.removeItem(key); } catch (e) { /* noop */ }
 }

 /* ---------- bytes / encoding ---------- */

 function bytesToB64(bytes) {
 var s = '';
 for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
 try { return window.btoa(s); } catch (e) { return ''; }
 }

 function b64ToBytes(b64) {
 try {
 var s = window.atob(String(b64 || ''));
 var out = new Uint8Array(s.length);
 for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
 return out;
 } catch (e) { return new Uint8Array(0); }
 }

 function utf8(str) {
 str = String(str == null ? '' : str);
 if (window.TextEncoder) {
 try { return new TextEncoder().encode(str); } catch (e) { /* fallback below */ }
 }
 var enc = encodeURIComponent(str);
 var bytes = [];
 for (var i = 0; i < enc.length; i++) {
 if (enc.charAt(i) === '%') {
 bytes.push(parseInt(enc.substr(i + 1, 2), 16));
 i += 2;
 } else {
 bytes.push(enc.charCodeAt(i));
 }
 }
 return new Uint8Array(bytes);
 }

 function randomBytes(n) {
 var out = new Uint8Array(n);
 var c = window.crypto || window.msCrypto;
 if (c && typeof c.getRandomValues === 'function') {
 try { c.getRandomValues(out); return out; } catch (e) { /* fallback below */ }
 }
 for (var i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
 return out;
 }

 /* ---------- pure-JS SHA-256 + PBKDF2-HMAC-SHA256 ---------- */

 var K = new Uint32Array([
 0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
 ]);

 function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

 function sha256(msg) {
 var l = msg.length;
 var total = ((l + 1 + 8 + 63) >> 6) << 6;
 var m = new Uint8Array(total);
 m.set(msg);
 m[l] = 0x80;
 // 64-bit big-endian bit length; JS-safe for messages under 2^53 bits.
 var bitHi = Math.floor(l / 0x20000000);
 var bitLo = (l << 3) >>> 0;
 m[total - 8] = (bitHi >>> 24) & 0xff;
 m[total - 7] = (bitHi >>> 16) & 0xff;
 m[total - 6] = (bitHi >>> 8) & 0xff;
 m[total - 5] = bitHi & 0xff;
 m[total - 4] = (bitLo >>> 24) & 0xff;
 m[total - 3] = (bitLo >>> 16) & 0xff;
 m[total - 2] = (bitLo >>> 8) & 0xff;
 m[total - 1] = bitLo & 0xff;

 var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
 var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
 var w = new Uint32Array(64);
 var off, i;

 for (off = 0; off < total; off += 64) {
 for (i = 0; i < 16; i++) {
 var j = off + i * 4;
 w[i] = ((m[j] << 24) | (m[j + 1] << 16) | (m[j + 2] << 8) | m[j + 3]) >>> 0;
 }
 for (i = 16; i < 64; i++) {
 var s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
 var s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
 w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
 }
 var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
 for (i = 0; i < 64; i++) {
 var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
 var ch = ((e & f) ^ (~e & g)) >>> 0;
 var t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
 var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
 var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
 var t2 = (S0 + maj) >>> 0;
 h = g; g = f; f = e; e = (d + t1) >>> 0;
 d = c; c = b; b = a; a = (t1 + t2) >>> 0;
 }
 h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
 h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
 }

 var out = new Uint8Array(32);
 var hs = [h0, h1, h2, h3, h4, h5, h6, h7];
 for (i = 0; i < 8; i++) {
 out[i * 4] = (hs[i] >>> 24) & 0xff;
 out[i * 4 + 1] = (hs[i] >>> 16) & 0xff;
 out[i * 4 + 2] = (hs[i] >>> 8) & 0xff;
 out[i * 4 + 3] = hs[i] & 0xff;
 }
 return out;
 }

 function hmacSha256(key, msg) {
 if (key.length > 64) key = sha256(key);
 var ipad = new Uint8Array(64 + msg.length);
 var opad = new Uint8Array(64 + 32);
 for (var i = 0; i < 64; i++) {
 var kb = i < key.length ? key[i] : 0;
 ipad[i] = kb ^ 0x36;
 opad[i] = kb ^ 0x5c;
 }
 ipad.set(msg, 64);
 var inner = sha256(ipad);
 opad.set(inner, 64);
 return sha256(opad);
 }

 function pbkdf2Sha256(password, salt, iterations, dkLen) {
 var pw = utf8(password);
 var block = new Uint8Array(salt.length + 4);
 block.set(salt);
 var out = new Uint8Array(dkLen);
 var offset = 0;
 for (var bi = 1; offset < dkLen; bi++) {
 block[salt.length] = (bi >>> 24) & 0xff;
 block[salt.length + 1] = (bi >>> 16) & 0xff;
 block[salt.length + 2] = (bi >>> 8) & 0xff;
 block[salt.length + 3] = bi & 0xff;
 var u = hmacSha256(pw, block);
 var t = new Uint8Array(u);
 for (var n = 1; n < iterations; n++) {
 u = hmacSha256(pw, u);
 for (var k = 0; k < 32; k++) t[k] ^= u[k];
 }
 var take = Math.min(32, dkLen - offset);
 out.set(t.subarray(0, take), offset);
 offset += take;
 }
 return out;
 }

 /* ---------- key derivation ---------- */

 function deriveSubtle(password, salt, iterations) {
 var c = window.crypto;
 if (!c || !c.subtle || typeof c.subtle.importKey !== 'function' || typeof c.subtle.deriveBits !== 'function') {
 return Promise.reject(new Error('WebCrypto unavailable'));
 }
 return c.subtle.importKey('raw', utf8(password), { name: 'PBKDF2' }, false, ['deriveBits']).then(function (key) {
 return c.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iterations, hash: 'SHA-256' }, key, KEY_BYTES * 8);
 }).then(function (bits) {
 return new Uint8Array(bits);
 });
 }

 function derive(password, salt, iterations) {
 return deriveSubtle(password, salt, iterations).then(function (bytes) {
 return { bytes: bytes, via: 'webcrypto' };
 }, function () {
 return { bytes: pbkdf2Sha256(password, salt, iterations, KEY_BYTES), via: 'js' };
 });
 }

 function safeEqual(a, b) {
 a = String(a || ''); b = String(b || '');
 if (a.length !== b.length) return false;
 var diff = 0;
 for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
 return diff === 0;
 }

 /* ---------- validation ---------- */

 function validateEmail(raw) {
 var value = String(raw == null ? '' : raw).trim().toLowerCase();
 if (!value) return { ok: false, value: value, error: 'Enter your email address.' };
 if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
 return { ok: false, value: value, error: 'Enter a valid email address.' };
 }
 return { ok: true, value: value, error: '' };
 }

 function passwordProblem(pw) {
 pw = String(pw == null ? '' : pw);
 if (pw.length < 8) return 'Use at least 8 characters.';
 if (pw.length > 128) return 'Keep the password under 128 characters.';
 if (!/\S/.test(pw)) return 'Use at least 8 characters.';
 return '';
 }

 /* ---------- profile ---------- */

 function validProfile(p) {
 return !!(p && typeof p === 'object' &&
 typeof p.email === 'string' && p.email &&
 typeof p.salt === 'string' && p.salt &&
 typeof p.hash === 'string' && p.hash &&
 typeof p.iterations === 'number' && isFinite(p.iterations) &&
 p.iterations >= 1000 && p.iterations <= 2000000);
 }

 function readProfile() {
 var raw = lsGet(PROFILE_KEY);
 if (!raw) return null;
 try {
 var p = JSON.parse(raw);
 return validProfile(p) ? p : null;
 } catch (e) { return null; }
 }

 function writeProfile(p) {
 cachedProfile = p;
 lsSet(PROFILE_KEY, JSON.stringify(p));
 return p;
 }

 function getProfile() {
 if (cachedProfile) return cachedProfile;
 var p = readProfile();
 if (p) cachedProfile = p;
 return p;
 }

 function buildProfile(email, password, demo) {
 var salt = randomBytes(SALT_BYTES);
 return derive(password, salt, ITERATIONS).then(function (res) {
 var now = Date.now();
 return {
 v: 1,
 email: email,
 salt: bytesToB64(salt),
 hash: bytesToB64(res.bytes),
 iterations: ITERATIONS,
 algo: 'PBKDF2-SHA256',
 kdf: res.via,
 demo: !!demo,
 createdAt: now,
 updatedAt: now
 };
 });
 }

 function ensureProfile() {
 var existing = readProfile();
 if (existing) {
 cachedProfile = existing;
 return Promise.resolve(existing);
 }
 return buildProfile(DEFAULT_EMAIL, DEFAULT_PASSWORD, true).then(function (p) {
 return writeProfile(p);
 });
 }

 function verifyPassword(email, password) {
 var prof = getProfile() || readProfile();
 if (!prof) return Promise.resolve({ ok: false, code: 'no-profile' });
 var ev = validateEmail(email);
 if (!ev.ok || ev.value !== prof.email) return Promise.resolve({ ok: false, code: 'no-profile' });
 password = String(password == null ? '' : password);
 if (!password || password.length > 256) return Promise.resolve({ ok: false, code: 'bad-password' });
 var salt = b64ToBytes(prof.salt);
 if (!salt.length) return Promise.resolve({ ok: false, code: 'bad-profile' });
 return derive(password, salt, prof.iterations).then(function (res) {
 var hash = bytesToB64(res.bytes);
 var ok = safeEqual(hash, prof.hash);
 return ok ? { ok: true, code: 'ok' } : { ok: false, code: 'bad-password' };
 }, function () {
 return { ok: false, code: 'kdf-failed' };
 });
 }

 // Replaces the stored profile with a fresh salt + hash for the same email.
 function replaceProfile(prof, password) {
 var salt = randomBytes(SALT_BYTES);
 return derive(password, salt, ITERATIONS).then(function (res) {
 var next = {
 v: 1,
 email: prof.email,
 salt: bytesToB64(salt),
 hash: bytesToB64(res.bytes),
 iterations: ITERATIONS,
 algo: 'PBKDF2-SHA256',
 kdf: res.via,
 demo: false,
 createdAt: prof.createdAt || Date.now(),
 updatedAt: Date.now()
 };
 writeProfile(next);
 return next;
 });
 }

 /* ---------- verification challenge (memory only) ---------- */

 var challenge = null;
 var resetToken = null;

 function randomHex(n) {
 var b = randomBytes(n);
 var out = '';
 for (var i = 0; i < b.length; i++) out += (b[i] < 16 ? '0' : '') + b[i].toString(16);
 return out;
 }

 function makeCode() {
 var b = randomBytes(2);
 var value = ((b[0] << 8) | b[1]) % 10000;
 var s = String(value);
 while (s.length < CODE_LENGTH) s = '0' + s;
 return s;
 }

 // The code is kept hashed for verification and in memory only for the local inbox strip.
 function hashCode(id, code, email) {
 return bytesToB64(sha256(utf8(id + '|' + code + '|' + email)));
 }

 function issueChallenge(intent, email, pendingPassword) {
 var now = Date.now();
 var id = randomHex(16);
 var code = makeCode();
 challenge = {
 id: id,
 intent: intent,
 email: email,
 pendingPassword: pendingPassword || '',
 code: code,
 codeHash: hashCode(id, code, email),
 issuedAt: now,
 expiresAt: now + CODE_TTL_MS,
 attempts: 0,
 // Starts at 0: the first Resend Code is always available; cooldown applies afterwards.
 resendAt: 0
 };
 resetToken = null;
 return challenge;
 }

 function challengeInfo() {
 if (!challenge) return null;
 var now = Date.now();
 return {
 intent: challenge.intent,
 email: challenge.email,
 devCode: challenge.code,
 issuedAt: challenge.issuedAt,
 expiresAt: challenge.expiresAt,
 resendAt: challenge.resendAt,
 resendInMs: Math.max(0, challenge.resendAt - now),
 attemptsLeft: Math.max(0, MAX_CODE_ATTEMPTS - challenge.attempts),
 expired: now > challenge.expiresAt,
 locked: challenge.attempts >= MAX_CODE_ATTEMPTS
 };
 }

 function clearChallenge() {
 challenge = null;
 resetToken = null;
 }

 function beginSignup(opts) {
 opts = opts || {};
 var ev = validateEmail(opts.email);
 if (!ev.ok) return Promise.resolve({ ok: false, error: ev.error, fields: { email: true } });
 var password = String(opts.password == null ? '' : opts.password);
 var prob = passwordProblem(password);
 if (prob) return Promise.resolve({ ok: false, error: prob, fields: { password: true } });
 var prof = getProfile() || readProfile();
 if (prof && prof.email === ev.value) {
 return Promise.resolve({ ok: false, code: 'email-exists', error: 'That email already has a local profile. Sign in instead.', fields: { email: true } });
 }
 var ch = issueChallenge('signup', ev.value, password);
 return Promise.resolve({
 ok: true, intent: 'signup', email: ch.email,
 devCode: ch.code, expiresAt: ch.expiresAt, resendAt: ch.resendAt
 });
 }

 function beginReset(opts) {
 opts = opts || {};
 var ev = validateEmail(opts.email);
 if (!ev.ok) return Promise.resolve({ ok: false, error: ev.error, fields: { email: true } });
 var prof = getProfile() || readProfile();
 if (!prof || prof.email !== ev.value) {
 return Promise.resolve({ ok: false, code: 'no-profile', error: 'No local profile matches that email on this device.', fields: { email: true } });
 }
 var ch = issueChallenge('reset', ev.value, '');
 return Promise.resolve({
 ok: true, intent: 'reset', email: ch.email,
 devCode: ch.code, expiresAt: ch.expiresAt, resendAt: ch.resendAt
 });
 }

 // Rotates the code. Works on an expired-but-existing challenge; cooldown starts after a resend.
 function resendCode() {
 if (!challenge) {
 return Promise.resolve({ ok: false, code: 'no-challenge', error: 'No verification is in progress. Go back and try again.' });
 }
 var now = Date.now();
 if (challenge.resendAt && now < challenge.resendAt) {
 var wait = challenge.resendAt - now;
 return Promise.resolve({
 ok: false, code: 'cooldown', waitMs: wait,
 error: 'Wait ' + Math.ceil(wait / 1000) + 's before requesting another code.'
 });
 }
 var code = makeCode();
 challenge.code = code;
 challenge.codeHash = hashCode(challenge.id, code, challenge.email);
 challenge.issuedAt = now;
 challenge.expiresAt = now + CODE_TTL_MS;
 challenge.attempts = 0;
 challenge.resendAt = now + RESEND_COOLDOWN_MS;
 return Promise.resolve({
 ok: true, intent: challenge.intent, email: challenge.email,
 devCode: code, expiresAt: challenge.expiresAt,
 resendAt: challenge.resendAt, resendInMs: RESEND_COOLDOWN_MS
 });
 }

 // Verifies the code for either intent. Signup verifies + creates the local profile and session;
 // reset verifies and returns a single-use reset token for completeReset().
 function verifyCode(opts) {
 opts = opts || {};
 if (!challenge) {
 return Promise.resolve({ ok: false, code: 'no-challenge', error: 'No verification is in progress. Go back and try again.' });
 }
 var now = Date.now();
 if (now > challenge.expiresAt) {
 return Promise.resolve({ ok: false, code: 'expired', error: 'That code has expired. Tap Resend Code for a new one.' });
 }
 if (challenge.attempts >= MAX_CODE_ATTEMPTS) {
 return Promise.resolve({ ok: false, code: 'locked', error: 'Too many incorrect attempts. Tap Resend Code for a new one.' });
 }
 var code = String(opts.code == null ? '' : opts.code).replace(/\D/g, '');
 if (code.length !== CODE_LENGTH) {
 return Promise.resolve({ ok: false, code: 'incomplete', error: 'Enter the 4-digit code.', remaining: MAX_CODE_ATTEMPTS - challenge.attempts });
 }
 var good = safeEqual(hashCode(challenge.id, code, challenge.email), challenge.codeHash);
 if (!good) {
 challenge.attempts++;
 var left = MAX_CODE_ATTEMPTS - challenge.attempts;
 if (left <= 0) {
 return Promise.resolve({ ok: false, code: 'locked', remaining: 0, error: 'Too many incorrect attempts. Tap Resend Code for a new one.' });
 }
 return Promise.resolve({
 ok: false, code: 'invalid', remaining: left,
 error: 'Incorrect code. ' + left + (left === 1 ? ' attempt' : ' attempts') + ' left.'
 });
 }
 if (challenge.intent === 'signup') {
 var email = challenge.email;
 var password = challenge.pendingPassword;
 return buildProfile(email, password, false).then(function (profile) {
 writeProfile(profile);
 setSession(profile.email, true);
 clearChallenge();
 return { ok: true, intent: 'signup', email: profile.email };
 }, function () {
 return { ok: false, code: 'kdf-failed', error: 'Could not store the local profile in this browser.' };
 });
 }
 resetToken = { token: randomHex(24), email: challenge.email, expiresAt: now + RESET_TOKEN_TTL_MS };
 return Promise.resolve({
 ok: true, intent: 'reset', email: challenge.email,
 token: resetToken.token, expiresAt: resetToken.expiresAt
 });
 }

 function completeReset(opts) {
 opts = opts || {};
 var ev = validateEmail(opts.email);
 var password = String(opts.password == null ? '' : opts.password);
 if (!ev.ok) return Promise.resolve({ ok: false, error: ev.error, fields: { email: true } });
 var token = String(opts.token == null ? '' : opts.token);
 if (!resetToken || !token || !safeEqual(resetToken.token, token) ||
 resetToken.email !== ev.value || Date.now() > resetToken.expiresAt) {
 return Promise.resolve({ ok: false, code: 'token', error: 'Your reset session expired. Start again from Forgot Password.' });
 }
 var prof = getProfile() || readProfile();
 if (!prof || prof.email !== ev.value) {
 return Promise.resolve({ ok: false, code: 'no-profile', error: 'That email does not match the local profile on this device.' });
 }
 var prob = passwordProblem(password);
 if (prob) return Promise.resolve({ ok: false, error: prob, fields: { password: true } });
 return verifyPassword(ev.value, password).then(function (same) {
 if (same && same.ok) {
 return { ok: false, code: 'reuse', error: 'New password must be different from the previously used password.', fields: { password: true } };
 }
 return replaceProfile(prof, password).then(function (next) {
 clearChallenge();
 setSession(next.email, opts.remember !== false);
 return { ok: true, email: next.email, profile: next };
 }, function () {
 return { ok: false, error: 'Could not update the local password.' };
 });
 });
 }

 /* ---------- session ---------- */

 function readSessionFrom(storeGet) {
 var raw = storeGet(SESSION_KEY);
 if (!raw) return null;
 try {
 var s = JSON.parse(raw);
 if (!s || typeof s !== 'object' || typeof s.email !== 'string' || !s.email) return null;
 return s;
 } catch (e) { return null; }
 }

 function getSession() {
 var local = readSessionFrom(lsGet);
 if (local && local.remember) return local;
 var tab = readSessionFrom(ssGet);
 if (tab) return tab;
 return local || null;
 }

 function writeSession(session) {
 var raw = JSON.stringify(session);
 if (session.remember) {
 ssRemove(SESSION_KEY);
 lsSet(SESSION_KEY, raw);
 } else {
 lsRemove(SESSION_KEY);
 ssSet(SESSION_KEY, raw);
 }
 }

 function clearSession() {
 lsRemove(SESSION_KEY);
 ssRemove(SESSION_KEY);
 }

 function setSession(email, remember) {
 var now = Date.now();
 var keep = !!remember;
 var session = {
 v: SESSION_V,
 email: String(email || '').toLowerCase(),
 startedAt: now,
 lastActiveAt: now,
 remember: keep,
 expiresAt: keep ? now + REMEMBER_MS : 0
 };
 writeSession(session);
 return session;
 }

 function touchSession() {
 var s = getSession();
 if (!s) return null;
 var now = Date.now();
 s.lastActiveAt = now;
 if (s.remember) s.expiresAt = now + REMEMBER_MS;
 writeSession(s);
 return s;
 }

 function isSessionExpired(session) {
 var s = session || getSession();
 if (!s) return true;
 if (s.remember && s.expiresAt && Date.now() > Number(s.expiresAt)) return true;
 return false;
 }

 function isAuthed() {
 var s = getSession();
 if (!s) return false;
 if (isSessionExpired(s)) return false;
 return true;
 }

 function lockMs(timer) {
 if (!timer || timer === 'never') return 0;
 return LOCK_MS[timer] || 0;
 }

 function isIdleExpired(timer) {
 var ms = lockMs(timer);
 if (!ms) return false;
 var s = getSession();
 if (!s) return false;
 var last = Number(s.lastActiveAt) || 0;
 return Date.now() - last >= ms;
 }

 /* ---------- high-level flows ---------- */

 function createProfile(opts) {
 opts = opts || {};
 var Auth = this;
 var ev = validateEmail(opts.email);
 var password = String(opts.password == null ? '' : opts.password);
 var prof = getProfile() || readProfile();
 if (!ev.ok) return Promise.resolve({ ok: false, error: ev.error, fields: { email: true } });
 var prob = passwordProblem(password);
 if (prob) return Promise.resolve({ ok: false, error: prob, fields: { password: true } });
 var replaced = prof ? prof.email : '';
 return buildProfile(ev.value, password, false).then(function (profile) {
 writeProfile(profile);
 setSession(profile.email, opts.remember);
 return { ok: true, profile: profile, replaced: replaced };
 }, function () {
 return { ok: false, error: 'Could not store the local profile in this browser.' };
 });
 }

 function signIn(opts) {
 opts = opts || {};
 var A = window.SpecterAuth;
 var ev = validateEmail(opts.email);
 if (!ev.ok) return Promise.resolve({ ok: false, error: ev.error, fields: { email: true } });
 var password = String(opts.password == null ? '' : opts.password);
 if (!password) return Promise.resolve({ ok: false, error: 'Enter your password.', fields: { password: true } });
 var prof = getProfile() || readProfile();
 if (!prof || prof.email !== ev.value) {
 return Promise.resolve({ ok: false, code: 'no-profile', error: 'No local profile matches that email.', fields: { email: true } });
 }
 return A.verifyPassword(ev.value, password).then(function (res) {
 if (res.ok) {
 setSession(prof.email, opts.remember);
 return { ok: true, email: prof.email };
 }
 if (res.code === 'bad-password') {
 return { ok: false, code: 'bad-password', error: 'Incorrect password. Try again.', fields: { password: true } };
 }
 return { ok: false, code: res.code || 'kdf-failed', error: 'Local verification failed. Reload and try again.' };
 });
 }

 function resetPassword(opts) {
 opts = opts || {};
 var A = window.SpecterAuth;
 var ev = validateEmail(opts.email);
 var password = String(opts.password == null ? '' : opts.password);
 if (!ev.ok) return Promise.resolve({ ok: false, error: ev.error, fields: { email: true } });
 var prof = getProfile() || readProfile();
 if (!prof || prof.email !== ev.value) {
 return Promise.resolve({ ok: false, code: 'no-profile', error: 'That email does not match the local profile on this device.', fields: { email: true } });
 }
 var prob = passwordProblem(password);
 if (prob) return Promise.resolve({ ok: false, error: prob, fields: { password: true } });
 return replaceProfile(prof, password).then(function (next) {
 setSession(next.email, opts.remember);
 return { ok: true, profile: next };
 }, function () {
 return { ok: false, error: 'Could not update the local password.' };
 });
 }

 window.SpecterAuth = {
 PROFILE_KEY: PROFILE_KEY,
 SESSION_KEY: SESSION_KEY,
 ITERATIONS: ITERATIONS,
 REMEMBER_MS: REMEMBER_MS,
 LOCK_MS: LOCK_MS,
 CODE_LENGTH: CODE_LENGTH,
 CODE_TTL_MS: CODE_TTL_MS,
 RESEND_COOLDOWN_MS: RESEND_COOLDOWN_MS,
 MAX_CODE_ATTEMPTS: MAX_CODE_ATTEMPTS,
 RESET_TOKEN_TTL_MS: RESET_TOKEN_TTL_MS,
 DEFAULT_EMAIL: DEFAULT_EMAIL,
 DEFAULT_PASSWORD: DEFAULT_PASSWORD,
 ensureProfile: ensureProfile,
 getProfile: getProfile,
 createProfile: createProfile,
 signIn: signIn,
 resetPassword: resetPassword,
 beginSignup: beginSignup,
 beginReset: beginReset,
 resendCode: resendCode,
 verifyCode: verifyCode,
 completeReset: completeReset,
 getChallenge: challengeInfo,
 clearChallenge: clearChallenge,
 verifyPassword: verifyPassword,
 validateEmail: validateEmail,
 passwordProblem: passwordProblem,
 setSession: setSession,
 getSession: getSession,
 clearSession: clearSession,
 touchSession: touchSession,
 isAuthed: isAuthed,
 isSessionExpired: isSessionExpired,
 isIdleExpired: isIdleExpired,
 lockMs: lockMs,
 hasWebCrypto: function () {
 var c = window.crypto;
 return !!(c && c.subtle && typeof c.subtle.importKey === 'function' && typeof c.subtle.deriveBits === 'function');
 },
 // Exposed for smoke-testing the pure-JS fallback against WebCrypto.
 _deriveJs: function (password, saltB64, iterations) {
 return bytesToB64(pbkdf2Sha256(String(password), b64ToBytes(saltB64), iterations || ITERATIONS, KEY_BYTES));
 },
 _deriveSubtle: function (password, saltB64, iterations) {
 return deriveSubtle(String(password), b64ToBytes(saltB64), iterations || ITERATIONS).then(bytesToB64);
 }
 };
})();
