// ============================================================
//  WanderHub — Misc Controller (Contact + Newsletter + Notifications)
//  File    : controllers/miscController.js
//  Routes  : POST  /api/contact                → save contact message
//            POST  /api/newsletter             → subscribe email
//            GET   /api/notifications          → my notifications
//            PATCH /api/notifications/read     → mark all read
//            PATCH /api/notifications/:id/read → mark one read
// ============================================================

import mongoose from "mongoose";
import Contact from "../models/Contact.js";
import Newsletter from "../models/Newsletter.js";
import Notification from "../models/Notification.js";
import { AppError } from "../middleware/errorHandler.js";

const EMAIL_RE = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

// ============================================================
//  @desc    Save a "Contact Us" submission
//  @route   POST /api/contact
//  @access  Public
// ============================================================
export const submitContact = async (req, res, next) => {
    try {
        const { name, email, subject, message } = req.body;

        if (!name?.trim() || !email?.trim() || !message?.trim()) {
            return next(new AppError("Name, email, and message are required", 400));
        }
        if (!EMAIL_RE.test(email.trim())) {
            return next(new AppError("Please enter a valid email address", 400));
        }

        await Contact.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            subject: subject?.trim() || "General Enquiry",
            message: message.trim(),
        });

        res.status(201).json({
            success: true,
            message: "Thanks for reaching out! Our team will reply within 24 hours.",
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Subscribe an email to the newsletter (idempotent)
//  @route   POST /api/newsletter
//  @access  Public
// ============================================================
export const subscribeNewsletter = async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email?.trim() || !EMAIL_RE.test(email.trim())) {
            return next(new AppError("Please enter a valid email address", 400));
        }
        const clean = email.trim().toLowerCase();

        const existing = await Newsletter.findOne({ email: clean });
        if (existing) {
            if (!existing.isActive) {
                existing.isActive = true;      // resubscribe
                await existing.save();
            }
            return res.status(200).json({
                success: true,
                message: "You're already on the list — welcome back!",
            });
        }

        await Newsletter.create({ email: clean });

        res.status(201).json({
            success: true,
            message: "Subscribed! Watch your inbox for travel deals ✈️",
        });
    } catch (error) {
        // Unique-index race: treat as already subscribed
        if (error.code === 11000) {
            return res.status(200).json({
                success: true,
                message: "You're already on the list — welcome back!",
            });
        }
        next(error);
    }
};

// ============================================================
//  @desc    My notifications (newest first, capped at 50)
//  @route   GET /api/notifications
//  @access  Private
// ============================================================
export const getMyNotifications = async (req, res, next) => {
    try {
        const notifications = await Notification.find({ userId: req.user.userId })
            .sort({ createdAt: -1 })
            .limit(50);

        const unreadCount = await Notification.countDocuments({
            userId: req.user.userId,
            isRead: false,
        });

        res.status(200).json({
            success: true,
            unreadCount,
            count: notifications.length,
            data: notifications,
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Mark ALL of my notifications as read
//  @route   PATCH /api/notifications/read
//  @access  Private
// ============================================================
export const markAllNotificationsRead = async (req, res, next) => {
    try {
        await Notification.updateMany(
            { userId: req.user.userId, isRead: false },
            { isRead: true }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read",
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================
//  @desc    Mark ONE notification as read
//  @route   PATCH /api/notifications/:id/read
//  @access  Private (owner)
// ============================================================
export const markNotificationRead = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return next(new AppError("Invalid notification id", 400));
        }

        const notification = await Notification.findOneAndUpdate(
            { _id: id, userId: req.user.userId },   // owner check built into query
            { isRead: true },
            { new: true }
        );
        if (!notification) return next(new AppError("Notification not found", 404));

        res.status(200).json({
            success: true,
            data: notification,
        });
    } catch (error) {
        next(error);
    }
};
