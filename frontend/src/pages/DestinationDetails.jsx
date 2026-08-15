// ============================================================
//  WanderHub — Destination Details Page (Airbnb-style)
//  URL: /destinations/:id
//  Shows destination info + packages for that destination.
// ============================================================

import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../services/api.js";
import PackageCard, { PackageCardSkeleton } from "../components/cards/PackageCard.jsx";
import Icon from "../components/ui/Icons.jsx";
import Reveal, { RevealGroup, Parallax } from "../components/motion/Reveal.jsx";

const DestinationDetails = () => {
    const { id } = useParams();
    const [destination, setDestination] = useState(null);
    const [packages, setPackages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingPkgs, setLoadingPkgs] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        setLoading(true);
        api.get(`/destinations/${id}`)
            .then(({ data }) => setDestination(data.data))
            .catch(() => setError("Destination not found."))
            .finally(() => setLoading(false));

        api.get(`/packages?destination=${id}&limit=12&sort=-rating`)
            .then(({ data }) => setPackages(data.data || []))
            .catch(() => setPackages([]))
            .finally(() => setLoadingPkgs(false));
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-white">
                <div className="skeleton h-80" />
                <div className="max-w-6xl mx-auto px-6 py-10 space-y-4">
                    <div className="skeleton h-10 rounded-xl w-1/2" />
                    <div className="skeleton h-4 rounded-md w-1/4" />
                    <div className="skeleton h-24 rounded-2xl" />
                </div>
            </div>
        );
    }

    if (error || !destination) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-4 text-center p-6">
                <Icon.Alert className="w-14 h-14 text-brand-500" />
                <h2 className="text-2xl font-extrabold text-ink">Oops!</h2>
                <p className="text-ink-soft">{error || "Destination not found."}</p>
                <Link to="/destinations"
                    className="mt-2 px-6 py-3 bg-ink text-white rounded-full font-bold cursor-pointer">
                    ← Back to destinations
                </Link>
            </div>
        );
    }

    const heroImg = destination.images?.[0] || "/images/hero_section.jpg";

    return (
        <div className="min-h-screen bg-white text-ink pb-20">

            {/* Hero */}
            <div className="relative h-72 sm:h-96 lg:h-[440px] overflow-hidden">
                <Parallax speed={0.14} className="absolute inset-0 -top-[10%] h-[120%]">
                    <img
                        src={heroImg}
                        alt={destination.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.src = "/images/hero_section.jpg"; }}
                    />
                </Parallax>
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                {/* Breadcrumb overlay */}
                <div className="absolute top-5 left-0 right-0 px-4 sm:px-6">
                    <div className="max-w-6xl mx-auto flex items-center gap-2 text-sm text-white/85">
                        <Link to="/" className="hover:text-white hover:underline">Home</Link>
                        <Icon.ChevronRight className="w-3.5 h-3.5" />
                        <Link to="/destinations" className="hover:text-white hover:underline">Destinations</Link>
                        <Icon.ChevronRight className="w-3.5 h-3.5" />
                        <span className="text-white font-semibold">{destination.name}</span>
                    </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-6 pb-8">
                    <div className="max-w-6xl mx-auto">
                        {destination.popularTag && (
                            <span className="inline-block mb-3 bg-white/95 text-ink text-xs font-black px-3 py-1.5
                               rounded-full uppercase tracking-wide">
                                {destination.popularTag}
                            </span>
                        )}
                        <h1 className="text-4xl sm:text-6xl font-extrabold text-white drop-shadow-lg tracking-tight">
                            {destination.name}
                        </h1>
                    </div>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
                {/* Description */}
                {destination.description && (
                    <Reveal as="p" className="text-ink-soft text-base sm:text-lg leading-relaxed mb-8 max-w-3xl">
                        {destination.description}
                    </Reveal>
                )}

                {/* Best Season to Visit */}
                {destination.bestSeasonToVisit && (
                    <Reveal className="mb-12 max-w-3xl">
                        <div className="flex gap-4 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-5">
                            <div className="flex-shrink-0 mt-0.5">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"
                                    className="w-6 h-6 text-amber-500" aria-hidden="true">
                                    <path d="M12 2.25a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-1.5 0V3a.75.75 0 0 1 .75-.75ZM7.5 12a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM18.894 6.166a.75.75 0 0 0-1.06-1.06l-1.591 1.59a.75.75 0 1 0 1.06 1.061l1.591-1.59ZM21.75 12a.75.75 0 0 1-.75.75h-2.25a.75.75 0 0 1 0-1.5H21a.75.75 0 0 1 .75.75ZM17.834 18.894a.75.75 0 0 0 1.06-1.06l-1.59-1.591a.75.75 0 1 0-1.061 1.06l1.59 1.591ZM12 18a.75.75 0 0 1 .75.75V21a.75.75 0 0 1-1.5 0v-2.25A.75.75 0 0 1 12 18ZM7.166 17.834a.75.75 0 0 0-1.06 1.06l1.59 1.591a.75.75 0 1 0 1.061-1.06l-1.59-1.591ZM6 12a.75.75 0 0 1-.75.75H3a.75.75 0 0 1 0-1.5h2.25A.75.75 0 0 1 6 12ZM6.166 6.166a.75.75 0 0 0 1.06 1.06l1.591-1.59a.75.75 0 1 0-1.06-1.061L6.166 6.166Z" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-xs font-black text-amber-700 uppercase tracking-widest mb-1.5">
                                    Best Season to Visit
                                </p>
                                <p className="text-sm text-amber-900 leading-relaxed">
                                    {destination.bestSeasonToVisit}
                                </p>
                            </div>
                        </div>
                    </Reveal>
                )}

                {/* Packages */}
                <div className="mb-7 flex items-end justify-between gap-4">
                    <div>
                        <p className="text-brand-600 text-xs font-black uppercase tracking-widest mb-1">Curated trips</p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-ink">
                            Stay in {destination.name}
                        </h2>
                    </div>
                    <Link to="/packages"
                        className="hidden sm:flex items-center gap-1.5 text-ink text-sm font-bold cursor-pointer
                       hover:gap-2.5 transition-all">
                        All packages <Icon.ArrowRight className="w-4 h-4" />
                    </Link>
                </div>

                {loadingPkgs ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
                        {Array.from({ length: 3 }, (_, i) => <PackageCardSkeleton key={i} />)}
                    </div>
                ) : packages.length === 0 ? (
                    <div className="flex flex-col items-center py-16 gap-4 text-center">
                        <Icon.Package className="w-12 h-12 text-ink-faint" />
                        <p className="text-ink-soft">No packages available for this destination yet.</p>
                        <Link to="/packages"
                            className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-full text-sm
                         font-bold transition-colors cursor-pointer">
                            Browse all packages
                        </Link>
                    </div>
                ) : (
                    <RevealGroup stagger={0.07}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
                        {packages.map((pkg) => <PackageCard key={pkg._id} pkg={pkg} />)}
                    </RevealGroup>
                )}
            </div>
        </div>
    );
};

export default DestinationDetails;
