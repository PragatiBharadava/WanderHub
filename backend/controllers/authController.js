// ============================================================
//  WanderHub — Authentication Controller (with OTP verification)
//  File    : controllers/authController.js
//  Routes  : POST /api/auth/register     → create user + email OTP
//            POST /api/auth/verify-otp   → verify code + issue JWT
//            POST /api/auth/resend-otp   → re-send a fresh code
//            POST /api/auth/login        → login (verified users only)
//            GET  /api/auth/me           → current profile
//            POST /api/auth/logout       → clear cookie
//
//  Flow    : Register → unverified user saved → 6-digit OTP emailed
//            → user enters code → account verified → JWT issued.
//            Unverified users cannot log in; attempting to do so
//            re-sends a fresh OTP and redirects them to verification.
// ============================================================

import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { AppError } from "../middleware/errorHandler.js";
import { sendOtpEmail, sendWelcomeEmail } from "../utils/sendEmail.js";

// ── Helper: Sign JWT ──────────────────────────────────────────
const signToken = (userId, role) =>
    jwt.sign({ userId, role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });

// ── Helper: Send Token Response ───────────────────────────────
const sendTokenResponse = (user, statusCode, res) => {
    const token = signToken(user._id, user.role);

    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(statusCode).json({
        success: true,
        token,
        user: user.toPublicProfile(),
    });
};

// ── Helper: throttle guard for OTP sending (45s) ─────────────
const OTP_RESEND_COOLDOWN_MS = 45 * 1000;
const secondsUntilResendAllowed = (user) => {
    if (!user.otpLastSentAt) return 0;
    const elapsed = Date.now() - user.otpLastSentAt.getTime();
    return elapsed >= OTP_RESEND_COOLDOWN_MS
        ? 0
        : Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000);
};

// ============================================================
//  @desc    Register a new user → send verification OTP
//  @route   POST /api/auth/register
//  @access  Public
// ============================================================
export const register = async (req, res, next) => {
    try {
        const { name, email, password, phone } = req.body;

        // ── 1. Validate required fields ──────────────────────────
        if (!name || !email || !password) {
            return next(new AppError("Name, email, and password are required", 400));
        }
        if (password.length < 6) {
            return next(new AppError("Password must be at least 6 characters", 400));
        }

        const normalizedEmail = email.toLowerCase().trim();

        // ── 2. Existing account checks ───────────────────────────
        const existingUser = await User.findOne({ email: normalizedEmail })
            .select("+otpCode +otpExpires +otpAttempts +otpLastSentAt");

        if (existingUser && existingUser.isVerified) {
            return next(new AppError("An account with this email already exists", 409));
        }

        let user;
        if (existingUser) {
            // Unverified re-registration: refresh details, re-send OTP.
            // Lets users retry cleanly if they abandoned verification.
            existingUser.name = name.trim();
            existingUser.password = password;     // model hook re-hashes
            existingUser.phone = phone || null;
            user = existingUser;
        } else {
            // NOTE: plain password — the model's pre-save hook hashes it
            // exactly once (hashing here too would double-hash and break login).
            user = new User({
                name: name.trim(),
                email: normalizedEmail,
                password,
                phone: phone || null,
                role: "user",
                isVerified: false,
            });
        }

        // ── 3. Generate + email the OTP ──────────────────────────
        const otp = await user.generateOtp();
        await user.save();
        await sendOtpEmail(user.email, user.name, otp);

        // ── 4. Respond WITHOUT a token — verification required ───
        res.status(201).json({
            success: true,
            needsVerification: true,
            message: `A 6-digit verification code has been sent to ${user.email}`,
            email: user.email,
            resendIn: 45,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Verify the emailed OTP → activate account + JWT
//  @route   POST /api/auth/verify-otp
//  @access  Public
// ============================================================
export const verifyOtp = async (req, res, next) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return next(new AppError("Email and OTP are required", 400));
        }
        if (!/^\d{6}$/.test(String(otp).trim())) {
            return next(new AppError("OTP must be a 6-digit number", 400));
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() })
            .select("+otpCode +otpExpires +otpAttempts +otpLastSentAt");

        if (!user) {
            return next(new AppError("No account found for this email", 404));
        }
        if (user.isVerified) {
            return next(new AppError("This account is already verified. Please log in.", 400));
        }

        // ── Brute-force guard: max 5 wrong attempts per code ─────
        if (user.otpAttempts >= 5) {
            return next(
                new AppError("Too many incorrect attempts. Please request a new code.", 429)
            );
        }

        // ── Expiry check (before hashing comparison) ─────────────
        if (!user.otpCode || !user.otpExpires || user.otpExpires < new Date()) {
            return next(
                new AppError("This code has expired. Please request a new one.", 410)
            );
        }

        const isValid = await user.verifyOtp(String(otp).trim());
        if (!isValid) {
            user.otpAttempts += 1;
            await user.save();
            const left = 5 - user.otpAttempts;
            return next(
                new AppError(
                    left > 0
                        ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} remaining.`
                        : "Too many incorrect attempts. Please request a new code.",
                    401
                )
            );
        }

        // ── Success: activate account, clear OTP state ───────────
        user.isVerified = true;
        user.otpCode = undefined;
        user.otpExpires = undefined;
        user.otpAttempts = 0;
        await user.save();

        // Welcome email + in-app notification (non-blocking failures)
        sendWelcomeEmail(user.email, user.name);
        Notification.create({
            userId: user._id,
            type: "welcome",
            title: "Welcome to WanderHub! 🎉",
            message: "Your account is verified. Start exploring destinations and book your dream trip.",
            link: "/packages",
        }).catch(() => { });

        sendTokenResponse(user, 200, res);
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Re-send a fresh OTP (45s cooldown)
//  @route   POST /api/auth/resend-otp
//  @access  Public
// ============================================================
export const resendOtp = async (req, res, next) => {
    try {
        const { email } = req.body;
        if (!email) return next(new AppError("Email is required", 400));

        const user = await User.findOne({ email: email.toLowerCase().trim() })
            .select("+otpCode +otpExpires +otpAttempts +otpLastSentAt");

        if (!user) {
            return next(new AppError("No account found for this email", 404));
        }
        if (user.isVerified) {
            return next(new AppError("This account is already verified. Please log in.", 400));
        }

        const wait = secondsUntilResendAllowed(user);
        if (wait > 0) {
            return next(
                new AppError(`Please wait ${wait}s before requesting another code.`, 429)
            );
        }

        const otp = await user.generateOtp();
        await user.save();
        await sendOtpEmail(user.email, user.name, otp);

        res.status(200).json({
            success: true,
            message: `A new verification code has been sent to ${user.email}`,
            resendIn: 45,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Login an existing (verified) user
//  @route   POST /api/auth/login
//  @access  Public
// ============================================================
export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return next(new AppError("Email and password are required", 400));
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() })
            .select("+password +otpCode +otpExpires +otpAttempts +otpLastSentAt");

        if (!user) {
            return next(new AppError("Invalid email or password", 401));
        }

        if (!user.isActive) {
            return next(new AppError("Your account has been deactivated. Contact support.", 403));
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return next(new AppError("Invalid email or password", 401));
        }

        // ── Verification gate ────────────────────────────────────
        // Correct credentials but unverified email → auto-send a
        // fresh OTP (respecting cooldown) and tell the client to
        // show the verification screen instead of logging in.
        if (!user.isVerified) {
            const wait = secondsUntilResendAllowed(user);
            if (wait === 0) {
                const otp = await user.generateOtp();
                await user.save();
                await sendOtpEmail(user.email, user.name, otp);
            }
            return res.status(403).json({
                success: false,
                needsVerification: true,
                email: user.email,
                message: "Please verify your email. A verification code has been sent.",
                resendIn: wait > 0 ? wait : 45,
            });
        }

        sendTokenResponse(user, 200, res);
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Get currently logged-in user's profile
//  @route   GET /api/auth/me
//  @access  Private
// ============================================================
export const getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId)
            .select("-password")
            .populate("wishlist", "title images price duration category rating");

        if (!user) {
            return next(new AppError("User no longer exists", 404));
        }

        res.status(200).json({
            success: true,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                profilePic: user.profilePic,
                wishlist: user.wishlist,
                isActive: user.isActive,
                isVerified: user.isVerified,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Logout — clear the httpOnly cookie
//  @route   POST /api/auth/logout
//  @access  Private
// ============================================================
export const logout = (req, res) => {
    res.cookie("token", "", {
        httpOnly: true,
        expires: new Date(0),
    });

    res.status(200).json({
        success: true,
        message: "Logged out successfully",
    });
};
