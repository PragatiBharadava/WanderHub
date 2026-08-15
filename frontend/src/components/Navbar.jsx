// ============================================================
//  WanderHub — Navbar (Airbnb-style)
//  File    : src/components/Navbar.jsx
//  Look    : white sticky bar, brand logo left, pill nav centre,
//            avatar menu right. Mobile: hamburger sheet.
// ============================================================

import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import Icon from "./ui/Icons.jsx";

const Navbar = () => {
    const navigate = useNavigate();
    const { user, isLoggedIn, isAdmin, logout } = useAuth();
    const toast = useToast();

    const [menuOpen, setMenuOpen] = useState(false);       // mobile sheet
    const [avatarOpen, setAvatarOpen] = useState(false);   // desktop dropdown
    const avatarRef = useRef(null);

    // Close avatar dropdown on outside click
    useEffect(() => {
        const onClick = (e) => {
            if (avatarRef.current && !avatarRef.current.contains(e.target)) {
                setAvatarOpen(false);
            }
        };
        document.addEventListener("mousedown", onClick);
        return () => document.removeEventListener("mousedown", onClick);
    }, []);

    const handleLogout = () => {
        logout();
        setAvatarOpen(false);
        setMenuOpen(false);
        toast.info("You've been logged out. See you soon!");
        navigate("/");
    };

    const navLink = ({ isActive }) =>
        `text-sm font-semibold px-4 py-2 rounded-full transition-all cursor-pointer ${isActive
            ? "bg-surface-soft text-ink"
            : "text-ink-soft hover:bg-surface-soft hover:text-ink"
        }`;

    const initials = user?.name
        ?.split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "";

    return (
        <nav className="bg-white sticky top-0 z-50 border-b border-line-soft">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-4">

                {/* ── Logo ─────────────────────────────────────────── */}
                <Link to="/" className="flex items-center gap-1.5 flex-shrink-0 cursor-pointer" aria-label="WanderHub home">
                    <Icon.Plane className="w-7 h-7 text-brand-500" />
                    <span className="text-xl font-extrabold text-brand-500 tracking-tight hidden sm:block">
                        wanderhub
                    </span>
                </Link>

                {/* ── Centre nav (desktop) ──────────────────────────── */}
                <div className="hidden md:flex items-center gap-1">
                    <NavLink to="/" className={navLink} end>Home</NavLink>
                    <NavLink to="/packages" className={navLink}>Packages</NavLink>
                    <NavLink to="/destinations" className={navLink}>Destinations</NavLink>
                    <NavLink to="/about" className={navLink}>About</NavLink>
                    <NavLink to="/contact" className={navLink}>Contact</NavLink>
                </div>

                {/* ── Right actions (desktop) ───────────────────────── */}
                <div className="hidden md:flex items-center gap-3">
                    {isAdmin && (
                        <NavLink
                            to="/admin"
                            className="text-sm font-semibold text-ink-soft hover:text-ink px-3 py-2
                         rounded-full hover:bg-surface-soft transition-all"
                        >
                            Admin
                        </NavLink>
                    )}

                    {isLoggedIn ? (
                        /* Avatar pill + dropdown */
                        <div className="relative" ref={avatarRef}>
                            <button
                                onClick={() => setAvatarOpen((o) => !o)}
                                aria-haspopup="menu"
                                aria-expanded={avatarOpen}
                                className="flex items-center gap-2.5 border border-line rounded-full pl-3.5 pr-1.5 py-1.5
                           hover:shadow-float transition-shadow cursor-pointer"
                            >
                                <Icon.Menu className="w-4 h-4 text-ink" />
                                <span className="w-8 h-8 rounded-full bg-brand-500 text-white text-xs font-extrabold
                                 flex items-center justify-center">
                                    {initials}
                                </span>
                            </button>

                            {avatarOpen && (
                                <div
                                    role="menu"
                                    className="absolute right-0 top-[calc(100%+8px)] w-60 bg-white rounded-2xl shadow-card
                             border border-line-soft py-2 animate-zoom-in origin-top-right"
                                >
                                    <div className="px-4 py-2.5 border-b border-line-soft mb-1">
                                        <p className="text-sm font-bold text-ink truncate">{user.name}</p>
                                        <p className="text-xs text-ink-faint truncate">{user.email}</p>
                                    </div>
                                    <Link to="/dashboard" role="menuitem" onClick={() => setAvatarOpen(false)}
                                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface-soft cursor-pointer">
                                        <Icon.User className="w-5 h-5" /> Dashboard
                                    </Link>
                                    <Link to="/dashboard?tab=bookings" role="menuitem" onClick={() => setAvatarOpen(false)}
                                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface-soft cursor-pointer">
                                        <Icon.Calendar className="w-5 h-5" /> My trips
                                    </Link>
                                    <Link to="/dashboard?tab=wishlist" role="menuitem" onClick={() => setAvatarOpen(false)}
                                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface-soft cursor-pointer">
                                        <Icon.HeartPlain className="w-5 h-5" /> Wishlist
                                    </Link>
                                    {isAdmin && (
                                        <Link to="/admin" role="menuitem" onClick={() => setAvatarOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface-soft cursor-pointer">
                                            <Icon.Chart className="w-5 h-5" /> Admin panel
                                        </Link>
                                    )}
                                    <div className="border-t border-line-soft mt-1 pt-1">
                                        <button onClick={handleLogout} role="menuitem"
                                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-brand-600
                                 hover:bg-brand-50 cursor-pointer">
                                            <Icon.Logout className="w-5 h-5" /> Log out
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <NavLink
                                to="/login"
                                className="text-sm font-semibold text-ink px-4 py-2.5 rounded-full
                           hover:bg-surface-soft transition-colors cursor-pointer"
                            >
                                Log in
                            </NavLink>
                            <NavLink
                                to="/register"
                                className="text-sm font-bold bg-brand-500 hover:bg-brand-600 text-white
                           px-5 py-2.5 rounded-full transition-colors cursor-pointer"
                            >
                                Sign up
                            </NavLink>
                        </>
                    )}
                </div>

                {/* ── Mobile hamburger ──────────────────────────────── */}
                <button
                    className="md:hidden p-2 text-ink cursor-pointer"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? <Icon.Close className="w-6 h-6" /> : <Icon.Menu className="w-6 h-6" />}
                </button>
            </div>

            {/* ── Mobile sheet ─────────────────────────────────────── */}
            {menuOpen && (
                <div className="md:hidden bg-white border-t border-line-soft px-4 py-4 flex flex-col gap-1 animate-fade-in">
                    {[
                        { to: "/", label: "Home" },
                        { to: "/packages", label: "Packages" },
                        { to: "/destinations", label: "Destinations" },
                        { to: "/about", label: "About" },
                        { to: "/contact", label: "Contact" },
                    ].map(({ to, label }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={to === "/"}
                            onClick={() => setMenuOpen(false)}
                            className={({ isActive }) =>
                                `px-4 py-3 rounded-xl text-sm font-semibold cursor-pointer ${isActive ? "bg-surface-soft text-ink" : "text-ink-soft"
                                }`}
                        >
                            {label}
                        </NavLink>
                    ))}

                    <div className="border-t border-line-soft mt-2 pt-3 flex flex-col gap-1">
                        {isLoggedIn ? (
                            <>
                                <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}
                                    className="px-4 py-3 rounded-xl text-sm font-semibold text-ink-soft cursor-pointer">
                                    Dashboard
                                </NavLink>
                                {isAdmin && (
                                    <NavLink to="/admin" onClick={() => setMenuOpen(false)}
                                        className="px-4 py-3 rounded-xl text-sm font-semibold text-ink-soft cursor-pointer">
                                        Admin panel
                                    </NavLink>
                                )}
                                <button onClick={handleLogout}
                                    className="px-4 py-3 rounded-xl text-sm font-semibold text-brand-600 text-left cursor-pointer">
                                    Log out
                                </button>
                            </>
                        ) : (
                            <div className="flex gap-3 px-2 pt-1">
                                <NavLink to="/login" onClick={() => setMenuOpen(false)}
                                    className="flex-1 text-center text-sm font-bold border border-line rounded-full py-3 cursor-pointer">
                                    Log in
                                </NavLink>
                                <NavLink to="/register" onClick={() => setMenuOpen(false)}
                                    className="flex-1 text-center text-sm font-bold bg-brand-500 text-white rounded-full py-3 cursor-pointer">
                                    Sign up
                                </NavLink>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
