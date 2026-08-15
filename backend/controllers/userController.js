// ============================================================
//  WanderHub — User Controller (profile + wishlist)
//  File    : controllers/userController.js
//  Routes  : PUT    /api/users/profile          → update name/phone/password
//            POST   /api/users/wishlist/:pkgId  → toggle wishlist entry
//            GET    /api/users/wishlist         → populated wishlist
// ============================================================

import mongoose from "mongoose";
import User from "../models/User.js";
import Package from "../models/Package.js";
import { AppError } from "../middleware/errorHandler.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ============================================================
//  @desc    Update my profile (name / phone / optional password)
//  @route   PUT /api/users/profile
//  @access  Private
// ============================================================
export const updateProfile = async (req, res, next) => {
    try {
        const { name, phone, currentPassword, newPassword } = req.body;

        const user = await User.findById(req.user.userId).select("+password");
        if (!user) return next(new AppError("User not found", 404));

        // ── Basic fields ─────────────────────────────────────────
        if (name !== undefined) {
            if (!String(name).trim() || String(name).trim().length < 2) {
                return next(new AppError("Name must be at least 2 characters", 400));
            }
            user.name = String(name).trim();
        }

        if (phone !== undefined) {
            const clean = String(phone).trim();
            if (clean && !/^[6-9]\d{9}$/.test(clean)) {
                return next(new AppError("Please enter a valid 10-digit Indian phone number", 400));
            }
            user.phone = clean || null;
        }

        // ── Password change (requires current password) ──────────
        if (newPassword) {
            if (!currentPassword) {
                return next(new AppError("Current password is required to set a new one", 400));
            }
            const isMatch = await user.comparePassword(currentPassword);
            if (!isMatch) {
                return next(new AppError("Current password is incorrect", 401));
            }
            if (String(newPassword).length < 6) {
                return next(new AppError("New password must be at least 6 characters", 400));
            }
            user.password = String(newPassword); // model hook re-hashes
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: "Profile updated",
            user: user.toPublicProfile(),
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Toggle a package in my wishlist (add ⇄ remove)
//  @route   POST /api/users/wishlist/:pkgId
//  @access  Private
// ============================================================
export const toggleWishlist = async (req, res, next) => {
    try {
        const { pkgId } = req.params;
        if (!isValidId(pkgId)) return next(new AppError("Invalid package id", 400));

        const pkg = await Package.findById(pkgId).select("_id");
        if (!pkg) return next(new AppError("Package not found", 404));

        const user = await User.findById(req.user.userId);
        if (!user) return next(new AppError("User not found", 404));

        const already = user.wishlist.some((id) => id.toString() === pkgId);
        if (already) {
            user.wishlist = user.wishlist.filter((id) => id.toString() !== pkgId);
        } else {
            user.wishlist.push(pkg._id);
        }
        await user.save();

        res.status(200).json({
            success: true,
            inWishlist: !already,
            message: already ? "Removed from wishlist" : "Added to wishlist",
            wishlist: user.wishlist,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Get my wishlist, fully populated for card display
//  @route   GET /api/users/wishlist
//  @access  Private
// ============================================================
export const getWishlist = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId).populate({
            path: "wishlist",
            select: "title images price duration category rating reviewCount destinationId",
            populate: { path: "destinationId", select: "name country" },
        });
        if (!user) return next(new AppError("User not found", 404));

        res.status(200).json({
            success: true,
            count: user.wishlist.length,
            data: user.wishlist,
        });
    } catch (error) {
        next(error);
    }
};
