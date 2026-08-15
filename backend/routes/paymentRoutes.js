// ============================================================
//  WanderHub — Payment Routes (mock Razorpay)
//  File    : routes/paymentRoutes.js
//  Base    : /api/payments
// ============================================================

import express from "express";
import {
    getPaymentConfig,
    createPaymentOrder,
    verifyPayment,
    failPayment,
} from "../controllers/paymentController.js";
import auth from "../middleware/auth.js";

const router = express.Router();

// Public — the checkout UI needs the publishable key + mode
router.get("/config", getPaymentConfig);

// Private — every route re-checks that the caller owns the booking
router.post("/order", auth, createPaymentOrder);
router.post("/verify", auth, verifyPayment);
router.post("/fail", auth, failPayment);

export default router;
