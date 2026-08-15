// ============================================================
//  WanderHub — Login Page
//  File    : src/pages/Login.jsx
//  Flow    : POST /api/auth/login
//            · 200 → store token, redirect (?redirect= honoured)
//            · 403 needsVerification → hand off to /verify-otp
// ============================================================

import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import AuthShell from "../components/ui/AuthShell.jsx";
import Icon from "../components/ui/Icons.jsx";

const Login = () => {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const { login } = useAuth();
    const toast = useToast();

    const redirectTo = params.get("redirect") || "/";

    const [form, setForm] = useState({ email: "", password: "" });
    const [showPass, setShowPass] = useState(false);
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState("");

    const onChange = (e) => {
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
        setErrors((er) => ({ ...er, [e.target.name]: "" }));
        setServerError("");
    };

    const validate = () => {
        const er = {};
        if (!form.email.trim()) er.email = "Email is required";
        else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = "Enter a valid email address";
        if (!form.password) er.password = "Password is required";
        setErrors(er);
        return Object.keys(er).length === 0;
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;
        setSubmitting(true);
        setServerError("");

        try {
            const { data } = await api.post("/auth/login", {
                email: form.email.trim(),
                password: form.password,
            });
            login(data.token, data.user);
            toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
            navigate(data.user.role === "admin" ? "/admin" : redirectTo, { replace: true });
        } catch (err) {
            const res = err.response?.data;
            // Unverified account — server has already emailed a fresh OTP
            if (res?.needsVerification) {
                toast.info("Please verify your email to continue.");
                navigate("/verify-otp", {
                    state: { email: res.email, resendIn: res.resendIn ?? 45, redirect: redirectTo },
                });
                return;
            }
            setServerError(res?.message || "Login failed. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const inputCls = (hasError) =>
        `w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all
     ${hasError
            ? "border-brand-400 bg-brand-50/40 focus:ring-2 focus:ring-brand-200"
            : "border-line bg-white focus:border-ink focus:ring-2 focus:ring-ink/10"}`;

    return (
        <AuthShell
            image="/images/kashmir_2.jpg"
            quote="Ready for your next adventure? Your journey continues here."
        >
            {/* Heading */}
            <h1 className="text-3xl font-extrabold text-ink tracking-tight">Welcome back</h1>
            <p className="text-ink-soft text-sm mt-2 mb-8">
                Log in to manage bookings, wishlists and more.
            </p>

            {/* Server error banner */}
            {serverError && (
                <div role="alert"
                    className="flex items-start gap-2.5 bg-brand-50 border border-brand-200 text-brand-700
                     text-sm rounded-xl px-4 py-3 mb-5 animate-fade-in">
                    <Icon.Alert className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <span>{serverError}</span>
                </div>
            )}

            <form onSubmit={onSubmit} noValidate className="space-y-4">
                {/* Email */}
                <div>
                    <label htmlFor="login-email" className="block text-xs font-bold text-ink mb-1.5">
                        Email address
                    </label>
                    <input
                        id="login-email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={onChange}
                        placeholder="you@example.com"
                        className={inputCls(errors.email)}
                    />
                    {errors.email && <p className="text-brand-600 text-xs mt-1.5">{errors.email}</p>}
                </div>

                {/* Password */}
                <div>
                    <label htmlFor="login-password" className="block text-xs font-bold text-ink mb-1.5">
                        Password
                    </label>
                    <div className="relative">
                        <input
                            id="login-password"
                            type={showPass ? "text" : "password"}
                            name="password"
                            autoComplete="current-password"
                            value={form.password}
                            onChange={onChange}
                            placeholder="••••••••"
                            className={`${inputCls(errors.password)} pr-12`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPass((s) => !s)}
                            aria-label={showPass ? "Hide password" : "Show password"}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink
                         transition-colors cursor-pointer"
                        >
                            {showPass ? <Icon.EyeOff className="w-5 h-5" /> : <Icon.Eye className="w-5 h-5" />}
                        </button>
                    </div>
                    {errors.password && <p className="text-brand-600 text-xs mt-1.5">{errors.password}</p>}
                </div>

                {/* Submit */}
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
                            Signing in…
                        </>
                    ) : (
                        "Log in"
                    )}
                </button>
            </form>

            {/* Demo hint */}
            <div className="mt-5 bg-surface-soft border border-line-soft rounded-xl px-4 py-3 text-xs text-ink-soft leading-relaxed">
                <span className="font-bold text-ink">Demo accounts</span> — user:{" "}
                <code className="bg-white border border-line-soft rounded px-1">demo@wanderhub.com / demo123</code>{" "}
                · admin:{" "}
                <code className="bg-white border border-line-soft rounded px-1">admin@wanderhub.com / admin123</code>
            </div>

            <p className="text-sm text-ink-soft text-center mt-6">
                New to WanderHub?{" "}
                <Link to="/register" className="text-brand-600 font-bold hover:underline">
                    Create an account
                </Link>
            </p>
        </AuthShell>
    );
};

export default Login;
