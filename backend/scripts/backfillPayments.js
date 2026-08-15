// ============================================================
//  WanderHub — one-off migration: backfill booking payments
//  File    : scripts/backfillPayments.js
//  Run     : node scripts/backfillPayments.js
//
//  WHY
//  ---
//  Phase 12 added a `payment` sub-document to Booking. Bookings
//  created before that have no payment data, so the UI would show
//  every historical trip as "unpaid". This backfills them.
//
//  NON-DESTRUCTIVE. Unlike seed.js this deletes nothing — it only
//  fills in the `payment` field on documents that lack one, and is
//  safe to run repeatedly (already-migrated docs are skipped).
//
//  Rule applied:
//    cancelled booking → payment.status = "refunded"
//    everything else   → payment.status = "paid"  (they predate
//                        the gateway, so they were "settled")
// ============================================================

import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "dns";
import Booking from "../models/Booking.js";

// Some ISPs block the SRV lookups that mongodb+srv:// needs.
dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
dotenv.config();

const run = async () => {
    if (!process.env.MONGO_URI) {
        console.error("❌  MONGO_URI is not set in backend/.env");
        process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log("🔗  Connected.\n");

    // Only documents with no payment status yet
    const pending = await Booking.find({
        $or: [{ payment: { $exists: false } }, { "payment.status": { $exists: false } }],
    }).select("_id bookingRef status totalPrice createdAt");

    if (pending.length === 0) {
        console.log("✅  Nothing to migrate — every booking already has payment data.");
        await mongoose.connection.close();
        return;
    }

    console.log(`📦  Found ${pending.length} booking(s) without payment data.\n`);

    const ops = pending.map((b, i) => ({
        updateOne: {
            filter: { _id: b._id },
            update: {
                $set: {
                    payment: {
                        status: b.status === "cancelled" ? "refunded" : "paid",
                        method: ["card", "upi", "netbanking", "wallet"][i % 4],
                        orderId: `order_legacy${String(i).padStart(4, "0")}`,
                        paymentId: `pay_legacy${String(i).padStart(4, "0")}`,
                        signature: null,          // pre-dates the gateway
                        amount: (b.totalPrice ?? 0) * 100,
                        paidAt: b.createdAt ?? new Date(),
                        failureReason: null,
                        isMock: true,
                    },
                },
            },
        },
    }));

    const result = await Booking.bulkWrite(ops);
    console.log(`✅  Migrated ${result.modifiedCount} booking(s).`);

    await mongoose.connection.close();
    console.log("🔌  Done.\n");
};

run().catch(async (err) => {
    console.error(`\n❌  Migration failed: ${err.message}\n`);
    await mongoose.connection.close().catch(() => { });
    process.exit(1);
});
