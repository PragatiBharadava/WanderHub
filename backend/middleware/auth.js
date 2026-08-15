// ============================================================
//  WanderHub — JWT Authentication Middleware
//  File    : middleware/auth.js
//  Purpose : Extract the Bearer token from the Authorization
//            header, verify it with JWT_SECRET, decode the
//            payload, and attach it to req.user.
//
//  Usage   : import auth from "../middleware/auth.js";
//            router.get("/profile", auth, getProfile);
// ============================================================

import jwt from "jsonwebtoken";

/**
 * auth
 * ─────────────────────────────────────────────────────────────
 * Step 1 — Read the Authorization header.
 *          Expects format: "Bearer <token>"
 *
 * Step 2 — Extract the raw token string after "Bearer ".
 *          If missing → 401 Unauthorized immediately.
 *
 * Step 3 — Verify the token signature and expiry using
 *          process.env.JWT_SECRET.
 *          If invalid or expired → 401 Unauthorized.
 *
 * Step 4 — Assign the decoded payload (userId, role, iat, exp)
 *          to req.user and call next().
 */
const auth = (req, res, next) => {
    // ── Step 1: Read Authorization header ───────────────────
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Access denied. No token provided. Please log in.",
        });
    }

    // ── Step 2: Extract raw token ────────────────────────────
    const token = authHeader.split(" ")[1]; // "Bearer <token>" → "<token>"

    if (!token || token.trim() === "") {
        return res.status(401).json({
            success: false,
            message: "Access denied. Token is malformed.",
        });
    }

    // ── Step 3: Verify signature with JWT_SECRET ─────────────
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // decoded contains: { userId, role, iat, exp }

        // ── Step 4: Attach decoded payload to req.user ──────────
        req.user = decoded;

        next(); // hand off to next middleware or route handler

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token has expired. Please log in again.",
            });
        }

        return res.status(401).json({
            success: false,
            message: "Invalid token. Authentication failed.",
        });
    }
};

export default auth;
