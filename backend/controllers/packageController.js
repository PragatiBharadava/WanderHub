// ============================================================
//  WanderHub — Package Controller (CRUD)
//  File    : controllers/packageController.js
//  FIXED   : ObjectId CastError crashes on invalid destination/id params
// ============================================================

import mongoose from "mongoose";
import Package from "../models/Package.js";
import { AppError } from "../middleware/errorHandler.js";

// ── GET /api/packages ─────────────────────────────────────────
// Supported query parameters:
//
//  PAGINATION  : ?page=1&limit=10
//  SORTING     : ?sort=price        → ascending by price
//                ?sort=-price       → descending by price
//                ?sort=rating       → descending by rating
//                ?sort=-duration    → descending by duration
//                ?sort=createdAt    → ascending by date (default = descending)
//  FILTERS     :
//    ?minPrice=5000   max ?maxPrice=50000   → price range
//    ?minRating=4                           → minimum rating threshold
//    ?maxRating=5                           → maximum rating threshold
//    ?minDuration=3   max ?maxDuration=10   → trip length range (days)
//    ?category=Beach,Adventure              → comma-separated, OR logic
//    ?destination=<ObjectId>                → exact destination reference
//    ?search=Kashmir                        → title keyword search (regex)
//
export const getAllPackages = async (req, res, next) => {
    try {
        const {
            destination,
            category,
            minPrice, maxPrice,
            minRating, maxRating,
            minDuration, maxDuration,
            sort,
            search,
            page = "1",
            limit = "10",
        } = req.query;

        // ── 1. Sanitise pagination inputs ─────────────────────
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
        const skip = (pageNum - 1) * limitNum;

        // ── 2. Sort object ────────────────────────────────
        let sortBy = { createdAt: -1 };
        if (sort) {
            sortBy = {};
            const fields = sort.split(",").map((f) => f.trim()).filter(Boolean);
            for (const field of fields) {
                sortBy[field.startsWith("-") ? field.slice(1) : field] = field.startsWith("-") ? -1 : 1;
            }
        }

        // ── 3a. If a text search is provided, use aggregation to match title OR
        //     destination name (so "Goa" finds both "Goa Beach Escape" and
        //     packages whose destination.name === "Goa"). ────────────
        if (search && search.trim()) {
            const term = search.trim();

            // Build extra conditions (price, rating, duration, category) —
            // these are applied inside the aggregation $match as well.
            const extraMatch = { isActive: true };
            if (category) {
                const cats = category.split(",").map((c) => c.trim()).filter(Boolean);
                extraMatch.category = cats.length === 1 ? cats[0] : { $in: cats };
            }
            if (minPrice || maxPrice) {
                extraMatch.price = {};
                if (minPrice) extraMatch.price.$gte = Number(minPrice);
                if (maxPrice) extraMatch.price.$lte = Number(maxPrice);
            }
            if (minRating || maxRating) {
                extraMatch.rating = {};
                if (minRating) extraMatch.rating.$gte = Number(minRating);
                if (maxRating) extraMatch.rating.$lte = Number(maxRating);
            }
            if (minDuration || maxDuration) {
                extraMatch.duration = {};
                if (minDuration) extraMatch.duration.$gte = Number(minDuration);
                if (maxDuration) extraMatch.duration.$lte = Number(maxDuration);
            }

            // If destination is given as ObjectId, filter on it too
            if (destination && mongoose.Types.ObjectId.isValid(destination)) {
                extraMatch.destinationId = new mongoose.Types.ObjectId(destination);
            }

            const pipeline = [
                { $match: extraMatch },
                {
                    $lookup: {
                        from: "destinations",
                        localField: "destinationId",
                        foreignField: "_id",
                        as: "destinationId",
                    },
                },
                { $unwind: { path: "$destinationId", preserveNullAndEmptyArrays: true } },
                {
                    $lookup: {
                        from: "hotels",
                        localField: "hotelIds",
                        foreignField: "_id",
                        as: "hotelIds",
                    },
                },
                // Match by title OR destination name (case-insensitive)
                {
                    $match: {
                        $or: [
                            { title: { $regex: term, $options: "i" } },
                            { "destinationId.name": { $regex: term, $options: "i" } },
                        ],
                    },
                },
            ];

            // Count total before pagination
            const countPipeline = [...pipeline, { $count: "total" }];
            const [countResult, results] = await Promise.all([
                Package.aggregate(countPipeline),
                Package.aggregate([
                    ...pipeline,
                    { $sort: sortBy },
                    { $skip: skip },
                    { $limit: limitNum },
                ]),
            ]);

            const total = countResult[0]?.total || 0;
            const totalPages = Math.ceil(total / limitNum);
            return res.status(200).json({
                success: true,
                count: results.length,
                total,
                totalPages,
                currentPage: pageNum,
                hasNextPage: pageNum < totalPages,
                hasPrevPage: pageNum > 1,
                data: results,
            });
        }

        // ── 3b. No search term — use plain find() with filters ──────
        const filter = { isActive: true };

        // ✔️ FIX: validate destination ObjectId before casting
        if (destination) {
            if (!mongoose.Types.ObjectId.isValid(destination)) {
                return res.status(200).json({
                    success: true, count: 0, total: 0, totalPages: 0,
                    currentPage: pageNum, hasNextPage: false, hasPrevPage: false,
                    data: [], warning: `"${destination}" is not a valid destination ID`,
                });
            }
            filter.destinationId = destination;
        }

        if (category) {
            const cats = category.split(",").map((c) => c.trim()).filter(Boolean);
            filter.category = cats.length === 1 ? cats[0] : { $in: cats };
        }
        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = Number(minPrice);
            if (maxPrice) filter.price.$lte = Number(maxPrice);
        }
        if (minRating || maxRating) {
            filter.rating = {};
            if (minRating) filter.rating.$gte = Number(minRating);
            if (maxRating) filter.rating.$lte = Number(maxRating);
        }
        if (minDuration || maxDuration) {
            filter.duration = {};
            if (minDuration) filter.duration.$gte = Number(minDuration);
            if (maxDuration) filter.duration.$lte = Number(maxDuration);
        }

        const [total, packages] = await Promise.all([
            Package.countDocuments(filter),
            Package.find(filter)
                .populate("destinationId", "name images popularTag")
                .populate("hotelIds", "name stars price location")
                .sort(sortBy)
                .skip(skip)
                .limit(limitNum)
                .lean(),
        ]);

        const totalPages = Math.ceil(total / limitNum);
        res.status(200).json({
            success: true,
            count: packages.length,
            total,
            totalPages,
            currentPage: pageNum,
            hasNextPage: pageNum < totalPages,
            hasPrevPage: pageNum > 1,
            data: packages,
        });

    } catch (error) { next(error); }
};

// ── GET /api/packages/search — Dedicated search endpoint ──────
// Query parameters:
//   ?destination=Goa          → case-insensitive regex on destination name
//   ?budget=15000             → maximum price ceiling (inclusive)
//   ?minBudget=5000           → minimum price floor
//   ?startDate=2026-08-01     → travel window start (ISO date string)
//   ?endDate=2026-08-30       → travel window end   (ISO date string)
//   ?q=adventure              → free-text keyword on package title
//
// NOTE: this endpoint takes destination as a NAME (text), not an ObjectId —
// it joins to the Destinations collection and regex-matches destination.name.
// Point your search-box frontend here, not at GET /api/packages.
//
// Returns: matched packages with populated destination + hotel info.
export const searchPackages = async (req, res, next) => {
    try {
        const { destination, budget, minBudget, startDate, endDate, q } = req.query;

        // ── Step 1: MongoDB Aggregation Pipeline ─────────────────
        // We use $lookup to join Destination collection so we can
        // filter by destination *name* (not just ObjectId).
        const pipeline = [

            // JOIN: packages → destinations
            {
                $lookup: {
                    from: "destinations",          // target collection
                    localField: "destinationId",
                    foreignField: "_id",
                    as: "destination",
                },
            },

            // UNWIND: flatten the destination array to a single object
            {
                $unwind: {
                    path: "$destination",
                    preserveNullAndEmptyArrays: true,  // keep packages with no dest
                },
            },

            // JOIN: packages → hotels
            {
                $lookup: {
                    from: "hotels",
                    localField: "hotelIds",
                    foreignField: "_id",
                    as: "hotels",
                },
            },

            // ── Step 2: Build $match conditions ─────────────────────
            {
                $match: (() => {
                    const conditions = { isActive: true };

                    // Case-insensitive destination name regex
                    if (destination && destination.trim()) {
                        conditions["destination.name"] = {
                            $regex: destination.trim(),
                            $options: "i",       // case-insensitive
                        };
                    }

                    // Free-text keyword on package title
                    if (q && q.trim()) {
                        conditions.title = {
                            $regex: q.trim(),
                            $options: "i",
                        };
                    }

                    // Numeric price constraints (budget ceiling + optional floor)
                    if (budget || minBudget) {
                        conditions.price = {};
                        if (minBudget) conditions.price.$gte = Number(minBudget);
                        if (budget) conditions.price.$lte = Number(budget);
                    }

                    // Date interval filter — matches packages whose createdAt
                    // falls within the provided travel window.
                    // ⚠️ TODO: this still filters on createdAt (when the admin
                    // added the package to the DB), not actual travel dates.
                    // Add a dedicated `travelDates` field to the Package schema
                    // (or check availability against the Bookings collection)
                    // to make Check-in/Check-out search meaningful.
                    if (startDate || endDate) {
                        conditions.createdAt = {};
                        if (startDate) conditions.createdAt.$gte = new Date(startDate);
                        if (endDate) conditions.createdAt.$lte = new Date(endDate);
                    }

                    return conditions;
                })(),
            },

            // ── Step 3: Shape the output ─────────────────────────────
            {
                $project: {
                    title: 1,
                    images: 1,
                    price: 1,
                    duration: 1,
                    category: 1,
                    rating: 1,
                    included: 1,
                    createdAt: 1,
                    // Destination fields (flattened)
                    "destination._id": 1,
                    "destination.name": 1,
                    "destination.images": 1,
                    "destination.popularTag": 1,
                    // Hotels (array kept as-is from $lookup)
                    "hotels._id": 1,
                    "hotels.name": 1,
                    "hotels.stars": 1,
                    "hotels.price": 1,
                    "hotels.location": 1,
                },
            },

            // ── Step 4: Sort by rating desc, then price asc ──────────
            { $sort: { rating: -1, price: 1 } },
        ];

        const results = await Package.aggregate(pipeline);

        res.status(200).json({
            success: true,
            count: results.length,
            query: {
                destination: destination || null,
                budget: budget || null,
                minBudget: minBudget || null,
                startDate: startDate || null,
                endDate: endDate || null,
                q: q || null,
            },
            data: results,
        });

    } catch (error) { next(error); }
};

// ── GET /api/packages/:id — Get single package ───────────────
export const getPackageById = async (req, res, next) => {
    try {
        // ✅ FIX: validate :id before querying. Previously `findById("p1")`
        // threw a CastError (500) instead of a clean "not found" response.
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return next(new AppError(`Invalid package ID: "${req.params.id}"`, 400));
        }

        const pkg = await Package.findById(req.params.id)
            .populate("destinationId", "name images description popularTag")
            .populate("hotelIds", "name stars facilities roomTypes price location images");

        if (!pkg) return next(new AppError("Package not found", 404));
        res.status(200).json({ success: true, data: pkg });
    } catch (error) { next(error); }
};

// ── POST /api/packages — Create package [admin] ──────────────
export const createPackage = async (req, res, next) => {
    try {
        const { title, destinationId, images, price, duration, category,
            included, excluded, travelPlan, hotelIds, rating } = req.body;

        if (!title || !destinationId || !price || !duration || !category) {
            return next(new AppError("title, destinationId, price, duration, and category are required", 400));
        }

        // ✅ FIX: validate destinationId (and hotelIds, if provided) before
        // hitting the DB, so a bad admin-form submission returns a clean 400
        // instead of a CastError.
        if (!mongoose.Types.ObjectId.isValid(destinationId)) {
            return next(new AppError(`Invalid destinationId: "${destinationId}"`, 400));
        }
        if (Array.isArray(hotelIds) && hotelIds.some(id => !mongoose.Types.ObjectId.isValid(id))) {
            return next(new AppError("One or more hotelIds are invalid", 400));
        }

        const pkg = await Package.create({
            title, destinationId, images, price, duration, category,
            included, excluded, travelPlan, hotelIds, rating,
        });

        res.status(201).json({ success: true, message: "Package created", data: pkg });
    } catch (error) { next(error); }
};

// ── PUT /api/packages/:id — Update package [admin] ───────────
export const updatePackage = async (req, res, next) => {
    try {
        // ✅ FIX: validate :id before update.
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return next(new AppError(`Invalid package ID: "${req.params.id}"`, 400));
        }

        const pkg = await Package.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!pkg) return next(new AppError("Package not found", 404));
        res.status(200).json({ success: true, message: "Package updated", data: pkg });
    } catch (error) { next(error); }
};

// ── DELETE /api/packages/:id — Delete package [admin] ────────
export const deletePackage = async (req, res, next) => {
    try {
        // ✅ FIX: validate :id before delete.
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return next(new AppError(`Invalid package ID: "${req.params.id}"`, 400));
        }

        const pkg = await Package.findByIdAndDelete(req.params.id);
        if (!pkg) return next(new AppError("Package not found", 404));
        res.status(200).json({ success: true, message: "Package deleted successfully" });
    } catch (error) { next(error); }
};