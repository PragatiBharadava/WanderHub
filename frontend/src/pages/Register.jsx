// ============================================================
//  WanderHub — Register Page
//  File    : src/pages/Register.jsx
//  Flow    : POST /api/auth/register → server emails a 6-digit
//            OTP → navigate to /verify-otp (no token yet).
// ============================================================

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import AuthShell from "../components/ui/AuthShell.jsx";
import Icon from "../components/ui/Icons.jsx";

// ── Shared input styling ──────────────────────────────────────
// Kept at module scope so its identity is stable across renders.
const inputCls = (hasError) =>
    `w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all
     ${hasError
        ? "border-brand-400 bg-brand-50/40 focus:ring-2 focus:ring-brand-200"
        : "border-line bg-white focus:border-ink focus:ring-2 focus:ring-ink/10"}`;

// ── Labelled field wrapper ────────────────────────────────────
// IMPORTANT: this MUST stay at module scope. Declaring a component
// inside Register's body gives it a new function identity on every
// render, so React unmounts and remounts the subtree — which blurs
// the input after each keystroke. (This was a real bug; don't move it.)
const Field = ({ id, label, optional, children, error }) => (
    <div>
        <label htmlFor={id} className="flex items-center justify-between text-xs font-bold text-ink mb-1.5">
            <span>{label}</span>
            {optional && <span className="text-ink-faint font-medium">Optional</span>}
        </label>
        {children}
        {error && <p className="text-brand-600 text-xs mt-1.5">{error}</p>}
    </div>
);

const Register = () => {
    const navigate = useNavigate();
    const toast = useToast();

    const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
    const [showPass, setShowPass] = useState(false);
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState("");

    const onChange = (e) => {
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
        setErrors((er) => ({ ...er, [e.target.name]: "" }));
        setServerError("");
    };

    // Inline validation on blur (per-field), full check on submit
    const validateField = (name, value) => {
        switch (name) {
            case "name":
                if (!value.trim()) return "Name is required";
                if (value.trim().length < 2) return "Name must be at least 2 characters";
                return "";
            case "email":
                if (!value.trim()) return "Email is required";
                if (!/^\S+@\S+\.\S+$/.test(value.trim())) return "Enter a valid email address";
                return "";
            case "phone":
                if (value.trim() && !/^[6-9]\d{9}$/.test(value.trim()))
                    return "Enter a valid 10-digit Indian mobile number";
                return "";
            case "password":
                if (!value) return "Password is required";
                if (value.length < 6) return "Minimum 6 characters";
                return "";
            case "confirm":
                if (value !== form.password) return "Passwords do not match";
                return "";
            default:
                return "";
        }
    };

    const onBlur = (e) => {
        const msg = validateField(e.target.name, e.target.value);
        if (msg) setErrors((er) => ({ ...er, [e.target.name]: msg }));
    };

    const validateAll = () => {
        const er = {};
        for (const key of ["name", "email", "phone", "password", "confirm"]) {
            const msg = validateField(key, form[key]);
            if (msg) er[key] = msg;
        }
        setErrors(er);
        return Object.keys(er).length === 0;
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!validateAll()) return;
        setSubmitting(true);
        setServerError("");

        try {
            const { data } = await api.post("/auth/register", {
                name: form.name.trim(),
                email: form.email.trim(),
                phone: form.phone.trim() || undefined,
                password: form.password,
            });
            toast.success("Verification code sent to your email!");
            navigate("/verify-otp", {
                state: { email: data.email, resendIn: data.resendIn ?? 45 },
                replace: true,
            });
        } catch (err) {
            setServerError(err.response?.data?.message || "Registration failed. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AuthShell
            image="/images/bali.avif"
            quote="Create an account and unlock hand-crafted journeys across 27+ destinations."
        >
            <h1 className="text-3xl font-extrabold text-ink tracking-tight">Create your account</h1>
            <p className="text-ink-soft text-sm mt-2 mb-8">
                We'll email you a 6-digit code to verify your address.
            </p>

            {serverError && (
                <div role="alert"
                    className="flex items-start gap-2.5 bg-brand-50 border border-brand-200 text-brand-700
                     text-sm rounded-xl px-4 py-3 mb-5 animate-fade-in">
                    <Icon.Alert className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <span>{serverError}</span>
                </div>
            )}

            <form onSubmit={onSubmit} noValidate className="space-y-4">
                <Field id="reg-name" label="Full name" error={errors.name}>
                    <input id="reg-name" type="text" name="name" autoComplete="name"
                        value={form.name} onChange={onChange} onBlur={onBlur}
                        placeholder="Aarav Sharma" className={inputCls(errors.name)} />
                </Field>

                <Field id="reg-email" label="Email address" error={errors.email}>
                    <input id="reg-email" type="email" name="email" autoComplete="email"
                        value={form.email} onChange={onChange} onBlur={onBlur}
                        placeholder="you@example.com" className={inputCls(errors.email)} />
                </Field>

                <Field id="reg-phone" label="Phone" optional error={errors.phone}>
                    <input id="reg-phone" type="tel" name="phone" autoComplete="tel" inputMode="numeric"
                        value={form.phone} onChange={onChange} onBlur={onBlur}
                        placeholder="9876543210" maxLength={10} className={inputCls(errors.phone)} />
                </Field>

                <div className="grid sm:grid-cols-2 gap-4">
                    <Field id="reg-pass" label="Password" error={errors.password}>
                        <div className="relative">
                            <input id="reg-pass" type={showPass ? "text" : "password"} name="password"
                                autoComplete="new-password" value={form.password}
                                onChange={onChange} onBlur={onBlur}
                                placeholder="Min. 6 characters" className={`${inputCls(errors.password)} pr-11`} />
                            <button type="button" onClick={() => setShowPass((s) => !s)}
                                aria-label={showPass ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink
                           transition-colors cursor-pointer">
                                {showPass ? <Icon.EyeOff className="w-5 h-5" /> : <Icon.Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </Field>

                    <Field id="reg-confirm" label="Confirm password" error={errors.confirm}>
                        <input id="reg-confirm" type={showPass ? "text" : "password"} name="confirm"
                            autoComplete="new-password" value={form.confirm}
                            onChange={onChange} onBlur={onBlur}
                            placeholder="Repeat password" className={inputCls(errors.confirm)} />
                    </Field>
                </div>

                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600
                     active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white
                     font-bold py-3.5 rounded-xl transition-all cursor-pointer mt-2"
                >
                    {submitting ? (
                        <>
                            <Icon.Spinner className="w-5 h-5" />
                            Creating account…
                        </>
                    ) : (
                        "Continue"
                    )}
                </button>
            </form>

            <p className="text-sm text-ink-soft text-center mt-6">
                Already have an account?{" "}
                <Link to="/login" className="text-brand-600 font-bold hover:underline">
                    Log in
                </Link>
            </p>
        </AuthShell>
    );
};

export default Register;
