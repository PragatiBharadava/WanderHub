// ============================================================
//  WanderHub — Express Server Entry Point
//  File    : server.js
//  Author  : WanderHub Dev Team
//  Purpose : Initialize Express app, middleware, DB connection,
//            and route bindings for the WanderHub MERN backend.
// ============================================================

import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import errorHandler from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import destinationRoutes from "./routes/destinationRoutes.js";
import hotelRoutes from "./routes/hotelRoutes.js";
import packageRoutes from "./routes/packageRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import {
  contactRouter,
  newsletterRouter,
  notificationRouter,
} from "./routes/miscRoutes.js";

// ── Load Environment Variables ────────────────────────────────
dotenv.config();

// ── Connect to MongoDB Atlas ──────────────────────────────────
connectDB();

// ── Initialize Express App ────────────────────────────────────
const app = express();

// ── Core Middleware ──────────────────────────────────────────────────────────
// Order matters in Express:
//  1. cors()               → sets CORS headers on every request
//  2. express.json()       → parses incoming JSON bodies (req.body)
//  3. express.urlencoded() → parses HTML form submissions
//  4. Routes               → business logic
//  5. 404 handler          → catches unmatched routes
//  6. errorHandler         → centralized error formatting (MUST be last)
// ─────────────────────────────────────────────────────────────────────────────

// 1. CORS — allow requests from the React frontend (Vite dev server)
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,          // allow cookies / auth headers cross-origin
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 2. Parse incoming JSON request bodies (max 10mb for image base64 if needed)
app.use(express.json({ limit: "10mb" }));

// 3. Parse URL-encoded form data (e.g. from HTML forms)
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// 4. Parse httpOnly cookies (needed for JWT cookie auth)
app.use(cookieParser());

// ── Health Check Route ────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "✈️  WanderHub API is running...",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ── API Routes ───────────────────────────────────────────────
app.use("/api/auth", authRoutes);          // register, OTP verify, login, me, logout
app.use("/api/destinations", destinationRoutes);   // CRUD destinations
app.use("/api/hotels", hotelRoutes);         // CRUD hotels
app.use("/api/packages", packageRoutes);       // CRUD packages + search
app.use("/api/bookings", bookingRoutes);       // booking system (Phase 6)
app.use("/api/payments", paymentRoutes);       // mock Razorpay checkout (Phase 12)
app.use("/api/reviews", reviewRoutes);        // reviews + rating recalc (Phase 7)
app.use("/api/users", userRoutes);          // profile + wishlist (Phase 7)
app.use("/api/admin", adminRoutes);         // stats + analytics + user mgmt (Phase 8)
app.use("/api/contact", contactRouter);       // contact form (Phase 9)
app.use("/api/newsletter", newsletterRouter);    // newsletter subscribe (Phase 9)
app.use("/api/notifications", notificationRouter);  // in-app notifications (Phase 7)

// ── 404 Handler ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
});

// ── Centralized Error Handler ─────────────────────────────────
// MUST be registered after all routes and the 404 handler.
// Handles AppError, Mongoose errors, JWT errors, and generic 500s.
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`\n🚀  WanderHub server running in ${process.env.NODE_ENV} mode`);
  console.log(`📡  Listening on → http://localhost:${PORT}\n`);
});

export default app;
