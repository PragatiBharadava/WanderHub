// ============================================================
//  WanderHub — Admin Controller (stats + analytics + user mgmt)
//  File    : controllers/adminController.js
//  Routes  : GET    /api/admin/stats          → overview cards
//            GET    /api/admin/analytics      → aggregation reports
//            GET    /api/admin/users          → paginated user list
//            PATCH  /api/admin/users/:id/block→ toggle isActive
//            DELETE /api/admin/users/:id      → delete user
//
//  Phase 8 + Phase 10: every report uses MongoDB aggregation.
// ============================================================

import mongoose from "mongoose";
import User from "../models/User.js";
import Package from "../models/Package.js";
import Hotel from "../models/Hotel.js";
import Destination from "../models/Destination.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import Contact from "../models/Contact.js";
import Newsletter from "../models/Newsletter.js";
import { AppError } from "../middleware/errorHandler.js";

// ============================================================
//  @desc    Overview counts + revenue + recent bookings
//  @route   GET /api/admin/stats
//  @access  Admin
// ============================================================
export const getOverviewStats = async (req, res, next) => {
    try {
        const [
            users, packages, hotels, destinations, bookings,
            reviews, contacts, subscribers,
            revenueAgg, recentBookings,
        ] = await Promise.all([
            User.countDocuments({ role: "user" }),
            Package.countDocuments(),
            Hotel.countDocuments(),
            Destination.countDocuments(),
            Booking.countDocuments(),
            Review.countDocuments(),
            Contact.countDocuments({ isResolved: false }),
            Newsletter.countDocuments({ isActive: true }),
            // Revenue counts every booking that wasn't cancelled
            Booking.aggregate([
                { $match: { status: { $ne: "cancelled" } } },
                { $group: { _id: null, total: { $sum: "$totalPrice" } } },
            ]),
            Booking.find()
                .sort({ createdAt: -1 })
                .limit(6)
                .populate("userId", "name email")
                .populate("packageId", "title"),
        ]);

        res.status(200).json({
            success: true,
            data: {
                counts: {
                    users, packages, hotels, destinations,
                    bookings, reviews,
                    openContacts: contacts,
                    subscribers,
                },
                revenue: revenueAgg[0]?.total ?? 0,
                recentBookings,
            },
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Aggregation reports for charts
//  @route   GET /api/admin/analytics
//  @access  Admin
// ============================================================
export const getAnalytics = async (req, res, next) => {
    try {
        const twelveMonthsAgo = new Date();
        twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
        twelveMonthsAgo.setDate(1);
        twelveMonthsAgo.setHours(0, 0, 0, 0);

        const [monthly, popularPackages, popularDestinations, ratingStats, statusBreakdown] =
            await Promise.all([

                // ── 1. Monthly bookings + revenue (last 12 months) ──
                Booking.aggregate([
                    { $match: { createdAt: { $gte: twelveMonthsAgo } } },
                    {
                        $group: {
                            _id: {
                                year: { $year: "$createdAt" },
                                month: { $month: "$createdAt" },
                            },
                            bookings: { $sum: 1 },
                            revenue: {
                                $sum: {
                                    $cond: [
                                        { $ne: ["$status", "cancelled"] },
                                        "$totalPrice",
                                        0,
                                    ],
                                },
                            },
                        },
                    },
                    { $sort: { "_id.year": 1, "_id.month": 1 } },
                ]),

                // ── 2. Most-booked packages (top 5) ─────────────────
                Booking.aggregate([
                    { $match: { status: { $ne: "cancelled" } } },
                    {
                        $group: {
                            _id: "$packageId",
                            bookings: { $sum: 1 },
                            revenue: { $sum: "$totalPrice" },
                        },
                    },
                    { $sort: { bookings: -1 } },
                    { $limit: 5 },
                    {
                        $lookup: {
                            from: "packages",
                            localField: "_id",
                            foreignField: "_id",
                            as: "package",
                        },
                    },
                    { $unwind: "$package" },
                    {
                        $project: {
                            title: "$package.title",
                            image: { $arrayElemAt: ["$package.images", 0] },
                            rating: "$package.rating",
                            bookings: 1,
                            revenue: 1,
                        },
                    },
                ]),

                // ── 3. Most popular destinations (via package join) ─
                Booking.aggregate([
                    { $match: { status: { $ne: "cancelled" } } },
                    {
                        $lookup: {
                            from: "packages",
                            localField: "packageId",
                            foreignField: "_id",
                            as: "package",
                        },
                    },
                    { $unwind: "$package" },
                    {
                        $group: {
                            _id: "$package.destinationId",
                            bookings: { $sum: 1 },
                            revenue: { $sum: "$totalPrice" },
                        },
                    },
                    { $sort: { bookings: -1 } },
                    { $limit: 5 },
                    {
                        $lookup: {
                            from: "destinations",
                            localField: "_id",
                            foreignField: "_id",
                            as: "destination",
                        },
                    },
                    { $unwind: "$destination" },
                    {
                        $project: {
                            name: "$destination.name",
                            image: { $arrayElemAt: ["$destination.images", 0] },
                            bookings: 1,
                            revenue: 1,
                        },
                    },
                ]),

                // ── 4. Average rating across all packages ──────────
                Package.aggregate([
                    {
                        $group: {
                            _id: null,
                            avgRating: { $avg: "$rating" },
                            topRating: { $max: "$rating" },
                        },
                    },
                ]),

                // ── 5. Booking status breakdown (pie) ──────────────
                Booking.aggregate([
                    { $group: { _id: "$status", count: { $sum: 1 } } },
                ]),
            ]);

        // Fill empty months so charts always show a continuous 12-month axis
        const monthLabels = [];
        const now = new Date();
        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const found = monthly.find(
                (m) => m._id.year === d.getFullYear() && m._id.month === d.getMonth() + 1
            );
            monthLabels.push({
                label: d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
                bookings: found?.bookings ?? 0,
                revenue: found?.revenue ?? 0,
            });
        }

        res.status(200).json({
            success: true,
            data: {
                monthly: monthLabels,
                popularPackages,
                popularDestinations,
                avgRating: Math.round((ratingStats[0]?.avgRating ?? 0) * 10) / 10,
                statusBreakdown: statusBreakdown.reduce(
                    (acc, s) => ({ ...acc, [s._id]: s.count }),
                    {}
                ),
            },
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Paginated user list (admin "Manage Users")
//  @route   GET /api/admin/users?search=&page=&limit=
//  @access  Admin
// ============================================================
export const getAllUsers = async (req, res, next) => {
    try {
        const { search, page = "1", limit = "20" } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const filter = {};
        if (search?.trim()) {
            const re = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
            filter.$or = [{ name: re }, { email: re }];
        }

        const [users, total] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip((pageNum - 1) * limitNum)
                .limit(limitNum),
            User.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            total,
            totalPages: Math.ceil(total / limitNum),
            page: pageNum,
            data: users,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Block / unblock a user (toggle isActive)
//  @route   PATCH /api/admin/users/:id/block
//  @access  Admin
// ============================================================
export const toggleBlockUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return next(new AppError("Invalid user id", 400));
        }

        const user = await User.findById(id);
        if (!user) return next(new AppError("User not found", 404));

        if (user.role === "admin") {
            return next(new AppError("Admin accounts cannot be blocked", 400));
        }

        user.isActive = !user.isActive;
        await user.save();

        res.status(200).json({
            success: true,
            message: user.isActive ? "User unblocked" : "User blocked",
            data: { _id: user._id, isActive: user.isActive },
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Permanently delete a user account
//  @route   DELETE /api/admin/users/:id
//  @access  Admin
// ============================================================
export const deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return next(new AppError("Invalid user id", 400));
        }

        const user = await User.findById(id);
        if (!user) return next(new AppError("User not found", 404));

        if (user.role === "admin") {
            return next(new AppError("Admin accounts cannot be deleted", 400));
        }

        await user.deleteOne();

        res.status(200).json({
            success: true,
            message: "User deleted",
        });
    } catch (error) {
        next(error);
    }
};
