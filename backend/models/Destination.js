// ============================================================
//  WanderHub — Destination Mongoose Model
//  File    : models/Destination.js
// ============================================================

import mongoose from "mongoose";

const destinationSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Destination name is required"],
            trim: true,
            unique: true,
            maxlength: [100, "Name cannot exceed 100 characters"],
        },

        images: {
            type: [String],   // array of image URL strings
            default: [],
        },

        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true,
        },

        bestSeasonToVisit: {
            type: String,
            trim: true,
            default: "",
        },

        popularTag: {
            type: String,
            trim: true,
            enum: {
                values: ["Beach", "Adventure", "Luxury", "Family", "International", "Domestic", "Hill Station", "Wildlife", "Cultural"],
                message: "Invalid popularTag value",
            },
            default: "Domestic",
        },
    },
    { timestamps: true }
);

const Destination = mongoose.model("Destination", destinationSchema);
export default Destination;
