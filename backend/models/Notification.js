// ============================================================
//  WanderHub — Notification Mongoose Model
//  File    : models/Notification.js
//  Purpose : Per-user in-app notifications (booking confirmed,
//            booking cancelled, welcome, promos...).
// ============================================================

import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Notification must belong to a user"],
            index: true,
        },

        type: {
            type: String,
            enum: {
                values: [
                    "welcome",
                    "booking_confirmed",
                    "booking_cancelled",
                    "booking_completed",
                    "review_reply",
                    "promo",
                    "system",
                ],
                message: "Invalid notification type",
            },
            default: "system",
        },

        title: {
            type: String,
            required: [true, "Notification title is required"],
            trim: true,
            maxlength: [120, "Title cannot exceed 120 characters"],
        },

        message: {
            type: String,
            trim: true,
            maxlength: [500, "Message cannot exceed 500 characters"],
            default: "",
        },

        // Optional deep link, e.g. "/dashboard?tab=bookings"
        link: {
            type: String,
            trim: true,
            default: "",
        },

        isRead: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

// Dashboard query: newest unread first
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
