// ============================================================
//  WanderHub — Destination Routes
//  File    : routes/destinationRoutes.js
//  Base    : /api/destinations
// ============================================================

import express from "express";
import {
    getAllDestinations,
    getDestinationById,
    createDestination,
    updateDestination,
    deleteDestination,
} from "../controllers/destinationController.js";
import auth from "../middleware/auth.js";
import adminOnly from "../middleware/adminOnly.js";

const router = express.Router();

// ── Public Routes ─────────────────────────────────────────────
router.get("/", getAllDestinations);
router.get("/:id", getDestinationById);

// ── Admin-only Mutation Routes ────────────────────────────────
router.post("/", auth, adminOnly, createDestination);
router.put("/:id", auth, adminOnly, updateDestination);
router.delete("/:id", auth, adminOnly, deleteDestination);

export default router;
