// ============================================================
//  WanderHub — Booking Routes
//  File    : routes/bookingRoutes.js
//  Base    : /api/bookings
// ============================================================

import express from "express";
import {
    createBooking,
    getMyBookings,
    cancelBooking,
    getAllBookings,
    updateBookingStatus,
    deleteBooking,
} from "../controllers/bookingController.js";
import auth from "../middleware/auth.js";
import adminOnly from "../middleware/adminOnly.js";

const router = express.Router();

// ── User Routes (JWT required) ────────────────────────────────
router.post("/", auth, createBooking);          // create booking
router.get("/my", auth, getMyBookings);         // my booking history
router.patch("/:id/cancel", auth, cancelBooking); // cancel own booking

// ── Admin Routes ──────────────────────────────────────────────
router.get("/", auth, adminOnly, getAllBookings);
router.patch("/:id/status", auth, adminOnly, updateBookingStatus);
router.delete("/:id", auth, adminOnly, deleteBooking);

export default router;
