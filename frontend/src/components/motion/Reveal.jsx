// ============================================================
//  WanderHub — Scroll reveal primitives
//  File    : src/components/motion/Reveal.jsx
//
//  <Reveal>          → animates itself into view
//  <RevealGroup>     → staggers its direct children into view
//  <Parallax>        → gentle scroll-linked drift
//
//  All three no-op (rendering the final state instantly) when the
//  user prefers reduced motion. See src/lib/motion.js for the
//  performance rules these follow.
// ============================================================

import { useRef, useLayoutEffect } from "react";
import {
    gsap, prefersReducedMotion, REVEAL_PRESETS, REVEAL_START,
} from "../../lib/motion.js";

// ── Single element reveal ─────────────────────────────────────
const Reveal = ({
    children,
    preset = "up",
    delay = 0,
    duration = 0.7,
    start = REVEAL_START,
    as: Tag = "div",
    className = "",
    ...rest
}) => {
    const ref = useRef(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || prefersReducedMotion()) return;

        const ctx = gsap.context(() => {
            gsap.from(el, {
                ...(REVEAL_PRESETS[preset] ?? REVEAL_PRESETS.up),
                duration,
                delay,
                // `once` kills the trigger after firing — zero ongoing cost
                scrollTrigger: { trigger: el, start, once: true },
                // Drop the compositor hint the moment we're done
                clearProps: "transform,opacity,filter",
            });
        }, el);

        return () => ctx.revert();
    }, [preset, delay, duration, start]);

    return <Tag ref={ref} className={className} {...rest}>{children}</Tag>;
};

// ── Staggered children ────────────────────────────────────────
// Wrap a grid/list; each direct child animates in sequence.
export const RevealGroup = ({
    children,
    preset = "up",
    stagger = 0.07,
    duration = 0.6,
    delay = 0,
    start = REVEAL_START,
    as: Tag = "div",
    className = "",
    ...rest
}) => {
    const ref = useRef(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || !el.children.length || prefersReducedMotion()) return;

        const ctx = gsap.context(() => {
            gsap.from(Array.from(el.children), {
                ...(REVEAL_PRESETS[preset] ?? REVEAL_PRESETS.up),
                duration,
                delay,
                stagger,
                scrollTrigger: { trigger: el, start, once: true },
                clearProps: "transform,opacity,filter",
            });
        }, el);

        return () => ctx.revert();
        // Re-run when the number of children changes (data finished loading)
    }, [preset, stagger, duration, delay, start, Array.isArray(children) ? children.length : 0]);

    return <Tag ref={ref} className={className} {...rest}>{children}</Tag>;
};

// ── Scroll-linked parallax drift ──────────────────────────────
// `speed` is the fraction of scroll distance to offset by.
// Keep it small (0.1–0.3); anything more reads as broken.
export const Parallax = ({
    children,
    speed = 0.18,
    as: Tag = "div",
    className = "",
    ...rest
}) => {
    const ref = useRef(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || prefersReducedMotion()) return;

        const ctx = gsap.context(() => {
            gsap.to(el, {
                yPercent: speed * 100,
                ease: "none",
                scrollTrigger: {
                    trigger: el,
                    start: "top bottom",
                    end: "bottom top",
                    // `scrub` ties progress to scroll position; the number
                    // adds smoothing so it never feels twitchy.
                    scrub: 0.6,
                },
            });
        }, el);

        return () => ctx.revert();
    }, [speed]);

    return <Tag ref={ref} className={className} {...rest}>{children}</Tag>;
};

export default Reveal;
