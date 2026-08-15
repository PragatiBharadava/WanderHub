// ============================================================
//  WanderHub — Review Mongoose Model
//  File    : models/Review.js
//  Purpose : One review per user per package. A static helper
//            recalculates the package's average rating whenever
//            reviews change.
// ============================================================

import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Review must belong to a user"],
        },

        packageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Package",
            required: [true, "Review must reference a package"],
            index: true,
        },

        rating: {
            type: Number,
            required: [true, "Rating is required"],
            min: [1, "Rating must be at least 1"],
            max: [5, "Rating cannot exceed 5"],
        },

        comment: {
            type: String,
            trim: true,
            maxlength: [1000, "Comment cannot exceed 1000 characters"],
            default: "",
        },
    },
    { timestamps: true }
);

// One review per user per package — enforced at the index level
reviewSchema.index({ userId: 1, packageId: 1 }, { unique: true });

// ── Static: Recalculate a package's average rating ────────────
// Called after create / update / delete of any review.
reviewSchema.statics.recalcPackageRating = async function (packageId) {
    const stats = await this.aggregate([
        { $match: { packageId: new mongoose.Types.ObjectId(packageId) } },
        {
            $group: {
                _id: "$packageId",
                avgRating: { $avg: "$rating" },
                count: { $sum: 1 },
            },
        },
    ]);

    const Package = mongoose.model("Package");
    if (stats.length > 0) {
        await Package.findByIdAndUpdate(packageId, {
            rating: Math.round(stats[0].avgRating * 10) / 10,
            reviewCount: stats[0].count,
        });
    } else {
        await Package.findByIdAndUpdate(packageId, { rating: 0, reviewCount: 0 });
    }
};

const Review = mongoose.model("Review", reviewSchema);
export default Review;
