// ============================================================
//  WanderHub — Payment Controller (mock Razorpay gateway)
//  File    : controllers/paymentController.js
//  Routes  : GET  /api/payments/config          → public key + mode
//            POST /api/payments/order           → create an order
//            POST /api/payments/verify          → verify + mark paid
//            POST /api/payments/fail            → record a failure
//
//  The amount charged is ALWAYS read from the booking document —
//  never from the request body — so a client cannot under-pay by
//  tampering with the payload. Same principle as booking pricing.
//  See utils/razorpay.js for what "mock" does and does not fake.
// ============================================================

import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Notification from "../models/Notification.js";
import { AppError } from "../middleware/errorHandler.js";
import {
    createOrder,
    signMockPayment,
    verifySignature,
    getKeyId,
    isMockMode,
    toPaise,
    PAYMENT_METHODS,
} from "../utils/razorpay.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Load a booking and confirm the caller owns it.
const loadOwnedBooking = async (bookingId, userId) => {
    if (!bookingId || !isValidId(bookingId)) {
        throw new AppError("A valid bookingId is required", 400);
    }
    const booking = await Booking.findById(bookingId).populate("packageId", "title");
    if (!booking) throw new AppError("Booking not found", 404);
    if (booking.userId.toString() !== userId) {
        throw new AppError("You can only pay for your own bookings", 403);
    }
    return booking;
};

// ============================================================
//  @desc    Public checkout config (key id + mode)
//  @route   GET /api/payments/config
//  @access  Public
// ============================================================
export const getPaymentConfig = (req, res) => {
    res.status(200).json({
        success: true,
        data: {
            keyId: getKeyId(),
            currency: "INR",
            mock: isMockMode(),
            methods: PAYMENT_METHODS,
        },
    });
};

// ============================================================
//  @desc    Create a payment order for a booking
//  @route   POST /api/payments/order   { bookingId }
//  @access  Private (booking owner)
// ============================================================
export const createPaymentOrder = async (req, res, next) => {
    try {
        const booking = await loadOwnedBooking(req.body.bookingId, req.user.userId);

        if (booking.payment?.status === "paid") {
            return next(new AppError("This booking is already paid", 400));
        }
        if (booking.status === "cancelled") {
            return next(new AppError("A cancelled booking cannot be paid for", 400));
        }

        // Amount comes from the stored, server-computed total.
        const order = await createOrder({
            amount: booking.totalPrice,
            receipt: booking.bookingRef,
            notes: {
                bookingRef: booking.bookingRef,
                packageTitle: booking.packageId?.title ?? "",
            },
        });

        booking.payment.orderId = order.id;
        booking.payment.amount = order.amount;
        booking.payment.status = "pending";
        booking.payment.isMock = isMockMode();
        booking.payment.failureReason = null;
        await booking.save();

        res.status(201).json({
            success: true,
            message: "Payment order created",
            data: {
                orderId: order.id,
                amount: order.amount,          // paise
                amountInRupees: booking.totalPrice,
                currency: order.currency,
                keyId: getKeyId(),
                mock: isMockMode(),
                bookingRef: booking.bookingRef,
                packageTitle: booking.packageId?.title ?? "",
            },
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Verify a payment and mark the booking paid
//  @route   POST /api/payments/verify
//           { bookingId, method, razorpayPaymentId?, razorpaySignature? }
//  @access  Private (booking owner)
//
//  In MOCK mode the browser has no real gateway to sign the payment,
//  so the server signs it here and then verifies its own signature.
//  In LIVE mode the client passes the ids/signature Razorpay returned
//  and the same verifySignature() call is the one that matters.
// ============================================================
export const verifyPayment = async (req, res, next) => {
    try {
        const { bookingId, method, razorpayPaymentId, razorpaySignature } = req.body;
        const booking = await loadOwnedBooking(bookingId, req.user.userId);

        if (booking.payment?.status === "paid") {
            return next(new AppError("This booking is already paid", 400));
        }

        const orderId = booking.payment?.orderId;
        if (!orderId) {
            return next(new AppError("No payment order found — start checkout again", 400));
        }

        if (method && !PAYMENT_METHODS.includes(method)) {
            return next(new AppError("Unsupported payment method", 400));
        }

        // Mock mode signs locally; live mode uses what the gateway sent.
        const { paymentId, signature } = isMockMode()
            ? signMockPayment(orderId)
            : { paymentId: razorpayPaymentId, signature: razorpaySignature };

        // ── The real security gate (identical in both modes) ──
        if (!verifySignature({ orderId, paymentId, signature })) {
            booking.payment.status = "failed";
            booking.payment.failureReason = "Signature verification failed";
            await booking.save();
            return next(new AppError("Payment verification failed", 400));
        }

        booking.payment.status = "paid";
        booking.payment.method = method || "card";
        booking.payment.paymentId = paymentId;
        booking.payment.signature = signature;
        booking.payment.paidAt = new Date();
        booking.payment.failureReason = null;
        booking.payment.isMock = isMockMode();
        // Payment settles a pending booking.
        if (booking.status === "pending") booking.status = "confirmed";
        await booking.save();

        Notification.create({
            userId: booking.userId,
            type: "booking_confirmed",
            title: `Payment received — ${booking.bookingRef}`,
            message: `We've received ₹${booking.totalPrice.toLocaleString("en-IN")} for "${booking.packageId?.title ?? "your trip"}".`,
            link: "/dashboard?tab=bookings",
        }).catch(() => { });

        res.status(200).json({
            success: true,
            message: "Payment successful",
            data: {
                bookingRef: booking.bookingRef,
                paymentId,
                orderId,
                method: booking.payment.method,
                amount: booking.totalPrice,
                paidAt: booking.payment.paidAt,
                mock: booking.payment.isMock,
            },
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Record a failed / abandoned payment attempt
//  @route   POST /api/payments/fail   { bookingId, reason }
//  @access  Private (booking owner)
// ============================================================
export const failPayment = async (req, res, next) => {
    try {
        const booking = await loadOwnedBooking(req.body.bookingId, req.user.userId);

        if (booking.payment?.status === "paid") {
            return next(new AppError("This booking is already paid", 400));
        }

        booking.payment.status = "failed";
        booking.payment.failureReason =
            String(req.body.reason || "Payment was declined").slice(0, 200);
        await booking.save();

        res.status(200).json({
            success: true,
            message: "Payment marked failed",
            data: { bookingRef: booking.bookingRef, reason: booking.payment.failureReason },
        });
    } catch (error) {
        next(error);
    }
};

// Exported for tests / future refunds
export const paise = toPaise;
