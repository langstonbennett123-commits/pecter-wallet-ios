# Specter — Wallet Simulator

Specter is an independent, local-only crypto wallet **simulator** with the layout and feel of a modern Solana wallet app. Every balance, price, chart, address, hash and transaction in it is fake and editable. It holds no keys, talks to no chain, signs nothing, and sends nothing anywhere except optional read-only price lookups to CoinGecko's public API.

It is **not affiliated with Phantom Technologies, Inc.** Branding, logo and interface implementation are original.

## Run it

No build step, no dependencies, no server code. Any of these works:

- **Double-click `index.html`** — the whole app runs from `file://`.
- Or serve the folder statically, e.g. `npx serve .` or `python -m http.server 8765`, then open `http://localhost:8765/`.

Data persists in `localStorage` under `specter.sim.state.v1`. Clearing site data or using **Reset** restores the default simulation.

## Local login and account screens

Specter opens on a local-only authentication flow with five monochrome screens: **Login**, **Create Account**, **Forgot Password**, **Verify Email** and **Create New Password**. It is part of the simulator, not real security: there is no server, no email is sent and no real wallet sits behind it. Credentials stay in this browser's storage only.

- **First run** seeds a demo profile: `demo@specter.local` / `specter123`. Login shows these in a compact demo row with an **Autofill** button. Signing up with a new email or resetting the password clears the demo flag, and the row disappears.
- **Login** checks the email against the single stored local profile, then verifies the password against its PBKDF2-HMAC-SHA256 hash (20,000 iterations, 32-byte key, 16-byte random salt; WebCrypto when available, pure-JS fallback otherwise).
- **Create Account** validates email, password and confirmation, then opens Verify Email. The pending password stays in page memory only.
- **Verify Email** takes a 4-digit code. Since no mail is sent, the code appears in a compact **Local inbox** strip under the form with an **Autofill** button. The challenge lives in page memory only (the code is stored as a SHA-256 hash of challenge id, code and email), expires after 10 minutes, allows 5 attempts, and **Resend Code** rotates the code and starts a 30-second cooldown. Leaving Verify clears the challenge; both Sign up and Forgot Password restart cleanly with the email preserved.
- **Forgot Password** requires the email to match the local profile, runs the same verification-code step for the reset intent, then issues a single-use in-memory reset token (15 minutes) and opens Create New Password.
- **Create New Password** requires at least 8 characters, a matching confirmation, and a password different from the currently stored one. Reusing the current password is rejected locally without touching the profile. Saving rotates the hash, clears the reset token and signs in.
- **Sessions**: signing in, signing up or completing a reset writes `specter.auth.session.v1` to `localStorage` with a sliding 30-day expiry, refreshed by activity. The session helper still accepts `remember: false` to keep a session in `sessionStorage` for API callers; the UI always uses the persistent form.
- **Auto-lock** (Settings → Security) locks after 5 minutes, 15 minutes or 1 hour without activity; **Lock wallet** and **Sign out** are in Settings → Access. Locking or signing out clears the session and returns to Login with an inline notice; portfolio data is kept.
- **Continue with Apple / Continue with Google** show an inline notice instead of pretending. A static local build has no Apple Service ID / Google OAuth client and no server-side token validation, so nothing is collected, sent or created. Email and password are the working path.

Storage keys: `specter.auth.v1` (profile: email, salt, hash, iterations, demo flag) and `specter.auth.session.v1` (session: email, timestamps, remember flag, expiry). The auth flow always renders pure monochrome and dark regardless of the saved app theme. Deleting site data resets the profile back to the demo account on the next load.

## What's in it

**Login / local access**
- Five-screen monochrome auth flow: Login, Create Account, Forgot Password, Verify Email, Create New Password — all wired to the local account system above.
- Inline validation with field-level errors and notices (lock, expired session, sign-out, Apple/Google info); typing dismisses stale feedback.
- Verification code boxes with auto-advance, arrow/backspace navigation, paste support, pop animation, error shake, a local inbox strip and a 30-second resend cooldown ticker.
- Loading spinner in the primary button, success check and fade/slide handoff to the wallet; respects reduced motion.
- Mobile-first: 390×844 reference layout, safe-area padding, keyboard-aware `--app-height`, no horizontal scroll down to 320 px, vertical scroll on short screens, pinned "SIMULATION ONLY" micro-caption.

**Wallet shell**
- Dark/light theme, permanent simulation disclosure in Settings and the Simulation Studio.
- Desktop shows a centered phone-sized device frame with side rails; below ~860 px it becomes a full-screen mobile app.
- Bottom tab bar: Home, Swap, Activity, Settings. Hash routing (`#/home`, `#/token/sol`, `#/swap`, `#/activity`, `#/settings`, `#/simulate`) so browser back/forward works.

**Home**
- Total portfolio value with eye toggle to hide balances, 24h change, and a live SVG area chart.
- Ranges: 1H, 1D, 1W, 1M, 1Y, ALL — each derived from per-token editable history plus a seeded walk so shapes stay stable between reloads.
- Pointer crosshair with value/date tooltip.
- Actions: Receive, Send, Buy, Swap.
- Token list with search, add-custom-token, per-token value, balance and 24h change. Hidden when balances are masked.

**Default portfolio**
- Starts with SOL, USDC, JUP, BONK, RAY, WIF and USDT, plus BTC, ETH, XRP, DOGE and BNB.
- Existing installs receive the five additional tokens on next load; balances and history are kept. Later removals in the Simulation Studio stick.

**Token detail**
- Price, 24h change, chart with the same range tabs and hover tooltip.
- Holdings: balance, value, average-style stats (market cap, 24h volume) derived from token fields.
- Buy / Sell / Swap shortcuts, transaction history filtered to that token.

**Swap**
- From/to token selectors backed by a token picker with search, Max button, flip direction.
- Spot-converted quote with rate, price impact, network fee, slippage tolerance (presets + custom 0.01–50%).
- Review sheet → confirm → success sheet with tx hash; adds a `swap` transaction and updates balances.

**Send / Receive / Buy / Sell**
- Receive: QR-style placeholder address, copy, amount + "faucet" deposit that credits the balance.
- Send: token picker, amount, Max, recipient with sample-address picker, memo, validation, optional review step (toggle in Settings).
- Buy: spend USD cash, quick chips ($100/$250/$500/Max), credits tokens, debits cash.
- Sell: amount/Max, credits USD cash.
- Every flow validates, shows a processing step and writes a transaction record.

**Activity**
- Filter chips (All, Receive, Send, Swap, Buy, Sell, Airdrop).
- Search by title, symbol, address, hash or memo.
- Date-grouped list, pending/failed states, transaction detail sheet with copyable hash and addresses.

**Settings**
- Access group: local profile email, Lock wallet, Sign out.
- Appearance (Dark / Light / System), Display currency (USD, EUR, GBP, JPY, AUD, CAD), Network label, Auto-lock (Never / 5m / 15m / 1h of inactivity).
- Privacy toggles (hide balances, hide on open), compact numbers, reduced motion.
- Confirm sends, phishing-style warning banner, notification toggles.
- Account sheet: avatar colour cycle, name edit, address copy.
- Entry to Simulation Studio, Export / Import backup, Reset everything.

**Simulation Studio**
- Market mode: **Manual** (prices only from edits) or **Live** (CoinGecko `simple/price`, polled every 30 s, mapped tokens only; status, last update and errors shown in the panel).
- Set total portfolio value, edit USD cash (cash is excluded from the portfolio total).
- Per-token editor: name, ticker, balance, price, 24h %, and an "Edit history" sheet for the 1H/1D/1W/1M/1Y/ALL changes with shuffle/noise controls.
- Add custom token from the token list or Studio; remove tokens with confirmation.
- Add transactions of any type (receive, send, swap, buy, sell, airdrop) with status and timestamp; optionally apply to balances or log history only.
- Edit status/timestamp/memo or delete individual transactions; clear all history.
- Export state as `specter-simulation-backup.json`, import it back (validated, size-capped, with confirm), and Reset to defaults.

## Architecture

Plain classic scripts, no modules or bundler, so `file://` works. Load order in `index.html`:

| File | Role |
|---|---|
| `js/icons.js` | Inline SVG icon set, token glyphs, avatar, fake QR generator |
| `js/charts.js` | Seeded series generation, SVG line/area chart markup, time labels |
| `js/store.js` | Default state, normalisation/validation, `localStorage`, transaction engine |
| `js/market.js` | CoinGecko live price polling adapter |
| `js/auth.js` | Local auth: profile, PBKDF2 hashing (WebCrypto + JS fallback), verification challenges, reset tokens, sessions, auto-lock helpers |
| `js/core.js` | Runtime: formatting, UI state, toasts, theme, market glue, auth gating/lock glue, render scheduler |
| `js/views.js` | Top-level screens: Home, Token, Swap, Activity |
| `js/views-auth.js` | Five auth screens: Login, Create Account, Forgot Password, Verify Email, Create New Password |
| `js/views-settings.js` | Settings and Simulation Studio screens |
| `js/overlays.js` | Bottom sheets and modal flows (send, buy, sell, receive, pickers, review, history editor…) |
| `js/actions.js` | Delegated events, `data-model` binding, action/form tables, routing, chart hover |
| `js/app.js` | Boot on DOM ready → `SP.init()` |

CSS lives in `css/base.css` (tokens, shell, controls, toasts), `css/views.css` (screens), `css/overlays.css` (sheets/modals), `css/auth.css` (auth screens and monochrome stage, scoped under `.auth-shell` / `.stage.is-auth`).

State shape: `{ version, defaultsVersion, createdAt, settings, account, network, marketMode, live, cashUSD, activeRange, tokens[], transactions[] }`. All fiat is stored in USD and converted with fixed display rates. Transactions only mutate balances when status is `confirmed` and `applyBalances !== false`.

## Notes

- Live mode uses the public, keyless `api.coingecko.com/api/v3/simple/price` endpoint. If it is blocked or rate-limited, the simulator shows the error status and keeps the last known prices; Manual mode needs no network at all.
- Charts are deterministic seeded walks around each token's ending value and range change — not real market history.
- The "explorer" link in transaction details is intentionally a toast: hashes do not exist on any chain.
