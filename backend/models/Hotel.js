// ============================================================
//  WanderHub — Hotel Mongoose Model
//  File    : models/Hotel.js
// ============================================================

import mongoose from "mongoose";

const hotelSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Hotel name is required"],
            trim: true,
            maxlength: [150, "Hotel name cannot exceed 150 characters"],
        },

        images: {
            type: [String],
            default: [],
        },

        stars: {
            type: Number,
            min: [1, "Stars must be at least 1"],
            max: [5, "Stars cannot exceed 5"],
            default: 3,
        },

        facilities: {
            type: [String],   // e.g. ["WiFi", "Pool", "Gym", "Parking"]
            default: [],
        },

        roomTypes: [
            {
                type: { type: String, trim: true },  // "Deluxe", "Suite", etc.
                price: { type: Number, min: 0 },
                available: { type: Boolean, default: true },
            },
        ],

        price: {
            type: Number,
            required: [true, "Base price is required"],
            min: [0, "Price cannot be negative"],
        },

        location: {
            type: String,
            required: [true, "Location is required"],
            trim: true,
        },
    },
    { timestamps: true }
);

const Hotel = mongoose.model("Hotel", hotelSchema);
export default Hotel;
