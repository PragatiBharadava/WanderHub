// ============================================================
//  WanderHub — Lenis smooth scroll provider
//  File    : src/components/motion/SmoothScroll.jsx
//
//  Lenis (~3 kB gz) replaces the browser's stepped wheel scroll
//  with an interpolated one. It is driven by GSAP's ticker rather
//  than its own rAF loop so scroll and animation stay on the same
//  frame — that's what prevents ScrollTrigger jitter.
//
//  Deliberately DISABLED when:
//   • the pointer is coarse (phone/tablet) — native momentum
//     scrolling is smoother and cheaper on battery than any shim
//   • the user prefers reduced motion
//  In both cases the page just scrolls normally.
//
//  The instance is exposed via getLenis() so programmatic jumps
//  (route changes, "back to top") can bypass the interpolation.
// ============================================================

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, prefersReducedMotion, isTouchDevice } from "../../lib/motion.js";

let lenisInstance = null;
export const getLenis = () => lenisInstance;

// Jump to a position, smooth-scroll aware.
export const scrollToTop = (immediate = true) => {
    if (lenisInstance) lenisInstance.scrollTo(0, { immediate });
    else window.scrollTo({ top: 0, behavior: immediate ? "auto" : "smooth" });
};

const SmoothScroll = ({ children }) => {
    useEffect(() => {
        if (isTouchDevice() || prefersReducedMotion()) return;

        const lenis = new Lenis({
            duration: 1.05,                 // higher = floatier; 1.0–1.2 stays responsive
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),  // expo-out
            smoothWheel: true,
            syncTouch: false,               // leave touch to the browser
            wheelMultiplier: 1,
        });
        lenisInstance = lenis;

        // Keep ScrollTrigger's cached positions in sync with Lenis
        lenis.on("scroll", ScrollTrigger.update);

        // Drive Lenis from GSAP's ticker (one rAF loop, not two)
        const raf = (time) => lenis.raf(time * 1000);   // GSAP: seconds → Lenis: ms
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);

        return () => {
            gsap.ticker.remove(raf);
            lenis.destroy();
            lenisInstance = null;
        };
    }, []);

    return children;
};

export default SmoothScroll;
