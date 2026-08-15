// ============================================================
//  WanderHub — Package Details Page (Phase 6: real booking flow)
//  URL     : /packages/:id
//  Booking : POST /api/bookings (server-side price calc mirror:
//            perPerson = price (+2000 premium hotel); children 50%)
//  Extras  : Airbnb 1+4 photo gallery, reviews list + submit,
//            wishlist heart, sticky booking card.
// ============================================================

import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import Icon from "../components/ui/Icons.jsx";
import RazorpayCheckout from "../components/payment/RazorpayCheckout.jsx";
import { celebrate } from "../lib/celebrate.js";
import Reveal, { RevealGroup } from "../components/motion/Reveal.jsx";

// ── Helpers ────────────────────────────────────────────────────
const fmt = (n) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency", currency: "INR", maximumFractionDigits: 0,
    }).format(n);

const PREMIUM_THRESHOLD = 5000;
const PREMIUM_SUPPLEMENT = 2000;

const todayStr = () => new Date().toISOString().split("T")[0];

// ── Skeleton ───────────────────────────────────────────────────
const SkeletonLoader = () => (
    <div className="min-h-screen bg-white py-8">
        <div className="max-w-6xl mx-auto px-4 space-y-6">
            <div className="skeleton h-9 rounded-xl w-2/3" />
            <div className="grid grid-cols-4 grid-rows-2 gap-2 h-[420px]">
                <div className="skeleton col-span-2 row-span-2 rounded-l-3xl" />
                <div className="skeleton" /><div className="skeleton rounded-tr-3xl" />
                <div className="skeleton" /><div className="skeleton rounded-br-3xl" />
            </div>
            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                    <div className="skeleton h-6 rounded-md w-1/3" />
                    <div className="skeleton h-32 rounded-2xl" />
                </div>
                <div className="skeleton h-96 rounded-3xl" />
            </div>
        </div>
    </div>
);

// ── Star rating (display) ──────────────────────────────────────
const Stars = ({ rating = 0, className = "w-4 h-4" }) => (
    <span className="inline-flex items-center gap-0.5 text-ink" aria-label={`Rated ${rating} out of 5`}>
        {Array.from({ length: 5 }, (_, i) => (
            <Icon.Star
                key={i}
                className={`${className} ${i < Math.round(rating) ? "text-ink" : "text-line"}`}
            />
        ))}
    </span>
);

// ── Interactive star picker (review form) ─────────────────────
const StarPicker = ({ value, onChange }) => {
    const [hover, setHover] = useState(0);
    return (
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
            {[1, 2, 3, 4, 5].map((n) => (
                <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={value === n}
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    onMouseEnter={() => setHover(n)}
                    onMouseLeave={() => setHover(0)}
                    onClick={() => onChange(n)}
                    className="cursor-pointer p-0.5 transition-transform hover:scale-125"
                >
                    <Icon.Star
                        className={`w-7 h-7 transition-colors ${(hover || value) >= n ? "text-amber-400" : "text-line"}`}
                    />
                </button>
            ))}
        </div>
    );
};

// ── Photo gallery (Airbnb 1 + 4) with lightbox ────────────────
const Gallery = ({ images, title }) => {
    const [lightbox, setLightbox] = useState(-1);
    const pics = images.length ? images : ["/images/hero_section.jpg"];
    const grid = [pics[0], pics[1] ?? pics[0], pics[2] ?? pics[0], pics[3] ?? pics[1] ?? pics[0], pics[4] ?? pics[0]];

    return (
        <>
            <div className="relative grid grid-cols-4 grid-rows-2 gap-2 h-[300px] sm:h-[420px]
                      rounded-3xl overflow-hidden group">
                {/* Main */}
                <button onClick={() => setLightbox(0)} aria-label="Open photo 1"
                    className="col-span-4 sm:col-span-2 row-span-2 overflow-hidden cursor-pointer">
                    <img src={grid[0]} alt={title}
                        className="w-full h-full object-cover hover:brightness-95 hover:scale-[1.02] transition-all duration-300"
                        onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                </button>
                {/* Four tiles (desktop) */}
                {grid.slice(1).map((src, i) => (
                    <button key={i} onClick={() => setLightbox(i + 1 < pics.length ? i + 1 : 0)}
                        aria-label={`Open photo ${i + 2}`}
                        className="hidden sm:block overflow-hidden cursor-pointer">
                        <img src={src} alt={`${title} photo ${i + 2}`} loading="lazy"
                            className="w-full h-full object-cover hover:brightness-95 hover:scale-[1.03] transition-all duration-300"
                            onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                    </button>
                ))}

                <span className="absolute bottom-4 right-4 bg-white text-ink text-xs font-bold px-3.5 py-2
                         rounded-lg shadow-pill border border-line-soft flex items-center gap-1.5">
                    <Icon.Menu className="w-3.5 h-3.5" />
                    Show all photos
                </span>
            </div>

            {/* Lightbox */}
            {lightbox >= 0 && (
                <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center animate-fade-in"
                    role="dialog" aria-modal="true" aria-label="Photo viewer"
                    onClick={() => setLightbox(-1)}>
                    <button aria-label="Close photos" onClick={() => setLightbox(-1)}
                        className="absolute top-5 right-5 text-white/80 hover:text-white p-2 cursor-pointer">
                        <Icon.Close className="w-7 h-7" />
                    </button>
                    {pics.length > 1 && (
                        <button aria-label="Previous photo"
                            onClick={(e) => { e.stopPropagation(); setLightbox((l) => (l - 1 + pics.length) % pics.length); }}
                            className="absolute left-4 sm:left-8 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25
                         flex items-center justify-center text-white transition-colors cursor-pointer">
                            <Icon.ChevronLeft className="w-5 h-5" />
                        </button>
                    )}
                    <img src={pics[lightbox]} alt={`${title} photo ${lightbox + 1}`}
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-[92vw] max-h-[85vh] object-contain rounded-xl animate-zoom-in" />
                    {pics.length > 1 && (
                        <button aria-label="Next photo"
                            onClick={(e) => { e.stopPropagation(); setLightbox((l) => (l + 1) % pics.length); }}
                            className="absolute right-4 sm:right-8 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25
                         flex items-center justify-center text-white transition-colors cursor-pointer">
                            <Icon.ChevronRight className="w-5 h-5" />
                        </button>
                    )}
                    <span className="absolute bottom-6 text-white/70 text-sm tabular-nums">
                        {lightbox + 1} / {pics.length}
                    </span>
                </div>
            )}
        </>
    );
};

// ── Hotel option row ───────────────────────────────────────────
const HotelOption = ({ hotel, selected, onSelect }) => {
    const isPremium = (hotel.price ?? 0) > PREMIUM_THRESHOLD;
    return (
        <button
            type="button"
            onClick={() => onSelect(hotel._id)}
            aria-pressed={selected}
            className={`w-full text-left flex items-center gap-3 p-3 rounded-2xl border-2 transition-all
                  duration-200 group cursor-pointer
        ${selected ? "border-ink bg-surface-soft" : "border-line-soft hover:border-line bg-white"}`}
        >
            <div className="w-16 h-14 rounded-xl overflow-hidden flex-shrink-0">
                <img src={hotel.images?.[0] || "/images/hero_section.jpg"} alt={hotel.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                    <p className="text-sm font-bold text-ink truncate">{hotel.name}</p>
                    {isPremium && (
                        <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-md
                             font-black uppercase tracking-wide flex-shrink-0">
                            Premium
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-1 text-xs text-ink-soft">
                    <Stars rating={hotel.stars ?? 3} className="w-3 h-3" />
                    <span className="truncate ml-1">{hotel.location}</span>
                </div>
                {hotel.price > 0 && (
                    <p className="text-xs text-ink-soft mt-0.5">
                        <span className="font-bold text-ink">{fmt(hotel.price)}</span>/night
                        {isPremium && <span className="text-amber-600"> · +{fmt(PREMIUM_SUPPLEMENT)}/person</span>}
                    </p>
                )}
            </div>
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0
                      transition-all ${selected ? "border-ink bg-ink" : "border-line"}`}>
                {selected && <Icon.Check className="w-3 h-3 text-white" />}
            </div>
        </button>
    );
};

// ── Counter (adults / children) ────────────────────────────────
const Counter = ({ label, sub, value, onChange, min = 0, max = 10 }) => (
    <div className="flex items-center justify-between py-3">
        <div>
            <p className="text-sm font-bold text-ink">{label}</p>
            <p className="text-xs text-ink-faint">{sub}</p>
        </div>
        <div className="flex items-center gap-3">
            <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}
                aria-label={`Decrease ${label}`}
                className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-ink
                   hover:border-ink transition-colors disabled:opacity-30 cursor-pointer text-lg leading-none">
                −
            </button>
            <span className="w-5 text-center font-bold text-ink tabular-nums select-none">{value}</span>
            <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}
                aria-label={`Increase ${label}`}
                className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-ink
                   hover:border-ink transition-colors disabled:opacity-30 cursor-pointer text-lg leading-none">
                +
            </button>
        </div>
    </div>
);

const SummaryRow = ({ label, value, bold }) => (
    <div className="flex items-center justify-between py-2">
        <span className={`text-sm ${bold ? "font-black text-ink" : "text-ink-soft"}`}>{label}</span>
        <span className={`text-sm ${bold ? "font-black text-ink text-base" : "font-semibold text-ink"}`}>{value}</span>
    </div>
);

// ============================================================
//  Main Page
// ============================================================
const PackageDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user, isLoggedIn, wishlistIds, toggleWishlist } = useAuth();
    const toast = useToast();

    // ── Data ───────────────────────────────────────────────────
    const [pkg, setPkg] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // ── Booking state ──────────────────────────────────────────
    const [step, setStep] = useState("select");   // select | checkout | success
    const [selectedHotelId, setSelectedHotelId] = useState("");
    const [travelDate, setTravelDate] = useState("");
    const [adults, setAdults] = useState(2);
    const [children, setChildren] = useState(0);
    const [form, setForm] = useState({ name: "", email: "", phone: "" });
    const [submitting, setSubmitting] = useState(false);
    const [booking, setBooking] = useState(null);
    const [dateError, setDateError] = useState("");
    const [showCheckout, setShowCheckout] = useState(false);   // mock Razorpay sheet
    const [payment, setPayment] = useState(null);              // receipt after paying

    // ── Review form state ──────────────────────────────────────
    const [myRating, setMyRating] = useState(0);
    const [myComment, setMyComment] = useState("");
    const [savingReview, setSavingReview] = useState(false);

    // ── Fetch package + reviews ────────────────────────────────
    useEffect(() => {
        setLoading(true);
        api.get(`/packages/${id}`)
            .then(({ data }) => {
                setPkg(data.data);
                const hotels = data.data?.hotelIds ?? [];
                if (hotels.length > 0) setSelectedHotelId(hotels[0]._id);
            })
            .catch((err) => setError(err.response?.data?.message || "Failed to load package details"))
            .finally(() => setLoading(false));

        api.get(`/reviews/package/${id}`)
            .then(({ data }) => setReviews(data.data ?? []))
            .catch(() => { });
    }, [id]);

    // ── Price derivation (mirrors backend) ─────────────────────
    const selectedHotel = pkg?.hotelIds?.find((h) => h._id === selectedHotelId);
    const hotelSurcharge = selectedHotel && selectedHotel.price > PREMIUM_THRESHOLD ? PREMIUM_SUPPLEMENT : 0;
    const pricePerPerson = (pkg?.price ?? 0) + hotelSurcharge;
    const totalPrice = Math.round(pricePerPerson * adults + pricePerPerson * 0.5 * children);

    const inWishlist = wishlistIds.has(id);

    // ── Handlers ───────────────────────────────────────────────
    const handleHeart = async () => {
        if (!isLoggedIn) {
            toast.info("Log in to save favourites");
            navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
            return;
        }
        try {
            const res = await toggleWishlist(id);
            toast.success(res.message);
        } catch {
            toast.error("Couldn't update wishlist");
        }
    };

    const handleBookNow = useCallback(() => {
        if (!travelDate) {
            setDateError("Pick a travel date first");
            return;
        }
        setDateError("");
        if (!isLoggedIn) {
            toast.info("Log in to book this trip");
            navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
            return;
        }
        setForm({
            name: user.name ?? "",
            email: user.email ?? "",
            phone: user.phone ?? "",
        });
        setStep("checkout");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }, [travelDate, isLoggedIn, user, navigate, location.pathname, toast]);

    const handleCheckoutSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim() || !form.phone.trim()) return;
        setSubmitting(true);
        try {
            const { data } = await api.post("/bookings", {
                packageId: id,
                hotelId: selectedHotelId || undefined,
                travelDate,
                adults,
                children,
                contactName: form.name.trim(),
                contactEmail: form.email.trim(),
                contactPhone: form.phone.trim(),
            });
            setBooking(data.data);
            // The booking now exists (confirmation email already sent by the
            // server). Payment is a separate step — open the checkout sheet.
            setShowCheckout(true);
        } catch (err) {
            toast.error(err.response?.data?.message || "Booking failed. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    // Paid successfully in the mock Razorpay sheet
    const handlePaymentSuccess = (receipt) => {
        setPayment(receipt);
        setShowCheckout(false);
        setStep("success");
        toast.success("Payment successful — you're going!");
        window.scrollTo({ top: 0, behavior: "smooth" });
        celebrate();   // lazy-loads confetti; no-ops under reduced motion
    };

    // Sheet dismissed without paying — the booking still stands, unpaid
    const handleCheckoutClose = () => {
        setShowCheckout(false);
        setStep("success");
        toast.info("Booking saved — you can pay anytime from your trips");
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (!isLoggedIn) {
            toast.info("Log in to write a review");
            navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
            return;
        }
        if (myRating === 0) {
            toast.error("Pick a star rating first");
            return;
        }
        setSavingReview(true);
        try {
            await api.post("/reviews", { packageId: id, rating: myRating, comment: myComment });
            toast.success("Review saved — thank you!");
            setMyRating(0); setMyComment("");
            const [{ data: rv }, { data: pk }] = await Promise.all([
                api.get(`/reviews/package/${id}`),
                api.get(`/packages/${id}`),
            ]);
            setReviews(rv.data ?? []);
            setPkg(pk.data);
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not save review");
        } finally {
            setSavingReview(false);
        }
    };

    // ── Guards ─────────────────────────────────────────────────
    if (loading) return <SkeletonLoader />;

    if (error || !pkg) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center text-center p-6 gap-4">
                <Icon.Alert className="w-14 h-14 text-brand-500" />
                <h2 className="text-2xl font-extrabold text-ink">Oops!</h2>
                <p className="text-ink-soft max-w-sm">{error || "Package not found."}</p>
                <Link to="/packages"
                    className="mt-4 px-6 py-3 bg-ink text-white rounded-full font-bold cursor-pointer">
                    ← Back to packages
                </Link>
            </div>
        );
    }

    const {
        title, images = [], duration, category, rating, reviewCount,
        included = [], excluded = [], travelPlan = [],
        destinationId, hotelIds = [],
    } = pkg;
    const destName = destinationId?.name || "Multiple destinations";

    return (
        <div className="min-h-screen bg-white text-ink pb-24">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">

                {/* ══ Header ═══════════════════════════════════════ */}
                <div className="mb-4">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-ink leading-tight mb-2">
                        {title}
                    </h1>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                            {rating > 0 && (
                                <span className="flex items-center gap-1 font-bold text-ink">
                                    <Icon.Star className="w-4 h-4" />
                                    {Number(rating).toFixed(1)}
                                    {reviewCount > 0 && (
                                        <span className="text-ink-soft font-normal underline">
                                            · {reviewCount} review{reviewCount > 1 ? "s" : ""}
                                        </span>
                                    )}
                                </span>
                            )}
                            <span className="text-ink-faint hidden sm:inline">·</span>
                            <span className="flex items-center gap-1 text-ink-soft font-semibold">
                                <Icon.MapPin className="w-4 h-4" /> {destName}
                            </span>
                            <span className="bg-surface-soft border border-line-soft text-ink text-xs font-bold
                               px-2.5 py-1 rounded-full">{category}</span>
                        </div>

                        {/* Save button */}
                        <button onClick={handleHeart}
                            className="flex items-center gap-2 text-sm font-bold text-ink hover:bg-surface-soft
                         px-3.5 py-2 rounded-full transition-colors cursor-pointer">
                            <Icon.HeartPlain filled={inWishlist}
                                className={`w-5 h-5 ${inWishlist ? "text-brand-500" : ""}`} />
                            <span className="underline">{inWishlist ? "Saved" : "Save"}</span>
                        </button>
                    </div>
                </div>

                {/* ══ Gallery ══════════════════════════════════════ */}
                <Gallery images={images} title={title} />

                {/* ══ Body grid ════════════════════════════════════ */}
                <div className="grid lg:grid-cols-3 gap-10 mt-10">

                    {/* ── LEFT column ──────────────────────────────── */}
                    <div className="lg:col-span-2 space-y-10">

                        {/* Quick facts */}
                        <RevealGroup as="section" stagger={0.08} duration={0.55}
                            className="flex flex-wrap gap-6 pb-8 border-b border-line-soft">
                            {[
                                { icon: Icon.Clock, label: `${duration} days`, sub: "Trip length" },
                                { icon: Icon.Hotel, label: `${hotelIds.length || "—"} hotels`, sub: "To choose from" },
                                { icon: Icon.Shield, label: "Free cancellation", sub: "Until 48h before" },
                                { icon: Icon.Headset, label: "24×7 support", sub: "On-trip helpline" },
                            ].map(({ icon: I, label, sub }) => (
                                <div key={label} className="flex items-center gap-3">
                                    <div className="w-11 h-11 rounded-xl bg-surface-soft flex items-center justify-center">
                                        <I className="w-5 h-5 text-ink" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-ink">{label}</p>
                                        <p className="text-xs text-ink-faint">{sub}</p>
                                    </div>
                                </div>
                            ))}
                        </RevealGroup>

                        {/* Included / excluded */}
                        {(included.length > 0 || excluded.length > 0) && (
                            <Reveal as="section">
                                <h3 className="text-xl font-extrabold mb-5">What's included</h3>
                                <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
                                    {included.map((item, i) => (
                                        <div key={`inc-${i}`} className="flex items-start gap-3 text-ink">
                                            <Icon.CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                                            {item}
                                        </div>
                                    ))}
                                    {excluded.map((item, i) => (
                                        <div key={`exc-${i}`} className="flex items-start gap-3 text-ink-faint">
                                            <Icon.XCircle className="w-5 h-5 text-line flex-shrink-0 mt-0.5" />
                                            <span className="line-through decoration-line">{item}</span>
                                        </div>
                                    ))}
                                </div>
                            </Reveal>
                        )}

                        {/* Itinerary */}
                        {travelPlan.length > 0 && (
                            <section>
                                <Reveal as="h3" className="text-xl font-extrabold mb-6">
                                    Day-by-day itinerary
                                </Reveal>
                                <RevealGroup as="ol" preset="left" stagger={0.09} duration={0.5}
                                    className="relative border-l-2 border-line-soft ml-5 space-y-7">
                                    {travelPlan.map((plan) => (
                                        <li key={plan.day} className="relative pl-8">
                                            <span className="absolute -left-[21px] top-0 w-10 h-10 rounded-full bg-ink text-white
                                       text-xs font-black flex items-center justify-center ring-4 ring-white">
                                                D{plan.day}
                                            </span>
                                            <h4 className="font-bold text-ink pt-1.5">{plan.title}</h4>
                                            {plan.description && (
                                                <p className="text-ink-soft text-sm mt-1.5 leading-relaxed">{plan.description}</p>
                                            )}
                                        </li>
                                    ))}
                                </RevealGroup>
                            </section>
                        )}

                        {/* ══ Reviews ══════════════════════════════════ */}
                        <section id="reviews" className="pt-8 border-t border-line-soft">
                            <h3 className="text-xl font-extrabold mb-6 flex items-center gap-2">
                                <Icon.Star className="w-5 h-5" />
                                {rating > 0 ? `${Number(rating).toFixed(1)} · ` : ""}{reviews.length} review{reviews.length !== 1 ? "s" : ""}
                            </h3>

                            {/* List */}
                            {reviews.length > 0 ? (
                                <div className="grid sm:grid-cols-2 gap-6 mb-10">
                                    {reviews.slice(0, 6).map((rv) => (
                                        <article key={rv._id} className="space-y-2">
                                            <div className="flex items-center gap-3">
                                                <span className="w-10 h-10 rounded-full bg-ink text-white text-sm font-black
                                         flex items-center justify-center flex-shrink-0">
                                                    {(rv.userId?.name ?? "G")[0].toUpperCase()}
                                                </span>
                                                <div>
                                                    <p className="text-sm font-bold text-ink">{rv.userId?.name ?? "Guest"}</p>
                                                    <p className="text-xs text-ink-faint">
                                                        {new Date(rv.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                                                    </p>
                                                </div>
                                            </div>
                                            <Stars rating={rv.rating} className="w-3.5 h-3.5" />
                                            {rv.comment && (
                                                <p className="text-sm text-ink-soft leading-relaxed">{rv.comment}</p>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-ink-soft text-sm mb-8">
                                    No reviews yet — be the first to share your experience!
                                </p>
                            )}

                            {/* Submit form */}
                            <form onSubmit={handleReviewSubmit}
                                className="bg-surface-soft border border-line-soft rounded-3xl p-6 space-y-4">
                                <h4 className="font-extrabold text-ink">Rate this package</h4>
                                <StarPicker value={myRating} onChange={setMyRating} />
                                <textarea
                                    value={myComment}
                                    onChange={(e) => setMyComment(e.target.value)}
                                    rows={3}
                                    maxLength={1000}
                                    placeholder="What made this trip special? (optional)"
                                    aria-label="Review comment"
                                    className="w-full border border-line rounded-2xl px-4 py-3 text-sm text-ink bg-white
                             outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 resize-none
                             placeholder:text-ink-faint"
                                />
                                <button type="submit" disabled={savingReview}
                                    className="flex items-center gap-2 px-6 py-3 bg-ink hover:bg-black text-white text-sm
                             font-bold rounded-xl transition-colors disabled:opacity-60 cursor-pointer">
                                    {savingReview ? <Icon.Spinner className="w-4 h-4" /> : <Icon.Send className="w-4 h-4" />}
                                    {savingReview ? "Saving…" : "Submit review"}
                                </button>
                            </form>
                        </section>
                    </div>

                    {/* ── RIGHT column — booking card ───────────────── */}
                    <div>
                        <div className="bg-white border border-line-soft rounded-3xl shadow-card sticky top-24 overflow-hidden">

                            {/* STEP 1 — select */}
                            {step === "select" && (
                                <div className="p-6">
                                    <div className="flex items-end gap-1.5 mb-5">
                                        <span className="text-3xl font-extrabold text-ink">{fmt(pricePerPerson)}</span>
                                        <span className="text-ink-soft text-sm mb-1">/ person</span>
                                    </div>

                                    {/* Date */}
                                    <div className="mb-4">
                                        <label htmlFor="travel-date"
                                            className="text-xs font-black text-ink uppercase tracking-wide block mb-2">
                                            Travel date
                                        </label>
                                        <input
                                            id="travel-date"
                                            type="date"
                                            min={todayStr()}
                                            value={travelDate}
                                            onChange={(e) => { setTravelDate(e.target.value); setDateError(""); }}
                                            className={`w-full border-2 rounded-xl px-4 py-3 text-sm text-ink outline-none
                                  transition-colors cursor-pointer [color-scheme:light]
                                  ${dateError ? "border-brand-400 bg-brand-50/30" : "border-line focus:border-ink"}`}
                                        />
                                        {dateError && (
                                            <p className="text-brand-600 text-xs mt-1.5 flex items-center gap-1">
                                                <Icon.Alert className="w-3.5 h-3.5" />{dateError}
                                            </p>
                                        )}
                                    </div>

                                    {/* Travellers */}
                                    <div className="mb-4 border border-line rounded-2xl px-4 divide-y divide-line-soft">
                                        <Counter label="Adults" sub="Age 13+" value={adults} onChange={setAdults} min={1} />
                                        <Counter label="Children" sub="Age 2–12 · half price" value={children} onChange={setChildren} />
                                    </div>

                                    {/* Hotels */}
                                    {hotelIds.length > 0 && (
                                        <div className="mb-5">
                                            <p className="text-xs font-black text-ink uppercase tracking-wide mb-2.5">
                                                Choose your stay
                                            </p>
                                            <div className="space-y-2">
                                                {hotelIds.map((hotel) => (
                                                    <HotelOption key={hotel._id} hotel={hotel}
                                                        selected={selectedHotelId === hotel._id}
                                                        onSelect={setSelectedHotelId} />
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Price breakdown */}
                                    <div className="border-t border-line-soft pt-3 mb-5">
                                        <SummaryRow label={`${fmt(pricePerPerson)} × ${adults} adult${adults > 1 ? "s" : ""}`}
                                            value={fmt(pricePerPerson * adults)} />
                                        {children > 0 && (
                                            <SummaryRow label={`${fmt(pricePerPerson / 2)} × ${children} child${children > 1 ? "ren" : ""}`}
                                                value={fmt(pricePerPerson * 0.5 * children)} />
                                        )}
                                        {hotelSurcharge > 0 && (
                                            <p className="text-xs text-amber-600 font-semibold py-1">
                                                Includes premium stay supplement
                                            </p>
                                        )}
                                        <div className="border-t border-line-soft mt-2">
                                            <SummaryRow label="Total" value={fmt(totalPrice)} bold />
                                        </div>
                                    </div>

                                    <button onClick={handleBookNow}
                                        className="w-full bg-brand-500 hover:bg-brand-600 active:scale-[0.99] text-white
                               font-extrabold py-4 rounded-xl transition-all cursor-pointer">
                                        Book now
                                    </button>
                                    <p className="text-center text-xs text-ink-faint mt-3 flex items-center justify-center gap-1">
                                        <Icon.Shield className="w-3.5 h-3.5" />
                                        You won't be charged yet — confirm on the next step
                                    </p>
                                </div>
                            )}

                            {/* STEP 2 — checkout */}
                            {step === "checkout" && (
                                <div className="p-6 animate-slide-in-right">
                                    <div className="flex items-center justify-between mb-5">
                                        <div>
                                            <h3 className="text-lg font-extrabold text-ink">Confirm details</h3>
                                            <p className="text-xs text-ink-faint mt-0.5">Almost there!</p>
                                        </div>
                                        <button type="button" onClick={() => setStep("select")}
                                            className="text-sm text-ink font-bold underline cursor-pointer">
                                            Back
                                        </button>
                                    </div>

                                    <form onSubmit={handleCheckoutSubmit} noValidate className="space-y-4">
                                        <div>
                                            <label htmlFor="bk-name" className="text-xs font-black text-ink uppercase tracking-wide block mb-1.5">
                                                Full name
                                            </label>
                                            <input id="bk-name" type="text" value={form.name} required
                                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                                className="w-full border-2 border-line focus:border-ink rounded-xl px-4 py-3 text-sm
                                   text-ink outline-none transition-colors" />
                                        </div>
                                        <div>
                                            <label htmlFor="bk-email" className="text-xs font-black text-ink uppercase tracking-wide block mb-1.5">
                                                Email <span className="normal-case font-medium text-ink-faint">(account)</span>
                                            </label>
                                            <input id="bk-email" type="email" value={form.email} readOnly
                                                className="w-full border-2 border-line-soft bg-surface-soft rounded-xl px-4 py-3
                                   text-sm text-ink-soft cursor-not-allowed outline-none" />
                                        </div>
                                        <div>
                                            <label htmlFor="bk-phone" className="text-xs font-black text-ink uppercase tracking-wide block mb-1.5">
                                                Phone
                                            </label>
                                            <input id="bk-phone" type="tel" value={form.phone} required inputMode="numeric"
                                                placeholder="10-digit mobile"
                                                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                                className="w-full border-2 border-line focus:border-ink rounded-xl px-4 py-3 text-sm
                                   text-ink outline-none transition-colors" />
                                        </div>

                                        {/* Summary */}
                                        <div className="bg-surface-soft rounded-2xl p-4 border border-line-soft">
                                            <p className="text-xs font-black text-ink-faint uppercase tracking-widest mb-2">
                                                Trip summary
                                            </p>
                                            <SummaryRow label="Package" value={title.length > 24 ? title.slice(0, 24) + "…" : title} />
                                            {selectedHotel && <SummaryRow label="Hotel" value={selectedHotel.name} />}
                                            <SummaryRow label="Date" value={new Date(travelDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} />
                                            <SummaryRow label="Travellers" value={`${adults} adult${adults > 1 ? "s" : ""}${children ? `, ${children} child${children > 1 ? "ren" : ""}` : ""}`} />
                                            <div className="border-t border-line mt-1">
                                                <SummaryRow label="Total payable" value={fmt(totalPrice)} bold />
                                            </div>
                                        </div>

                                        <button type="submit"
                                            disabled={submitting || !form.name.trim() || !form.phone.trim()}
                                            className="w-full bg-brand-500 hover:bg-brand-600 disabled:opacity-60
                                 disabled:cursor-not-allowed text-white font-extrabold py-4 rounded-xl
                                 transition-all active:scale-[0.99] flex items-center justify-center gap-2
                                 cursor-pointer">
                                            {submitting ? (
                                                <>
                                                    <Icon.Spinner className="w-5 h-5" />
                                                    Confirming…
                                                </>
                                            ) : (
                                                "Confirm booking"
                                            )}
                                        </button>
                                    </form>
                                </div>
                            )}

                            {/* STEP 3 — success */}
                            {step === "success" && booking && (
                                <div className="p-6 text-center animate-zoom-in">
                                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4
                                ${payment ? "bg-emerald-50" : "bg-amber-50"}`}>
                                        {payment
                                            ? <Icon.CheckCircle className="w-9 h-9 text-emerald-500" />
                                            : <Icon.Clock className="w-9 h-9 text-amber-500" />}
                                    </div>
                                    <h3 className="text-xl font-extrabold text-ink mb-1">
                                        {payment ? "You're going!" : "Booking saved"}
                                    </h3>
                                    <p className="text-ink-soft text-sm mb-5">
                                        {payment
                                            ? <>Confirmation sent to <span className="font-bold text-ink">{booking.contactEmail}</span></>
                                            : "Payment is still pending — complete it whenever you're ready."}
                                    </p>

                                    <div className="bg-surface-soft rounded-2xl p-4 border border-line-soft text-left mb-5">
                                        <p className="text-xs font-black text-ink-faint uppercase tracking-widest mb-2">Receipt</p>
                                        <SummaryRow label="Booking ref" value={booking.bookingRef} bold />
                                        <SummaryRow label="Date" value={new Date(booking.travelDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} />
                                        <SummaryRow label="Travellers" value={`${booking.adults} adult${booking.adults > 1 ? "s" : ""}${booking.children ? `, ${booking.children} child${booking.children > 1 ? "ren" : ""}` : ""}`} />
                                        {payment && (
                                            <>
                                                <SummaryRow label="Payment ID" value={payment.paymentId} />
                                                <SummaryRow label="Method" value={payment.method?.toUpperCase()} />
                                            </>
                                        )}
                                        <div className="border-t border-line mt-1">
                                            <SummaryRow label={payment ? "Total paid" : "Amount due"}
                                                value={fmt(booking.totalPrice)} bold />
                                        </div>
                                    </div>

                                    {!payment && (
                                        <button onClick={() => setShowCheckout(true)}
                                            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl
                                 bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm
                                 transition-all active:scale-[0.99] cursor-pointer mb-2">
                                            <Icon.CreditCard className="w-4 h-4" />
                                            Pay {fmt(booking.totalPrice)} now
                                        </button>
                                    )}

                                    <Link to="/dashboard?tab=bookings"
                                        className="block w-full py-3.5 rounded-xl bg-ink text-white font-bold text-sm
                               hover:bg-black transition-colors cursor-pointer mb-2">
                                        View my trips
                                    </Link>
                                    <Link to="/packages"
                                        className="block w-full py-3.5 rounded-xl border border-line text-ink font-bold
                               text-sm hover:bg-surface-soft transition-colors cursor-pointer">
                                        Browse more packages
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* ══ Mock Razorpay checkout ═══════════════════════════ */}
            {showCheckout && booking && (
                <RazorpayCheckout
                    booking={booking}
                    onSuccess={handlePaymentSuccess}
                    onClose={handleCheckoutClose}
                />
            )}
        </div>
    );
};

export default PackageDetails;
