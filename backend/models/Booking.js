// ============================================================
//  WanderHub — Booking Mongoose Model
//  File    : models/Booking.js
//  Purpose : One document per confirmed trip booking. Price is
//            always computed server-side (never trusted from
//            the client) and snapshotted here.
// ============================================================

import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
    {
        // Human-friendly reference shown on receipts & emails, e.g. "WH-8F3K2A"
        bookingRef: {
            type: String,
            unique: true,
            required: true,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Booking must belong to a user"],
            index: true,
        },

        packageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Package",
            required: [true, "Booking must reference a package"],
        },

        hotelId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Hotel",
            default: null,
        },

        // ── Trip details ─────────────────────────────────────────
        travelDate: {
            type: Date,
            required: [true, "Travel date is required"],
        },

        adults: {
            type: Number,
            required: true,
            min: [1, "At least 1 adult is required"],
            max: [10, "Maximum 10 adults per booking"],
        },

        children: {
            type: Number,
            default: 0,
            min: [0, "Children cannot be negative"],
            max: [10, "Maximum 10 children per booking"],
        },

        // ── Contact snapshot (from the booking form) ─────────────
        contactName: { type: String, required: true, trim: true },
        contactEmail: { type: String, required: true, trim: true, lowercase: true },
        contactPhone: { type: String, required: true, trim: true },

        // ── Price snapshot (computed server-side) ────────────────
        pricePerPerson: { type: Number, required: true, min: 0 },
        hotelSurcharge: { type: Number, default: 0, min: 0 },
        totalPrice: { type: Number, required: true, min: 0 },

        // ── Payment (Razorpay-shaped; currently a MOCK gateway) ──
        // These mirror the exact fields a real Razorpay integration
        // stores, so switching to the live SDK is a config change
        // rather than a schema migration. See utils/razorpay.js.
        payment: {
            status: {
                type: String,
                enum: {
                    values: ["pending", "paid", "failed", "refunded"],
                    message: "Invalid payment status",
                },
                default: "pending",
                index: true,
            },
            // "card" | "upi" | "netbanking" | "wallet"
            method: { type: String, default: null },
            // Razorpay identifiers: order_XXXX / pay_XXXX
            orderId: { type: String, default: null },
            paymentId: { type: String, default: null },
            // HMAC-SHA256 of `${orderId}|${paymentId}` — verified server-side
            signature: { type: String, default: null },
            amount: { type: Number, default: 0 },      // in paise, as Razorpay reports it
            paidAt: { type: Date, default: null },
            failureReason: { type: String, default: null },
            // True while RAZORPAY_MOCK is on, so real and simulated
            // payments stay distinguishable in reports.
            isMock: { type: Boolean, default: true },
        },

        // ── Lifecycle ────────────────────────────────────────────
        status: {
            type: String,
            enum: {
                values: ["pending", "confirmed", "completed", "cancelled"],
                message: "Invalid booking status",
            },
            default: "confirmed",
            index: true,
        },

        cancelledAt: { type: Date, default: null },
    },
    { timestamps: true }
);

// Common dashboard query: latest bookings per user
bookingSchema.index({ userId: 1, createdAt: -1 });

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
