// ============================================================
//  WanderHub — Review Routes
//  File    : routes/reviewRoutes.js
//  Base    : /api/reviews
// ============================================================

import express from "express";
import {
    getPackageReviews,
    getMyReviews,
    upsertReview,
    deleteReview,
} from "../controllers/reviewController.js";
import auth from "../middleware/auth.js";

const router = express.Router();

// ── Public ────────────────────────────────────────────────────
router.get("/package/:packageId", getPackageReviews);

// ── Private ───────────────────────────────────────────────────
router.get("/my", auth, getMyReviews);
router.post("/", auth, upsertReview);       // create OR update own review
router.delete("/:id", auth, deleteReview);  // owner or admin

export default router;
