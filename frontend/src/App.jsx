// ============================================================
//  WanderHub — App.jsx — Routing Engine
//  File    : src/App.jsx
//  Purpose : Complete client-side routing tree wrapped in the
//            Auth + Toast providers, persistent Navbar + Footer,
//            and guarded private/admin sections.
// ============================================================

import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { useEffect, useLayoutEffect, useRef } from "react";

// ── Providers ──────────────────────────────────────────────────
import { AuthProvider } from "./context/AuthContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";

// ── Motion ─────────────────────────────────────────────────────
import SmoothScroll, { scrollToTop } from "./components/motion/SmoothScroll.jsx";
import { gsap, ScrollTrigger, prefersReducedMotion } from "./lib/motion.js";

// ── Layout Components ──────────────────────────────────────────
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Icon from "./components/ui/Icons.jsx";

// ── Route Guards ───────────────────────────────────────────────
import PrivateRoute from "./components/guards/PrivateRoute.jsx";
import AdminRoute from "./components/guards/AdminRoute.jsx";

// ── Pages ──────────────────────────────────────────────────────
import {
    Home,
    Packages,
    PackageDetails,
    Destinations,
    DestinationDetails,
    Login,
    Register,
    VerifyOtp,
    Dashboard,
    AdminDashboard,
    About,
    Contact,
} from "./pages/index.jsx";

// ── Scroll restoration on route change ────────────────────────
// Goes through the Lenis-aware helper so the jump is instant
// rather than smooth-scrolling the whole page on navigation.
const ScrollToTop = () => {
    const { pathname } = useLocation();
    useEffect(() => {
        scrollToTop(true);
    }, [pathname]);
    return null;
};

// ── Page transition ───────────────────────────────────────────
// A short fade+lift on every route change. Also refreshes
// ScrollTrigger once the new page has painted, so reveals measure
// against the correct document height.
const PageTransition = ({ children }) => {
    const { pathname } = useLocation();
    const ref = useRef(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;

        if (prefersReducedMotion()) {
            ScrollTrigger.refresh();
            return;
        }

        const ctx = gsap.context(() => {
            gsap.fromTo(el,
                { opacity: 0, y: 12 },
                {
                    opacity: 1, y: 0, duration: 0.42, ease: "power2.out",
                    clearProps: "transform,opacity",
                    onComplete: () => ScrollTrigger.refresh(),
                }
            );
        }, el);

        return () => ctx.revert();
    }, [pathname]);

    return <div ref={ref}>{children}</div>;
};

// ── 404 ───────────────────────────────────────────────────────
const NotFound = () => (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <Icon.Compass className="w-16 h-16 text-brand-500" />
        <h1 className="text-4xl font-extrabold text-ink">404 — Off the map</h1>
        <p className="text-ink-soft">The destination you're looking for doesn't exist.</p>
        <Link
            to="/"
            className="mt-4 px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold
                 rounded-full transition-colors cursor-pointer"
        >
            Back to Home
        </Link>
    </div>
);

// ============================================================
//  Route Map
//  PUBLIC   : / /packages /packages/:id /destinations
//             /destinations/:id /about /contact
//             /login /register /verify-otp
//  PRIVATE  : /dashboard
//  ADMIN    : /admin
// ============================================================
const App = () => (
    <BrowserRouter>
        <AuthProvider>
            <ToastProvider>
                <SmoothScroll>
                    <ScrollToTop />
                    <div className="flex flex-col min-h-screen bg-white">
                        <Navbar />

                        <main className="flex-1">
                            <PageTransition>
                                <Routes>
                                    {/* ── Public ─────────────────────────────────── */}
                                    <Route path="/" element={<Home />} />
                                    <Route path="/packages" element={<Packages />} />
                                    <Route path="/packages/:id" element={<PackageDetails />} />
                                    <Route path="/destinations" element={<Destinations />} />
                                    <Route path="/destinations/:id" element={<DestinationDetails />} />
                                    <Route path="/about" element={<About />} />
                                    <Route path="/contact" element={<Contact />} />
                                    <Route path="/login" element={<Login />} />
                                    <Route path="/register" element={<Register />} />
                                    <Route path="/verify-otp" element={<VerifyOtp />} />

                                    {/* ── Private (login required) ───────────────── */}
                                    <Route element={<PrivateRoute />}>
                                        <Route path="/dashboard" element={<Dashboard />} />
                                    </Route>

                                    {/* ── Admin ──────────────────────────────────── */}
                                    <Route element={<AdminRoute />}>
                                        <Route path="/admin" element={<AdminDashboard />} />
                                    </Route>

                                    {/* ── 404 ────────────────────────────────────── */}
                                    <Route path="*" element={<NotFound />} />
                                </Routes>
                            </PageTransition>
                        </main>

                        <Footer />
                    </div>
                </SmoothScroll>
            </ToastProvider>
        </AuthProvider>
    </BrowserRouter>
);

export default App;
