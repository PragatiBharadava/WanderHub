// ============================================================
//  WanderHub — Admin Routes
//  File    : routes/adminRoutes.js
//  Base    : /api/admin       (every route is admin-gated)
// ============================================================

import express from "express";
import {
    getOverviewStats,
    getAnalytics,
    getAllUsers,
    toggleBlockUser,
    deleteUser,
} from "../controllers/adminController.js";
import auth from "../middleware/auth.js";
import adminOnly from "../middleware/adminOnly.js";

const router = express.Router();

// Gate the entire router: JWT + admin role
router.use(auth, adminOnly);

router.get("/stats", getOverviewStats);         // overview cards
router.get("/analytics", getAnalytics);         // aggregation reports
router.get("/users", getAllUsers);              // manage users list
router.patch("/users/:id/block", toggleBlockUser);
router.delete("/users/:id", deleteUser);

export default router;
