// ============================================================
//  WanderHub — Hotel Controller (CRUD)
//  File    : controllers/hotelController.js
// ============================================================

import Hotel from "../models/Hotel.js";
import { AppError } from "../middleware/errorHandler.js";

// ── GET /api/hotels — Get all hotels ─────────────────────────
export const getAllHotels = async (req, res, next) => {
    try {
        // Optional filter by location via query: /api/hotels?location=Goa
        const filter = {};
        if (req.query.location) {
            filter.location = { $regex: req.query.location, $options: "i" };
        }

        const hotels = await Hotel.find(filter).sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: hotels.length, data: hotels });
    } catch (error) { next(error); }
};

// ── GET /api/hotels/:id — Get single hotel ───────────────────
export const getHotelById = async (req, res, next) => {
    try {
        const hotel = await Hotel.findById(req.params.id);
        if (!hotel) return next(new AppError("Hotel not found", 404));
        res.status(200).json({ success: true, data: hotel });
    } catch (error) { next(error); }
};

// ── POST /api/hotels — Create hotel [admin] ──────────────────
export const createHotel = async (req, res, next) => {
    try {
        const { name, images, stars, facilities, roomTypes, price, location } = req.body;

        if (!name || !price || !location) {
            return next(new AppError("Name, price, and location are required", 400));
        }

        const hotel = await Hotel.create({ name, images, stars, facilities, roomTypes, price, location });
        res.status(201).json({ success: true, message: "Hotel created", data: hotel });
    } catch (error) { next(error); }
};

// ── PUT /api/hotels/:id — Update hotel [admin] ───────────────
export const updateHotel = async (req, res, next) => {
    try {
        const hotel = await Hotel.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!hotel) return next(new AppError("Hotel not found", 404));
        res.status(200).json({ success: true, message: "Hotel updated", data: hotel });
    } catch (error) { next(error); }
};

// ── DELETE /api/hotels/:id — Delete hotel [admin] ────────────
export const deleteHotel = async (req, res, next) => {
    try {
        const hotel = await Hotel.findByIdAndDelete(req.params.id);
        if (!hotel) return next(new AppError("Hotel not found", 404));
        res.status(200).json({ success: true, message: "Hotel deleted successfully" });
    } catch (error) { next(error); }
};
