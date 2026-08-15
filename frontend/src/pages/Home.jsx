// ============================================================
//  WanderHub — Home Page (Airbnb-style premium)
//  Sections: Hero + floating search · trust badges · popular
//            destinations · featured packages · why WanderHub ·
//            testimonials · newsletter CTA
// ============================================================

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import DestinationCard, { DestinationCardSkeleton } from "../components/cards/DestinationCard.jsx";
import PackageCard, { PackageCardSkeleton } from "../components/cards/PackageCard.jsx";
import Icon from "../components/ui/Icons.jsx";
import Reveal, { RevealGroup } from "../components/motion/Reveal.jsx";
import CountUp from "../components/motion/CountUp.jsx";
import { gsap, prefersReducedMotion } from "../lib/motion.js";

// ── Mock fallbacks (used only when the API is unreachable) ────
const MOCK_DESTINATIONS = [
    { _id: "d1", name: "Goa", country: "India", images: ["/images/goa_2.jpg"], rating: 4.6, popularTag: "Beach" },
    { _id: "d2", name: "Maldives", country: "Maldives", images: ["/images/maldives.jpg"], rating: 4.8, popularTag: "Luxury" },
    { _id: "d3", name: "Bali", country: "Indonesia", images: ["/images/bali.png"], rating: 4.7, popularTag: "International" },
    { _id: "d4", name: "Kerala", country: "India", images: ["/images/kerala.png"], rating: 4.6, popularTag: "Domestic" },
    { _id: "d5", name: "Dubai", country: "UAE", images: ["/images/dubai.png"], rating: 4.5, popularTag: "Luxury" },
    { _id: "d6", name: "Manali", country: "India", images: ["/images/manali.jpg"], rating: 4.7, popularTag: "Adventure" },
    { _id: "d7", name: "Kashmir", country: "India", images: ["/images/kashmir.png"], rating: 4.3, popularTag: "Hill Station" },
    { _id: "d8", name: "Leh Ladakh", country: "India", images: ["/images/leh_ladakh.png"], rating: 4.4, popularTag: "Adventure" },
    { _id: "d9", name: "Vietnam", country: "Vietnam", images: ["/images/vietnam.png"], rating: 4.4, popularTag: "International" },
    { _id: "d10", name: "Singapore", country: "Singapore", images: ["/images/singapore.png"], rating: 4.4, popularTag: "Family" },
    { _id: "d11", name: "Greece", country: "Greece", images: ["/images/greece.jpg"], rating: 4.7, popularTag: "International" },
    { _id: "d12", name: "Japan", country: "Japan", images: ["/images/japan.jpg"], rating: 4.9, popularTag: "International" },
];

const MOCK_PACKAGES = [
    { _id: "p1", title: "Goa Beach Bliss — Sun, Sand & Nightlife", images: ["/images/goa_2.jpg", "/images/goa.png", "/images/goa.jpg"], price: 12999, duration: 5, category: "Beach", rating: 4.5, reviewCount: 18, destinationId: { name: "Goa" } },
    { _id: "p2", title: "Manali Snow Adventure Trek", images: ["/images/manali_2.jpg", "/images/manali.jpg"], price: 18500, duration: 6, category: "Adventure", rating: 4.7, reviewCount: 24, destinationId: { name: "Manali" } },
    { _id: "p3", title: "Maldives Overwater Luxury Retreat", images: ["/images/maldives_2.jpg", "/images/maldives.jpg"], price: 89000, duration: 5, category: "Luxury", rating: 4.9, reviewCount: 31, destinationId: { name: "Maldives" } },
    { _id: "p4", title: "Kashmir Paradise — Srinagar & Gulmarg", images: ["/images/kashmir_2.jpg", "/images/kashmir.png"], price: 22000, duration: 7, category: "Hill Station", rating: 4.8, reviewCount: 40, destinationId: { name: "Kashmir" } },
    { _id: "p5", title: "Kerala Backwaters & Ayurveda Retreat", images: ["/images/kerala_2.jpg", "/images/kerala.png"], price: 15800, duration: 5, category: "Domestic", rating: 4.6, reviewCount: 22, destinationId: { name: "Kerala" } },
    { _id: "p6", title: "Leh Ladakh Ultimate Road Expedition", images: ["/images/leh_2.jpg", "/images/leh_ladakh.png"], price: 31000, duration: 8, category: "Adventure", rating: 4.9, reviewCount: 51, destinationId: { name: "Leh Ladakh" } },
    { _id: "p7", title: "Bali Honeymoon — Ubud & Uluwatu", images: ["/images/bali.avif", "/images/bali.png"], price: 58999, duration: 7, category: "Luxury", rating: 4.8, reviewCount: 27, destinationId: { name: "Bali" } },
    { _id: "p8", title: "Dubai Luxury City & Desert Safari", images: ["/images/dubai.avif", "/images/dubai.png"], price: 52000, duration: 5, category: "Luxury", rating: 4.6, reviewCount: 19, destinationId: { name: "Dubai" } },
    { _id: "p9", title: "Vietnam Explorer — Hanoi to Ha Long", images: ["/images/vietnam_2.jpg", "/images/vietnam.png"], price: 42500, duration: 7, category: "International", rating: 4.5, reviewCount: 16, destinationId: { name: "Vietnam" } },
    { _id: "p10", title: "Singapore Family Fun — Sentosa & Gardens", images: ["/images/singapore_2.jpg", "/images/singapore.png"], price: 46000, duration: 5, category: "Family", rating: 4.4, reviewCount: 12, destinationId: { name: "Singapore" } },
    { _id: "p11", title: "Greek Island Odyssey — Athens & Santorini", images: ["/images/greece_2.jpg", "/images/greece.jpg"], price: 98000, duration: 7, category: "International", rating: 4.7, reviewCount: 21, destinationId: { name: "Greece" } },
    { _id: "p12", title: "Japan Golden Route — Tokyo to Osaka", images: ["/images/japan_2.jpg", "/images/japan.jpg"], price: 115000, duration: 8, category: "International", rating: 4.9, reviewCount: 35, destinationId: { name: "Japan" } },
];

// ── Trust badges ──────────────────────────────────────────────
const TRUST = [
    { icon: Icon.Tag, title: "Best price guarantee", sub: "Found cheaper? We match it." },
    { icon: Icon.Globe, title: "27+ destinations", sub: "India and across the world" },
    { icon: Icon.Shield, title: "Secure booking", sub: "Verified stays, safe payments" },
    { icon: Icon.Headset, title: "24×7 support", sub: "Real humans, any time zone" },
];

// ── Testimonials ──────────────────────────────────────────────
const TESTIMONIALS = [
    {
        name: "Priya Nair", place: "Bengaluru", rating: 5,
        text: "Booked the Kashmir package for my parents' anniversary. The houseboat stay and the trip captain's care were beyond anything I expected. WanderHub handled everything.",
        trip: "Kashmir Paradise",
    },
    {
        name: "Rohan Mehta", place: "Mumbai", rating: 5,
        text: "The Ladakh expedition was flawlessly organised — permits, oxygen support, the lakeside camp at Pangong. Woke up to the bluest water I've ever seen.",
        trip: "Leh Ladakh Expedition",
    },
    {
        name: "Sara & Arjun", place: "Delhi", rating: 4.8,
        text: "Our Bali honeymoon felt straight out of a movie. The floating breakfast and the private pool villa — worth every rupee. Booking took five minutes.",
        trip: "Bali Honeymoon",
    },
];

// ============================================================
//  Search Console (floating pill card)
// ============================================================
const SearchConsole = () => {
    const navigate = useNavigate();
    const [fields, setFields] = useState({ destination: "", budget: "", travellers: "2" });

    const onChange = (e) => setFields((f) => ({ ...f, [e.target.name]: e.target.value }));

    const onSubmit = (e) => {
        e.preventDefault();
        const p = new URLSearchParams();
        if (fields.destination) p.set("search", fields.destination);
        if (fields.budget) p.set("maxPrice", fields.budget);
        navigate(`/packages?${p.toString()}`);
    };

    const cell = "flex-1 min-w-0 flex flex-col px-6 py-3.5 sm:border-r border-line-soft last:border-r-0 group";
    const labelCls = "text-xs text-ink font-black mb-0.5";
    const inputCls = "w-full text-ink text-sm placeholder:text-ink-faint outline-none bg-transparent";

    return (
        <form
            onSubmit={onSubmit}
            className="bg-white rounded-3xl sm:rounded-full shadow-card border border-line-soft
                 flex flex-col sm:flex-row items-stretch p-2 gap-1 sm:gap-0"
        >
            <div className={cell}>
                <label htmlFor="hs-dest" className={labelCls}>Where</label>
                <input id="hs-dest" type="text" name="destination" value={fields.destination}
                    onChange={onChange} placeholder="Search destinations" className={inputCls} />
            </div>

            <div className={cell}>
                <label htmlFor="hs-budget" className={labelCls}>Budget</label>
                <input id="hs-budget" type="number" name="budget" value={fields.budget} min="0"
                    onChange={onChange} placeholder="Max ₹ per person" className={inputCls} />
            </div>

            <div className={cell}>
                <label htmlFor="hs-trav" className={labelCls}>Who</label>
                <select id="hs-trav" name="travellers" value={fields.travellers} onChange={onChange}
                    className={`${inputCls} cursor-pointer`}>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>{n} traveller{n > 1 ? "s" : ""}</option>
                    ))}
                </select>
            </div>

            <button
                type="submit"
                aria-label="Search packages"
                className="flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 text-white
                   font-bold rounded-2xl sm:rounded-full px-8 py-4 m-1 transition-all active:scale-95
                   cursor-pointer whitespace-nowrap"
            >
                <Icon.Search className="w-4 h-4" />
                Search
            </button>
        </form>
    );
};

// ── Headline stats (count up when scrolled into view) ─────────
const STATS = [
    { to: 27, suffix: "+", label: "Destinations" },
    { to: 10000, suffix: "+", label: "Happy travellers" },
    { to: 4.8, decimals: 1, label: "Average rating" },
    { to: 24, suffix: "×7", label: "Trip support" },
];

// ── Section header ────────────────────────────────────────────
const SectionHead = ({ kicker, title, link, linkLabel }) => (
    <div className="flex items-end justify-between gap-4 mb-7">
        <div>
            <p className="text-brand-600 text-xs font-black uppercase tracking-widest mb-1.5">{kicker}</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">{title}</h2>
        </div>
        {link && (
            <Link to={link}
                className="hidden sm:flex items-center gap-1.5 text-ink text-sm font-bold hover:gap-2.5
                   transition-all cursor-pointer group">
                {linkLabel}
                <Icon.ArrowRight className="w-4 h-4" />
            </Link>
        )}
    </div>
);

// ============================================================
//  Home
// ============================================================
const Home = () => {
    const toast = useToast();
    const heroRef = useRef(null);
    const [destinations, setDestinations] = useState([]);
    const [packages, setPackages] = useState([]);
    const [loadingDest, setLoadingDest] = useState(true);
    const [loadingPkgs, setLoadingPkgs] = useState(true);

    // Newsletter
    const [email, setEmail] = useState("");
    const [subscribing, setSubscribing] = useState(false);

    // ── Hero: intro timeline + scroll parallax ─────────────────
    // The background drifts and fades as you scroll past it, while
    // the headline copy staggers in on load. Transform/opacity only.
    useLayoutEffect(() => {
        const root = heroRef.current;
        if (!root || prefersReducedMotion()) return;

        const ctx = gsap.context(() => {
            gsap.timeline({ defaults: { ease: "power3.out" } })
                .from(".hero-badge", { y: 18, opacity: 0, duration: 0.6 })
                .from(".hero-title", { y: 34, opacity: 0, duration: 0.85 }, "-=0.35")
                .from(".hero-sub", { y: 22, opacity: 0, duration: 0.7 }, "-=0.5")
                .from(".hero-search", { y: 26, opacity: 0, duration: 0.7 }, "-=0.45");

            // Background drifts slower than the page (classic parallax)
            gsap.to(".hero-bg", {
                yPercent: 14,
                ease: "none",
                scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: 0.5 },
            });

            // Copy lifts away and fades as the hero leaves
            gsap.to(".hero-copy", {
                yPercent: -18,
                opacity: 0.15,
                ease: "none",
                scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: 0.5 },
            });
        }, root);

        return () => ctx.revert();
    }, []);

    useEffect(() => {
        api.get("/destinations")
            .then(({ data }) => setDestinations(data.data?.length ? data.data.slice(0, 12) : MOCK_DESTINATIONS))
            .catch(() => setDestinations(MOCK_DESTINATIONS))
            .finally(() => setLoadingDest(false));
    }, []);

    useEffect(() => {
        api.get("/packages?sort=-rating&limit=12")
            .then(({ data }) => setPackages(data.data?.length ? data.data : MOCK_PACKAGES))
            .catch(() => setPackages(MOCK_PACKAGES))
            .finally(() => setLoadingPkgs(false));
    }, []);

    const subscribe = async (e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
            toast.error("Please enter a valid email address");
            return;
        }
        setSubscribing(true);
        try {
            const { data } = await api.post("/newsletter", { email: email.trim() });
            toast.success(data.message);
            setEmail("");
        } catch (err) {
            toast.error(err.response?.data?.message || "Subscription failed — try again");
        } finally {
            setSubscribing(false);
        }
    };

    return (
        <div className="bg-white text-ink">

            {/* ══ 1. HERO ══════════════════════════════════════════ */}
            <section className="relative" ref={heroRef}>
                <div className="relative min-h-[78vh] flex items-center justify-center overflow-hidden">
                    {/* Parallax layer — scaled up so the drift never exposes an edge */}
                    <div
                        className="hero-bg absolute inset-0 -top-[8%] h-[116%] bg-cover bg-center will-change-transform"
                        style={{ backgroundImage: "url('/images/hero_section.jpg')" }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/45" />

                    <div className="hero-copy relative z-10 flex flex-col items-center text-center px-4 pb-24 pt-16 gap-6 max-w-4xl">
                        <span className="hero-badge inline-flex items-center gap-2 bg-white/15 backdrop-blur-md border border-white/25
                             text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full">
                            <Icon.Sparkle className="w-4 h-4 text-amber-300" />
                            Trusted by 10,000+ travellers
                        </span>

                        <h1 className="hero-title text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-[1.05]
                           tracking-tight drop-shadow-lg">
                            Not sure where to go?
                            <br />
                            <span className="text-brand-400">Perfect.</span>
                        </h1>

                        <p className="hero-sub text-white/90 text-base sm:text-lg max-w-xl leading-relaxed drop-shadow">
                            Hand-crafted packages, verified hotels and seamless booking —
                            from Himalayan passes to Maldivian lagoons.
                        </p>
                    </div>
                </div>

                {/* Floating search */}
                <div className="hero-search absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-full max-w-4xl px-4 z-20">
                    <SearchConsole />
                </div>
            </section>

            {/* ══ 2. TRUST BADGES ══════════════════════════════════ */}
            <section className="pt-32 sm:pt-24 pb-12 px-4 sm:px-6">
                <RevealGroup className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8"
                    stagger={0.09}>
                    {TRUST.map(({ icon: I, title, sub }) => (
                        <div key={title} className="flex items-start gap-3.5">
                            <div className="w-11 h-11 rounded-2xl bg-brand-50 flex items-center justify-center flex-shrink-0">
                                <I className="w-5 h-5 text-brand-500" />
                            </div>
                            <div>
                                <p className="font-bold text-ink text-sm leading-tight">{title}</p>
                                <p className="text-ink-soft text-xs mt-1">{sub}</p>
                            </div>
                        </div>
                    ))}
                </RevealGroup>
            </section>

            {/* ══ 2b. STATS BAND ═══════════════════════════════════ */}
            <section className="px-4 sm:px-6 pb-4">
                <RevealGroup preset="zoom" stagger={0.1}
                    className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {STATS.map(({ to, suffix, decimals, label }) => (
                        <div key={label}
                            className="bg-surface-soft/70 border border-line-soft rounded-3xl px-6 py-7 text-center">
                            <p className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
                                <CountUp to={to} suffix={suffix} decimals={decimals} />
                            </p>
                            <p className="text-ink-soft text-xs sm:text-sm mt-1.5">{label}</p>
                        </div>
                    ))}
                </RevealGroup>
            </section>

            {/* ══ 3. POPULAR DESTINATIONS ══════════════════════════ */}
            <section className="py-12 px-4 sm:px-6">
                <div className="max-w-7xl mx-auto">
                    <Reveal>
                        <SectionHead kicker="Top picks" title="Popular destinations"
                            link="/destinations" linkLabel="All destinations" />
                    </Reveal>
                    <RevealGroup stagger={0.05} duration={0.55}
                        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                        {loadingDest
                            ? Array.from({ length: 12 }, (_, i) => <DestinationCardSkeleton key={i} />)
                            : destinations.map((d) => <DestinationCard key={d._id} destination={d} />)}
                    </RevealGroup>
                </div>
            </section>

            {/* ══ 4. FEATURED PACKAGES ═════════════════════════════ */}
            <section className="py-12 px-4 sm:px-6 bg-surface-soft/60">
                <div className="max-w-7xl mx-auto">
                    <Reveal>
                        <SectionHead kicker="Top rated" title="Featured packages"
                            link="/packages" linkLabel="All packages" />
                    </Reveal>
                    <RevealGroup stagger={0.06}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-9">
                        {loadingPkgs
                            ? Array.from({ length: 8 }, (_, i) => <PackageCardSkeleton key={i} />)
                            : packages.map((p) => <PackageCard key={p._id} pkg={p} />)}
                    </RevealGroup>
                    <div className="sm:hidden mt-8 text-center">
                        <Link to="/packages"
                            className="inline-flex items-center gap-2 px-6 py-3 border border-ink rounded-full
                         text-sm font-bold text-ink cursor-pointer">
                            View all packages <Icon.ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ══ 5. TESTIMONIALS ══════════════════════════════════ */}
            <section className="py-16 px-4 sm:px-6">
                <div className="max-w-6xl mx-auto">
                    <Reveal>
                        <SectionHead kicker="Loved by travellers" title="Stories from the road" />
                    </Reveal>
                    <RevealGroup preset="blurUp" stagger={0.12} className="grid md:grid-cols-3 gap-5">
                        {TESTIMONIALS.map(({ name, place, rating, text, trip }) => (
                            <figure key={name}
                                className="bg-white border border-line-soft rounded-3xl p-6 flex flex-col gap-4
                           hover:shadow-card hover:-translate-y-1 transition-all duration-300">
                                <span className="flex items-center gap-0.5">
                                    {Array.from({ length: 5 }, (_, i) => (
                                        <Icon.Star key={i}
                                            className={`w-4 h-4 ${i < Math.round(rating) ? "text-amber-400" : "text-line"}`} />
                                    ))}
                                </span>
                                <blockquote className="text-sm text-ink-soft leading-relaxed flex-1">
                                    "{text}"
                                </blockquote>
                                <figcaption className="flex items-center gap-3 pt-2 border-t border-line-soft">
                                    <span className="w-10 h-10 rounded-full bg-ink text-white text-sm font-black
                                   flex items-center justify-center">
                                        {name[0]}
                                    </span>
                                    <div>
                                        <p className="text-sm font-bold text-ink">{name}</p>
                                        <p className="text-xs text-ink-faint">{place} · {trip}</p>
                                    </div>
                                </figcaption>
                            </figure>
                        ))}
                    </RevealGroup>
                </div>
            </section>

            {/* ══ 6. NEWSLETTER CTA ════════════════════════════════ */}
            <section className="px-4 sm:px-6 pb-20">
                <Reveal preset="zoom" duration={0.85}
                    className="max-w-6xl mx-auto relative rounded-[2.5rem] overflow-hidden">
                    <img src="/images/maldives_2.jpg" alt=""
                        className="absolute inset-0 w-full h-full object-cover"
                        onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30" />

                    <div className="relative z-10 px-6 sm:px-14 py-14 sm:py-16 max-w-xl">
                        <p className="text-brand-400 text-xs font-black uppercase tracking-widest mb-2">
                            Deals straight to your inbox
                        </p>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight mb-3">
                            Get secret fares & new-route alerts
                        </h2>
                        <p className="text-white/80 text-sm leading-relaxed mb-7">
                            One short email a week. Unsubscribe anytime — no spam, just wanderlust.
                        </p>

                        <form onSubmit={subscribe} className="flex flex-col sm:flex-row gap-3">
                            <div className="relative flex-1">
                                <Icon.Mail className="w-4 h-4 text-ink-faint absolute left-4 top-1/2 -translate-y-1/2" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    aria-label="Email for newsletter"
                                    className="w-full bg-white rounded-full pl-11 pr-4 py-3.5 text-sm text-ink
                             outline-none placeholder:text-ink-faint"
                                />
                            </div>
                            <button type="submit" disabled={subscribing}
                                className="flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600
                           text-white font-bold px-7 py-3.5 rounded-full transition-all active:scale-95
                           disabled:opacity-60 cursor-pointer whitespace-nowrap">
                                {subscribing ? <Icon.Spinner className="w-4 h-4" /> : <Icon.Send className="w-4 h-4" />}
                                Subscribe
                            </button>
                        </form>
                    </div>
                </Reveal>
            </section>
        </div>
    );
};

export default Home;
