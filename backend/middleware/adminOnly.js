// ============================================================
//  WanderHub — Admin-Only Access Guard Middleware
//  File    : middleware/adminOnly.js
//  Purpose : Inspect req.user (set by auth.js) and reject the
//            request with 403 Forbidden if the role is not
//            explicitly 'admin'.
//
//  IMPORTANT: Always chain after auth middleware.
//  Usage   : import adminOnly from "../middleware/adminOnly.js";
//            router.delete("/packages/:id", auth, adminOnly, deletePackage);
// ============================================================

/**
 * adminOnly
 * ─────────────────────────────────────────────────────────────
 * Assumes req.user was already populated by auth.js.
 *
 * Checks: req.user.role === "admin"
 *   ✅ Yes → calls next()        (admin access granted)
 *   ❌ No  → returns 403 JSON   (access explicitly denied)
 */
const adminOnly = (req, res, next) => {
    // ── Guard: ensure auth middleware ran first ──────────────
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Not authenticated. Please log in.",
        });
    }

    // ── Role check: must be exactly 'admin' ──────────────────
    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Forbidden. Admin access only.",
        });
    }

    // ── Access granted ───────────────────────────────────────
    next();
};

export default adminOnly;
