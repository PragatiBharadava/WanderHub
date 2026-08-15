// ============================================================
//  WanderHub — Hero Search Bar
//  File    : src/components/SearchBar.jsx
//  Purpose : Centered 3-field search panel rendered over the hero.
//            Navigates to /packages with query params on submit.
// ============================================================

import { useState } from "react";
import { useNavigate } from "react-router-dom";

const SearchBar = () => {
    const navigate = useNavigate();
    const [fields, setFields] = useState({
        destination: "",
        budget: "",
        date: "",
    });

    const onChange = (e) =>
        setFields((f) => ({ ...f, [e.target.name]: e.target.value }));

    const onSubmit = (e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (fields.destination) params.set("destination", fields.destination);
        if (fields.budget) params.set("maxPrice", fields.budget);
        if (fields.date) params.set("startDate", fields.date);
        navigate(`/packages?${params.toString()}`);
    };

    return (
        <form
            onSubmit={onSubmit}
            className="w-full max-w-4xl bg-white/10 backdrop-blur-md border border-white/20
                 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 shadow-2xl"
        >
            {/* Destination */}
            <div className="flex-1 flex flex-col gap-1">
                <label className="text-xs text-gray-300 font-medium pl-1">Where to?</label>
                <input
                    type="text"
                    name="destination"
                    value={fields.destination}
                    onChange={onChange}
                    placeholder="Goa, Maldives, Bali..."
                    className="w-full bg-white/20 text-white placeholder-gray-300 rounded-xl
                     px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-400"
                />
            </div>

            {/* Budget */}
            <div className="flex-1 flex flex-col gap-1">
                <label className="text-xs text-gray-300 font-medium pl-1">Max Budget (₹)</label>
                <input
                    type="number"
                    name="budget"
                    value={fields.budget}
                    onChange={onChange}
                    placeholder="e.g. 25000"
                    min="0"
                    className="w-full bg-white/20 text-white placeholder-gray-300 rounded-xl
                     px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-400"
                />
            </div>

            {/* Travel Date */}
            <div className="flex-1 flex flex-col gap-1">
                <label className="text-xs text-gray-300 font-medium pl-1">Travel Date</label>
                <input
                    type="date"
                    name="date"
                    value={fields.date}
                    onChange={onChange}
                    className="w-full bg-white/20 text-white rounded-xl px-4 py-2.5 text-sm
                     outline-none focus:ring-2 focus:ring-blue-400 [color-scheme:dark]"
                />
            </div>

            {/* Submit */}
            <div className="flex items-end">
                <button
                    type="submit"
                    className="w-full sm:w-auto px-7 py-2.5 bg-blue-500 hover:bg-blue-600 active:scale-95
                     text-white font-semibold rounded-xl transition-all text-sm shadow-lg"
                >
                    🔍 Search
                </button>
            </div>
        </form>
    );
};

export default SearchBar;
