// ============================================================
//  WanderHub — User Mongoose Model
//  File    : models/User.js
//  Purpose : Defines the User schema with authentication fields,
//            role-based access, and pre-save password hashing.
// ============================================================

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
    {
        // ── Identity ────────────────────────────────────────────
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: [2, "Name must be at least 2 characters"],
            maxlength: [50, "Name cannot exceed 50 characters"],
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,          // enforced at DB index level
            lowercase: true,       // always stored in lowercase
            trim: true,
            match: [
                /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                "Please enter a valid email address",
            ],
        },

        // ── Security ─────────────────────────────────────────────
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [6, "Password must be at least 6 characters"],
            select: false,         // never returned in queries by default
        },

        // ── Role-Based Access Control ────────────────────────────
        role: {
            type: String,
            enum: {
                values: ["user", "admin"],
                message: "Role must be either 'user' or 'admin'",
            },
            default: "user",
        },

        // ── Profile ──────────────────────────────────────────────
        phone: {
            type: String,
            trim: true,
            match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian phone number"],
            default: null,
        },

        profilePic: {
            type: String,          // stores URL path (Multer / Cloudinary)
            default: "",
        },

        // ── Account Flags ─────────────────────────────────────────
        isActive: {
            type: Boolean,
            default: true,
        },

        // ── Email Verification (OTP) ─────────────────────────────
        // Users register as unverified; a 6-digit OTP is emailed.
        // Login and protected routes are blocked until isVerified.
        isVerified: {
            type: Boolean,
            default: false,
        },

        otpCode: {
            type: String,          // bcrypt hash of the 6-digit code
            select: false,
        },

        otpExpires: {
            type: Date,
            select: false,
        },

        otpAttempts: {
            type: Number,          // wrong-guess counter (max 5 per code)
            default: 0,
            select: false,
        },

        otpLastSentAt: {
            type: Date,            // resend throttle (min 45s between sends)
            select: false,
        },

        // ── Wishlist Reference ────────────────────────────────────
        wishlist: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Package",
            },
        ],
    },
    {
        timestamps: true, // adds createdAt & updatedAt automatically
    }
);

// ── Pre-Save Hook: Hash Password ──────────────────────────────
// Runs before every .save() call. Only hashes when password is
// new or has been modified (prevents double-hashing on other updates).
userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();

    const salt = await bcrypt.genSalt(12); // 12 rounds = good security/perf balance
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// ── Instance Method: Compare Password ────────────────────────
// Usage: const isMatch = await user.comparePassword(enteredPassword);
userSchema.methods.comparePassword = async function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

// ── Instance Method: Generate OTP ────────────────────────────
// Creates a 6-digit code, stores its bcrypt hash + 10-min expiry,
// resets the attempt counter, and returns the PLAIN code so the
// caller can email it. Plain code is never persisted.
userSchema.methods.generateOtp = async function () {
    const plainOtp = String(Math.floor(100000 + Math.random() * 900000));
    const salt = await bcrypt.genSalt(10);
    this.otpCode = await bcrypt.hash(plainOtp, salt);
    this.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    this.otpAttempts = 0;
    this.otpLastSentAt = new Date();
    return plainOtp;
};

// ── Instance Method: Verify OTP ──────────────────────────────
// Usage: const ok = await user.verifyOtp(enteredCode);
userSchema.methods.verifyOtp = async function (enteredOtp) {
    if (!this.otpCode || !this.otpExpires) return false;
    if (this.otpExpires < new Date()) return false;
    return bcrypt.compare(String(enteredOtp), this.otpCode);
};

// ── Instance Method: Safe Public Profile ─────────────────────
// Returns a plain object without sensitive fields.
// Usage: res.json({ user: user.toPublicProfile() });
userSchema.methods.toPublicProfile = function () {
    return {
        _id: this._id,
        name: this.name,
        email: this.email,
        role: this.role,
        phone: this.phone,
        profilePic: this.profilePic,
        wishlist: this.wishlist,
        isActive: this.isActive,
        isVerified: this.isVerified,
        createdAt: this.createdAt,
    };
};

const User = mongoose.model("User", userSchema);

export default User;
