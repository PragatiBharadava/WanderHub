// ============================================================
//  WanderHub — User Routes (profile + wishlist)
//  File    : routes/userRoutes.js
//  Base    : /api/users
// ============================================================

import express from "express";
import {
    updateProfile,
    toggleWishlist,
    getWishlist,
} from "../controllers/userController.js";
import auth from "../middleware/auth.js";

const router = express.Router();

// All user routes require a valid JWT
router.put("/profile", auth, updateProfile);
router.get("/wishlist", auth, getWishlist);
router.post("/wishlist/:pkgId", auth, toggleWishlist);   // add ⇄ remove

export default router;
