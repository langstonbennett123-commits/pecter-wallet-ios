/* ============================================================
 Specter Wallet Simulator — auth screens
 Login, Create Account, Forgot Password, Verify Email and
 Create New Password. Rendered by SpecterViews.renderScreen()
 whenever the local session is locked. Every string from
 state is escaped here. Pure monochrome, phone-first layout.
 ============================================================ */
(function () {
 'use strict';

 var SP = window.SP;
 var V = window.SpecterViews = window.SpecterViews || {};
 var icon = SP.icon;
 var esc = SP.esc;

 var COPY = {
 login: {
 title: ['Hey,', 'Welcome', 'Back'],
 sub: [],
 submit: 'Sign In',
 busy: 'Signing in'
 },
 signup: {
 title: ["Let's get", 'Started'],
 sub: [],
 submit: 'Sign up',
 busy: 'Creating account'
 },
 forgot: {
 title: ['Forget', 'Password?'],
 sub: ['Enter your email address'],
 submit: 'Send',
 busy: 'Sending code'
 },
 verify: {
 title: ['Verify', 'Your Email'],
 sub: ['Please enter the 4 digit code', 'Sent To your mail'],
 submit: 'Verify',
 busy: 'Verifying'
 },
 newpass: {
 title: ['Create', 'New password'],
 sub: ['Your new password must be different', 'from previously used password'],
 submit: 'Save',
 busy: 'Saving password'
 }
 };

 var NOTICE_ICON = { lock: 'lock', clock: 'clock', check: 'check', info: 'info' };

 // Render-history markers so entrance and step-switch motion only play when
 // the screen actually changes, never on a plain re-render.
 var lastEpoch = null;
 var lastStep = null;

 V.resetAuthMotion = function () {
 lastEpoch = null;
 lastStep = null;
 };

 /* ---------- building blocks ---------- */

 function authField(o) {
 var invalid = !!o.invalid;
 return '<div class="auth-field' + (invalid ? ' has-error' : '') + '" data-field="' + o.key + '">' +
 '<span class="auth-input-ic" aria-hidden="true">' + icon(o.icon || 'mail', 18) + '</span>' +
 '<input class="auth-input" id="auth-' + o.key + '" name="' + o.key + '" type="' + (o.type || 'text') + '"' +
 ' value="' + esc(o.value || '') + '"' +
 ' placeholder="' + esc(o.placeholder || '') + '"' +
 ' aria-label="' + esc(o.label || o.placeholder || o.key) + '"' +
 ' autocomplete="' + esc(o.autocomplete || 'off') + '"' +
 ' data-fk="auth-' + o.key + '" data-model="ui.auth.' + o.key + '" data-bind="text"' +
 ' spellcheck="false" autocapitalize="none" autocorrect="off"' +
 (o.inputmode ? ' inputmode="' + esc(o.inputmode) + '"' : '') +
 (o.maxlength ? ' maxlength="' + o.maxlength + '"' : '') +
 (o.enterkeyhint ? ' enterkeyhint="' + esc(o.enterkeyhint) + '"' : '') +
 (o.disabled ? ' disabled' : '') +
 (invalid ? ' aria-invalid="true" aria-describedby="auth-alert"' : '') + '>' +
 '</div>';
 }

 function codeBoxes(a, busy) {
 var code = a.code || ['', '', '', ''];
 var bad = !!(a.fieldErrors || {}).code;
 var html = '<div class="auth-code-row' + (bad ? ' has-error' : '') + '" role="group" aria-label="4 digit verification code">';
 for (var i = 0; i < 4; i++) {
 var val = code[i] || '';
 html += '<input class="auth-code-box' + (val ? ' has-value' : '') + '" type="text" inputmode="numeric" pattern="[0-9]*"' +
 ' maxlength="4" autocomplete="' + (i === 0 ? 'one-time-code' : 'off') + '"' +
 ' value="' + esc(val) + '" data-code-index="' + i + '" data-fk="auth-code-' + i + '"' +
 ' aria-label="Digit ' + (i + 1) + ' of 4"' +
 (busy ? ' disabled' : '') +
 (bad ? ' aria-invalid="true" aria-describedby="auth-alert"' : '') +
 ' enterkeyhint="' + (i === 3 ? 'done' : 'next') + '">';
 }
 return html + '</div>';
 }

 function alertBox(tone, iconName, html, role) {
 return '<div class="auth-alert is-' + tone + '" id="auth-alert" role="' + role + '">' +
 '<span class="auth-alert-ic" aria-hidden="true">' + icon(iconName, 15) + '</span>' +
 '<span class="auth-alert-text">' + html + '</span>' +
 '</div>';
 }

 function submitButton(copy, a) {
 var busy = !!a.submitting;
 var done = !!a.success;
 var cls = 'auth-btn' + (busy ? ' is-busy' : '') + (done ? ' is-success' : '');
 return '<button class="' + cls + '" type="submit" data-fk="auth-submit"' +
 (busy || done ? ' disabled' : '') + (busy ? ' aria-busy="true"' : '') + '>' +
 '<span class="auth-btn-layer auth-btn-idle">' + esc(copy.submit) + '</span>' +
 '<span class="auth-btn-layer auth-btn-busy" aria-hidden="true"><span class="auth-spinner"></span><span>' + esc(copy.busy) + '</span></span>' +
 '<span class="auth-btn-layer auth-btn-success" aria-hidden="true">' + icon('check', 17) + '<span>Success</span></span>' +
 '</button>';
 }

 function socialBlock(busy) {
 var dis = busy ? ' disabled' : '';
 return '<div class="auth-or" aria-hidden="true"><span>or</span></div>' +
 '<div class="auth-socials">' +
 '<button class="auth-social" type="button" data-action="auth-provider" data-provider="apple" data-fk="auth-apple"' + dis + '>' +
 SP.appleMark(18) + '<span>Continue with Apple</span></button>' +
 '<button class="auth-social" type="button" data-action="auth-provider" data-provider="google" data-fk="auth-google"' + dis + '>' +
 SP.googleMark(18) + '<span>Continue with Google</span></button>' +
 '</div>';
 }

 function switchRow(html, busy) {
 return '<p class="auth-switch">' + html + '</p>';
 }

 function demoRow(profile) {
 if (!profile || !profile.demo) return '';
 var pw = (window.SpecterAuth && window.SpecterAuth.DEFAULT_PASSWORD) || '';
 return '<div class="auth-demo">' +
 '<span class="auth-demo-text">Demo · <code>' + esc(profile.email) + '</code> · <code>' + esc(pw) + '</code></span>' +
 '<button class="auth-demo-fill" type="button" data-action="auth-fill-demo" data-fk="auth-demo">Autofill</button>' +
 '</div>';
 }

 function inboxStrip(a, busy) {
 var code = a.devCode ? String(a.devCode) : '';
 var spaced = code ? code.split('').join(' ') : '—';
 return '<div class="auth-inbox" role="note" aria-label="Local inbox">' +
 '<div class="auth-inbox-info">' +
 '<span class="auth-inbox-kicker">' + icon('mail', 13) + '<span>Local inbox · No email is sent</span></span>' +
 '<span class="auth-inbox-code" aria-label="Local verification code ' + esc(spaced) + '">' + esc(spaced) + '</span>' +
 '</div>' +
 '<button class="auth-inbox-fill" type="button" data-action="auth-autofill-code" data-fk="auth-inbox-fill"' + (busy || !code ? ' disabled' : '') + '>Autofill</button>' +
 '</div>';
 }

 /* ---------- view ---------- */

 V.renderAuth = function () {
 var ui = SP.ui;
 var A = window.SpecterAuth || null;
 if (!ui.auth) SP.freshAuthUi('login');
 var a = ui.auth;
 var step = COPY[a.step] ? a.step : 'login';
 var copy = COPY[step];
 var epoch = ui.authEpoch || 0;
 var entering = lastEpoch !== epoch;
 var stepping = !entering && lastStep !== null && lastStep !== step;
 lastEpoch = epoch;
 lastStep = step;

 var profile = null;
 try { profile = A && A.getProfile ? A.getProfile() : null; } catch (e) { profile = null; }
 var fe = a.fieldErrors || {};
 var busy = !!a.submitting || !!a.success;

 /* ---------- heading ---------- */

 var head = '<header class="auth-head">' +
 '<button class="auth-back" type="button" data-action="auth-back" data-fk="auth-back" aria-label="Back">' +
 icon('chevron-left', 22) + '<span>Back</span></button>' +
 '<h1 class="auth-title" id="auth-heading" tabindex="-1">' + copy.title.map(esc).join('<br>') + '</h1>' +
 (copy.sub.length ? '<p class="auth-sub">' + copy.sub.map(esc).join('<br>') + '</p>' : '') +
 '</header>';

 /* ---------- alerts ---------- */

 var alerts = '';
 if (a.error) {
 alerts += alertBox('error', 'alert-circle', esc(a.error), 'alert');
 } else if (a.notice) {
 alerts += alertBox('info', NOTICE_ICON[a.noticeKind] || 'info', esc(a.notice), 'status');
 }

 /* ---------- form body (varies per step) ---------- */

 var fields = '';
 var extras = '';
 var after = '';

 if (step === 'login') {
 fields =
 authField({ key: 'email', type: 'email', icon: 'mail', placeholder: 'Email Id', label: 'Email Id',
 autocomplete: 'username', inputmode: 'email', maxlength: 254, enterkeyhint: 'next',
 value: a.email, invalid: !!fe.email, disabled: busy }) +
 authField({ key: 'password', type: 'password', icon: 'lock', placeholder: 'Password', label: 'Password',
 autocomplete: 'current-password', maxlength: 128, enterkeyhint: 'go',
 value: a.password, invalid: !!fe.password, disabled: busy });
 extras = '<div class="auth-forgot-row">' +
 '<button class="auth-forgot" type="button" data-action="auth-nav" data-step="forgot" data-fk="auth-forgot"' + (busy ? ' disabled' : '') + '>Forget password?</button>' +
 '</div>';
 } else if (step === 'signup') {
 fields =
 authField({ key: 'email', type: 'email', icon: 'mail', placeholder: 'Email Id', label: 'Email Id',
 autocomplete: 'email', inputmode: 'email', maxlength: 254, enterkeyhint: 'next',
 value: a.email, invalid: !!fe.email, disabled: busy }) +
 authField({ key: 'password', type: 'password', icon: 'lock', placeholder: 'Password', label: 'Password',
 autocomplete: 'new-password', maxlength: 128, enterkeyhint: 'next',
 value: a.password, invalid: !!fe.password, disabled: busy }) +
 authField({ key: 'confirm', type: 'password', icon: 'lock', placeholder: 'Confirm Password', label: 'Confirm Password',
 autocomplete: 'new-password', maxlength: 128, enterkeyhint: 'go',
 value: a.confirm, invalid: !!fe.confirm, disabled: busy });
 } else if (step === 'forgot') {
 fields =
 authField({ key: 'email', type: 'email', icon: 'mail', placeholder: 'Email', label: 'Email',
 autocomplete: 'username', inputmode: 'email', maxlength: 254, enterkeyhint: 'go',
 value: a.email, invalid: !!fe.email, disabled: busy });
 } else if (step === 'verify') {
 var remaining = a.resendAt ? Math.max(0, Math.ceil((a.resendAt - Date.now()) / 1000)) : 0;
 var cooling = remaining > 0;
 fields = codeBoxes(a, busy);
 extras = '<div class="auth-resend-row">' +
 '<button class="auth-resend" type="button" id="auth-resend" data-action="auth-resend" data-fk="auth-resend"' +
 (busy || cooling ? ' disabled' : '') + '>' + (cooling ? 'Resend in ' + remaining + 's' : 'Resend Code') + '</button>' +
 '</div>';
 after = inboxStrip(a, busy);
 } else {
 fields =
 authField({ key: 'password', type: 'password', icon: 'lock', placeholder: 'New password', label: 'New password',
 autocomplete: 'new-password', maxlength: 128, enterkeyhint: 'next',
 value: a.password, invalid: !!fe.password, disabled: busy }) +
 authField({ key: 'confirm', type: 'password', icon: 'lock', placeholder: 'Confirm password', label: 'Confirm password',
 autocomplete: 'new-password', maxlength: 128, enterkeyhint: 'go',
 value: a.confirm, invalid: !!fe.confirm, disabled: busy });
 }

 var formHtml = '<form class="auth-form" data-form="auth-submit" novalidate autocomplete="on">' +
 fields + extras + submitButton(copy, a) +
 '</form>';

 if (step === 'verify') formHtml += after;

 if (step === 'login' || step === 'signup') {
 var socialBusy = busy;
 formHtml += socialBlock(socialBusy);
 if (step === 'login') {
 formHtml += switchRow("Don't have an account? " +
 '<button class="auth-switch-btn" type="button" data-action="auth-nav" data-step="signup" data-fk="auth-switch"' + (socialBusy ? ' disabled' : '') + '>Sign up</button>', socialBusy);
 } else {
 formHtml += switchRow('Already have an account? ' +
 '<button class="auth-switch-btn" type="button" data-action="auth-nav" data-step="login" data-fk="auth-switch"' + (socialBusy ? ' disabled' : '') + '>Login</button>', socialBusy);
 }
 }

 var demoHtml = step === 'login' ? demoRow(profile) : '';

 return '<div class="auth-shell' + (entering ? ' is-enter' : '') + (stepping ? ' is-step' : '') + (a.success ? ' is-success' : '') + '" data-step="' + step + '">' +
 '<main class="auth-main" id="auth-main" data-scroll-key="auth:main">' +
 '<div class="auth-page" data-step="' + step + '">' +
 head +
 '<div class="auth-alerts" id="auth-alerts" aria-live="polite">' + alerts + '</div>' +
 formHtml +
 '<div class="auth-tail">' +
 demoHtml +
 '<p class="auth-disclaimer">SIMULATION ONLY · No real keys, funds or transactions</p>' +
 '</div>' +
 '</div>' +
 '</main>' +
 '</div>';
 };

})();
