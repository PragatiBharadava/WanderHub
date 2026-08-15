# WanderHub — Setup & Run Guide

MERN travel-booking platform (Phases 1–10 complete): OTP-verified auth, bookings,
reviews, wishlist, user dashboard, admin analytics, emails, newsletter, contact.

---

## 1. Prerequisites

- Node.js 18+
- A MongoDB Atlas cluster (or local MongoDB)
- Optional: a Gmail account with an **App Password** (for real OTP/booking emails)

## 2. Environment variables — `backend/.env`

```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/wanderhub
JWT_SECRET=<any-long-random-string>
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Nodemailer (Gmail) — OPTIONAL
# Without these, all emails (OTP, welcome, booking) are printed to the
# backend console instead — the app remains fully testable.
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=<16-char Gmail App Password>   # Google Account → Security → App Passwords

# Payments — OPTIONAL. Defaults to a MOCK gateway: no keys needed,
# no real money moves. Leave as-is unless you're going live.
RAZORPAY_MOCK=true
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

> ⚠️ **Do not put real credentials in `.env.example`** — it is committed to git.
> Real values belong in `.env`, which is gitignored. See HANDOVER.md §4b.

`frontend/.env` (optional):

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

## 3. Install & seed

```bash
cd backend
npm install
node seed.js        # wipes & seeds: 28 destinations, 14 hotels, 28 packages,
                    # 42 bookings (12-month spread), 12 reviews, demo users
```

**Already have data you want to keep?** Don't re-run `seed.js` — it is destructive.
To add the payment fields to existing bookings, run the non-destructive migration
instead (safe to run repeatedly):

```bash
node scripts/backfillPayments.js
```

## 4. Run

```bash
# Terminal 1 — backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

## 5. Demo accounts (seeded, pre-verified)

| Role  | Email                | Password |
|-------|----------------------|----------|
| Admin | admin@wanderhub.com  | admin123 |
| User  | demo@wanderhub.com   | demo123  |

## 6. Feature map

| Phase | Feature | Where |
|-------|---------|-------|
| 5 | Home, Packages (category bar + filters), Destinations, Details, About, Contact | `/`, `/packages`, `/destinations`, `/about`, `/contact` |
| 6 | Booking: date, adults/children, hotel tier, server-side pricing, email + receipt | Package details page |
| 7 | Dashboard: profile edit, bookings (cancel), wishlist, reviews, notifications | `/dashboard` |
| 8 | Admin: stats cards, monthly revenue/booking charts, manage users/bookings/packages/destinations/hotels | `/admin` (admin login) |
| 9 | Nodemailer templates, contact form, newsletter, toasts, validation, skeletons | site-wide |
| 10 | MongoDB aggregation reports (monthly trend, top packages/destinations, status breakdown) | `/admin` overview |
| 11 | Admin **Add** forms for packages / destinations / hotels (create only, no edit yet) | `/admin` → each tab |
| 12 | **Mock** Razorpay checkout — order → pay → verify, "Pay now" on unpaid trips | Package details · `/dashboard?tab=bookings` |
| 17 | GSAP scroll reveals, hero parallax, count-ups, Lenis smooth scroll, page transitions | site-wide |

### Payments (mock)

Booking and payment are separate steps. Confirming a booking creates it, then the
checkout sheet opens. Close it and the trip is saved as **unpaid** — pay later from
**Dashboard → Bookings → Pay now**.

The gateway is simulated: a permanent **TEST MODE** banner, read-only test card/UPI
values you cannot type into, and no instrument details ever sent to the server. The
signature verification is nonetheless the real HMAC-SHA256 check. There's a
"simulate a declined payment" checkbox for testing the failure path.
Set real keys + `RAZORPAY_MOCK=false` to go live — see HANDOVER.md §4c.

### OTP email verification flow

1. **Register** → account saved unverified, 6-digit OTP emailed
   (no `EMAIL_USER`/`EMAIL_PASS`? → OTP prints in the **backend terminal**).
2. **Verify screen** → 6 boxes, auto-focus shift, paste support, backspace nav,
   45 s resend cooldown, 5 wrong-attempt lockout, 10-min expiry.
3. Success → JWT issued, welcome email + in-app notification.
4. Unverified users cannot log in — login re-sends a fresh OTP and redirects
   to the verify screen.

### API quick reference

```
POST /api/auth/register | verify-otp | resend-otp | login | logout
GET  /api/auth/me
GET/POST/PUT/DELETE /api/packages · /api/destinations · /api/hotels
POST /api/bookings            GET /api/bookings/my     PATCH /api/bookings/:id/cancel
GET  /api/bookings [admin]    PATCH /api/bookings/:id/status [admin]
GET  /api/reviews/package/:id POST /api/reviews        DELETE /api/reviews/:id
PUT  /api/users/profile       GET/POST /api/users/wishlist[/:pkgId]
GET  /api/notifications       PATCH /api/notifications/read[/:id]
POST /api/contact             POST /api/newsletter
GET  /api/admin/stats | analytics | users   PATCH /api/admin/users/:id/block
GET  /api/payments/config     POST /api/payments/order | verify | fail
```
