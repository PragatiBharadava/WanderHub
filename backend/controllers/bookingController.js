// ============================================================
//  WanderHub — Booking Controller
//  File    : controllers/bookingController.js
//  Routes  : POST   /api/bookings            → create booking
//            GET    /api/bookings/my         → my bookings
//            PATCH  /api/bookings/:id/cancel → cancel my booking
//            GET    /api/bookings            → [admin] list all
//            PATCH  /api/bookings/:id/status → [admin] set status
//            DELETE /api/bookings/:id        → [admin] delete
//
//  Pricing : ALWAYS computed server-side from the package + hotel
//            documents. The client total is ignored.
//              perPerson = package.price (+2000 premium-hotel supplement)
//              total     = perPerson × adults + perPerson × 0.5 × children
// ============================================================

import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Package from "../models/Package.js";
import Hotel from "../models/Hotel.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { AppError } from "../middleware/errorHandler.js";
import {
    sendBookingConfirmationEmail,
    sendBookingCancellationEmail,
} from "../utils/sendEmail.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Premium hotels (nightly rate above this) add a flat per-person supplement.
const PREMIUM_HOTEL_THRESHOLD = 5000;
const PREMIUM_SUPPLEMENT = 2000;
const CHILD_PRICE_FACTOR = 0.5;

// ── Helper: unique human-friendly booking reference ──────────
const generateBookingRef = async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
        const ref = "WH-" + Math.random().toString(36).slice(2, 8).toUpperCase();
        const clash = await Booking.exists({ bookingRef: ref });
        if (!clash) return ref;
    }
    // Practically unreachable; timestamp suffix guarantees uniqueness
    return "WH-" + Date.now().toString(36).toUpperCase();
};

// ============================================================
//  @desc    Create a booking (price computed server-side)
//  @route   POST /api/bookings
//  @access  Private
// ============================================================
export const createBooking = async (req, res, next) => {
    try {
        const {
            packageId, hotelId, travelDate,
            adults, children = 0,
            contactName, contactEmail, contactPhone,
        } = req.body;

        // ── 1. Validate inputs ───────────────────────────────────
        if (!packageId || !isValidId(packageId)) {
            return next(new AppError("A valid packageId is required", 400));
        }
        if (hotelId && !isValidId(hotelId)) {
            return next(new AppError("Invalid hotelId", 400));
        }
        if (!travelDate || isNaN(Date.parse(travelDate))) {
            return next(new AppError("A valid travel date is required", 400));
        }
        const travelDateObj = new Date(travelDate);
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        if (travelDateObj < startOfToday) {
            return next(new AppError("Travel date cannot be in the past", 400));
        }

        const adultsNum = parseInt(adults, 10);
        const childrenNum = parseInt(children, 10) || 0;
        if (!adultsNum || adultsNum < 1 || adultsNum > 10) {
            return next(new AppError("Adults must be between 1 and 10", 400));
        }
        if (childrenNum < 0 || childrenNum > 10) {
            return next(new AppError("Children must be between 0 and 10", 400));
        }

        if (!contactName?.trim() || !contactEmail?.trim() || !contactPhone?.trim()) {
            return next(new AppError("Contact name, email, and phone are required", 400));
        }

        // ── 2. Load package (must be active) ─────────────────────
        const pkg = await Package.findById(packageId);
        if (!pkg || !pkg.isActive) {
            return next(new AppError("Package not found or no longer available", 404));
        }

        // ── 3. Load + validate hotel belongs to the package ──────
        let hotel = null;
        if (hotelId) {
            const belongs = pkg.hotelIds.some((h) => h.toString() === hotelId);
            if (!belongs) {
                return next(new AppError("Selected hotel is not part of this package", 400));
            }
            hotel = await Hotel.findById(hotelId);
            if (!hotel) return next(new AppError("Hotel not found", 404));
        }

        // ── 4. Server-side price calculation ─────────────────────
        const hotelSurcharge =
            hotel && hotel.price > PREMIUM_HOTEL_THRESHOLD ? PREMIUM_SUPPLEMENT : 0;
        const pricePerPerson = pkg.price + hotelSurcharge;
        const totalPrice = Math.round(
            pricePerPerson * adultsNum +
            pricePerPerson * CHILD_PRICE_FACTOR * childrenNum
        );

        // ── 5. Persist ───────────────────────────────────────────
        const bookingRef = await generateBookingRef();
        const booking = await Booking.create({
            bookingRef,
            userId: req.user.userId,
            packageId: pkg._id,
            hotelId: hotel?._id ?? null,
            travelDate: travelDateObj,
            adults: adultsNum,
            children: childrenNum,
            contactName: contactName.trim(),
            contactEmail: contactEmail.trim().toLowerCase(),
            contactPhone: contactPhone.trim(),
            pricePerPerson,
            hotelSurcharge,
            totalPrice,
            status: "confirmed",
        });

        // ── 6. Side effects: email + notification (non-blocking) ─
        sendBookingConfirmationEmail(booking.contactEmail, booking.contactName, {
            bookingRef: booking.bookingRef,
            packageTitle: pkg.title,
            hotelName: hotel?.name ?? "",
            travelDate: booking.travelDate,
            adults: booking.adults,
            children: booking.children,
            totalPrice: booking.totalPrice,
        });

        Notification.create({
            userId: req.user.userId,
            type: "booking_confirmed",
            title: `Booking confirmed — ${booking.bookingRef} ✅`,
            message: `Your trip "${pkg.title}" is booked for ${travelDateObj.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`,
            link: "/dashboard?tab=bookings",
        }).catch(() => { });

        res.status(201).json({
            success: true,
            message: "Booking confirmed",
            data: booking,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Get the logged-in user's bookings (newest first)
//  @route   GET /api/bookings/my
//  @access  Private
// ============================================================
export const getMyBookings = async (req, res, next) => {
    try {
        const bookings = await Booking.find({ userId: req.user.userId })
            .sort({ createdAt: -1 })
            .populate("packageId", "title images duration category destinationId")
            .populate("hotelId", "name stars location");

        res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Cancel my booking (only pending/confirmed, pre-trip)
//  @route   PATCH /api/bookings/:id/cancel
//  @access  Private (owner)
// ============================================================
export const cancelBooking = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) return next(new AppError("Invalid booking id", 400));

        const booking = await Booking.findById(id).populate("packageId", "title");
        if (!booking) return next(new AppError("Booking not found", 404));

        // Ownership guard
        if (booking.userId.toString() !== req.user.userId) {
            return next(new AppError("You can only cancel your own bookings", 403));
        }

        if (!["pending", "confirmed"].includes(booking.status)) {
            return next(
                new AppError(`A ${booking.status} booking cannot be cancelled`, 400)
            );
        }

        booking.status = "cancelled";
        booking.cancelledAt = new Date();
        await booking.save();

        // Side effects (non-blocking)
        sendBookingCancellationEmail(booking.contactEmail, booking.contactName, {
            bookingRef: booking.bookingRef,
            packageTitle: booking.packageId?.title ?? "your trip",
        });
        Notification.create({
            userId: booking.userId,
            type: "booking_cancelled",
            title: `Booking cancelled — ${booking.bookingRef}`,
            message: `Your booking for "${booking.packageId?.title ?? "your trip"}" has been cancelled.`,
            link: "/dashboard?tab=bookings",
        }).catch(() => { });

        res.status(200).json({
            success: true,
            message: "Booking cancelled",
            data: booking,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    [Admin] List all bookings with filters + pagination
//  @route   GET /api/bookings?status=&page=&limit=
//  @access  Admin
// ============================================================
export const getAllBookings = async (req, res, next) => {
    try {
        const { status, page = "1", limit = "20" } = req.query;

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const filter = {};
        if (status) filter.status = status;

        const [bookings, total] = await Promise.all([
            Booking.find(filter)
                .sort({ createdAt: -1 })
                .skip((pageNum - 1) * limitNum)
                .limit(limitNum)
                .populate("userId", "name email")
                .populate("packageId", "title")
                .populate("hotelId", "name"),
            Booking.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            total,
            totalPages: Math.ceil(total / limitNum),
            page: pageNum,
            data: bookings,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    [Admin] Update a booking's status
//  @route   PATCH /api/bookings/:id/status   { status }
//  @access  Admin
// ============================================================
export const updateBookingStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isValidId(id)) return next(new AppError("Invalid booking id", 400));
        if (!["pending", "confirmed", "completed", "cancelled"].includes(status)) {
            return next(new AppError("Invalid status value", 400));
        }

        const booking = await Booking.findById(id).populate("packageId", "title");
        if (!booking) return next(new AppError("Booking not found", 404));

        booking.status = status;
        if (status === "cancelled" && !booking.cancelledAt) {
            booking.cancelledAt = new Date();
        }
        await booking.save();

        // Notify the traveller about admin-driven changes
        const titles = {
            confirmed: `Booking confirmed — ${booking.bookingRef} ✅`,
            completed: `Trip completed — ${booking.bookingRef} 🎒`,
            cancelled: `Booking cancelled — ${booking.bookingRef}`,
            pending: `Booking under review — ${booking.bookingRef}`,
        };
        Notification.create({
            userId: booking.userId,
            type:
                status === "cancelled" ? "booking_cancelled"
                    : status === "completed" ? "booking_completed"
                        : "booking_confirmed",
            title: titles[status],
            message: `Status of your booking for "${booking.packageId?.title ?? "your trip"}" is now: ${status}.`,
            link: "/dashboard?tab=bookings",
        }).catch(() => { });

        if (status === "cancelled") {
            sendBookingCancellationEmail(booking.contactEmail, booking.contactName, {
                bookingRef: booking.bookingRef,
                packageTitle: booking.packageId?.title ?? "your trip",
            });
        }

        res.status(200).json({
            success: true,
            message: `Booking marked ${status}`,
            data: booking,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    [Admin] Permanently delete a booking
//  @route   DELETE /api/bookings/:id
//  @access  Admin
// ============================================================
export const deleteBooking = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) return next(new AppError("Invalid booking id", 400));

        const booking = await Booking.findByIdAndDelete(id);
        if (!booking) return next(new AppError("Booking not found", 404));

        res.status(200).json({
            success: true,
            message: "Booking deleted",
        });
    } catch (error) {
        next(error);
    }
};
