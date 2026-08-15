// ============================================================
//  WanderHub — Hotel Routes
//  File    : routes/hotelRoutes.js
//  Base    : /api/hotels
// ============================================================

import express from "express";
import {
    getAllHotels,
    getHotelById,
    createHotel,
    updateHotel,
    deleteHotel,
} from "../controllers/hotelController.js";
import auth from "../middleware/auth.js";
import adminOnly from "../middleware/adminOnly.js";

const router = express.Router();

// ── Public Routes ─────────────────────────────────────────────
router.get("/", getAllHotels);     // supports ?location= query
router.get("/:id", getHotelById);

// ── Admin-only Mutation Routes ────────────────────────────────
router.post("/", auth, adminOnly, createHotel);
router.put("/:id", auth, adminOnly, updateHotel);
router.delete("/:id", auth, adminOnly, deleteHotel);

export default router;
