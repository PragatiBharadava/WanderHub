// ============================================================
//  WanderHub — Admin Dashboard (Phase 8 + Phase 10 analytics)
//  URL     : /admin?tab=overview|bookings|users|packages|destinations|hotels
//  Data    : GET /admin/stats · /admin/analytics · /admin/users
//            GET /bookings · PATCH /bookings/:id/status
//            DELETE on packages/destinations/hotels/users/bookings
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import Icon from "../components/ui/Icons.jsx";

const fmt = (n) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const fmtCompact = (n) =>
    n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(0)}K` : `₹${n}`;

const fmtDate = (d) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const STATUS_STYLES = {
    confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    completed: "bg-sky-50 text-sky-700 border-sky-200",
    cancelled: "bg-red-50 text-red-600 border-red-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
};

const PAYMENT_STYLES = {
    paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-surface-soft text-ink-soft border-line",
    failed: "bg-red-50 text-red-600 border-red-200",
    refunded: "bg-violet-50 text-violet-700 border-violet-200",
};

const TABS = [
    { key: "overview", label: "Overview", icon: Icon.Chart },
    { key: "bookings", label: "Bookings", icon: Icon.Calendar },
    { key: "users", label: "Users", icon: Icon.Users },
    { key: "packages", label: "Packages", icon: Icon.Package },
    { key: "destinations", label: "Destinations", icon: Icon.Globe },
    { key: "hotels", label: "Hotels", icon: Icon.Hotel },
];

// ── Overview stat card ────────────────────────────────────────
const Stat = ({ icon: I, label, value, tint }) => (
    <div className="bg-white border border-line-soft rounded-2xl p-5 hover:shadow-float transition-shadow animate-fade-up">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${tint}`}>
            <I className="w-5 h-5" />
        </div>
        <p className="text-2xl font-extrabold text-ink tabular-nums leading-none">{value}</p>
        <p className="text-xs text-ink-soft mt-1.5">{label}</p>
    </div>
);

// ── SVG dual bar chart (bookings + revenue by month) ──────────
const MonthlyChart = ({ data }) => {
    const [mode, setMode] = useState("revenue");
    const values = data.map((d) => (mode === "revenue" ? d.revenue : d.bookings));
    const max = Math.max(...values, 1);
    const W = 720, H = 220, PAD = 8;
    const bw = (W - PAD * 2) / data.length;

    return (
        <div className="bg-white border border-line-soft rounded-3xl p-6 animate-fade-up">
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <h3 className="font-extrabold text-ink">Monthly performance</h3>
                <div className="flex rounded-full border border-line p-0.5">
                    {["revenue", "bookings"].map((m) => (
                        <button key={m} onClick={() => setMode(m)}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-all cursor-pointer
                ${mode === m ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}>
                            {m}
                        </button>
                    ))}
                </div>
            </div>

            <div className="overflow-x-auto">
                <svg viewBox={`0 0 ${W} ${H + 30}`} className="w-full min-w-[560px]" role="img"
                    aria-label={`Bar chart of monthly ${mode}`}>
                    {/* Gridlines */}
                    {[0.25, 0.5, 0.75, 1].map((f) => (
                        <line key={f} x1={PAD} x2={W - PAD} y1={H - H * f} y2={H - H * f}
                            stroke="#EBEBEB" strokeWidth="1" />
                    ))}
                    {/* Bars */}
                    {data.map((d, i) => {
                        const v = mode === "revenue" ? d.revenue : d.bookings;
                        const h = Math.max((v / max) * (H - 20), v > 0 ? 4 : 0);
                        return (
                            <g key={i}>
                                <rect
                                    x={PAD + i * bw + bw * 0.18}
                                    y={H - h}
                                    width={bw * 0.64}
                                    height={h}
                                    rx="6"
                                    fill={i === data.length - 1 ? "#FF385C" : "#FFC6D0"}
                                    className="transition-all duration-300"
                                >
                                    <title>{`${d.label}: ${mode === "revenue" ? fmt(v) : `${v} bookings`}`}</title>
                                </rect>
                                {/* Value label */}
                                {v > 0 && (
                                    <text x={PAD + i * bw + bw / 2} y={H - h - 6} textAnchor="middle"
                                        fontSize="10" fontWeight="700" fill="#717171">
                                        {mode === "revenue" ? fmtCompact(v) : v}
                                    </text>
                                )}
                                {/* Month label */}
                                <text x={PAD + i * bw + bw / 2} y={H + 18} textAnchor="middle"
                                    fontSize="10" fill="#B0B0B0">
                                    {d.label.split(" ")[0]}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>
        </div>
    );
};

// ── Generic management table shell ────────────────────────────
const Table = ({ head, children }) => (
    <div className="bg-white border border-line-soft rounded-3xl overflow-hidden animate-fade-up">
        <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
                <thead>
                    <tr className="bg-surface-soft text-left">
                        {head.map((h) => (
                            <th key={h} className="px-5 py-3.5 text-xs font-black text-ink-soft uppercase tracking-wide">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">{children}</tbody>
            </table>
        </div>
    </div>
);

// Confirm-then-act delete button (two-tap safety)
const DangerButton = ({ onConfirm, label = "Delete", icon: I = Icon.Trash }) => {
    const [arm, setArm] = useState(false);
    useEffect(() => {
        if (!arm) return;
        const t = setTimeout(() => setArm(false), 3000);
        return () => clearTimeout(t);
    }, [arm]);
    return arm ? (
        <button onClick={onConfirm}
            className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-lg
                 transition-colors cursor-pointer">
            Confirm?
        </button>
    ) : (
        <button onClick={() => setArm(true)} aria-label={label}
            className="p-2 text-ink-faint hover:text-red-500 transition-colors cursor-pointer">
            <I className="w-4 h-4" />
        </button>
    );
};

// ============================================================
//  Phase 11 — Admin content management (create forms)
//  POST /api/packages · /api/destinations · /api/hotels
//  All three are already admin-gated server-side (auth+adminOnly),
//  so nothing on the backend changes for this.
//
//  NOTE: Multer image upload is not wired yet, so images are typed
//  as static paths (e.g. /images/goa.jpg) — the same convention
//  seed.js and everything under frontend/public/images uses.
// ============================================================

// Shared enum — matches Package.category and Destination.popularTag
const CATEGORY_VALUES = [
    "Beach", "Adventure", "Luxury", "Family",
    "International", "Domestic", "Hill Station", "Wildlife", "Cultural",
];

const ENTITY = {
    packages: { endpoint: "/packages", noun: "Package" },
    destinations: { endpoint: "/destinations", noun: "Destination" },
    hotels: { endpoint: "/hotels", noun: "Hotel" },
};

const EMPTY_FORM = {
    packages: {
        title: "", destinationId: "", category: "Beach", price: "", duration: "",
        images: "", included: "", excluded: "", hotelIds: [], travelPlan: [],
    },
    destinations: { name: "", description: "", popularTag: "Domestic", images: "", bestSeasonToVisit: "" },
    hotels: { name: "", location: "", price: "", stars: "3", images: "", facilities: "" },
};

// "a, b\nc" → ["a","b","c"]
const toList = (s) =>
    String(s).split(/[\n,]/).map((x) => x.trim()).filter(Boolean);

const fieldCls =
    `w-full border border-line rounded-xl px-3.5 py-2.5 text-sm text-ink bg-white outline-none
     focus:border-ink focus:ring-2 focus:ring-ink/10 transition-all placeholder:text-ink-faint`;

// Module scope on purpose: a component declared inside a form would
// get a fresh identity every render and blur the input on each keystroke.
const FormField = ({ id, label, required, hint, error, children }) => (
    <div>
        <label htmlFor={id}
            className="flex items-center gap-1 text-xs font-black text-ink uppercase tracking-wide mb-1.5">
            {label}
            {required && <span className="text-brand-500" aria-hidden>*</span>}
        </label>
        {children}
        {error
            ? <p className="text-brand-600 text-xs mt-1.5">{error}</p>
            : hint && <p className="text-[11px] text-ink-faint mt-1.5">{hint}</p>}
    </div>
);

// ── Modal shell (mirrors the Packages filters sheet) ──────────
const AdminModal = ({ title, subtitle, onClose, children }) => {
    useEffect(() => {
        const onEsc = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onEsc);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onEsc);
            document.body.style.overflow = "";
        };
    }, [onClose]);

    return (
        <>
            {/* Single wrapper: backdrop + flex centering */}
            <div
                className="fixed inset-0 z-50 bg-black/50 animate-fade-in
                           flex items-end sm:items-center justify-center
                           p-0 sm:p-6"
                onClick={onClose}
                aria-hidden
            >
                <div
                    role="dialog" aria-modal="true" aria-label={title}
                    className="w-full sm:w-[600px] bg-white shadow-card flex flex-col animate-zoom-in
                           rounded-t-3xl max-h-[92vh]
                           sm:rounded-3xl sm:max-h-[88vh]"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-line-soft flex-shrink-0">
                        <div>
                            <h2 className="font-extrabold text-ink text-lg leading-tight">{title}</h2>
                            {subtitle && <p className="text-xs text-ink-soft mt-0.5">{subtitle}</p>}
                        </div>
                        <button onClick={onClose} aria-label="Close"
                            className="p-1.5 hover:bg-surface-soft rounded-full transition-colors cursor-pointer flex-shrink-0">
                            <Icon.Close className="w-5 h-5 text-ink" />
                        </button>
                    </div>
                    {children}
                </div>
            </div>
        </>
    );
};

const ItineraryBuilder = ({ days, onChange }) => (
    <div className="space-y-3">
        {days.map((d, i) => (
            <div key={i} className="border border-line-soft rounded-2xl p-3.5 bg-surface-soft/50">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black text-ink">Day {i + 1}</span>
                    <button type="button" aria-label={`Remove day ${i + 1}`}
                        onClick={() => onChange(days.filter((_, x) => x !== i))}
                        className="p-1 text-ink-faint hover:text-red-500 transition-colors cursor-pointer">
                        <Icon.Trash className="w-3.5 h-3.5" />
                    </button>
                </div>
                <input
                    type="text" value={d.title} placeholder="Arrival & beach sunset"
                    aria-label={`Day ${i + 1} title`}
                    onChange={(e) =>
                        onChange(days.map((x, xi) => (xi === i ? { ...x, title: e.target.value } : x)))}
                    className={`${fieldCls} mb-2`}
                />
                <textarea
                    rows={2} value={d.description} placeholder="What happens on this day (optional)"
                    aria-label={`Day ${i + 1} description`}
                    onChange={(e) =>
                        onChange(days.map((x, xi) => (xi === i ? { ...x, description: e.target.value } : x)))}
                    className={`${fieldCls} resize-none`}
                />
            </div>
        ))}
        <button type="button"
            onClick={() => onChange([...days, { title: "", description: "" }])}
            className="flex items-center gap-1.5 text-sm font-bold text-ink border border-line rounded-xl
                 px-4 py-2.5 hover:border-ink hover:bg-surface-soft transition-all cursor-pointer">
            <Icon.Plus className="w-4 h-4" />
            Add day {days.length + 1}
        </button>
    </div>
);

// ============================================================
//  Create modal — one component, three entity shapes
// ============================================================
const CreateModal = ({ kind, onClose, onCreated }) => {
    const toast = useToast();
    const [form, setForm] = useState(() => ({ ...EMPTY_FORM[kind] }));
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [refs, setRefs] = useState({ destinations: [], hotels: [] });
    const [loadingRefs, setLoadingRefs] = useState(kind === "packages");

    // A package references a destination and (optionally) hotels,
    // so the form needs the live lists to pick from.
    useEffect(() => {
        if (kind !== "packages") return;
        let alive = true;
        Promise.all([api.get("/destinations"), api.get("/hotels")])
            .then(([d, h]) => {
                if (!alive) return;
                setRefs({ destinations: d.data.data ?? [], hotels: h.data.data ?? [] });
            })
            .catch(() => toast.error("Couldn't load destinations and hotels for this form"))
            .finally(() => alive && setLoadingRefs(false));
        return () => { alive = false; };
    }, [kind, toast]);

    const set = (name, value) => {
        setForm((f) => ({ ...f, [name]: value }));
        setErrors((e) => ({ ...e, [name]: "" }));
    };

    const validate = () => {
        const e = {};
        const num = (v) => v !== "" && Number(v) >= 0;

        if (kind === "destinations") {
            if (!form.name.trim()) e.name = "Name is required";
            if (!form.description.trim()) e.description = "Description is required";
        }
        if (kind === "hotels") {
            if (!form.name.trim()) e.name = "Hotel name is required";
            if (!form.location.trim()) e.location = "Location is required";
            if (!num(form.price)) e.price = "Enter a valid nightly price";
        }
        if (kind === "packages") {
            if (!form.title.trim()) e.title = "Title is required";
            if (!form.destinationId) e.destinationId = "Pick a destination";
            if (!num(form.price)) e.price = "Enter a valid price";
            if (!form.duration || Number(form.duration) < 1) e.duration = "At least 1 day";
        }
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const buildPayload = () => {
        if (kind === "destinations") {
            return {
                name: form.name.trim(),
                description: form.description.trim(),
                bestSeasonToVisit: form.bestSeasonToVisit.trim(),
                popularTag: form.popularTag,
                images: toList(form.images),
            };
        }
        if (kind === "hotels") {
            return {
                name: form.name.trim(),
                location: form.location.trim(),
                price: Number(form.price),
                stars: Number(form.stars),
                images: toList(form.images),
                facilities: toList(form.facilities),
            };
        }
        return {
            title: form.title.trim(),
            destinationId: form.destinationId,
            category: form.category,
            price: Number(form.price),
            duration: Number(form.duration),
            images: toList(form.images),
            included: toList(form.included),
            excluded: toList(form.excluded),
            hotelIds: form.hotelIds,
            // Drop blank rows, then renumber so days are always 1..n
            travelPlan: form.travelPlan
                .filter((d) => d.title.trim())
                .map((d, i) => ({
                    day: i + 1,
                    title: d.title.trim(),
                    description: d.description.trim(),
                })),
        };
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!validate()) return;
        setSaving(true);
        try {
            await api.post(ENTITY[kind].endpoint, buildPayload());
            toast.success(`${ENTITY[kind].noun} created`);
            onCreated();
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.message || `Could not create ${ENTITY[kind].noun.toLowerCase()}`);
        } finally {
            setSaving(false);
        }
    };

    const toggleHotel = (id) =>
        setForm((f) => ({
            ...f,
            hotelIds: f.hotelIds.includes(id)
                ? f.hotelIds.filter((x) => x !== id)
                : [...f.hotelIds, id],
        }));

    return (
        <AdminModal
            title={`Add ${ENTITY[kind].noun.toLowerCase()}`}
            subtitle="Images are static paths for now — e.g. /images/goa.jpg"
            onClose={onClose}
        >
            <form onSubmit={submit} noValidate className="flex flex-col min-h-0 flex-1">
                <div className="px-6 py-5 space-y-5 overflow-y-auto">

                    {/* ══ DESTINATION ══════════════════════════════ */}
                    {kind === "destinations" && (
                        <>
                            <FormField id="d-name" label="Name" required error={errors.name}>
                                <input id="d-name" type="text" value={form.name}
                                    onChange={(e) => set("name", e.target.value)}
                                    placeholder="Santorini" className={fieldCls} />
                            </FormField>

                            <FormField id="d-desc" label="Description" required error={errors.description}>
                                <textarea id="d-desc" rows={4} value={form.description}
                                    onChange={(e) => set("description", e.target.value)}
                                    placeholder="Whitewashed cliffside villages above a flooded caldera…"
                                    className={`${fieldCls} resize-none`} />
                            </FormField>

                            <FormField id="d-season" label="Best season to visit"
                                hint="Describe ideal months, expected weather, and why — e.g. avoiding monsoon, catching a festival.">
                                <textarea id="d-season" rows={4} value={form.bestSeasonToVisit}
                                    onChange={(e) => set("bestSeasonToVisit", e.target.value)}
                                    placeholder="October to March is ideal — the monsoon retreats, temperatures are comfortable…"
                                    className={`${fieldCls} resize-none`} />
                            </FormField>

                            <FormField id="d-tag" label="Popular tag">
                                <select id="d-tag" value={form.popularTag}
                                    onChange={(e) => set("popularTag", e.target.value)}
                                    className={`${fieldCls} cursor-pointer`}>
                                    {CATEGORY_VALUES.map((c) => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </FormField>

                            <FormField id="d-img" label="Images"
                                hint="One path per line, or comma-separated. First one is the cover.">
                                <textarea id="d-img" rows={3} value={form.images}
                                    onChange={(e) => set("images", e.target.value)}
                                    placeholder={"/images/greece.jpg\n/images/greece_2.jpg"}
                                    className={`${fieldCls} resize-none font-mono text-xs`} />
                            </FormField>
                        </>
                    )}

                    {/* ══ HOTEL ════════════════════════════════════ */}
                    {kind === "hotels" && (
                        <>
                            <FormField id="h-name" label="Hotel name" required error={errors.name}>
                                <input id="h-name" type="text" value={form.name}
                                    onChange={(e) => set("name", e.target.value)}
                                    placeholder="The Leela Palace" className={fieldCls} />
                            </FormField>

                            <FormField id="h-loc" label="Location" required error={errors.location}>
                                <input id="h-loc" type="text" value={form.location}
                                    onChange={(e) => set("location", e.target.value)}
                                    placeholder="Candolim, North Goa" className={fieldCls} />
                            </FormField>

                            <div className="grid grid-cols-2 gap-4">
                                <FormField id="h-price" label="Price / night (₹)" required error={errors.price}
                                    hint="Above ₹5,000 counts as premium">
                                    <input id="h-price" type="number" min="0" value={form.price}
                                        onChange={(e) => set("price", e.target.value)}
                                        placeholder="7500" className={fieldCls} />
                                </FormField>

                                <FormField id="h-stars" label="Star rating">
                                    <select id="h-stars" value={form.stars}
                                        onChange={(e) => set("stars", e.target.value)}
                                        className={`${fieldCls} cursor-pointer`}>
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <option key={s} value={s}>{s} star{s > 1 ? "s" : ""}</option>
                                        ))}
                                    </select>
                                </FormField>
                            </div>

                            <FormField id="h-fac" label="Facilities"
                                hint="Comma-separated — WiFi, Pool, Spa, Parking">
                                <input id="h-fac" type="text" value={form.facilities}
                                    onChange={(e) => set("facilities", e.target.value)}
                                    placeholder="WiFi, Pool, Spa, Breakfast" className={fieldCls} />
                            </FormField>

                            <FormField id="h-img" label="Images" hint="One path per line, or comma-separated.">
                                <textarea id="h-img" rows={3} value={form.images}
                                    onChange={(e) => set("images", e.target.value)}
                                    placeholder={"/images/goa.jpg\n/images/goa_2.jpg"}
                                    className={`${fieldCls} resize-none font-mono text-xs`} />
                            </FormField>
                        </>
                    )}

                    {/* ══ PACKAGE ══════════════════════════════════ */}
                    {kind === "packages" && (
                        <>
                            <FormField id="p-title" label="Title" required error={errors.title}>
                                <input id="p-title" type="text" value={form.title}
                                    onChange={(e) => set("title", e.target.value)}
                                    placeholder="Goa Beach Bliss — Sun, Sand & Nightlife" className={fieldCls} />
                            </FormField>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <FormField id="p-dest" label="Destination" required error={errors.destinationId}>
                                    <select id="p-dest" value={form.destinationId} disabled={loadingRefs}
                                        onChange={(e) => set("destinationId", e.target.value)}
                                        className={`${fieldCls} cursor-pointer disabled:opacity-60`}>
                                        <option value="">
                                            {loadingRefs ? "Loading…" : "Select a destination"}
                                        </option>
                                        {refs.destinations.map((d) => (
                                            <option key={d._id} value={d._id}>{d.name}</option>
                                        ))}
                                    </select>
                                </FormField>

                                <FormField id="p-cat" label="Category" required>
                                    <select id="p-cat" value={form.category}
                                        onChange={(e) => set("category", e.target.value)}
                                        className={`${fieldCls} cursor-pointer`}>
                                        {CATEGORY_VALUES.map((c) => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </FormField>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <FormField id="p-price" label="Price / person (₹)" required error={errors.price}>
                                    <input id="p-price" type="number" min="0" value={form.price}
                                        onChange={(e) => set("price", e.target.value)}
                                        placeholder="12999" className={fieldCls} />
                                </FormField>

                                <FormField id="p-dur" label="Duration (days)" required error={errors.duration}>
                                    <input id="p-dur" type="number" min="1" max="30" value={form.duration}
                                        onChange={(e) => set("duration", e.target.value)}
                                        placeholder="5" className={fieldCls} />
                                </FormField>
                            </div>

                            <FormField id="p-img" label="Images"
                                hint="One path per line. The first becomes the card cover; add 3+ for the carousel.">
                                <textarea id="p-img" rows={3} value={form.images}
                                    onChange={(e) => set("images", e.target.value)}
                                    placeholder={"/images/goa_2.jpg\n/images/goa.png\n/images/goa.jpg"}
                                    className={`${fieldCls} resize-none font-mono text-xs`} />
                            </FormField>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <FormField id="p-inc" label="Included" hint="Comma-separated">
                                    <textarea id="p-inc" rows={2} value={form.included}
                                        onChange={(e) => set("included", e.target.value)}
                                        placeholder="Flights, Hotel, Breakfast"
                                        className={`${fieldCls} resize-none`} />
                                </FormField>
                                <FormField id="p-exc" label="Excluded" hint="Comma-separated">
                                    <textarea id="p-exc" rows={2} value={form.excluded}
                                        onChange={(e) => set("excluded", e.target.value)}
                                        placeholder="Visa, Travel insurance"
                                        className={`${fieldCls} resize-none`} />
                                </FormField>
                            </div>

                            {/* Hotel picker */}
                            <div>
                                <span className="block text-xs font-black text-ink uppercase tracking-wide mb-1.5">
                                    Hotels offered
                                </span>
                                <p className="text-[11px] text-ink-faint mb-2">
                                    Travellers pick one of these at checkout. Premium stays add ₹2,000/person.
                                </p>
                                {loadingRefs ? (
                                    <div className="skeleton h-24 rounded-2xl" />
                                ) : refs.hotels.length === 0 ? (
                                    <p className="text-sm text-ink-soft border border-line-soft rounded-2xl px-4 py-3">
                                        No hotels yet — add one from the Hotels tab first.
                                    </p>
                                ) : (
                                    <div className="border border-line-soft rounded-2xl max-h-44 overflow-y-auto divide-y divide-line-soft">
                                        {refs.hotels.map((h) => (
                                            <label key={h._id}
                                                className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-surface-soft
                                     cursor-pointer transition-colors">
                                                <input type="checkbox" checked={form.hotelIds.includes(h._id)}
                                                    onChange={() => toggleHotel(h._id)}
                                                    className="w-4 h-4 accent-brand-500 cursor-pointer flex-shrink-0" />
                                                <span className="flex-1 min-w-0">
                                                    <span className="block text-sm font-semibold text-ink truncate">{h.name}</span>
                                                    <span className="block text-xs text-ink-faint truncate">
                                                        {h.location} · {h.stars}★ · {fmt(h.price)}/night
                                                    </span>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Itinerary */}
                            <div>
                                <span className="block text-xs font-black text-ink uppercase tracking-wide mb-1.5">
                                    Day-by-day itinerary
                                </span>
                                <p className="text-[11px] text-ink-faint mb-2.5">
                                    Optional. Shown as a timeline on the package page.
                                </p>
                                <ItineraryBuilder days={form.travelPlan}
                                    onChange={(days) => set("travelPlan", days)} />
                            </div>
                        </>
                    )}
                </div>

                {/* Sticky footer */}
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-line-soft
                        bg-white flex-shrink-0">
                    <button type="button" onClick={onClose}
                        className="px-5 py-2.5 text-sm font-bold text-ink rounded-xl hover:bg-surface-soft
                       transition-colors cursor-pointer">
                        Cancel
                    </button>
                    <button type="submit" disabled={saving}
                        className="flex items-center gap-2 px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white
                       text-sm font-bold rounded-xl transition-all active:scale-[0.98]
                       disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer">
                        {saving ? <Icon.Spinner className="w-4 h-4" /> : <Icon.Plus className="w-4 h-4" />}
                        {saving ? "Saving…" : `Create ${ENTITY[kind].noun.toLowerCase()}`}
                    </button>
                </div>
            </form>
        </AdminModal>
    );
};

// ── "Add new" header above a management table ─────────────────
const TableHeader = ({ title, count, onAdd, addLabel }) => (
    <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
        <p className="text-sm text-ink-soft" aria-live="polite">
            <span className="font-bold text-ink">{count}</span> {title}
        </p>
        <button onClick={onAdd}
            className="flex items-center gap-2 px-5 py-2.5 bg-ink hover:bg-black text-white text-sm
                 font-bold rounded-xl transition-all active:scale-[0.98] cursor-pointer">
            <Icon.Plus className="w-4 h-4" />
            {addLabel}
        </button>
    </div>
);

// ============================================================
//  Admin Dashboard
// ============================================================
const AdminDashboard = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const toast = useToast();

    const tab = searchParams.get("tab") || "overview";
    const setTab = (t) => setSearchParams(t === "overview" ? {} : { tab: t });

    const [stats, setStats] = useState(null);
    const [analytics, setAnalytics] = useState(null);
    const [rows, setRows] = useState([]);          // current tab's table data
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    // Which "Add new" modal is open: "packages" | "destinations" | "hotels" | null
    const [createKind, setCreateKind] = useState(null);

    // ── Loaders per tab ────────────────────────────────────────
    const loadOverview = useCallback(async () => {
        setLoading(true);
        try {
            const [s, a] = await Promise.all([api.get("/admin/stats"), api.get("/admin/analytics")]);
            setStats(s.data.data);
            setAnalytics(a.data.data);
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to load admin stats");
        } finally {
            setLoading(false);
        }
    }, [toast]);

    const loadTab = useCallback(async (t, q = "") => {
        setLoading(true);
        try {
            let url;
            switch (t) {
                case "bookings": url = "/bookings?limit=50"; break;
                case "users": url = `/admin/users?limit=50${q ? `&search=${encodeURIComponent(q)}` : ""}`; break;
                case "packages": url = "/packages?limit=50&sort=-createdAt"; break;
                case "destinations": url = "/destinations"; break;
                case "hotels": url = "/hotels"; break;
                default: return;
            }
            const { data } = await api.get(url);
            setRows(data.data ?? []);
        } catch (err) {
            toast.error(err.response?.data?.message || `Failed to load ${t}`);
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        if (tab === "overview") loadOverview();
        else loadTab(tab);
        setSearch("");
    }, [tab, loadOverview, loadTab]);

    // ── Actions ────────────────────────────────────────────────
    const setBookingStatus = async (id, status) => {
        try {
            await api.patch(`/bookings/${id}/status`, { status });
            setRows((r) => r.map((x) => (x._id === id ? { ...x, status } : x)));
            toast.success(`Booking marked ${status}`);
        } catch (err) {
            toast.error(err.response?.data?.message || "Update failed");
        }
    };

    const del = async (kind, id) => {
        const urls = {
            bookings: `/bookings/${id}`,
            users: `/admin/users/${id}`,
            packages: `/packages/${id}`,
            destinations: `/destinations/${id}`,
            hotels: `/hotels/${id}`,
        };
        try {
            await api.delete(urls[kind]);
            setRows((r) => r.filter((x) => x._id !== id));
            toast.success("Deleted");
        } catch (err) {
            toast.error(err.response?.data?.message || "Delete failed");
        }
    };

    const toggleBlock = async (id) => {
        try {
            const { data } = await api.patch(`/admin/users/${id}/block`);
            setRows((r) => r.map((x) => (x._id === id ? { ...x, isActive: data.data.isActive } : x)));
            toast.success(data.message);
        } catch (err) {
            toast.error(err.response?.data?.message || "Action failed");
        }
    };

    return (
        <div className="min-h-screen bg-surface-soft/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">

                {/* Header */}
                <div className="mb-8">
                    <p className="text-brand-600 text-xs font-black uppercase tracking-widest mb-1">Admin panel</p>
                    <h1 className="text-3xl font-extrabold text-ink">WanderHub Control Center</h1>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-line mb-8" role="tablist">
                    {TABS.map(({ key, label, icon: I }) => (
                        <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                            className={`flex items-center gap-2 px-5 py-3.5 text-sm font-bold whitespace-nowrap border-b-2
                          -mb-px transition-all cursor-pointer
                ${tab === key ? "border-ink text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}>
                            <I className="w-4 h-4" />{label}
                        </button>
                    ))}
                </div>

                {/* ══ OVERVIEW ═════════════════════════════════════ */}
                {tab === "overview" && (
                    loading || !stats ? (
                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                            {Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
                        </div>
                    ) : (
                        <div className="space-y-8">
                            {/* Stat cards */}
                            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                                <Stat icon={Icon.Users} label="Registered users" value={stats.counts.users} tint="bg-sky-50 text-sky-600" />
                                <Stat icon={Icon.Package} label="Packages" value={stats.counts.packages} tint="bg-brand-50 text-brand-500" />
                                <Stat icon={Icon.Hotel} label="Hotels" value={stats.counts.hotels} tint="bg-amber-50 text-amber-600" />
                                <Stat icon={Icon.Calendar} label="Total bookings" value={stats.counts.bookings} tint="bg-emerald-50 text-emerald-600" />
                                <Stat icon={Icon.Wallet} label="Revenue" value={fmtCompact(stats.revenue)} tint="bg-violet-50 text-violet-600" />
                            </div>

                            {/* Chart */}
                            {analytics && <MonthlyChart data={analytics.monthly} />}

                            <div className="grid lg:grid-cols-2 gap-6">
                                {/* Popular packages */}
                                <div className="bg-white border border-line-soft rounded-3xl p-6 animate-fade-up">
                                    <h3 className="font-extrabold text-ink mb-4">Most-booked packages</h3>
                                    {analytics?.popularPackages?.length ? (
                                        <ol className="space-y-3">
                                            {analytics.popularPackages.map((p, i) => (
                                                <li key={p._id} className="flex items-center gap-3">
                                                    <span className="w-6 text-sm font-black text-ink-faint">#{i + 1}</span>
                                                    <img src={p.image || "/images/hero_section.jpg"} alt=""
                                                        className="w-11 h-11 rounded-xl object-cover flex-shrink-0"
                                                        onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-bold text-ink truncate">{p.title}</p>
                                                        <p className="text-xs text-ink-soft">{p.bookings} bookings · {fmtCompact(p.revenue)}</p>
                                                    </div>
                                                    <span className="flex items-center gap-1 text-xs font-bold text-ink">
                                                        <Icon.Star className="w-3.5 h-3.5" />{Number(p.rating).toFixed(1)}
                                                    </span>
                                                </li>
                                            ))}
                                        </ol>
                                    ) : <p className="text-sm text-ink-soft">No booking data yet.</p>}
                                </div>

                                {/* Popular destinations + status breakdown */}
                                <div className="space-y-6">
                                    <div className="bg-white border border-line-soft rounded-3xl p-6 animate-fade-up">
                                        <h3 className="font-extrabold text-ink mb-4">Top destinations</h3>
                                        {analytics?.popularDestinations?.length ? (
                                            <div className="space-y-3">
                                                {analytics.popularDestinations.map((d) => {
                                                    const maxB = analytics.popularDestinations[0].bookings || 1;
                                                    return (
                                                        <div key={d._id}>
                                                            <div className="flex items-center justify-between text-sm mb-1">
                                                                <span className="font-bold text-ink">{d.name}</span>
                                                                <span className="text-ink-soft text-xs">{d.bookings} trips</span>
                                                            </div>
                                                            <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
                                                                <div className="h-full bg-brand-400 rounded-full transition-all duration-500"
                                                                    style={{ width: `${(d.bookings / maxB) * 100}%` }} />
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : <p className="text-sm text-ink-soft">No data yet.</p>}
                                    </div>

                                    <div className="bg-white border border-line-soft rounded-3xl p-6 animate-fade-up">
                                        <h3 className="font-extrabold text-ink mb-4">Booking status</h3>
                                        <div className="flex flex-wrap gap-2.5">
                                            {Object.entries(analytics?.statusBreakdown ?? {}).map(([k, v]) => (
                                                <span key={k}
                                                    className={`text-xs font-bold border px-3 py-1.5 rounded-full ${STATUS_STYLES[k] ?? "bg-surface-soft text-ink-soft border-line"}`}>
                                                    {k}: {v}
                                                </span>
                                            ))}
                                            <span className="text-xs font-bold border border-line bg-white text-ink px-3 py-1.5 rounded-full flex items-center gap-1">
                                                <Icon.Star className="w-3 h-3" /> avg {analytics?.avgRating ?? 0}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Recent bookings mini-table */}
                            <div className="animate-fade-up">
                                <h3 className="font-extrabold text-ink mb-4">Recent bookings</h3>
                                <Table head={["Ref", "Traveller", "Package", "Date", "Amount", "Status"]}>
                                    {stats.recentBookings.map((b) => (
                                        <tr key={b._id} className="hover:bg-surface-soft/60">
                                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-ink">{b.bookingRef}</td>
                                            <td className="px-5 py-3.5 text-ink">{b.userId?.name ?? "—"}</td>
                                            <td className="px-5 py-3.5 text-ink-soft max-w-[200px] truncate">{b.packageId?.title ?? "—"}</td>
                                            <td className="px-5 py-3.5 text-ink-soft whitespace-nowrap">{fmtDate(b.travelDate)}</td>
                                            <td className="px-5 py-3.5 font-bold text-ink">{fmt(b.totalPrice)}</td>
                                            <td className="px-5 py-3.5">
                                                <span className={`text-[10px] font-black uppercase border px-2 py-0.5 rounded-full ${STATUS_STYLES[b.status]}`}>
                                                    {b.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </Table>
                            </div>
                        </div>
                    )
                )}

                {/* ══ BOOKINGS ═════════════════════════════════════ */}
                {tab === "bookings" && (
                    loading ? <div className="skeleton h-96 rounded-3xl" /> : (
                        <Table head={["Ref", "Traveller", "Package", "Travel date", "Amount", "Payment", "Status", "Actions"]}>
                            {rows.map((b) => (
                                <tr key={b._id} className="hover:bg-surface-soft/60">
                                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-ink">{b.bookingRef}</td>
                                    <td className="px-5 py-3.5">
                                        <p className="text-ink font-semibold">{b.userId?.name ?? "—"}</p>
                                        <p className="text-xs text-ink-faint">{b.contactEmail}</p>
                                    </td>
                                    <td className="px-5 py-3.5 text-ink-soft max-w-[180px] truncate">{b.packageId?.title ?? "—"}</td>
                                    <td className="px-5 py-3.5 text-ink-soft whitespace-nowrap">{fmtDate(b.travelDate)}</td>
                                    <td className="px-5 py-3.5 font-bold text-ink">{fmt(b.totalPrice)}</td>
                                    <td className="px-5 py-3.5">
                                        <span className={`text-[10px] font-black uppercase border px-2 py-0.5 rounded-full
                                ${PAYMENT_STYLES[b.payment?.status ?? "pending"]}`}
                                            title={b.payment?.paymentId ?? "No payment yet"}>
                                            {b.payment?.status ?? "pending"}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <select
                                            value={b.status}
                                            onChange={(e) => setBookingStatus(b._id, e.target.value)}
                                            aria-label={`Status for ${b.bookingRef}`}
                                            className={`text-xs font-bold border rounded-lg px-2 py-1.5 outline-none cursor-pointer
                                  ${STATUS_STYLES[b.status]}`}
                                        >
                                            {["pending", "confirmed", "completed", "cancelled"].map((s) => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <DangerButton onConfirm={() => del("bookings", b._id)} />
                                    </td>
                                </tr>
                            ))}
                        </Table>
                    )
                )}

                {/* ══ USERS ════════════════════════════════════════ */}
                {tab === "users" && (
                    <div className="space-y-4">
                        <form onSubmit={(e) => { e.preventDefault(); loadTab("users", search); }}
                            className="relative max-w-sm">
                            <Icon.Search className="w-4 h-4 text-ink-faint absolute left-4 top-1/2 -translate-y-1/2" />
                            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search name or email…" aria-label="Search users"
                                className="w-full border border-line rounded-full pl-11 pr-4 py-3 text-sm text-ink bg-white
                           outline-none focus:border-ink transition-colors" />
                        </form>
                        {loading ? <div className="skeleton h-96 rounded-3xl" /> : (
                            <Table head={["User", "Role", "Verified", "Status", "Joined", "Actions"]}>
                                {rows.map((u) => (
                                    <tr key={u._id} className="hover:bg-surface-soft/60">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <span className="w-9 h-9 rounded-full bg-ink text-white text-xs font-black
                                         flex items-center justify-center flex-shrink-0">
                                                    {(u.name ?? "?")[0].toUpperCase()}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="text-ink font-semibold truncate">{u.name}</p>
                                                    <p className="text-xs text-ink-faint truncate">{u.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border
                                ${u.role === "admin" ? "bg-violet-50 text-violet-700 border-violet-200" : "bg-surface-soft text-ink-soft border-line"}`}>
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            {u.isVerified
                                                ? <Icon.CheckCircle className="w-5 h-5 text-emerald-500" aria-label="Verified" />
                                                : <Icon.Clock className="w-5 h-5 text-amber-400" aria-label="Pending verification" />}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className={`text-xs font-bold ${u.isActive ? "text-emerald-600" : "text-red-500"}`}>
                                                {u.isActive ? "Active" : "Blocked"}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-ink-soft text-xs whitespace-nowrap">{fmtDate(u.createdAt)}</td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-1">
                                                {u.role !== "admin" && (
                                                    <>
                                                        <button onClick={() => toggleBlock(u._id)}
                                                            aria-label={u.isActive ? "Block user" : "Unblock user"}
                                                            title={u.isActive ? "Block" : "Unblock"}
                                                            className={`p-2 transition-colors cursor-pointer
                                        ${u.isActive ? "text-ink-faint hover:text-amber-500" : "text-amber-500 hover:text-emerald-600"}`}>
                                                            <Icon.Ban className="w-4 h-4" />
                                                        </button>
                                                        <DangerButton onConfirm={() => del("users", u._id)} />
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </Table>
                        )}
                    </div>
                )}

                {/* ══ PACKAGES ═════════════════════════════════════ */}
                {tab === "packages" && (
                    <div>
                        <TableHeader title="packages" addLabel="Add package"
                            count={loading ? "…" : rows.length}
                            onAdd={() => setCreateKind("packages")} />
                        {loading ? <div className="skeleton h-96 rounded-3xl" /> : (
                            <Table head={["Package", "Category", "Price", "Days", "Rating", "Actions"]}>
                                {rows.map((p) => (
                                    <tr key={p._id} className="hover:bg-surface-soft/60">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <img src={p.images?.[0] || "/images/hero_section.jpg"} alt=""
                                                    className="w-12 h-9 rounded-lg object-cover flex-shrink-0"
                                                    onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                                                <div className="min-w-0">
                                                    <p className="text-ink font-semibold truncate max-w-[240px]">{p.title}</p>
                                                    <p className="text-xs text-ink-faint">{p.destinationId?.name ?? "—"}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-ink-soft">{p.category}</td>
                                        <td className="px-5 py-3.5 font-bold text-ink">{fmt(p.price)}</td>
                                        <td className="px-5 py-3.5 text-ink-soft">{p.duration}</td>
                                        <td className="px-5 py-3.5">
                                            <span className="flex items-center gap-1 text-xs font-bold text-ink">
                                                <Icon.Star className="w-3.5 h-3.5" />{Number(p.rating ?? 0).toFixed(1)}
                                                <span className="text-ink-faint font-normal">({p.reviewCount ?? 0})</span>
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <DangerButton onConfirm={() => del("packages", p._id)} />
                                        </td>
                                    </tr>
                                ))}
                            </Table>
                        )}
                    </div>
                )}

                {/* ══ DESTINATIONS ═════════════════════════════════ */}
                {tab === "destinations" && (
                    <div>
                        <TableHeader title="destinations" addLabel="Add destination"
                            count={loading ? "…" : rows.length}
                            onAdd={() => setCreateKind("destinations")} />
                        {loading ? <div className="skeleton h-96 rounded-3xl" /> : (
                            <Table head={["Destination", "Tag", "Images", "Added", "Actions"]}>
                                {rows.map((d) => (
                                    <tr key={d._id} className="hover:bg-surface-soft/60">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <img src={d.images?.[0] || "/images/hero_section.jpg"} alt=""
                                                    className="w-12 h-9 rounded-lg object-cover flex-shrink-0"
                                                    onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                                                <p className="text-ink font-semibold">{d.name}</p>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="text-xs font-bold bg-surface-soft border border-line text-ink-soft px-2.5 py-1 rounded-full">
                                                {d.popularTag}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-ink-soft">{d.images?.length ?? 0}</td>
                                        <td className="px-5 py-3.5 text-ink-soft text-xs whitespace-nowrap">{fmtDate(d.createdAt)}</td>
                                        <td className="px-5 py-3.5">
                                            <DangerButton onConfirm={() => del("destinations", d._id)} />
                                        </td>
                                    </tr>
                                ))}
                            </Table>
                        )}
                    </div>
                )}

                {/* ══ HOTELS ═══════════════════════════════════════ */}
                {tab === "hotels" && (
                    <div>
                        <TableHeader title="hotels" addLabel="Add hotel"
                            count={loading ? "…" : rows.length}
                            onAdd={() => setCreateKind("hotels")} />
                        {loading ? <div className="skeleton h-96 rounded-3xl" /> : (
                            <Table head={["Hotel", "Location", "Stars", "Price/night", "Actions"]}>
                                {rows.map((h) => (
                                    <tr key={h._id} className="hover:bg-surface-soft/60">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <img src={h.images?.[0] || "/images/hero_section.jpg"} alt=""
                                                    className="w-12 h-9 rounded-lg object-cover flex-shrink-0"
                                                    onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                                                <p className="text-ink font-semibold truncate max-w-[220px]">{h.name}</p>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-ink-soft truncate max-w-[180px]">{h.location}</td>
                                        <td className="px-5 py-3.5">
                                            <span className="flex items-center gap-0.5">
                                                {Array.from({ length: h.stars ?? 3 }, (_, i) => (
                                                    <Icon.Star key={i} className="w-3.5 h-3.5 text-amber-400" />
                                                ))}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 font-bold text-ink">{fmt(h.price)}</td>
                                        <td className="px-5 py-3.5">
                                            <DangerButton onConfirm={() => del("hotels", h._id)} />
                                        </td>
                                    </tr>
                                ))}
                            </Table>
                        )}
                    </div>
                )}
            </div>

            {/* ══ Create modal (packages · destinations · hotels) ══ */}
            {createKind && (
                <CreateModal
                    kind={createKind}
                    onClose={() => setCreateKind(null)}
                    // Refetch so populated refs (e.g. destination name) are correct
                    onCreated={() => loadTab(createKind)}
                />
            )}
        </div>
    );
};

export default AdminDashboard;
