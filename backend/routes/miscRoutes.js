// ============================================================
//  WanderHub — Misc Routes (contact / newsletter / notifications)
//  File    : routes/miscRoutes.js
//  Mounted : /api/contact, /api/newsletter, /api/notifications
// ============================================================

import express from "express";
import {
    submitContact,
    subscribeNewsletter,
    getMyNotifications,
    markAllNotificationsRead,
    markNotificationRead,
} from "../controllers/miscController.js";
import auth from "../middleware/auth.js";

// ── Contact ───────────────────────────────────────────────────
export const contactRouter = express.Router();
contactRouter.post("/", submitContact);

// ── Newsletter ────────────────────────────────────────────────
export const newsletterRouter = express.Router();
newsletterRouter.post("/", subscribeNewsletter);

// ── Notifications (all private) ───────────────────────────────
export const notificationRouter = express.Router();
notificationRouter.get("/", auth, getMyNotifications);
notificationRouter.patch("/read", auth, markAllNotificationsRead);
notificationRouter.patch("/:id/read", auth, markNotificationRead);
