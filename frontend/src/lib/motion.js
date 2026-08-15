// ============================================================
//  WanderHub — Motion core
//  File    : src/lib/motion.js
//  Purpose : Single place where GSAP is configured. Every
//            animation in the app goes through here so the
//            performance rules below are enforced in one spot.
//
//  PERFORMANCE RULES (please keep to these)
//  ----------------------------------------
//   1. Animate ONLY `transform` and `opacity`. Anything else
//      (width, top, box-shadow, filter…) forces layout/paint on
//      every frame and is what actually makes a site feel slow.
//   2. Scroll reveals use `once: true` so the ScrollTrigger is
//      killed after it fires and stops costing anything.
//   3. Always tear down with `gsap.context().revert()` — React
//      StrictMode mounts twice in dev and would otherwise leave
//      orphaned triggers behind.
//   4. Respect `prefers-reduced-motion`. When it is set, elements
//      render in their FINAL state immediately — never hidden.
// ============================================================

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Slightly snappier default than GSAP's stock "power1.out"
gsap.defaults({ ease: "power2.out", duration: 0.7 });

// Mobile browsers fire resize when the URL bar hides/shows; recalculating
// every trigger for that is wasted work and causes visible jumps.
ScrollTrigger.config({ ignoreMobileResize: true });

// ── Safety net ────────────────────────────────────────────────
// Reveal animations start elements at opacity:0. If ScrollTrigger
// measured the page before images finished loading, positions shift
// and an element can end up "revealed" off-screen — i.e. invisible
// content. Re-measuring after full load (and after web fonts settle)
// prevents that. Cheap: runs at most twice per page load.
if (typeof window !== "undefined") {
    window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
    if (document.fonts?.ready) {
        document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => { });
    }
}

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const prefersReducedMotion = () =>
    typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION_QUERY).matches;

// Coarse pointer ⇒ phone/tablet. Native scrolling there is smoother
// and cheaper on battery than any JS smooth-scroll shim.
export const isTouchDevice = () =>
    typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

// ── Shared reveal presets ─────────────────────────────────────
// `from` values — the element animates FROM these TO its natural state.
export const REVEAL_PRESETS = {
    up: { y: 28, opacity: 0 },
    down: { y: -28, opacity: 0 },
    left: { x: -32, opacity: 0 },
    right: { x: 32, opacity: 0 },
    fade: { opacity: 0 },
    zoom: { scale: 0.94, opacity: 0 },
    blurUp: { y: 20, opacity: 0, filter: "blur(6px)" },
};

// Start the reveal a little before the element reaches the viewport
export const REVEAL_START = "top 88%";

export { gsap, ScrollTrigger };
