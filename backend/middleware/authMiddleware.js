// ============================================================
//  WanderHub — JWT Authentication Middleware
//  File    : middleware/authMiddleware.js
//  Purpose : Verify the JWT on every protected route request
//            and attach the decoded user payload to req.user.
// ============================================================

import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AppError } from "./errorHandler.js";

// ── protect ───────────────────────────────────────────────────
/**
 * Checks for a valid JWT in:
 *   1. Authorization header: "Bearer <token>"
 *   2. httpOnly cookie:      req.cookies.token
 *
 * On success  → attaches decoded { userId, role } to req.user
 * On failure  → passes AppError(401) to errorHandler
 */
export const protect = async (req, res, next) => {
    try {
        let token;

        // ── 1. Extract token ──────────────────────────────────
        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.split(" ")[1];
        } else if (req.cookies?.token) {
            token = req.cookies.token;
        }

        if (!token) {
            return next(
                new AppError("Not authenticated. Please log in to access this route.", 401)
            );
        }

        // ── 2. Verify signature and expiry ────────────────────
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // decoded: { userId, role, iat, exp }

        // ── 3. Check the user still exists in DB ───────────────
        const currentUser = await User.findById(decoded.userId);
        if (!currentUser) {
            return next(
                new AppError("The user belonging to this token no longer exists.", 401)
            );
        }

        // ── 4. Check account is active ────────────────────────
        if (!currentUser.isActive) {
            return next(
                new AppError("Your account has been deactivated. Contact support.", 403)
            );
        }

        // ── 5. Attach to request ──────────────────────────────
        req.user = decoded; // { userId, role }
        next();

    } catch (error) {
        if (error.name === "JsonWebTokenError") {
            return next(new AppError("Invalid token. Please log in again.", 401));
        }
        if (error.name === "TokenExpiredError") {
            return next(new AppError("Your session has expired. Please log in again.", 401));
        }
        next(error);
    }
};

// ── restrictTo ────────────────────────────────────────────────
/**
 * Role-based access guard. Always used after protect().
 * Usage: router.delete("/users/:id", protect, restrictTo("admin"), deleteUser);
 *
 * @param  {...string} roles  Allowed roles, e.g. "admin", "user"
 */
export const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(
                new AppError("You do not have permission to perform this action.", 403)
            );
        }
        next();
    };
};
