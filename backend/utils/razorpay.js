// ============================================================
//  WanderHub — Razorpay helper (MOCK GATEWAY)
//  File    : utils/razorpay.js
//
//  WHAT THIS IS
//  ------------
//  A drop-in stand-in for Razorpay that reproduces the real
//  request/response *shapes* and the real *signature algorithm*,
//  but never talks to Razorpay's servers and never moves money.
//  Nothing here charges anyone — it exists so the booking flow can
//  be demoed and tested end-to-end without live API keys.
//
//  THE REAL RAZORPAY FLOW (for reference)
//  --------------------------------------
//    1. Server  : orders.create({ amount, currency, receipt })  → order_XXX
//    2. Browser : Razorpay Checkout opens with key_id + order_id
//    3. Razorpay: returns { razorpay_order_id, razorpay_payment_id,
//                           razorpay_signature }
//    4. Server  : verify HMAC_SHA256(order_id + "|" + payment_id, key_secret)
//                 === razorpay_signature   → then mark the booking paid
//
//  WHAT THE MOCK CHANGES
//  ---------------------
//  Only step 1 and 3. `createOrder()` mints an order id locally instead
//  of calling the API, and `signMockPayment()` produces the signature
//  that Razorpay would have returned. Step 4 — `verifySignature()` — is
//  the genuine article and is what actually gates a booking being marked
//  paid, so the security-critical code path is exercised for real.
//
//  GOING LIVE
//  ----------
//    1. npm install razorpay
//    2. Set RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET to live keys and
//       RAZORPAY_MOCK=false in backend/.env
//    3. Replace createOrder()'s body with the SDK call, and delete
//       signMockPayment() — the signature then arrives from the browser.
//       verifySignature() and the controller need no changes.
// ============================================================

import crypto from "crypto";

// Test-mode defaults. Razorpay's own test keys are prefixed `rzp_test_`,
// so these are obviously non-live at a glance.
const MOCK_KEY_ID = "rzp_test_wanderhub00000";
const MOCK_KEY_SECRET = "wanderhub_mock_secret_do_not_use_in_production";

export const getKeyId = () => process.env.RAZORPAY_KEY_ID || MOCK_KEY_ID;
const getKeySecret = () => process.env.RAZORPAY_KEY_SECRET || MOCK_KEY_SECRET;

// Mock unless explicitly disabled AND a live-looking key is configured.
export const isMockMode = () =>
    process.env.RAZORPAY_MOCK !== "false" || !process.env.RAZORPAY_KEY_ID;

// Razorpay works in the smallest currency unit (paise for INR).
export const toPaise = (rupees) => Math.round(Number(rupees) * 100);
export const toRupees = (paise) => Number(paise) / 100;

const randomId = (bytes = 8) => crypto.randomBytes(bytes).toString("hex").slice(0, 14);

// ── Create an order ───────────────────────────────────────────
// Mirrors the response of Razorpay's POST /v1/orders.
export const createOrder = async ({ amount, receipt, notes = {} }) => {
    const amountInPaise = toPaise(amount);

    if (!Number.isFinite(amountInPaise) || amountInPaise <= 0) {
        throw new Error("Order amount must be a positive number");
    }

    // ── Live implementation would be: ──
    //   const rzp = new Razorpay({ key_id: getKeyId(), key_secret: getKeySecret() });
    //   return rzp.orders.create({ amount: amountInPaise, currency: "INR", receipt, notes });
    return {
        id: `order_${randomId()}`,
        entity: "order",
        amount: amountInPaise,
        amount_paid: 0,
        amount_due: amountInPaise,
        currency: "INR",
        receipt,
        status: "created",
        notes,
        created_at: Math.floor(Date.now() / 1000),
    };
};

// ── Sign a simulated payment (MOCK ONLY) ──────────────────────
// Produces exactly what Razorpay Checkout hands back to the browser.
// Delete this when you go live — the real values come from the gateway.
export const signMockPayment = (orderId) => {
    const paymentId = `pay_${randomId()}`;
    const signature = crypto
        .createHmac("sha256", getKeySecret())
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

    return { paymentId, signature };
};

// ── Verify a payment signature (REAL — used in both modes) ────
// Timing-safe compare, same as Razorpay's documented server check.
export const verifySignature = ({ orderId, paymentId, signature }) => {
    if (!orderId || !paymentId || !signature) return false;

    const expected = crypto
        .createHmac("sha256", getKeySecret())
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(String(signature), "utf8");
    // timingSafeEqual throws on length mismatch, so guard first.
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
};

export const PAYMENT_METHODS = ["card", "upi", "netbanking", "wallet"];
