// ============================================================
//  WanderHub — Destinations Page (Airbnb-style)
//  URL: /destinations
// ============================================================

import { useState, useEffect } from "react";
import api from "../services/api.js";
import DestinationCard, { DestinationCardSkeleton } from "../components/cards/DestinationCard.jsx";
import Icon from "../components/ui/Icons.jsx";
import { RevealGroup } from "../components/motion/Reveal.jsx";

const Destinations = () => {
    const [destinations, setDestinations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [query, setQuery] = useState("");

    useEffect(() => {
        api.get("/destinations")
            .then(({ data }) => setDestinations(data.data || []))
            .catch(() => setError("Failed to load destinations. Is the backend running?"))
            .finally(() => setLoading(false));
    }, []);

    const visible = destinations.filter((d) =>
        d.name.toLowerCase().includes(query.trim().toLowerCase())
    );

    return (
        <div className="min-h-screen bg-white text-ink">
            {/* Header */}
            <div className="border-b border-line-soft px-4 sm:px-6 py-12 bg-surface-soft/60">
                <div className="max-w-7xl mx-auto">
                    <p className="text-brand-600 text-xs font-black uppercase tracking-widest mb-1.5">Explore</p>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-ink">Where will you wander?</h1>
                    <p className="text-ink-soft text-sm mt-2" aria-live="polite">
                        {loading ? "Loading…" : `${visible.length} destination${visible.length !== 1 ? "s" : ""} to explore`}
                    </p>

                    {/* Quick search */}
                    <div className="relative max-w-md mt-6">
                        <Icon.Search className="w-4 h-4 text-ink-faint absolute left-4 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search destinations…"
                            aria-label="Search destinations"
                            className="w-full bg-white border border-line rounded-full pl-11 pr-4 py-3 text-sm
                         text-ink outline-none focus:border-ink focus:shadow-pill transition-all
                         placeholder:text-ink-faint"
                        />
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
                {error ? (
                    <div className="flex flex-col items-center py-24 gap-4 text-center">
                        <Icon.Alert className="w-12 h-12 text-brand-500" />
                        <p className="text-ink font-bold">{error}</p>
                    </div>
                ) : (
                    <RevealGroup stagger={0.04} duration={0.5}
                        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {loading
                            ? Array.from({ length: 10 }, (_, i) => <DestinationCardSkeleton key={i} />)
                            : visible.length === 0 ? (
                                <div className="col-span-full flex flex-col items-center py-24 gap-4 text-center">
                                    <Icon.Globe className="w-12 h-12 text-ink-faint" />
                                    <h3 className="text-ink text-xl font-extrabold">No destinations found</h3>
                                    <p className="text-ink-soft text-sm">Try a different search term.</p>
                                </div>
                            ) : visible.map((d) => (
                                <DestinationCard key={d._id} destination={d} />
                            ))}
                    </RevealGroup>
                )}
            </div>
        </div>
    );
};

export default Destinations;
