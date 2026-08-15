// ============================================================
//  WanderHub — Auth Page Shell (shared by Login/Register/OTP)
//  File    : src/components/ui/AuthShell.jsx
//  Layout  : Split panel — scenic image left (desktop only),
//            form card right. Airbnb-clean, rose accents.
// ============================================================

import { Link } from "react-router-dom";
import Icon from "./Icons.jsx";

const AuthShell = ({ image = "/images/maldives.jpg", quote, children }) => (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2 bg-white">

        {/* ── Left: scenic panel ─────────────────────────────── */}
        <div className="relative hidden lg:block overflow-hidden">
            <img
                src={image}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => { e.target.src = "/images/hero_section.jpg"; }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />

            <div className="absolute bottom-0 inset-x-0 p-12 text-white">
                <div className="flex items-center gap-2 mb-4">
                    <Icon.Plane className="w-6 h-6 text-brand-400" />
                    <span className="text-lg font-extrabold tracking-tight">WanderHub</span>
                </div>
                <p className="text-2xl font-bold leading-snug max-w-md drop-shadow">
                    {quote ?? "The world is a book, and those who do not travel read only one page."}
                </p>
                <div className="flex items-center gap-2 mt-5 text-white/80 text-sm">
                    <Icon.Shield className="w-4 h-4" />
                    <span>Secure booking · Verified stays · 24×7 support</span>
                </div>
            </div>
        </div>

        {/* ── Right: form panel ──────────────────────────────── */}
        <div className="flex items-center justify-center px-5 py-12 sm:px-10">
            <div className="w-full max-w-md animate-fade-up">
                {children}

                <p className="text-center text-xs text-ink-faint mt-8">
                    By continuing, you agree to WanderHub's{" "}
                    <Link to="/about" className="underline hover:text-ink-soft">Terms</Link> and{" "}
                    <Link to="/about" className="underline hover:text-ink-soft">Privacy Policy</Link>.
                </p>
            </div>
        </div>
    </div>
);

export default AuthShell;
