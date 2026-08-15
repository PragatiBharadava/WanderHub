// ============================================================
//  WanderHub — Review Controller
//  File    : controllers/reviewController.js
//  Routes  : GET    /api/reviews/package/:packageId → public list
//            GET    /api/reviews/my                 → my reviews
//            POST   /api/reviews                    → create/update (upsert)
//            DELETE /api/reviews/:id                → delete own review
//
//  Rule    : One review per user per package. Every mutation
//            recalculates the package's average rating.
// ============================================================

import mongoose from "mongoose";
import Review from "../models/Review.js";
import Package from "../models/Package.js";
import Booking from "../models/Booking.js";
import { AppError } from "../middleware/errorHandler.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ============================================================
//  @desc    Public: list reviews for a package (newest first)
//  @route   GET /api/reviews/package/:packageId
//  @access  Public
// ============================================================
export const getPackageReviews = async (req, res, next) => {
    try {
        const { packageId } = req.params;
        if (!isValidId(packageId)) {
            return next(new AppError("Invalid package id", 400));
        }

        const reviews = await Review.find({ packageId })
            .sort({ createdAt: -1 })
            .limit(50)
            .populate("userId", "name profilePic");

        res.status(200).json({
            success: true,
            count: reviews.length,
            data: reviews,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    My reviews (for the dashboard "Reviews" tab)
//  @route   GET /api/reviews/my
//  @access  Private
// ============================================================
export const getMyReviews = async (req, res, next) => {
    try {
        const reviews = await Review.find({ userId: req.user.userId })
            .sort({ createdAt: -1 })
            .populate("packageId", "title images");

        res.status(200).json({
            success: true,
            count: reviews.length,
            data: reviews,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Create or update my review for a package (upsert)
//  @route   POST /api/reviews   { packageId, rating, comment }
//  @access  Private
// ============================================================
export const upsertReview = async (req, res, next) => {
    try {
        const { packageId, rating, comment = "" } = req.body;

        if (!packageId || !isValidId(packageId)) {
            return next(new AppError("A valid packageId is required", 400));
        }
        const ratingNum = Number(rating);
        if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
            return next(new AppError("Rating must be between 1 and 5", 400));
        }

        const pkg = await Package.findById(packageId);
        if (!pkg) return next(new AppError("Package not found", 404));

        // Reviews are open to all logged-in users, but we flag
        // "Verified Trip" when the user actually booked this package.
        const hasBooked = await Booking.exists({
            userId: req.user.userId,
            packageId,
            status: { $in: ["confirmed", "completed"] },
        });

        const review = await Review.findOneAndUpdate(
            { userId: req.user.userId, packageId },
            {
                rating: ratingNum,
                comment: String(comment).trim().slice(0, 1000),
            },
            { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
        ).populate("userId", "name profilePic");

        await Review.recalcPackageRating(packageId);

        res.status(200).json({
            success: true,
            message: "Review saved",
            verifiedTrip: Boolean(hasBooked),
            data: review,
        });
    } catch (error) {
        // Handle race on the unique (userId, packageId) index gracefully
        if (error.code === 11000) {
            return next(new AppError("You have already reviewed this package", 409));
        }
        next(error);
    }
};

// ============================================================
//  @desc    Delete my review
//  @route   DELETE /api/reviews/:id
//  @access  Private (owner or admin)
// ============================================================
export const deleteReview = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) return next(new AppError("Invalid review id", 400));

        const review = await Review.findById(id);
        if (!review) return next(new AppError("Review not found", 404));

        const isOwner = review.userId.toString() === req.user.userId;
        const isAdmin = req.user.role === "admin";
        if (!isOwner && !isAdmin) {
            return next(new AppError("You can only delete your own reviews", 403));
        }

        const packageId = review.packageId;
        await review.deleteOne();
        await Review.recalcPackageRating(packageId);

        res.status(200).json({
            success: true,
            message: "Review deleted",
        });
    } catch (error) {
        next(error);
    }
};
