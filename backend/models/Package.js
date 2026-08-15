// ============================================================
//  WanderHub — Package Mongoose Model
//  File    : models/Package.js
// ============================================================

import mongoose from "mongoose";

const travelPlanDaySchema = new mongoose.Schema(
    {
        day: { type: Number, required: true },
        title: { type: String, trim: true },
        description: { type: String, trim: true },
    },
    { _id: false }   // no separate _id for sub-docs
);

const packageSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Package title is required"],
            trim: true,
            maxlength: [200, "Title cannot exceed 200 characters"],
        },

        // Reference to Destination collection
        destinationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Destination",
            required: [true, "Destination is required"],
        },

        images: {
            type: [String],
            default: [],
        },

        price: {
            type: Number,
            required: [true, "Price is required"],
            min: [0, "Price cannot be negative"],
        },

        duration: {
            type: Number,       // in days, e.g. 5
            required: [true, "Duration is required"],
            min: [1, "Duration must be at least 1 day"],
        },

        category: {
            type: String,
            enum: {
                values: ["Beach", "Adventure", "Luxury", "Family", "International", "Domestic", "Hill Station", "Wildlife", "Cultural"],
                message: "Invalid category value",
            },
            required: [true, "Category is required"],
        },

        included: {
            type: [String],   // e.g. ["Flights", "Hotel", "Breakfast"]
            default: [],
        },

        excluded: {
            type: [String],   // e.g. ["Visa", "Travel Insurance"]
            default: [],
        },

        travelPlan: {
            type: [travelPlanDaySchema],
            default: [],
        },

        // References to Hotel collection
        hotelIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Hotel",
            },
        ],

        rating: {
            type: Number,
            min: [0, "Rating cannot be negative"],
            max: [5, "Rating cannot exceed 5"],
            default: 0,
        },

        reviewCount: {
            type: Number,
            default: 0,
        },

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

const Package = mongoose.model("Package", packageSchema);
export default Package;
