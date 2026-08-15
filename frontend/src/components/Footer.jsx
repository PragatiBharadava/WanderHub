// ============================================================
//  WanderHub — Footer (Airbnb-style)
//  File    : src/components/Footer.jsx
//  Extras  : working newsletter subscribe → POST /api/newsletter
// ============================================================

import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import Icon from "./ui/Icons.jsx";

const LINK_GROUPS = [
    {
        heading: "Explore",
        links: [
            { label: "All packages", to: "/packages" },
            { label: "Destinations", to: "/destinations" },
            { label: "Beach escapes", to: "/packages?category=Beach" },
            { label: "Adventure trips", to: "/packages?category=Adventure" },
            { label: "Luxury getaways", to: "/packages?category=Luxury" },
        ],
    },
    {
        heading: "Company",
        links: [
            { label: "About us", to: "/about" },
            { label: "Contact", to: "/contact" },
            { label: "Careers", to: "/about" },
            { label: "Press", to: "/about" },
        ],
    },
    {
        heading: "Support",
        links: [
            { label: "Help centre", to: "/contact" },
            { label: "Cancellation options", to: "/contact" },
            { label: "Terms of service", to: "/about" },
            { label: "Privacy policy", to: "/about" },
        ],
    },
];

// Simple inline social glyphs
const Social = ({ label, path }) => (
    <a href="#" aria-label={label}
        className="w-9 h-9 rounded-full border border-line flex items-center justify-center
               text-ink-soft hover:text-ink hover:border-ink transition-colors cursor-pointer">
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden>
            <path d={path} />
        </svg>
    </a>
);

const Footer = () => {
    const toast = useToast();
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);

    const subscribe = async (e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
            toast.error("Please enter a valid email address");
            return;
        }
        setBusy(true);
        try {
            const { data } = await api.post("/newsletter", { email: email.trim() });
            toast.success(data.message);
            setEmail("");
        } catch (err) {
            toast.error(err.response?.data?.message || "Subscription failed");
        } finally {
            setBusy(false);
        }
    };

    return (
        <footer className="bg-surface-soft border-t border-line-soft mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-8">

                {/* ── Top grid ─────────────────────────────────────── */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-10 pb-10 border-b border-line">

                    {/* Brand + newsletter */}
                    <div className="lg:col-span-2">
                        <Link to="/" className="flex items-center gap-1.5 mb-4 cursor-pointer">
                            <Icon.Plane className="w-7 h-7 text-brand-500" />
                            <span className="text-xl font-extrabold text-brand-500 tracking-tight">wanderhub</span>
                        </Link>
                        <p className="text-ink-soft text-sm leading-relaxed mb-6 max-w-xs">
                            Hand-crafted travel packages, verified hotels and 24×7 trip support —
                            the world, minus the planning headache.
                        </p>

                        <form onSubmit={subscribe} className="flex gap-2 max-w-sm">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Email for travel deals"
                                aria-label="Email for newsletter"
                                className="flex-1 bg-white border border-line rounded-full px-4 py-2.5 text-sm text-ink
                           outline-none focus:border-ink transition-colors placeholder:text-ink-faint"
                            />
                            <button type="submit" disabled={busy} aria-label="Subscribe to newsletter"
                                className="w-11 h-11 rounded-full bg-brand-500 hover:bg-brand-600 text-white flex
                           items-center justify-center transition-all active:scale-95 disabled:opacity-60
                           cursor-pointer flex-shrink-0">
                                {busy ? <Icon.Spinner className="w-4 h-4" /> : <Icon.Send className="w-4 h-4" />}
                            </button>
                        </form>
                    </div>

                    {/* Link columns */}
                    {LINK_GROUPS.map(({ heading, links }) => (
                        <nav key={heading} aria-label={heading}>
                            <h3 className="text-ink font-extrabold text-sm mb-4">{heading}</h3>
                            <ul className="space-y-2.5">
                                {links.map(({ label, to }) => (
                                    <li key={label}>
                                        <Link to={to}
                                            className="text-ink-soft text-sm hover:text-ink hover:underline transition-colors cursor-pointer">
                                            {label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}
                </div>

                {/* ── Bottom bar ───────────────────────────────────── */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-7">
                    <p className="text-ink-faint text-xs">
                        © {new Date().getFullYear()} WanderHub · Built with the MERN stack · FSD-2 Project
                    </p>
                    <div className="flex items-center gap-2.5">
                        <Social label="WanderHub on X"
                            path="M18.9 2H22l-6.8 7.8L23.3 22h-6.3l-4.9-6.4L6.5 22H3.3l7.3-8.3L2.7 2H9l4.4 5.9L18.9 2zm-1.1 18.2h1.7L7.9 3.7H6.1l11.7 16.5z" />
                        <Social label="WanderHub on Instagram"
                            path="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.9.2 2.3.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.3.1 1.2.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.9-.4 2.3-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.3.4-1.2.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.9-.2-2.3-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1.1-.4-2.3-.1-1.2-.1-1.6-.1-4.8s0-3.6.1-4.8c.1-1.2.2-1.9.4-2.3.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.3-.4 1.2-.1 1.6-.1 4.8-.1zm0 5.4a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8zm0 2a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zm5.6-2.9a1 1 0 1 1-2 0 1 1 0 0 1 2 0z" />
                        <Social label="WanderHub on YouTube"
                            path="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.5 15.6V8.4L15.8 12l-6.3 3.6z" />
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
