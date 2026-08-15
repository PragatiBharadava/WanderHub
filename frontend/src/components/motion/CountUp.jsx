// ============================================================
//  WanderHub — Count-up number
//  File    : src/components/motion/CountUp.jsx
//  Counts from 0 → `to` when scrolled into view, once.
//  Uses `tabular-nums` so the digits don't jitter mid-count.
// ============================================================

import { useRef, useLayoutEffect } from "react";
import { gsap, prefersReducedMotion, REVEAL_START } from "../../lib/motion.js";

const CountUp = ({
    to,
    duration = 1.6,
    prefix = "",
    suffix = "",
    decimals = 0,
    className = "",
}) => {
    const ref = useRef(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;

        const format = (v) =>
            `${prefix}${Number(v).toLocaleString("en-IN", {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            })}${suffix}`;

        // Reduced motion: show the final value, no animation.
        if (prefersReducedMotion()) {
            el.textContent = format(to);
            return;
        }

        const ctx = gsap.context(() => {
            const counter = { value: 0 };
            el.textContent = format(0);

            gsap.to(counter, {
                value: to,
                duration,
                ease: "power2.out",
                onUpdate: () => { el.textContent = format(counter.value); },
                scrollTrigger: { trigger: el, start: REVEAL_START, once: true },
            });
        }, el);

        return () => ctx.revert();
    }, [to, duration, prefix, suffix, decimals]);

    return <span ref={ref} className={`tabular-nums ${className}`}>{prefix}0{suffix}</span>;
};

export default CountUp;
