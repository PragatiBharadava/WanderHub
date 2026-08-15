// ============================================================
//  WanderHub — User Dashboard (Phase 7)
//  URL     : /dashboard?tab=profile|bookings|wishlist|reviews|notifications
//  Data    : GET /bookings/my · /users/wishlist · /reviews/my
//            GET /notifications · PUT /users/profile
//            PATCH /bookings/:id/cancel · /notifications/read
// ============================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import PackageCard from "../components/cards/PackageCard.jsx";
import Icon from "../components/ui/Icons.jsx";
import RazorpayCheckout from "../components/payment/RazorpayCheckout.jsx";
import { celebrate } from "../lib/celebrate.js";

const fmt = (n) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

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
    { key: "profile", label: "My Profile", icon: Icon.User },
    { key: "bookings", label: "Bookings", icon: Icon.Calendar },
    { key: "wishlist", label: "Wishlist", icon: Icon.HeartPlain },
    { key: "reviews", label: "Reviews", icon: Icon.Star },
    { key: "notifications", label: "Notifications", icon: Icon.Bell },
];

// ── Stat card ─────────────────────────────────────────────────
const StatCard = ({ icon: I, label, value, tint }) => (
    <div className="bg-white border border-line-soft rounded-2xl p-5 flex items-center gap-4
                  hover:shadow-float transition-shadow animate-fade-up">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${tint}`}>
            <I className="w-6 h-6" />
        </div>
        <div>
            <p className="text-2xl font-extrabold text-ink leading-none tabular-nums">{value}</p>
            <p className="text-xs text-ink-soft mt-1.5">{label}</p>
        </div>
    </div>
);

// ── Empty state ───────────────────────────────────────────────
const Empty = ({ icon: I, title, sub, cta, to }) => (
    <div className="flex flex-col items-center py-16 gap-3 text-center">
        <I className="w-12 h-12 text-ink-faint" />
        <h3 className="text-ink font-extrabold text-lg">{title}</h3>
        <p className="text-ink-soft text-sm max-w-xs">{sub}</p>
        {cta && (
            <Link to={to} className="mt-3 px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white text-sm
                              font-bold rounded-full transition-colors cursor-pointer">
                {cta}
            </Link>
        )}
    </div>
);

// ============================================================
//  Dashboard
// ============================================================
const Dashboard = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user, updateUser, logout } = useAuth();
    const toast = useToast();

    const tab = searchParams.get("tab") || "profile";
    const setTab = (t) => setSearchParams(t === "profile" ? {} : { tab: t });

    // ── Data buckets ───────────────────────────────────────────
    const [bookings, setBookings] = useState([]);
    const [wishlist, setWishlist] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [unread, setUnread] = useState(0);
    const [loading, setLoading] = useState(true);

    // Profile form
    const [profile, setProfile] = useState({ name: "", phone: "", currentPassword: "", newPassword: "" });
    const [savingProfile, setSavingProfile] = useState(false);
    const [cancellingId, setCancellingId] = useState(null);
    const [confirmCancelId, setConfirmCancelId] = useState(null);
    // Booking currently open in the mock Razorpay sheet (null = closed)
    const [payingBooking, setPayingBooking] = useState(null);

    useEffect(() => {
        if (user) setProfile((p) => ({ ...p, name: user.name ?? "", phone: user.phone ?? "" }));
    }, [user]);

    const loadAll = useCallback(async () => {
        setLoading(true);
        const results = await Promise.allSettled([
            api.get("/bookings/my"),
            api.get("/users/wishlist"),
            api.get("/reviews/my"),
            api.get("/notifications"),
        ]);
        const [b, w, r, n] = results;
        if (b.status === "fulfilled") setBookings(b.value.data.data ?? []);
        if (w.status === "fulfilled") setWishlist(w.value.data.data ?? []);
        if (r.status === "fulfilled") setReviews(r.value.data.data ?? []);
        if (n.status === "fulfilled") {
            setNotifications(n.value.data.data ?? []);
            setUnread(n.value.data.unreadCount ?? 0);
        }
        setLoading(false);
    }, []);

    useEffect(() => { loadAll(); }, [loadAll]);

    // ── Derived stats ──────────────────────────────────────────
    const stats = useMemo(() => {
        const now = new Date();
        return {
            upcoming: bookings.filter((b) => b.status === "confirmed" && new Date(b.travelDate) >= now).length,
            completed: bookings.filter((b) => b.status === "completed").length,
            cancelled: bookings.filter((b) => b.status === "cancelled").length,
            total: bookings.length,
        };
    }, [bookings]);

    // ── Actions ────────────────────────────────────────────────
    const saveProfile = async (e) => {
        e.preventDefault();
        setSavingProfile(true);
        try {
            const payload = { name: profile.name, phone: profile.phone };
            if (profile.newPassword) {
                payload.currentPassword = profile.currentPassword;
                payload.newPassword = profile.newPassword;
            }
            const { data } = await api.put("/users/profile", payload);
            updateUser(data.user);
            setProfile((p) => ({ ...p, currentPassword: "", newPassword: "" }));
            toast.success("Profile updated!");
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not update profile");
        } finally {
            setSavingProfile(false);
        }
    };

    const cancelBooking = async (id) => {
        setCancellingId(id);
        try {
            await api.patch(`/bookings/${id}/cancel`);
            toast.success("Booking cancelled — email confirmation sent");
            setConfirmCancelId(null);
            loadAll();
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not cancel booking");
        } finally {
            setCancellingId(null);
        }
    };

    const markAllRead = async () => {
        try {
            await api.patch("/notifications/read");
            setNotifications((n) => n.map((x) => ({ ...x, isRead: true })));
            setUnread(0);
        } catch { /* silent */ }
    };

    const markOneRead = async (id) => {
        try {
            await api.patch(`/notifications/${id}/read`);
            setNotifications((n) => n.map((x) => (x._id === id ? { ...x, isRead: true } : x)));
            setUnread((u) => Math.max(0, u - 1));
        } catch { /* silent */ }
    };

    const deleteReview = async (id) => {
        try {
            await api.delete(`/reviews/${id}`);
            setReviews((r) => r.filter((x) => x._id !== id));
            toast.success("Review deleted");
        } catch (err) {
            toast.error(err.response?.data?.message || "Could not delete review");
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/");
        toast.info("Logged out. See you soon!");
    };

    const inputCls = "w-full border border-line rounded-xl px-4 py-3 text-sm text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 transition-all";

    if (!user) return null;

    return (
        <div className="min-h-screen bg-surface-soft/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">

                {/* ══ Header ═══════════════════════════════════════ */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-4">
                        <span className="w-14 h-14 rounded-full bg-brand-500 text-white text-lg font-black
                             flex items-center justify-center">
                            {user.name?.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                        </span>
                        <div>
                            <h1 className="text-2xl font-extrabold text-ink">Hi, {user.name?.split(" ")[0]}!</h1>
                            <p className="text-ink-soft text-sm">{user.email}</p>
                        </div>
                    </div>
                    <button onClick={handleLogout}
                        className="flex items-center gap-2 px-5 py-2.5 border border-line rounded-full text-sm
                       font-bold text-ink hover:border-brand-400 hover:text-brand-600 transition-colors cursor-pointer">
                        <Icon.Logout className="w-4 h-4" /> Log out
                    </button>
                </div>

                {/* ══ Stat cards ═══════════════════════════════════ */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-10">
                    <StatCard icon={Icon.Plane} label="Upcoming trips" value={stats.upcoming} tint="bg-brand-50 text-brand-500" />
                    <StatCard icon={Icon.CheckCircle} label="Completed trips" value={stats.completed} tint="bg-emerald-50 text-emerald-600" />
                    <StatCard icon={Icon.XCircle} label="Cancelled" value={stats.cancelled} tint="bg-red-50 text-red-500" />
                    <StatCard icon={Icon.HeartPlain} label="Wishlist saves" value={wishlist.length} tint="bg-pink-50 text-pink-500" />
                    <StatCard icon={Icon.Wallet} label="Total bookings" value={stats.total} tint="bg-sky-50 text-sky-600" />
                </div>

                {/* ══ Tabs ═════════════════════════════════════════ */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-line mb-8"
                    role="tablist">
                    {TABS.map(({ key, label, icon: I }) => (
                        <button
                            key={key}
                            role="tab"
                            aria-selected={tab === key}
                            onClick={() => setTab(key)}
                            className={`flex items-center gap-2 px-5 py-3.5 text-sm font-bold whitespace-nowrap
                          border-b-2 -mb-px transition-all cursor-pointer
                ${tab === key
                                    ? "border-ink text-ink"
                                    : "border-transparent text-ink-soft hover:text-ink"}`}
                        >
                            <I className="w-4 h-4" />
                            {label}
                            {key === "notifications" && unread > 0 && (
                                <span className="w-5 h-5 rounded-full bg-brand-500 text-white text-[10px] font-black
                                 flex items-center justify-center">
                                    {unread}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* ══ Panels ═══════════════════════════════════════ */}
                {loading ? (
                    <div className="grid sm:grid-cols-2 gap-5">
                        {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-36 rounded-3xl" />)}
                    </div>
                ) : (
                    <>
                        {/* ── PROFILE ─────────────────────────────────── */}
                        {tab === "profile" && (
                            <form onSubmit={saveProfile}
                                className="bg-white border border-line-soft rounded-3xl p-6 sm:p-8 max-w-2xl animate-fade-up">
                                <h2 className="text-lg font-extrabold text-ink mb-6">Personal information</h2>
                                <div className="grid sm:grid-cols-2 gap-5 mb-6">
                                    <div>
                                        <label htmlFor="pf-name" className="text-xs font-bold text-ink block mb-1.5">Full name</label>
                                        <input id="pf-name" type="text" value={profile.name}
                                            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                                            className={inputCls} />
                                    </div>
                                    <div>
                                        <label htmlFor="pf-phone" className="text-xs font-bold text-ink block mb-1.5">Phone</label>
                                        <input id="pf-phone" type="tel" value={profile.phone ?? ""} maxLength={10}
                                            placeholder="10-digit mobile" inputMode="numeric"
                                            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                                            className={inputCls} />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="text-xs font-bold text-ink block mb-1.5">Email</label>
                                        <input type="email" value={user.email} readOnly
                                            className={`${inputCls} bg-surface-soft text-ink-soft cursor-not-allowed`} />
                                        <p className="text-xs text-ink-faint mt-1.5 flex items-center gap-1">
                                            <Icon.CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                                            Verified via OTP
                                        </p>
                                    </div>
                                </div>

                                <h3 className="text-sm font-extrabold text-ink mb-4 pt-4 border-t border-line-soft">
                                    Change password <span className="text-ink-faint font-medium">(optional)</span>
                                </h3>
                                <div className="grid sm:grid-cols-2 gap-5 mb-6">
                                    <div>
                                        <label htmlFor="pf-cur" className="text-xs font-bold text-ink block mb-1.5">Current password</label>
                                        <input id="pf-cur" type="password" value={profile.currentPassword}
                                            autoComplete="current-password"
                                            onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })}
                                            className={inputCls} />
                                    </div>
                                    <div>
                                        <label htmlFor="pf-new" className="text-xs font-bold text-ink block mb-1.5">New password</label>
                                        <input id="pf-new" type="password" value={profile.newPassword}
                                            autoComplete="new-password" placeholder="Min. 6 characters"
                                            onChange={(e) => setProfile({ ...profile, newPassword: e.target.value })}
                                            className={inputCls} />
                                    </div>
                                </div>

                                <button type="submit" disabled={savingProfile}
                                    className="flex items-center gap-2 px-7 py-3 bg-ink hover:bg-black text-white text-sm
                             font-bold rounded-xl transition-colors disabled:opacity-60 cursor-pointer">
                                    {savingProfile ? <Icon.Spinner className="w-4 h-4" /> : <Icon.Check className="w-4 h-4" />}
                                    {savingProfile ? "Saving…" : "Save changes"}
                                </button>
                            </form>
                        )}

                        {/* ── BOOKINGS ────────────────────────────────── */}
                        {tab === "bookings" && (
                            bookings.length === 0 ? (
                                <Empty icon={Icon.Calendar} title="No trips yet"
                                    sub="When you book a package, it will show up here with its full status history."
                                    cta="Explore packages" to="/packages" />
                            ) : (
                                <div className="space-y-4">
                                    {bookings.map((b) => (
                                        <article key={b._id}
                                            className="bg-white border border-line-soft rounded-3xl p-4 sm:p-5 flex flex-col
                                 sm:flex-row gap-4 hover:shadow-float transition-shadow animate-fade-up">
                                            {/* Thumb */}
                                            <Link to={b.packageId?._id ? `/packages/${b.packageId._id}` : "/packages"}
                                                className="w-full sm:w-40 h-32 rounded-2xl overflow-hidden flex-shrink-0 cursor-pointer">
                                                <img src={b.packageId?.images?.[0] || "/images/hero_section.jpg"}
                                                    alt={b.packageId?.title || "Trip"}
                                                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                                                    onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                                            </Link>

                                            {/* Info */}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                                    <h3 className="font-extrabold text-ink truncate">{b.packageId?.title ?? "Package"}</h3>
                                                    <span className={`text-[10px] font-black uppercase tracking-wide border px-2 py-0.5
                                           rounded-full ${STATUS_STYLES[b.status]}`}>
                                                        {b.status}
                                                    </span>
                                                    {b.status !== "cancelled" && (
                                                        <span className={`text-[10px] font-black uppercase tracking-wide border px-2 py-0.5
                                             rounded-full ${PAYMENT_STYLES[b.payment?.status ?? "pending"]}`}>
                                                            {b.payment?.status === "paid" ? "paid" : "unpaid"}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-ink-faint mb-2">Ref: {b.bookingRef}</p>
                                                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
                                                    <span className="flex items-center gap-1.5">
                                                        <Icon.Calendar className="w-4 h-4" />{fmtDate(b.travelDate)}
                                                    </span>
                                                    <span className="flex items-center gap-1.5">
                                                        <Icon.Users className="w-4 h-4" />
                                                        {b.adults} adult{b.adults > 1 ? "s" : ""}{b.children > 0 && `, ${b.children} child${b.children > 1 ? "ren" : ""}`}
                                                    </span>
                                                    {b.hotelId?.name && (
                                                        <span className="flex items-center gap-1.5">
                                                            <Icon.Hotel className="w-4 h-4" />{b.hotelId.name}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Price + actions */}
                                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 flex-shrink-0">
                                                <p className="text-lg font-extrabold text-ink">{fmt(b.totalPrice)}</p>

                                                {/* Settle an unpaid booking via the mock gateway */}
                                                {b.status !== "cancelled" && b.payment?.status !== "paid" && (
                                                    <button onClick={() => setPayingBooking(b)}
                                                        className="flex items-center gap-1.5 px-4 py-2 bg-brand-500 hover:bg-brand-600
                                       text-white text-xs font-bold rounded-xl transition-all
                                       active:scale-[0.98] cursor-pointer whitespace-nowrap">
                                                        <Icon.CreditCard className="w-3.5 h-3.5" />
                                                        Pay now
                                                    </button>
                                                )}

                                                {["pending", "confirmed"].includes(b.status) && (
                                                    confirmCancelId === b._id ? (
                                                        <div className="flex items-center gap-2">
                                                            <button onClick={() => cancelBooking(b._id)} disabled={cancellingId === b._id}
                                                                className="px-3.5 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-bold
                                           rounded-xl transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-1">
                                                                {cancellingId === b._id && <Icon.Spinner className="w-3 h-3" />}
                                                                Yes, cancel
                                                            </button>
                                                            <button onClick={() => setConfirmCancelId(null)}
                                                                className="px-3.5 py-2 border border-line text-ink text-xs font-bold rounded-xl
                                           hover:bg-surface-soft transition-colors cursor-pointer">
                                                                Keep
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button onClick={() => setConfirmCancelId(b._id)}
                                                            className="px-4 py-2 border border-line text-ink-soft hover:border-red-300
                                         hover:text-red-500 text-xs font-bold rounded-xl transition-colors cursor-pointer">
                                                            Cancel trip
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )
                        )}

                        {/* ── WISHLIST ────────────────────────────────── */}
                        {tab === "wishlist" && (
                            wishlist.length === 0 ? (
                                <Empty icon={Icon.HeartPlain} title="Your wishlist is empty"
                                    sub="Tap the heart on any package to save it here for later."
                                    cta="Find something you'll love" to="/packages" />
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8">
                                    {wishlist.map((pkg) => <PackageCard key={pkg._id} pkg={pkg} />)}
                                </div>
                            )
                        )}

                        {/* ── REVIEWS ─────────────────────────────────── */}
                        {tab === "reviews" && (
                            reviews.length === 0 ? (
                                <Empty icon={Icon.Star} title="No reviews written"
                                    sub="After a trip, share your experience to help fellow travellers."
                                    cta="Browse your trips" to="/dashboard?tab=bookings" />
                            ) : (
                                <div className="grid sm:grid-cols-2 gap-5">
                                    {reviews.map((rv) => (
                                        <article key={rv._id}
                                            className="bg-white border border-line-soft rounded-3xl p-5 animate-fade-up">
                                            <div className="flex items-start justify-between gap-3 mb-3">
                                                <Link to={rv.packageId?._id ? `/packages/${rv.packageId._id}` : "/packages"}
                                                    className="flex items-center gap-3 min-w-0 cursor-pointer group">
                                                    <img src={rv.packageId?.images?.[0] || "/images/hero_section.jpg"}
                                                        alt="" className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                                                        onError={(e) => { e.target.src = "/images/hero_section.jpg"; }} />
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-bold text-ink truncate group-hover:underline">
                                                            {rv.packageId?.title ?? "Package"}
                                                        </p>
                                                        <p className="text-xs text-ink-faint">{fmtDate(rv.createdAt)}</p>
                                                    </div>
                                                </Link>
                                                <button onClick={() => deleteReview(rv._id)} aria-label="Delete review"
                                                    className="p-2 text-ink-faint hover:text-red-500 transition-colors cursor-pointer flex-shrink-0">
                                                    <Icon.Trash className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <span className="inline-flex items-center gap-0.5 mb-2">
                                                {Array.from({ length: 5 }, (_, i) => (
                                                    <Icon.Star key={i}
                                                        className={`w-4 h-4 ${i < rv.rating ? "text-amber-400" : "text-line"}`} />
                                                ))}
                                            </span>
                                            {rv.comment && (
                                                <p className="text-sm text-ink-soft leading-relaxed">{rv.comment}</p>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            )
                        )}

                        {/* ── NOTIFICATIONS ───────────────────────────── */}
                        {tab === "notifications" && (
                            notifications.length === 0 ? (
                                <Empty icon={Icon.Bell} title="All quiet here"
                                    sub="Booking confirmations, trip updates and offers will appear here." />
                            ) : (
                                <div className="max-w-2xl">
                                    {unread > 0 && (
                                        <button onClick={markAllRead}
                                            className="mb-4 text-sm font-bold text-brand-600 hover:underline cursor-pointer">
                                            Mark all as read ({unread})
                                        </button>
                                    )}
                                    <div className="space-y-2.5">
                                        {notifications.map((n) => (
                                            <button key={n._id}
                                                onClick={() => { if (!n.isRead) markOneRead(n._id); if (n.link) navigate(n.link); }}
                                                className={`w-full text-left flex items-start gap-3.5 p-4 rounded-2xl border transition-all
                                   cursor-pointer animate-fade-up
                          ${n.isRead
                                                        ? "bg-white border-line-soft opacity-75"
                                                        : "bg-brand-50/40 border-brand-100 hover:border-brand-200"}`}
                                            >
                                                <span className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0
                                  ${n.isRead ? "bg-surface-soft text-ink-faint" : "bg-brand-100 text-brand-600"}`}>
                                                    {n.type.startsWith("booking") ? <Icon.Calendar className="w-4 h-4" /> :
                                                        n.type === "welcome" ? <Icon.Sparkle className="w-4 h-4" /> :
                                                            <Icon.Bell className="w-4 h-4" />}
                                                </span>
                                                <span className="min-w-0">
                                                    <span className="block text-sm font-bold text-ink">{n.title}</span>
                                                    {n.message && (
                                                        <span className="block text-xs text-ink-soft mt-0.5 leading-relaxed">{n.message}</span>
                                                    )}
                                                    <span className="block text-[11px] text-ink-faint mt-1">
                                                        {new Date(n.createdAt).toLocaleString("en-IN", {
                                                            day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                                                        })}
                                                    </span>
                                                </span>
                                                {!n.isRead && (
                                                    <span className="ml-auto w-2 h-2 rounded-full bg-brand-500 flex-shrink-0 mt-2" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )
                        )}
                    </>
                )}
            </div>

            {/* ══ Mock Razorpay checkout (settle an unpaid trip) ══ */}
            {payingBooking && (
                <RazorpayCheckout
                    booking={payingBooking}
                    onSuccess={() => {
                        setPayingBooking(null);
                        toast.success("Payment successful — your trip is fully booked!");
                        celebrate();
                        loadAll();
                    }}
                    onClose={() => setPayingBooking(null)}
                />
            )}
        </div>
    );
};

export default Dashboard;
