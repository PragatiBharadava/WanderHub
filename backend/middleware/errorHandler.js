// ============================================================
//  WanderHub — Global Centralized Error Handler
//  File    : middleware/errorHandler.js
//  Purpose : Single catch-all Express error-handling middleware.
//            Must be registered LAST in server.js (after all
//            routes) so it intercepts errors from the entire app.
//
//  Usage   : app.use(errorHandler);  ← after all app.use(routes)
// ============================================================

// ── Custom Application Error Class ───────────────────────────
/**
 * AppError
 * Throw this anywhere in your controllers/services to produce
 * a structured, HTTP-aware error that the handler below will
 * format into a clean JSON response.
 *
 * Example:
 *   throw new AppError("Package not found", 404);
 */
export class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.name = "AppError";
        // Capture stack trace (V8 only) — excludes constructor frame
        Error.captureStackTrace(this, this.constructor);
    }
}

// ── ANSI colour helpers (zero dependencies) ──────────────────
const red = (s) => `\x1b[31m${s}\x1b[0m`;
const yellow = (s) => `\x1b[33m${s}\x1b[0m`;
const cyan = (s) => `\x1b[36m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;

// ── Error Handler Middleware ──────────────────────────────────
/**
 * errorHandler
 * Express 4-argument middleware — recognised as an error handler
 * because it declares (err, req, res, next).
 *
 * Behaviour:
 *  1. Normalise the status code (default 500).
 *  2. Log the error to the terminal with stack trace in dev mode.
 *  3. Return a clean JSON response — never leaks stack in production.
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
    // ── 1. Resolve Status Code ───────────────────────────────
    let statusCode = err.statusCode || res.statusCode || 500;

    // Express sets res.statusCode to 200 by default even when errors
    // propagate — force it to 500 in that edge case.
    if (statusCode === 200) statusCode = 500;

    // ── 2. Terminal Logging ──────────────────────────────────
    const isDev = process.env.NODE_ENV !== "production";

    console.error(red("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
    console.error(red(`❌  [${statusCode}] ${err.name || "Error"}: ${err.message}`));
    console.error(cyan(`    Route : ${req.method} ${req.originalUrl}`));

    if (isDev && err.stack) {
        // Print the stack trace indented for readability
        const stackLines = err.stack.split("\n").slice(1); // skip first line (message)
        stackLines.forEach((line) => console.error(dim(`    ${line.trim()}`)));
    }

    console.error(red("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n"));

    // ── Handle specific Mongoose / JWT error types ───────────

    // Mongoose bad ObjectId (e.g. /packages/not-an-id)
    if (err.name === "CastError") {
        statusCode = 400;
        err.message = `Invalid ${err.path}: ${err.value}`;
    }

    // Mongoose duplicate key (e.g. duplicate email on register)
    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0] || "field";
        err.message = `Duplicate value entered for '${field}'. Please use a different value.`;
    }

    // Mongoose validation error (schema-level)
    if (err.name === "ValidationError") {
        statusCode = 422;
        err.message = Object.values(err.errors)
            .map((e) => e.message)
            .join(", ");
    }

    // JWT token invalid
    if (err.name === "JsonWebTokenError") {
        statusCode = 401;
        err.message = "Invalid token. Please log in again.";
    }

    // JWT token expired
    if (err.name === "TokenExpiredError") {
        statusCode = 401;
        err.message = "Your session has expired. Please log in again.";
    }

    // ── 3. JSON Response ─────────────────────────────────────
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
        // Stack only exposed in development — never in production
        ...(isDev && { stack: err.stack }),
    });
};

export default errorHandler;
