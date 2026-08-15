// ============================================================
//  WanderHub — Package Card (Airbnb-style)
//  File    : src/components/cards/PackageCard.jsx
//  Features: multi-image carousel (hover arrows + dot indicators),
//            heart wishlist toggle (optimistic, login-aware),
//            rating badge, price-per-person line, micro-animations.
// ============================================================

import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import Icon from "../ui/Icons.jsx";

// A real MongoDB ObjectId is exactly 24 hex characters. Mock IDs
// (e.g. "p1") link to the listing instead of a broken detail page.
const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id);

const fmt = (n) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency", currency: "INR", maximumFractionDigits: 0,
    }).format(n);

// ── Shimmer skeleton (exported for grids) ─────────────────────
export const PackageCardSkeleton = () => (
    <div className="flex flex-col gap-2.5">
        <div className="skeleton aspect-[20/19] rounded-2xl" />
        <div className="skeleton h-4 rounded-md w-3/4" />
        <div className="skeleton h-3.5 rounded-md w-1/2" />
        <div className="skeleton h-4 rounded-md w-2/5" />
    </div>
);

const PackageCard = ({ pkg }) => {
    const {
        _id, title, images = [], price, duration,
        category, rating = 0, reviewCount = 0, destinationId,
    } = pkg;

    const navigate = useNavigate();
    const location = useLocation();
    const { isLoggedIn, wishlistIds, toggleWishlist } = useAuth();
    const toast = useToast();

    const gallery = images.length > 0 ? images : ["/images/hero_section.jpg"];
    const [slide, setSlide] = useState(0);
    const [hearted, setHearted] = useState(false); // trigger pop animation

    const destName = destinationId?.name || "India";
    const detailPath = isValidObjectId(_id) ? `/packages/${_id}` : "/packages";
    const inWishlist = wishlistIds.has(_id);
    const canWishlist = isValidObjectId(_id);

    // ── Carousel controls (stopPropagation keeps card link intact) ──
    const prev = (e) => {
        e.preventDefault(); e.stopPropagation();
        setSlide((s) => (s - 1 + gallery.length) % gallery.length);
    };
    const next = (e) => {
        e.preventDefault(); e.stopPropagation();
        setSlide((s) => (s + 1) % gallery.length);
    };

    // ── Wishlist heart ───────────────────────────────────────────
    const onHeart = async (e) => {
        e.preventDefault(); e.stopPropagation();
        if (!isLoggedIn) {
            toast.info("Log in to save favourites");
            navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
            return;
        }
        if (!canWishlist) {
            toast.info("Demo card — connect the database to save this one");
            return;
        }
        setHearted(true);
        setTimeout(() => setHearted(false), 400);
        try {
            const res = await toggleWishlist(_id);
            toast.success(res.message);
        } catch {
            toast.error("Couldn't update wishlist. Try again.");
        }
    };

    return (
        <Link
            to={detailPath}
            className="group flex flex-col gap-2.5 cursor-pointer animate-fade-up"
            aria-label={`${title} — ${fmt(price)} per person`}
        >
            {/* ══ Image carousel ══════════════════════════════════ */}
            <div className="relative aspect-[20/19] rounded-2xl overflow-hidden bg-surface-soft">
                {/* Slides */}
                <div
                    className="flex h-full transition-transform duration-300 ease-out"
                    style={{ transform: `translateX(-${slide * 100}%)` }}
                >
                    {gallery.map((src, i) => (
                        <img
                            key={i}
                            src={src}
                            alt={i === 0 ? title : `${title} photo ${i + 1}`}
                            loading="lazy"
                            className="w-full h-full object-cover flex-shrink-0"
                            onError={(e) => { e.target.src = "/images/hero_section.jpg"; }}
                        />
                    ))}
                </div>

                {/* Category badge */}
                {category && (
                    <span className="absolute top-3 left-3 bg-white/95 text-ink text-xs font-bold
                           px-2.5 py-1 rounded-full shadow-pill">
                        {category}
                    </span>
                )}

                {/* Heart */}
                <button
                    onClick={onHeart}
                    aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                    className={`absolute top-3 right-3 p-1 cursor-pointer transition-transform
                      hover:scale-110 active:scale-90 ${hearted ? "animate-pop-heart" : ""}`}
                >
                    <Icon.Heart
                        filled={inWishlist}
                        className={`w-6 h-6 drop-shadow ${inWishlist ? "text-brand-500" : "text-black/50"}`}
                    />
                </button>

                {/* Carousel arrows — appear on hover (desktop) */}
                {gallery.length > 1 && (
                    <>
                        <button
                            onClick={prev}
                            aria-label="Previous photo"
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90
                         hover:bg-white shadow-pill flex items-center justify-center cursor-pointer
                         opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-105
                         focus:opacity-100"
                        >
                            <Icon.ChevronLeft className="w-4 h-4 text-ink" />
                        </button>
                        <button
                            onClick={next}
                            aria-label="Next photo"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90
                         hover:bg-white shadow-pill flex items-center justify-center cursor-pointer
                         opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-105
                         focus:opacity-100"
                        >
                            <Icon.ChevronRight className="w-4 h-4 text-ink" />
                        </button>

                        {/* Dot indicators */}
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                            {gallery.map((_, i) => (
                                <span
                                    key={i}
                                    className={`rounded-full transition-all duration-200
                              ${i === slide ? "w-2 h-2 bg-white" : "w-1.5 h-1.5 bg-white/60"}`}
                                />
                            ))}
                        </div>
                    </>
                )}

                {/* Duration chip */}
                <span className="absolute bottom-3 right-3 bg-black/55 backdrop-blur-sm text-white
                         text-[11px] font-semibold px-2.5 py-1 rounded-full">
                    {duration} {duration === 1 ? "day" : "days"}
                </span>
            </div>

            {/* ══ Body ════════════════════════════════════════════ */}
            <div className="flex flex-col gap-0.5 px-0.5">
                {/* Title row + rating */}
                <div className="flex items-start justify-between gap-2">
                    <h3 className="text-ink font-bold text-[15px] leading-snug line-clamp-1">
                        {title}
                    </h3>
                    {rating > 0 && (
                        <span className="flex items-center gap-1 text-sm text-ink flex-shrink-0">
                            <Icon.Star className="w-3.5 h-3.5 text-ink" />
                            <span className="font-semibold">{Number(rating).toFixed(1)}</span>
                            {reviewCount > 0 && (
                                <span className="text-ink-faint">({reviewCount})</span>
                            )}
                        </span>
                    )}
                </div>

                {/* Destination */}
                <p className="text-ink-soft text-sm flex items-center gap-1">
                    <Icon.MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                    {destName}
                </p>

                {/* Price */}
                <p className="text-ink text-[15px] mt-1">
                    <span className="font-extrabold">{fmt(price)}</span>
                    <span className="text-ink-soft font-normal"> / person</span>
                </p>
            </div>
        </Link>
    );
};

export default PackageCard;
