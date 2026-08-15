// ============================================================
//  WanderHub — OTP Verification Page
//  File    : src/pages/VerifyOtp.jsx
//  UX      : 6 individual boxes · auto-focus shifting · backspace
//            navigation · full-code paste support · live "Resend"
//            countdown · shake on wrong code.
//  Flow    : POST /api/auth/verify-otp → JWT issued on success.
//            POST /api/auth/resend-otp → fresh code (45s cooldown).
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import AuthShell from "../components/ui/AuthShell.jsx";
import Icon from "../components/ui/Icons.jsx";

const OTP_LENGTH = 6;

const VerifyOtp = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();
    const toast = useToast();

    // Email arrives via router state (from Register/Login handoff)
    const email = location.state?.email ?? "";
    const redirect = location.state?.redirect ?? "/";

    const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [shake, setShake] = useState(false);
    const [countdown, setCountdown] = useState(location.state?.resendIn ?? 45);
    const [resending, setResending] = useState(false);
    const inputsRef = useRef([]);

    // ── Guard: page requires an email context ────────────────────
    useEffect(() => {
        if (!email) navigate("/register", { replace: true });
    }, [email, navigate]);

    // ── Resend countdown ticker ──────────────────────────────────
    useEffect(() => {
        if (countdown <= 0) return;
        const t = setInterval(() => setCountdown((c) => c - 1), 1000);
        return () => clearInterval(t);
    }, [countdown]);

    // Focus the first box on mount
    useEffect(() => {
        inputsRef.current[0]?.focus();
    }, []);

    const code = useMemo(() => digits.join(""), [digits]);

    // ── Submit ───────────────────────────────────────────────────
    const submitCode = useCallback(async (fullCode) => {
        setSubmitting(true);
        setError("");
        try {
            const { data } = await api.post("/auth/verify-otp", { email, otp: fullCode });
            login(data.token, data.user);
            toast.success("Email verified — welcome aboard! 🎉");
            navigate(data.user.role === "admin" ? "/admin" : redirect, { replace: true });
        } catch (err) {
            const msg = err.response?.data?.message || "Verification failed. Try again.";
            setError(msg);
            setShake(true);
            setTimeout(() => setShake(false), 500);
            setDigits(Array(OTP_LENGTH).fill(""));
            inputsRef.current[0]?.focus();
        } finally {
            setSubmitting(false);
        }
    }, [email, login, navigate, redirect, toast]);

    // Auto-submit the moment all 6 digits are present
    useEffect(() => {
        if (code.length === OTP_LENGTH && !submitting) submitCode(code);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [code]);

    // ── Box handlers ─────────────────────────────────────────────
    const handleChange = (idx, value) => {
        const v = value.replace(/\D/g, "");
        if (!v) return;

        // Multi-char input (mobile keyboards, quick typing) — distribute
        const chars = v.slice(0, OTP_LENGTH - idx).split("");
        setDigits((d) => {
            const next = [...d];
            chars.forEach((c, i) => { next[idx + i] = c; });
            return next;
        });
        const nextIdx = Math.min(idx + chars.length, OTP_LENGTH - 1);
        inputsRef.current[nextIdx]?.focus();
        setError("");
    };

    const handleKeyDown = (idx, e) => {
        if (e.key === "Backspace") {
            e.preventDefault();
            setDigits((d) => {
                const next = [...d];
                if (next[idx]) {
                    next[idx] = "";           // clear current box first
                } else if (idx > 0) {
                    next[idx - 1] = "";       // then step back
                    inputsRef.current[idx - 1]?.focus();
                }
                return next;
            });
        } else if (e.key === "ArrowLeft" && idx > 0) {
            inputsRef.current[idx - 1]?.focus();
        } else if (e.key === "ArrowRight" && idx < OTP_LENGTH - 1) {
            inputsRef.current[idx + 1]?.focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const text = (e.clipboardData.getData("text") || "").replace(/\D/g, "");
        if (!text) return;
        const chars = text.slice(0, OTP_LENGTH).split("");
        setDigits(() => {
            const next = Array(OTP_LENGTH).fill("");
            chars.forEach((c, i) => { next[i] = c; });
            return next;
        });
        inputsRef.current[Math.min(chars.length, OTP_LENGTH - 1)]?.focus();
        setError("");
    };

    // ── Resend ───────────────────────────────────────────────────
    const handleResend = async () => {
        if (countdown > 0 || resending) return;
        setResending(true);
        setError("");
        try {
            const { data } = await api.post("/auth/resend-otp", { email });
            toast.success("A fresh code is on its way ✉️");
            setCountdown(data.resendIn ?? 45);
            setDigits(Array(OTP_LENGTH).fill(""));
            inputsRef.current[0]?.focus();
        } catch (err) {
            const res = err.response?.data;
            setError(res?.message || "Could not resend the code. Try again shortly.");
            // Server tells us the remaining cooldown in 429 messages like "wait 23s"
            const m = res?.message?.match(/(\d+)s/);
            if (m) setCountdown(parseInt(m[1], 10));
        } finally {
            setResending(false);
        }
    };

    return (
        <AuthShell
            image="/images/leh_2.jpg"
            quote="One small step left — confirm it's really you."
        >
            {/* Icon header */}
            <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 flex items-center
                      justify-center mb-6">
                <Icon.Mail className="w-7 h-7 text-brand-500" />
            </div>

            <h1 className="text-3xl font-extrabold text-ink tracking-tight">Check your email</h1>
            <p className="text-ink-soft text-sm mt-2 mb-8 leading-relaxed">
                We sent a 6-digit code to{" "}
                <span className="font-bold text-ink">{email}</span>.
                Enter it below — it expires in 10 minutes.
            </p>

            {/* ── OTP boxes ─────────────────────────────────────── */}
            <div
                className={`flex items-center justify-between gap-2 sm:gap-3 mb-2
                    ${shake ? "animate-[shake_0.4s_ease-in-out]" : ""}`}
                style={shake ? { animation: "shake 0.4s ease-in-out" } : undefined}
                onPaste={handlePaste}
            >
                {digits.map((digit, idx) => (
                    <input
                        key={idx}
                        ref={(el) => (inputsRef.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        autoComplete={idx === 0 ? "one-time-code" : "off"}
                        maxLength={OTP_LENGTH}          /* allows fast multi-type; logic slices */
                        value={digit}
                        disabled={submitting}
                        aria-label={`Digit ${idx + 1} of ${OTP_LENGTH}`}
                        onChange={(e) => handleChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        onFocus={(e) => e.target.select()}
                        className={`w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-extrabold rounded-xl
                        border-2 outline-none transition-all duration-150 caret-brand-500
                        ${digit
                                ? "border-brand-500 bg-brand-50/50 text-ink"
                                : error
                                    ? "border-brand-300 bg-white"
                                    : "border-line bg-white"}
                        focus:border-ink focus:ring-4 focus:ring-ink/10 focus:scale-105
                        disabled:opacity-50`}
                    />
                ))}
            </div>

            {/* Inline shake keyframes (scoped) */}
            <style>{`@keyframes shake {
        0%,100% { transform: translateX(0); }
        20% { transform: translateX(-6px); } 40% { transform: translateX(6px); }
        60% { transform: translateX(-4px); } 80% { transform: translateX(4px); }
      }`}</style>

            {/* Error */}
            {error && (
                <p role="alert" className="flex items-center gap-1.5 text-brand-600 text-sm mt-3 animate-fade-in">
                    <Icon.Alert className="w-4 h-4 flex-shrink-0" />
                    {error}
                </p>
            )}

            {/* Verifying state */}
            {submitting && (
                <p className="flex items-center gap-2 text-ink-soft text-sm mt-3">
                    <Icon.Spinner className="w-4 h-4" />
                    Verifying…
                </p>
            )}

            {/* ── Resend with countdown ─────────────────────────── */}
            <div className="mt-8 flex items-center justify-between bg-surface-soft border border-line-soft
                      rounded-2xl px-5 py-4">
                <div className="text-sm">
                    <p className="text-ink font-semibold">Didn't get the code?</p>
                    <p className="text-ink-faint text-xs mt-0.5">Check spam, or resend below.</p>
                </div>

                {countdown > 0 ? (
                    <span className="flex items-center gap-1.5 text-ink-soft text-sm font-bold tabular-nums">
                        <Icon.Clock className="w-4 h-4" />
                        0:{String(countdown).padStart(2, "0")}
                    </span>
                ) : (
                    <button
                        onClick={handleResend}
                        disabled={resending}
                        className="flex items-center gap-1.5 text-brand-600 hover:text-brand-700 text-sm
                       font-bold cursor-pointer disabled:opacity-50 transition-colors"
                    >
                        {resending ? <Icon.Spinner className="w-4 h-4" /> : <Icon.Send className="w-4 h-4" />}
                        Resend code
                    </button>
                )}
            </div>

            <p className="text-sm text-ink-soft text-center mt-6">
                Wrong email?{" "}
                <Link to="/register" className="text-brand-600 font-bold hover:underline">
                    Start over
                </Link>
            </p>
        </AuthShell>
    );
};

export default VerifyOtp;
