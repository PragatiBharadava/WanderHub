/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
        extend: {
            // ── WanderHub design tokens (Airbnb-inspired) ─────────
            colors: {
                brand: {
                    50: "#fff1f3",
                    100: "#ffe0e5",
                    200: "#ffc6d0",
                    300: "#ff9dae",
                    400: "#ff6382",
                    500: "#FF385C",   // primary — Airbnb "Rausch"
                    600: "#ed1152",
                    700: "#c80845",
                    800: "#a70a41",
                    900: "#8e0d3e",
                },
                ink: {
                    DEFAULT: "#222222", // primary text
                    soft: "#717171",  // secondary text
                    faint: "#B0B0B0",  // tertiary text
                },
                line: {
                    DEFAULT: "#DDDDDD", // strong border
                    soft: "#EBEBEB",  // subtle border
                },
                surface: {
                    DEFAULT: "#FFFFFF",
                    soft: "#F7F7F7",
                },
            },
            fontFamily: {
                sans: ['"Plus Jakarta Sans"', "Inter", "Segoe UI", "system-ui", "sans-serif"],
            },
            boxShadow: {
                card: "0 6px 16px rgba(0,0,0,0.12)",
                float: "0 3px 12px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.08)",
                pill: "0 1px 2px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.05)",
            },
            keyframes: {
                shimmer: {
                    "100%": { transform: "translateX(100%)" },
                },
                "fade-up": {
                    "0%": { opacity: "0", transform: "translateY(12px)" },
                    "100%": { opacity: "1", transform: "translateY(0)" },
                },
                "fade-in": {
                    "0%": { opacity: "0" },
                    "100%": { opacity: "1" },
                },
                "zoom-in": {
                    "0%": { opacity: "0", transform: "scale(0.96)" },
                    "100%": { opacity: "1", transform: "scale(1)" },
                },
                "slide-in-right": {
                    "0%": { opacity: "0", transform: "translateX(24px)" },
                    "100%": { opacity: "1", transform: "translateX(0)" },
                },
                "toast-in": {
                    "0%": { opacity: "0", transform: "translateY(16px) scale(0.97)" },
                    "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
                },
                "pop-heart": {
                    "0%": { transform: "scale(1)" },
                    "40%": { transform: "scale(1.3)" },
                    "100%": { transform: "scale(1)" },
                },
            },
            animation: {
                shimmer: "shimmer 1.6s infinite",
                "fade-up": "fade-up 0.45s ease-out both",
                "fade-in": "fade-in 0.3s ease-out both",
                "zoom-in": "zoom-in 0.3s ease-out both",
                "slide-in-right": "slide-in-right 0.3s ease-out both",
                "toast-in": "toast-in 0.25s ease-out both",
                "pop-heart": "pop-heart 0.35s ease-out",
            },
        },
    },
    plugins: [],
};
