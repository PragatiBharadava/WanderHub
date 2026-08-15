# WanderHub — Engineering Handover

> **For the next developer / agent (Antigravity).** This document explains what
> this project is, everything changed in the last work session, the current
> `.env` situation, known gaps, and a concrete roadmap for the next phases.
> Pair this with [SETUP.md](SETUP.md) for install/run steps.

---

## 1. Snapshot

**WanderHub** is a MERN travel-booking platform (a simplified Airbnb / MakeMyTrip).
The build brief lived in [project.md](project.md) as a 10-phase plan. **Phases 1–4**
(project setup, auth scaffolding, destination/package/hotel CRUD) already existed.
This session delivered **Phases 5–10** plus a full **OTP email-verification** system
and an **Airbnb-style visual redesign**.

| Layer | Stack | Port |
|-------|-------|------|
| Frontend | React 18 + Vite + React Router 6 + Tailwind + Axios | 5173 |
| Backend | Node + Express 4 + Mongoose 8 (ESM `"type":"module"`) | 5000 |
| Database | MongoDB Atlas | — |
| Auth | JWT (localStorage + httpOnly cookie) | — |
| Email | Nodemailer (Gmail) — **currently console-fallback**, see §4 | — |
| Payments | **Mock Razorpay** gateway (no live keys, no money) — see §4c | — |
| Motion | GSAP + ScrollTrigger · Lenis smooth scroll · lazy confetti | — |

**Current state:** builds clean (`vite build` → 110 modules), backend boots and all
new routes are smoke-tested working. DB seeded with 28 destinations, 28 packages,
14 hotels, 42 bookings (spread over 12 months so analytics charts have data), 12 reviews.

Demo logins: `admin@wanderhub.com` / `admin123` · `demo@wanderhub.com` / `demo123`

---

## 2. What changed this session

### 2a. Backend — new files

| File | Purpose |
|------|---------|
| `models/Booking.js` | Bookings; price snapshotted server-side |
| `models/Review.js` | 1 review/user/package; `recalcPackageRating()` static |
| `models/Contact.js` | Contact-form submissions |
| `models/Newsletter.js` | Unique subscriber emails |
| `models/Notification.js` | Per-user in-app notifications |
| `utils/sendEmail.js` | Nodemailer transport + branded HTML templates (OTP, welcome, booking confirm/cancel). **Console-fallback when SMTP unset** |
| `controllers/bookingController.js` | Create / my / cancel / admin list / status / delete |
| `controllers/reviewController.js` | Public list, my reviews, upsert, delete |
| `controllers/userController.js` | Profile update, wishlist toggle/get |
| `controllers/miscController.js` | Contact, newsletter, notifications |
| `controllers/adminController.js` | Stats, analytics aggregations, user mgmt |
| `routes/` | `bookingRoutes`, `reviewRoutes`, `userRoutes`, `miscRoutes`, `adminRoutes` |
| `seed.js` | Idempotent seeder (wipes + reseeds each run) |

### 2b. Backend — modified files

- **`models/User.js`** — added `isVerified`, `otpCode` (bcrypt-hashed), `otpExpires`,
  `otpAttempts`, `otpLastSentAt`; added `generateOtp()` / `verifyOtp()` instance methods.
- **`controllers/authController.js`** — rewritten for OTP flow: `register` (creates
  **unverified** user + emails OTP, no token), `verifyOtp`, `resendOtp` (45 s cooldown),
  `login` (blocks unverified users, auto-resends OTP).
- **`routes/authRoutes.js`** — added `/verify-otp`, `/resend-otp`.
- **`server.js`** — mounted all new routers.

### 2c. Frontend — new files

- `context/AuthContext.jsx` — single source of truth for user + wishlist (replaces
  scattered `localStorage` reads). Optimistic wishlist toggles.
- `context/ToastContext.jsx` — toast system (`useToast().success/error/info`).
- `components/ui/Icons.jsx` — ~45 inline SVG icons (**no emoji icons anywhere**).
- `components/ui/AuthShell.jsx` — split-panel shell for auth pages.
- `pages/Login.jsx`, `pages/Register.jsx`, `pages/VerifyOtp.jsx` — auth flow.
- `pages/Dashboard.jsx` — user dashboard (Phase 7).
- `pages/AdminDashboard.jsx` — admin panel with SVG charts (Phase 8 + 10).
- `pages/About.jsx`, `pages/Contact.jsx` — Phase 5 pages.

### 2d. Frontend — modified files

- `tailwind.config.js` — brand tokens (rose `#FF385C`), fonts, shimmer/animation keyframes.
- `src/index.css` — Plus Jakarta Sans font, `.skeleton` shimmer, reduced-motion support.
- `App.jsx` — wrapped in `AuthProvider` + `ToastProvider`, added all routes, scroll-to-top.
- `components/Navbar.jsx`, `components/Footer.jsx` — redesigned; footer newsletter wired.
- `components/cards/PackageCard.jsx` — image carousel, wishlist heart, exported skeleton.
- `components/cards/DestinationCard.jsx` — redesigned, exported skeleton.
- `pages/Home.jsx` — hero + floating search, testimonials, newsletter CTA.
- `pages/Packages.jsx` — Airbnb category bar + filters modal.
- `pages/PackageDetails.jsx` — **real** booking API, photo gallery, reviews.
- `pages/Destinations.jsx`, `pages/DestinationDetails.jsx` — restyled.

---

## 2e. Later session — payments, admin forms, motion

### Backend
| File | Change |
|------|--------|
| `utils/razorpay.js` | **new** — mock gateway. Real HMAC signature algorithm, fake orders |
| `controllers/paymentController.js` | **new** — order / verify / fail, ownership-guarded |
| `routes/paymentRoutes.js` | **new** — `/api/payments/*` |
| `scripts/backfillPayments.js` | **new** — non-destructive migration for pre-payment bookings |
| `models/Booking.js` | added the `payment` sub-document |
| `server.js` | mounted `/api/payments` |
| `seed.js` | seeded bookings now carry payment records |
| `.env.example` | **credentials scrubbed** (see §4b) + Razorpay keys added |

### Frontend
| File | Change |
|------|--------|
| `lib/motion.js` | **new** — GSAP config + reduced-motion / perf rules |
| `lib/celebrate.js` | **new** — lazy-loaded confetti on successful payment |
| `components/motion/Reveal.jsx` | **new** — `<Reveal>`, `<RevealGroup>`, `<Parallax>` |
| `components/motion/SmoothScroll.jsx` | **new** — Lenis, driven by the GSAP ticker |
| `components/motion/CountUp.jsx` | **new** — numbers count up when scrolled into view |
| `components/payment/RazorpayCheckout.jsx` | **new** — simulated checkout sheet |
| `pages/AdminDashboard.jsx` | **Add package / destination / hotel** modals (Phase 11) |
| `pages/Register.jsx` | **focus bug fixed** — see §3 |
| `pages/Home.jsx` | date field removed from search · hero parallax · stats band |
| `pages/Dashboard.jsx` | payment badges + "Pay now" on unpaid trips |
| `pages/PackageDetails.jsx` | checkout step after booking · section reveals |
| `App.jsx` | wrapped in `SmoothScroll` + `PageTransition` |
| `vite.config.js` | manual chunks so GSAP is cached separately |

---

## 3. Architecture notes & conventions (read before editing)

- **Password hashing happens in exactly one place** — the `User` pre-save hook.
  Controllers pass the **plain** password. (An earlier double-hash bug is fixed;
  don't re-add `bcrypt.hash` in the auth controller.)
- **Booking price is always computed server-side** in `bookingController.createBooking`
  and never trusted from the client. The frontend mirrors the same formula for display only:
  `perPerson = package.price + (hotel.price > ₹5000 ? ₹2000 : 0)`;
  `total = perPerson × adults + perPerson × 0.5 × children`.
  If you change the rule, change **both** places.
- **OTP** is stored bcrypt-hashed with a 10-min expiry, 5-attempt lockout, 45 s resend
  cooldown. Codes are one-time; verifying clears them.
- **Two auth middlewares exist.** Routes use `middleware/auth.js` (Bearer) + `middleware/adminOnly.js`.
  `middleware/authMiddleware.js` (`protect`/`restrictTo`, supports cookie auth too) is **currently
  unused by any route** — either adopt it project-wide or delete it to avoid confusion.
- **Mock fallback:** `Home.jsx` shows hard-coded cards if the API is unreachable, so the
  landing page never looks empty in a demo. Real pages surface errors instead.
- **IDs:** cards guard against non-ObjectId mock ids (`/^[a-f\d]{24}$/i`) to avoid backend CastErrors.
- **Icons:** always import from `components/ui/Icons.jsx`. Do not introduce emoji as UI icons.
- **`seed.js` is destructive** — it wipes collections and the two demo users on every run.
  It does **not** touch other real users. For schema additions prefer a script under
  `backend/scripts/` (see `backfillPayments.js`) which only fills gaps and is re-runnable.
- **Never declare a React component inside another component's body.** It gets a new
  function identity every render, so React unmounts and remounts the subtree — which
  blurs any input inside it after every keystroke. This was a real bug in `Register.jsx`
  (`Field` was defined inline); it is now at module scope with a comment saying why.
- **Animate only `transform` and `opacity`.** Everything else forces layout/paint per
  frame. All reveals use `once: true` so the ScrollTrigger is killed after firing, and
  every animation is skipped entirely under `prefers-reduced-motion`. Rules live at the
  top of `src/lib/motion.js`.
- **Payment amounts come from the booking document**, never the request body — same
  principle as booking pricing. `verifySignature()` in `utils/razorpay.js` is the real
  Razorpay HMAC check and is what actually gates a booking being marked paid.

---

## 4. The `.env` situation (important)

`backend/.env` exists and is **gitignored** (not committed — good). Two things to know:

### 4a. Email is not actually sending
`EMAIL_USER` and `EMAIL_PASS` are **empty**. Because of this, `utils/sendEmail.js`
falls back to **printing every email (including OTP codes) to the backend terminal**
instead of sending. The app is fully usable this way — you just read the OTP from the
server console during registration.

**To enable real email:**
1. Google Account → Security → 2-Step Verification → **App Passwords**.
2. Generate a 16-char app password (not your Gmail login password).
3. Put it in `backend/.env`:
   ```env
   EMAIL_USER=youraddress@gmail.com
   EMAIL_PASS=xxxxxxxxxxxxxxxx
   ```
4. Restart the backend. No code change needed — the transport self-configures.

### 4b. Secret hygiene — ⚠️ ACTION REQUIRED
`backend/.env` itself is correctly gitignored. **But `backend/.env.example` was committed
containing a real MongoDB Atlas connection string — username and password included — plus a
real `JWT_SECRET`.** It has been in the repo since the initial commit (`60107f7`).

The file has now been scrubbed to blank placeholders, **but that does not undo it**: the
credentials remain in git history and anyone with repo access (or anyone who ever cloned it)
can recover them. Before this repo is shared or pushed anywhere public:

1. **Rotate the Atlas database password** in the MongoDB Atlas UI, and create a dedicated
   least-privilege user for this app rather than reusing an admin account.
2. **Rotate `JWT_SECRET`** — every token signed with the old one stays valid until you do.
   (`openssl rand -base64 48`)
3. Optionally purge history with `git filter-repo` or BFG. Rotating is the part that
   actually matters; purging only reduces exposure of an already-burned secret.
4. Keep `.env.example` to blank placeholders forever — that is its whole purpose.

Then move real secrets into the host's secret manager (Render/Railway/Vercel env vars).

### 4c. Payments are a mock — no money moves
`RAZORPAY_MOCK` defaults to `true` and no keys are needed. `backend/utils/razorpay.js`
mints its own order ids and signs its own payments; the checkout sheet is our own UI, not
Razorpay's. The **signature verification is real** (HMAC-SHA256, timing-safe compare), so
the security-critical path is genuinely exercised.

The UI makes this unmissable: a permanent **TEST MODE** banner, and card/UPI fields that
are **read-only test values** — there is no way to type a real card number into it, and no
instrument details are ever sent to the server (the request body carries only
`{ bookingId, method }`).

**To go live:** `npm install razorpay`, set real keys, set `RAZORPAY_MOCK=false`, swap
`createOrder()`'s body for the SDK call, and delete `signMockPayment()` — the signature
then arrives from the browser. `verifySignature()` and the controller need no changes.

---

## 5. Known gaps / tech debt

1. ~~Admin is list + delete only.~~ **Create forms now exist** for packages, destinations
   and hotels (Phase 11, partial). **Edit/update is still missing** — `updatePackage` and
   friends are wired on the backend but no frontend form calls them. That's the next
   obvious increment.
2. **Image upload (Multer) is not implemented.** `multer` is in `package.json` but no
   route uses it. Admin forms take image **paths as text** (e.g. `/images/goa.jpg`), which
   means you can only reference files already sitting in `frontend/public/images`. Real
   upload and profile pictures are unbuilt.
3. ~~No payment gateway.~~ **Mock Razorpay is in** (see §4c) — but it is a simulation. No
   real gateway, no refunds flow, no webhooks.
4. **Notifications are not real-time.** They're fetched on dashboard load; no websockets/polling.
5. **No password reset.** The OTP infrastructure could be reused for "forgot password".
6. **No automated tests.** Phase 10 lists Postman/testing; nothing is codified. Everything
   here was verified by hand against a live DB.
7. **`authMiddleware.js` unused** (see §3).
8. **Search is title/destination regex only** — no autocomplete, no map, no fuzzy matching.
9. **`components/SearchBar.jsx` is dead code** — never imported anywhere, and it still
   sends a `startDate` param that nothing reads. Delete it or wire it up.
10. **`npm audit` reports pre-existing advisories** in `vite`/`esbuild` (dev-server only)
    and `react-router-dom`. The react-router one is fixable with `npm audit fix`; the
    esbuild one needs a major Vite upgrade. Neither comes from the animation packages.

---

## 6. Future scope — proposed next phases

### Phase 11 — Admin content management (**partially done**)
- ~~Create forms for packages, destinations, hotels.~~ **Done.**
- **Edit forms — still to do.** Reuse `CreateModal` in `AdminDashboard.jsx`: pass an
  existing record in, prefill state from it, and `PUT` instead of `POST`. The backend
  `updateX` endpoints already exist, so this is frontend-only.
- Wire **Multer** image upload (`/api/uploads`), store files under `backend/uploads`,
  serve statically, and swap the admin forms' text path inputs for a real picker. Or go
  straight to **Cloudinary** for production-grade hosting.
- Contact-message inbox + "mark resolved" for admins (model already has `isResolved`).

### Phase 12 — Payments (**mock done, live pending**)
- ~~Payment flow, statuses, receipts.~~ **Done as a simulation** — see §4c.
- **Go live:** install the `razorpay` SDK, real keys, `RAZORPAY_MOCK=false`.
- **Webhooks** — the mock has no equivalent. A real integration must verify
  `payment.captured` server-side and treat the webhook (not the browser callback) as the
  source of truth, since a user can close the tab mid-redirect.
- **Refunds** — `payment.status` already has a `refunded` value and the seeder/backfill
  use it, but nothing issues an actual refund. Cancelling a paid booking should trigger one.

### Phase 13 — Password reset & account security
- "Forgot password" reusing the OTP infra (add a `resetOtp` flow).
- Optional: rate-limit auth endpoints (`express-rate-limit`), add `helmet`.

### Phase 14 — Real-time & engagement
- Socket.IO (or short polling) for live notification badges.
- Email digests via the newsletter list; admin "broadcast promo" → creates notifications.

### Phase 15 — Search & discovery
- Debounced autocomplete on destination search.
- Map view (Leaflet) on the Packages page.
- "Similar packages" on the details page.

### Phase 16 — Quality, testing & deployment
- API tests (Jest + Supertest) and a Postman collection.
- Component tests (Vitest + React Testing Library).
- CI (GitHub Actions) → deploy backend (Render/Railway) + frontend (Vercel/Netlify).
- Point `CLIENT_URL` / `VITE_API_BASE_URL` at the deployed origins; set CORS accordingly.

### Phase 17 — Motion polish (foundation is in place)
The primitives exist (`<Reveal>`, `<RevealGroup>`, `<Parallax>`, `<CountUp>`); they are
applied to Home, Packages, Destinations, DestinationDetails and PackageDetails. Not yet
applied to About, Contact, Dashboard or the auth pages — those still use the older
CSS `animate-fade-up` classes, which is fine but inconsistent.
- Consider a shared-element transition on card → details (GSAP Flip plugin).
- Watch the bundle: GSAP + Lenis add ~33 kB gzip. They are split into their own cached
  `motion` chunk (see `vite.config.js`), so this cost is paid once, not per deploy.

### Nice-to-haves
- PWA/offline support · dark mode (tokens are already semantic) · i18n · seat/inventory
  limits per departure date · coupon codes · wishlist-to-booking conversion nudges.

---

## 7. Quick orientation for a fresh agent

- Start the DB: `cd backend && node seed.js` → then `npm run dev`.
- Start the UI: `cd frontend && npm run dev`.
- **DNS note:** Atlas SRV lookups are forced through Google/Cloudflare DNS in both
  `config/db.js` and `seed.js` — some ISPs block SRV records. Keep that if you clone elsewhere.
- Follow the existing file-header comment style and Tailwind token usage (`brand-*`,
  `ink`, `line`, `surface`) rather than raw hex.
- When touching auth or booking price, re-read §3 first.
