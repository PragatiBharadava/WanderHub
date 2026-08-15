// ============================================================
//  WanderHub — MongoDB Database Configuration
//  File    : config/db.js
//  Purpose : Establish a secure, monitored Mongoose connection
//            to a MongoDB Atlas cluster using the URI stored
//            in process.env.MONGO_URI.
//
//  Usage   : import connectDB from "./config/db.js";
//            connectDB();   ← call once at server startup
// ============================================================

import mongoose from "mongoose";
import dns from "dns";

// ── Override DNS Servers ──────────────────────────────────────
// Some ISPs block SRV record lookups which mongodb+srv:// requires.
// Force Node.js to use Google (8.8.8.8) + Cloudflare (1.1.1.1)
// so the Atlas cluster hostname resolves correctly.
dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);


// ── ANSI colour helpers (no external dep needed) ─────────────
const green = (s) => `\x1b[32m${s}\x1b[0m`;
const red = (s) => `\x1b[31m${s}\x1b[0m`;
const yellow = (s) => `\x1b[33m${s}\x1b[0m`;
const cyan = (s) => `\x1b[36m${s}\x1b[0m`;

// ── Mongoose Global Event Listeners ──────────────────────────
// These fire for the *lifetime* of the process, not just on
// the initial connect call, so they give real-time visibility.

mongoose.connection.on("connected", () => {
    const { host, port, name } = mongoose.connection;
    console.log(green("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
    console.log(green("✅  MongoDB Atlas — Connection Established"));
    console.log(cyan(`    Host : ${host}:${port}`));
    console.log(cyan(`    DB   : ${name}`));
    console.log(green("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
});

mongoose.connection.on("disconnected", () => {
    console.log(yellow("⚠️   MongoDB Atlas — Connection Disconnected"));
});

mongoose.connection.on("reconnected", () => {
    console.log(green("🔄  MongoDB Atlas — Reconnected Successfully"));
});

mongoose.connection.on("error", (err) => {
    console.error(red(`❌  MongoDB Runtime Error: ${err.message}`));
});

// ── Graceful Shutdown on SIGINT (Ctrl+C) ─────────────────────
process.on("SIGINT", async () => {
    await mongoose.connection.close();
    console.log(yellow("\n🛑  MongoDB connection closed — process terminated.\n"));
    process.exit(0);
});

// ── Main Connection Function ──────────────────────────────────
/**
 * connectDB
 * Connects to MongoDB Atlas using the URI from .env.
 * On success → logs host + DB name.
 * On failure → logs the error and exits with code 1.
 */
const connectDB = async () => {
    // ── Guard: ensure the URI is actually set ────────────────
    if (!process.env.MONGO_URI) {
        console.error(
            red(
                "❌  MONGO_URI is not defined in your .env file.\n" +
                "    Please add it before starting the server."
            )
        );
        process.exit(1);
    }

    try {
        console.log(cyan("🔗  Connecting to MongoDB Atlas..."));

        await mongoose.connect(process.env.MONGO_URI, {
            // Recommended Atlas settings — prevents buffering timeouts
            serverSelectionTimeoutMS: 5000,   // fail fast if cluster unreachable
            socketTimeoutMS: 45000,           // close sockets after 45s of inactivity
        });

        // "connected" event above fires automatically — no need for extra log here.

    } catch (error) {
        // ── Failure: log clearly and exit ──────────────────────
        console.error(red("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
        console.error(red("❌  MongoDB Atlas — Connection Failed"));
        console.error(red(`    Reason : ${error.message}`));
        console.error(red("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
        process.exit(1); // exit with failure code → nodemon / PM2 will restart
    }
};

export default connectDB;
