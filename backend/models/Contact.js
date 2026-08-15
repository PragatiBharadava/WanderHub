// ============================================================
//  WanderHub — Contact Mongoose Model
//  File    : models/Contact.js
//  Purpose : Stores "Contact Us" form submissions for admin review.
// ============================================================

import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            maxlength: [80, "Name cannot exceed 80 characters"],
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            trim: true,
            lowercase: true,
            match: [
                /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                "Please enter a valid email address",
            ],
        },

        subject: {
            type: String,
            trim: true,
            maxlength: [150, "Subject cannot exceed 150 characters"],
            default: "General Enquiry",
        },

        message: {
            type: String,
            required: [true, "Message is required"],
            trim: true,
            maxlength: [2000, "Message cannot exceed 2000 characters"],
        },

        isResolved: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

const Contact = mongoose.model("Contact", contactSchema);
export default Contact;
