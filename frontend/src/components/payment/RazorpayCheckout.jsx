// ============================================================
//  WanderHub — Mock Razorpay Checkout
//  File    : src/components/payment/RazorpayCheckout.jsx
//
//  A simulated Razorpay checkout sheet. It reproduces the real
//  look and the real order → pay → verify sequence, but the
//  gateway is our own backend (see backend/utils/razorpay.js)
//  and NO MONEY EVER MOVES.
//
//  Deliberate safety choices:
//   • A "TEST MODE" banner is always visible.
//   • Card / UPI details are READ-ONLY test values. There is no
//     way to type a real card number into this component, and
//     no instrument details are ever sent to the server — the
//     request body carries only { bookingId, method }.
//
//  Flow:
//    mount → POST /payments/order  → method picker
//          → POST /payments/verify → success
//          → POST /payments/fail   → failure (retryable)
// ============================================================

import { useEffect, useState, useCallback } from "react";
import api from "../../services/api.js";
import Icon from "../ui/Icons.jsx";

const fmt = (n) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency", currency: "INR", maximumFractionDigits: 0,
    }).format(n);

// Razorpay's own documented test instruments — safe, well-known,
// and non-functional for real transactions.
const TEST_CARD = { number: "4111 1111 1111 1111", expiry: "12 / 27", cvv: "123", name: "TEST USER" };
const TEST_UPI = "success@razorpay";
const BANKS = ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra"];
const WALLETS = ["Paytm", "PhonePe", "Amazon Pay", "Freecharge"];

const METHODS = [
    { key: "card", label: "Card", icon: Icon.CreditCard },
    { key: "upi", label: "UPI", icon: Icon.Sparkle },
    { key: "netbanking", label: "Netbanking", icon: Icon.Bank },
    { key: "wallet", label: "Wallet", icon: Icon.Wallet },
];

// Read-only instrument row (looks like an input, cannot be typed into)
const ReadOnlyField = ({ label, value, mono }) => (
    <div>
        <span className="block text-[11px] font-bold text-white/50 uppercase tracking-wide mb-1">
            {label}
        </span>
        <div className={`w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm
                 text-white/90 select-all ${mono ? "font-mono tracking-wide" : ""}`}>
            {value}
        </div>
    </div>
);

const RazorpayCheckout = ({ booking, onSuccess, onClose }) => {
    const [order, setOrder] = useState(null);
    const [method, setMethod] = useState("card");
    const [bank, setBank] = useState(BANKS[0]);
    const [wallet, setWallet] = useState(WALLETS[0]);
    const [phase, setPhase] = useState("loading");  // loading | ready | processing | failed
    const [error, setError] = useState("");
    const [simulateFailure, setSimulateFailure] = useState(false);

    // ── 1. Create the order as soon as the sheet opens ─────────
    useEffect(() => {
        let alive = true;
        api.post("/payments/order", { bookingId: booking._id })
            .then(({ data }) => {
                if (!alive) return;
                setOrder(data.data);
                setPhase("ready");
            })
            .catch((err) => {
                if (!alive) return;
                setError(err.response?.data?.message || "Could not start checkout");
                setPhase("failed");
            });
        return () => { alive = false; };
    }, [booking._id]);

    // Esc closes, but never mid-transaction
    useEffect(() => {
        const onEsc = (e) => {
            if (e.key === "Escape" && phase !== "processing") onClose();
        };
        window.addEventListener("keydown", onEsc);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onEsc);
            document.body.style.overflow = "";
        };
    }, [phase, onClose]);

    // ── 2. Pay ────────────────────────────────────────────────
    const pay = useCallback(async () => {
        setPhase("processing");
        setError("");

        // A beat of latency so the simulation reads like a real gateway
        await new Promise((r) => setTimeout(r, 1500));

        if (simulateFailure) {
            try {
                await api.post("/payments/fail", {
                    bookingId: booking._id,
                    reason: "Payment declined by issuing bank (simulated)",
                });
            } catch { /* the UI state below is what matters */ }
            setError("Your bank declined this payment. No amount was deducted.");
            setPhase("failed");
            return;
        }

        try {
            // Only the method is transmitted — never any instrument detail.
            const { data } = await api.post("/payments/verify", {
                bookingId: booking._id,
                method,
            });
            onSuccess(data.data);
        } catch (err) {
            setError(err.response?.data?.message || "Payment could not be verified");
            setPhase("failed");
        }
    }, [booking._id, method, simulateFailure, onSuccess]);

    const amount = order?.amountInRupees ?? booking.totalPrice;

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-0 sm:p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
                onClick={() => phase !== "processing" && onClose()} aria-hidden />

            <div
                role="dialog" aria-modal="true" aria-label="Payment checkout"
                className="relative w-full sm:max-w-md bg-[#0B1020] text-white shadow-2xl overflow-hidden
                   flex flex-col max-h-full sm:max-h-[92vh] sm:rounded-3xl animate-zoom-in"
            >
                {/* ── Header ──────────────────────────────────── */}
                <div className="px-6 py-5 bg-gradient-to-br from-[#12234A] to-[#0B1020]
                        border-b border-white/10 flex-shrink-0">
                    <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2.5">
                            <span className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center flex-shrink-0">
                                <Icon.Plane className="w-5 h-5 text-white" />
                            </span>
                            <div>
                                <p className="font-extrabold leading-tight">WanderHub</p>
                                <p className="text-[11px] text-white/50">
                                    {order?.bookingRef ?? booking.bookingRef}
                                </p>
                            </div>
                        </div>
                        <button onClick={onClose} disabled={phase === "processing"}
                            aria-label="Close checkout"
                            className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10
                         transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed">
                            <Icon.Close className="w-5 h-5" />
                        </button>
                    </div>

                    <p className="text-[11px] text-white/50 uppercase tracking-widest font-bold">Amount payable</p>
                    <p className="text-3xl font-extrabold tracking-tight">{fmt(amount)}</p>
                </div>

                {/* ── Test-mode banner (always visible) ────────── */}
                <div className="flex items-start gap-2 px-6 py-2.5 bg-amber-400/10 border-b border-amber-400/20
                        text-amber-200 flex-shrink-0">
                    <Icon.Alert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <p className="text-[11px] leading-snug">
                        <span className="font-black">TEST MODE</span> — this is a simulated gateway.
                        No real payment is processed and no money moves.
                    </p>
                </div>

                {/* ── Body ────────────────────────────────────── */}
                <div className="flex-1 overflow-y-auto">

                    {/* Loading */}
                    {phase === "loading" && (
                        <div className="flex flex-col items-center justify-center gap-3 py-16 text-white/60">
                            <Icon.Spinner className="w-7 h-7" />
                            <p className="text-sm">Starting secure checkout…</p>
                        </div>
                    )}

                    {/* Processing */}
                    {phase === "processing" && (
                        <div className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center">
                            <span className="relative flex items-center justify-center">
                                <span className="absolute w-16 h-16 rounded-full bg-brand-500/20 animate-ping" />
                                <Icon.Spinner className="w-9 h-9 text-brand-400 relative" />
                            </span>
                            <div>
                                <p className="font-bold">Processing payment…</p>
                                <p className="text-xs text-white/50 mt-1">
                                    Do not close this window or press back.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Failed */}
                    {phase === "failed" && (
                        <div className="flex flex-col items-center justify-center gap-4 py-12 px-6 text-center">
                            <span className="w-14 h-14 rounded-full bg-red-500/15 flex items-center justify-center">
                                <Icon.XCircle className="w-8 h-8 text-red-400" />
                            </span>
                            <div>
                                <p className="font-extrabold text-lg">Payment failed</p>
                                <p className="text-sm text-white/60 mt-1.5 max-w-xs">{error}</p>
                            </div>
                            <div className="flex items-center gap-3 mt-1">
                                <button onClick={onClose}
                                    className="px-5 py-2.5 rounded-xl border border-white/20 text-sm font-bold
                             hover:bg-white/10 transition-colors cursor-pointer">
                                    Close
                                </button>
                                {order && (
                                    <button
                                        onClick={() => { setSimulateFailure(false); setError(""); setPhase("ready"); }}
                                        className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-sm
                               font-bold transition-colors cursor-pointer">
                                        Try again
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Ready — method picker */}
                    {phase === "ready" && (
                        <>
                            <div className="grid grid-cols-4 border-b border-white/10">
                                {METHODS.map(({ key, label, icon: I }) => (
                                    <button key={key} onClick={() => setMethod(key)}
                                        aria-pressed={method === key}
                                        className={`flex flex-col items-center gap-1.5 py-3.5 text-[11px] font-bold
                                transition-all cursor-pointer border-b-2
                      ${method === key
                                                ? "border-brand-500 text-white bg-white/5"
                                                : "border-transparent text-white/45 hover:text-white/80"}`}>
                                        <I className="w-5 h-5" />
                                        {label}
                                    </button>
                                ))}
                            </div>

                            <div className="p-6 space-y-4">
                                {method === "card" && (
                                    <>
                                        <div className="flex items-center gap-2 text-[11px] text-white/50">
                                            <Icon.Lock className="w-3.5 h-3.5" />
                                            Test card pre-filled · fields are read-only by design
                                        </div>
                                        <ReadOnlyField label="Card number" value={TEST_CARD.number} mono />
                                        <div className="grid grid-cols-2 gap-4">
                                            <ReadOnlyField label="Expiry" value={TEST_CARD.expiry} mono />
                                            <ReadOnlyField label="CVV" value="•••" mono />
                                        </div>
                                        <ReadOnlyField label="Name on card" value={TEST_CARD.name} />
                                    </>
                                )}

                                {method === "upi" && (
                                    <>
                                        <ReadOnlyField label="UPI ID" value={TEST_UPI} mono />
                                        <p className="text-[11px] text-white/45 leading-relaxed">
                                            Razorpay's documented test VPA. In live mode a collect
                                            request would be pushed to your UPI app.
                                        </p>
                                    </>
                                )}

                                {method === "netbanking" && (
                                    <div>
                                        <span className="block text-[11px] font-bold text-white/50 uppercase tracking-wide mb-1.5">
                                            Select bank
                                        </span>
                                        <div className="space-y-1.5">
                                            {BANKS.map((b) => (
                                                <button key={b} onClick={() => setBank(b)}
                                                    aria-pressed={bank === b}
                                                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl
                                    border text-sm transition-all cursor-pointer
                            ${bank === b
                                                            ? "border-brand-500 bg-brand-500/10 text-white"
                                                            : "border-white/12 text-white/70 hover:border-white/30"}`}>
                                                    {b}
                                                    {bank === b && <Icon.Check className="w-4 h-4 text-brand-400" />}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {method === "wallet" && (
                                    <div className="grid grid-cols-2 gap-2.5">
                                        {WALLETS.map((w) => (
                                            <button key={w} onClick={() => setWallet(w)}
                                                aria-pressed={wallet === w}
                                                className={`px-4 py-3 rounded-xl border text-sm font-semibold
                                  transition-all cursor-pointer
                          ${wallet === w
                                                        ? "border-brand-500 bg-brand-500/10 text-white"
                                                        : "border-white/12 text-white/70 hover:border-white/30"}`}>
                                                {w}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* Failure simulation — for demoing the unhappy path */}
                                <label className="flex items-start gap-2.5 pt-2 border-t border-white/10 cursor-pointer">
                                    <input type="checkbox" checked={simulateFailure}
                                        onChange={(e) => setSimulateFailure(e.target.checked)}
                                        className="mt-0.5 w-4 h-4 accent-brand-500 cursor-pointer flex-shrink-0" />
                                    <span className="text-[11px] text-white/55 leading-snug">
                                        Simulate a declined payment (to test the failure path)
                                    </span>
                                </label>
                            </div>
                        </>
                    )}
                </div>

                {/* ── Pay button ──────────────────────────────── */}
                {phase === "ready" && (
                    <div className="px-6 py-4 border-t border-white/10 flex-shrink-0">
                        <button onClick={pay}
                            className="w-full bg-brand-500 hover:bg-brand-600 active:scale-[0.99] text-white
                         font-extrabold py-3.5 rounded-xl transition-all cursor-pointer
                         flex items-center justify-center gap-2">
                            <Icon.Lock className="w-4 h-4" />
                            Pay {fmt(amount)}
                        </button>
                        <p className="text-center text-[10px] text-white/35 mt-2.5">
                            Secured by a mock Razorpay gateway · {order?.orderId}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RazorpayCheckout;
