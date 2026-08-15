// ============================================================
//  WanderHub — Package Routes
//  File    : routes/packageRoutes.js
//  Base    : /api/packages
// ============================================================

import express from "express";
import {
    getAllPackages,
    searchPackages,
    getPackageById,
    createPackage,
    updatePackage,
    deletePackage,
} from "../controllers/packageController.js";
import auth from "../middleware/auth.js";
import adminOnly from "../middleware/adminOnly.js";

const router = express.Router();

// ── Public Routes ─────────────────────────────────────────────
// Supports query params: ?destination=&category=&minPrice=&maxPrice=&minRating=&sort=&page=&limit=
router.get("/", getAllPackages);

// Dedicated search — MUST be before /:id so "search" isn't treated as an ObjectId
// ?destination=Goa  &budget=20000  &minBudget=5000  &startDate=2026-08-01  &endDate=2026-08-30  &q=beach
router.get("/search", searchPackages);

router.get("/:id", getPackageById);

// ── Admin-only Mutation Routes ────────────────────────────────
router.post("/", auth, adminOnly, createPackage);
router.put("/:id", auth, adminOnly, updatePackage);
router.delete("/:id", auth, adminOnly, deletePackage);

export default router;
