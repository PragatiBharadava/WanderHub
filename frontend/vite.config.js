import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            // Proxy /api/* → Express backend so no CORS issues in dev
            "/api": {
                target: "http://localhost:5000",
                changeOrigin: true,
            },
        },
    },
    build: {
        rollupOptions: {
            output: {
                // Split the heavy, rarely-changing dependencies into their own
                // chunks. The browser caches them across deploys, and the
                // animation chunk parses in parallel with the app chunk
                // instead of blocking it.
                manualChunks: {
                    "react-vendor": ["react", "react-dom", "react-router-dom"],
                    motion: ["gsap", "lenis"],
                },
            },
        },
        // GSAP + Lenis push us past Vite's default 500 kB warning on the
        // motion chunk; that's expected and it is cached separately.
        chunkSizeWarningLimit: 700,
    },
});
