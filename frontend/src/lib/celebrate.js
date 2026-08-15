// ============================================================
//  WanderHub — Celebration burst
//  File    : src/lib/celebrate.js
//  Used for the one genuinely celebratory moment in the app:
//  a successful booking payment.
//
//  canvas-confetti is loaded with a DYNAMIC import so its ~2 kB
//  and its canvas work never touch the initial page load — it is
//  only fetched at the instant someone actually completes a
//  payment. Silently no-ops on failure; a missing flourish must
//  never break the success screen.
// ============================================================

import { prefersReducedMotion } from "./motion.js";

export const celebrate = async () => {
    if (prefersReducedMotion()) return;

    try {
        const { default: confetti } = await import("canvas-confetti");

        // Brand rose + warm golds, fired from both lower corners so
        // nothing obscures the receipt in the middle of the screen.
        const colors = ["#FF385C", "#FF7A90", "#FFC6D0", "#FBBF24", "#FFFFFF"];
        const base = { particleCount: 42, spread: 62, colors, disableForReducedMotion: true };

        confetti({ ...base, origin: { x: 0.1, y: 0.85 }, angle: 62 });
        confetti({ ...base, origin: { x: 0.9, y: 0.85 }, angle: 118 });

        // A smaller second wave for a bit of depth
        setTimeout(() => {
            confetti({ ...base, particleCount: 26, origin: { x: 0.5, y: 0.75 }, spread: 90 });
        }, 180);
    } catch {
        // Confetti is pure decoration — never surface a failure.
    }
};
