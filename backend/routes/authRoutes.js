// ============================================================
//  WanderHub — Authentication Routes
//  File    : routes/authRoutes.js
//  Base    : /api/auth
// ============================================================

import express from "express";
import {
    register,
    verifyOtp,
    resendOtp,
    login,
    getMe,
    logout,
} from "../controllers/authController.js";
import auth from "../middleware/auth.js";          // Bearer token extractor

const router = express.Router();

// ── Public Routes ─────────────────────────────────────────────
// POST /api/auth/register    — create unverified account + email OTP
router.post("/register", register);

// POST /api/auth/verify-otp  — submit 6-digit code → activate + JWT
router.post("/verify-otp", verifyOtp);

// POST /api/auth/resend-otp  — request a fresh code (45s cooldown)
router.post("/resend-otp", resendOtp);

// POST /api/auth/login       — validate credentials + receive JWT
router.post("/login", login);

// ── Protected Routes (JWT required) ──────────────────────────
// GET  /api/auth/me          — return current user profile
router.get("/me", auth, getMe);

// POST /api/auth/logout      — clear httpOnly token cookie
router.post("/logout", auth, logout);

export default router;
