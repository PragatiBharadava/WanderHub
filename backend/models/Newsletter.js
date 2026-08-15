// ============================================================
//  WanderHub — Newsletter Mongoose Model
//  File    : models/Newsletter.js
//  Purpose : Stores unique newsletter subscriber emails.
// ============================================================

import mongoose from "mongoose";

const newsletterSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,           // one subscription per email
            trim: true,
            lowercase: true,
            match: [
                /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                "Please enter a valid email address",
            ],
        },

        isActive: {
            type: Boolean,
            default: true,          // false = unsubscribed
        },
    },
    { timestamps: true }
);

const Newsletter = mongoose.model("Newsletter", newsletterSchema);
export default Newsletter;
