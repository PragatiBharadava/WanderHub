// ============================================================
//  WanderHub — About Page (Phase 5)
//  URL     : /about
// ============================================================

import { Link } from "react-router-dom";
import Icon from "../components/ui/Icons.jsx";

const STATS = [
    { value: "10K+", label: "Happy travellers" },
    { value: "27+", label: "Destinations" },
    { value: "26+", label: "Curated packages" },
    { value: "4.7★", label: "Average rating" },
];

const VALUES = [
    {
        icon: Icon.Compass, title: "Crafted, not copied",
        text: "Every itinerary is designed by people who've actually done the trip — no recycled templates, no filler days.",
    },
    {
        icon: Icon.Shield, title: "Radically transparent",
        text: "The price you see is the price you pay. Inclusions and exclusions are spelled out before you ever reach checkout.",
    },
    {
        icon: Icon.Headset, title: "Humans on call",
        text: "A real trip captain answers within minutes — before, during and after your journey. 24×7, every time zone.",
    },
    {
        icon: Icon.Globe, title: "Travel that gives back",
        text: "We partner with local homestays, guides and artisans so your trip supports the places you fall in love with.",
    },
];

const About = () => (
    <div className="bg-white text-ink">

        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="relative min-h-[46vh] flex items-center justify-center overflow-hidden">
            <img src="/images/switzerland.avif" alt=""
                className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
            <div className="absolute inset-0 bg-black/50" />
            <div className="relative z-10 text-center px-6 py-20 max-w-3xl">
                <p className="text-brand-400 text-xs font-black uppercase tracking-widest mb-3">About WanderHub</p>
                <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-tight drop-shadow">
                    We turn "someday" into a booking reference
                </h1>
            </div>
        </section>

        {/* ── Story + stats ────────────────────────────────────── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid lg:grid-cols-2 gap-12 items-center">
            <div>
                <h2 className="text-3xl font-extrabold mb-5">Our story</h2>
                <div className="space-y-4 text-ink-soft leading-relaxed text-[15px]">
                    <p>
                        WanderHub started with a simple frustration: planning a great trip took twenty
                        browser tabs, three phone calls, and a leap of faith. We thought booking a
                        Himalayan road trip should feel as easy as ordering dinner.
                    </p>
                    <p>
                        Today we hand-craft packages across 27+ destinations — from Goa's beach shacks
                        to Santorini's caldera — pairing every trip with verified hotels, honest
                        pricing and a trip captain who has your back at 2 a.m.
                    </p>
                    <p>
                        We're a full MERN-stack platform too: real-time search, secure OTP-verified
                        accounts, instant confirmations and a dashboard that keeps your whole travel
                        life in one place.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                {STATS.map(({ value, label }) => (
                    <div key={label}
                        className="bg-surface-soft border border-line-soft rounded-3xl p-8 text-center
                       hover:shadow-float transition-shadow animate-fade-up">
                        <p className="text-4xl font-extrabold text-brand-500">{value}</p>
                        <p className="text-ink-soft text-sm mt-2">{label}</p>
                    </div>
                ))}
            </div>
        </section>

        {/* ── Values ───────────────────────────────────────────── */}
        <section className="bg-surface-soft/60 py-16 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto">
                <h2 className="text-3xl font-extrabold text-center mb-12">What we stand for</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {VALUES.map(({ icon: I, title, text }) => (
                        <div key={title}
                            className="bg-white border border-line-soft rounded-3xl p-6 hover:shadow-card
                         hover:-translate-y-1 transition-all duration-300 animate-fade-up">
                            <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center mb-4">
                                <I className="w-6 h-6 text-brand-500" />
                            </div>
                            <h3 className="font-extrabold text-ink mb-2">{title}</h3>
                            <p className="text-ink-soft text-sm leading-relaxed">{text}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────── */}
        <section className="py-20 px-6 text-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">The world's waiting.</h2>
            <p className="text-ink-soft mb-8 max-w-md mx-auto">
                Browse hand-crafted trips or tell us your dream — we'll build it.
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap">
                <Link to="/packages"
                    className="px-8 py-4 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-full
                     transition-all active:scale-95 cursor-pointer">
                    Explore packages
                </Link>
                <Link to="/contact"
                    className="px-8 py-4 border border-ink text-ink font-bold rounded-full
                     hover:bg-surface-soft transition-all cursor-pointer">
                    Talk to us
                </Link>
            </div>
        </section>
    </div>
);

export default About;
