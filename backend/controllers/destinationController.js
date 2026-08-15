// ============================================================
//  WanderHub — Destination Controller (CRUD)
//  File    : controllers/destinationController.js
// ============================================================

import Destination from "../models/Destination.js";
import { AppError } from "../middleware/errorHandler.js";

// ── GET /api/destinations — Get all destinations ──────────────
export const getAllDestinations = async (req, res, next) => {
    try {
        const destinations = await Destination.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: destinations.length, data: destinations });
    } catch (error) { next(error); }
};

// ── GET /api/destinations/:id — Get single destination ────────
export const getDestinationById = async (req, res, next) => {
    try {
        const destination = await Destination.findById(req.params.id);
        if (!destination) return next(new AppError("Destination not found", 404));
        res.status(200).json({ success: true, data: destination });
    } catch (error) { next(error); }
};

// ── POST /api/destinations — Create destination [admin] ───────
export const createDestination = async (req, res, next) => {
    try {
        const { name, images, description, popularTag } = req.body;

        if (!name || !description) {
            return next(new AppError("Name and description are required", 400));
        }

        const destination = await Destination.create({ name, images, description, popularTag });
        res.status(201).json({ success: true, message: "Destination created", data: destination });
    } catch (error) { next(error); }
};

// ── PUT /api/destinations/:id — Update destination [admin] ────
export const updateDestination = async (req, res, next) => {
    try {
        const destination = await Destination.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!destination) return next(new AppError("Destination not found", 404));
        res.status(200).json({ success: true, message: "Destination updated", data: destination });
    } catch (error) { next(error); }
};

// ── DELETE /api/destinations/:id — Delete destination [admin] ─
export const deleteDestination = async (req, res, next) => {
    try {
        const destination = await Destination.findByIdAndDelete(req.params.id);
        if (!destination) return next(new AppError("Destination not found", 404));
        res.status(200).json({ success: true, message: "Destination deleted successfully" });
    } catch (error) { next(error); }
};
